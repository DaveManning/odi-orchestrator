#!/usr/bin/env node
// rive-verify — the program.md §4 verification loop as one command.
//
//   node verify.mjs <file.riv> [options]
//
// Loads the .riv in headless Edge/Chrome with the real Rive runtime, reads its
// structure, plays every animation end to end, runs every state machine
// unattended, and reports where motion actually happens and which events fire.
// Writes report.json and PNG snapshots next to the summary.

import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = dirname(fileURLToPath(import.meta.url));
const RT_DIR = join(HERE, 'node_modules', '@rive-app', 'canvas-advanced');

const USAGE = `usage: node verify.mjs <file.riv> [options]

  --out <dir>             output folder (default: ./out/<file name>)
  --step <sec>            sample interval in seconds (default 1/30)
  --tail <sec>            keep sampling this long past each animation's end (default 1)
  --sm-seconds <sec>      how long to run each state machine (default 60)
  --shot-every <sec>      PNG snapshot interval, 0 for none (default 1)
  --min-pixels <n>        pixels that must change between samples to count as motion (default 1;
                          rendering is deterministic, so any changed pixel is real)
  --trace                 include the per-sample changed-pixel counts in report.json
  --merge-gap <sec>       join motion runs separated by less than this (default 0.25)
  --scale <n>             render scale relative to artboard size (default 1)
  --expect-events <a,b,c> fail unless the state machine fires exactly these events, in order
  --json                  print the report as JSON instead of the summary`;

function parseArgs(argv) {
  const o = {
    step: 1 / 30, tail: 1, smSeconds: 60, shotEvery: 1, minPixels: 1, trace: false,
    mergeGap: 0.25, scale: 1, expectEvents: null, json: false, out: null, file: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const v = () => argv[++i];
    if (a === '--out') o.out = v();
    else if (a === '--step') o.step = Number(v());
    else if (a === '--tail') o.tail = Number(v());
    else if (a === '--sm-seconds') o.smSeconds = Number(v());
    else if (a === '--shot-every') o.shotEvery = Number(v());
    else if (a === '--min-pixels') o.minPixels = Number(v());
    else if (a === '--trace') o.trace = true;
    else if (a === '--merge-gap') o.mergeGap = Number(v());
    else if (a === '--scale') o.scale = Number(v());
    else if (a === '--expect-events') o.expectEvents = v().split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--json') o.json = true;
    else if (a === '-h' || a === '--help') { console.log(USAGE); process.exit(0); }
    else if (a.startsWith('--')) { console.error(`unknown option ${a}\n\n${USAGE}`); process.exit(2); }
    else o.file = a;
  }
  if (!o.file) { console.error(USAGE); process.exit(2); }
  return o;
}

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.wasm': 'application/wasm', '.riv': 'application/octet-stream',
};

function serve(rivPath) {
  const page = '<!doctype html><meta charset="utf-8"><body><script type="module" src="/harness.js"></script>';
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x').pathname;
    let path = null;
    if (url === '/') { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(page); }
    if (url === '/harness.js') path = join(HERE, 'harness.js');
    else if (url === '/file.riv') path = rivPath;
    else if (url.startsWith('/rt/')) path = join(RT_DIR, basename(url));
    if (!path || !existsSync(path)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(await readFile(path));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

async function launch() {
  for (const channel of ['msedge', 'chrome', undefined]) {
    try { return await chromium.launch({ channel, headless: true }); } catch { /* try next */ }
  }
  throw new Error('No Chromium-family browser found. Install Microsoft Edge or Google Chrome.');
}

const fmt = (n) => (n == null ? '—' : `${n.toFixed(2)}s`);

function summarize(report, o, file, outDir, runtimeVersion) {
  const L = [];
  L.push(`rive-verify — ${basename(file)}  (${(report.fileBytes / 1048576).toFixed(2)} MB, runtime @rive-app/canvas-advanced ${runtimeVersion})`);
  for (const ab of report.artboards) {
    L.push('');
    L.push(`Artboard "${ab.name}"  ${ab.width} × ${ab.height}`);
    L.push(`  Animations (${ab.animations.length}):`);
    for (const an of ab.animations) {
      L.push(`    ${an.name.padEnd(14)} ${an.frames} frames @ ${an.fps}fps = ${an.seconds.toFixed(3)}s, ${an.loop}` +
        `   motion ${fmt(an.motionStart)} → ${fmt(an.motionEnd)}` +
        (an.motion.length ? `  (${an.motion.length} run${an.motion.length > 1 ? 's' : ''})` : '  NONE'));
    }
    L.push(`  State machines (${ab.stateMachines.length}):`);
    for (const sm of ab.stateMachines) {
      L.push(`    ${sm.name}: ${sm.inputs.length} input(s)` +
        (sm.inputs.length ? ' — ' + sm.inputs.map((i) => `${i.name}:${i.type}`).join(', ') : ''));
      L.push(`      states: ${sm.stateChanges.length ? sm.stateChanges.map((s) => `${s.state} @${fmt(s.t)}`).join(' → ') : 'none'}`);
      L.push(`      events: ${sm.events.length ? sm.events.map((e) => `${e.name} @${fmt(e.t)}`).join(', ') : 'none'}`);
      L.push(`      last motion: ${fmt(sm.lastMotion)} of ${sm.ranSeconds}s run`);
    }
  }
  if (report.warnings.length) { L.push(''); for (const w of report.warnings) L.push(`WARNING: ${w}`); }
  if (report.expectation) { L.push(''); L.push(report.expectation.ok ? `PASS: ${report.expectation.message}` : `FAIL: ${report.expectation.message}`); }
  L.push('');
  L.push(`Report and snapshots: ${outDir}`);
  return L.join('\n');
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const file = resolve(o.file);
  if (!existsSync(file)) { console.error(`not found: ${file}`); process.exit(2); }
  const outDir = resolve(o.out || join('out', basename(file, extname(file))));
  const runtimeVersion = JSON.parse(await readFile(join(RT_DIR, 'package.json'), 'utf8')).version;

  const server = await serve(file);
  const browser = await launch();
  try {
    const page = await browser.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e)));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(() => window.harnessReady === true, null, { timeout: 30000 });
    const { report, shots } = await page.evaluate((opts) => window.runVerify(opts), {
      step: o.step, tail: o.tail, smSeconds: o.smSeconds, shotEvery: o.shotEvery,
      minPixels: o.minPixels, trace: o.trace, mergeGap: o.mergeGap, scale: o.scale,
    });
    if (pageErrors.length) report.warnings.push(...pageErrors.map((e) => `page error: ${e}`));

    if (o.expectEvents) {
      const fired = report.artboards.flatMap((ab) => ab.stateMachines.flatMap((sm) => sm.events.map((e) => e.name)));
      const ok = JSON.stringify(fired) === JSON.stringify(o.expectEvents);
      report.expectation = {
        ok,
        message: `expected events [${o.expectEvents.join(', ')}], fired [${fired.join(', ')}]`,
      };
    }
    report.file = basename(file);
    report.runtime = `@rive-app/canvas-advanced ${runtimeVersion}`;
    report.options = { step: o.step, tail: o.tail, smSeconds: o.smSeconds, minPixels: o.minPixels, mergeGap: o.mergeGap };

    await rm(outDir, { recursive: true, force: true });
    await mkdir(outDir, { recursive: true });
    await writeFile(join(outDir, 'report.json'), JSON.stringify(report, null, 2));
    for (const s of shots) {
      const p = join(outDir, 'shots', s.name.replace(/[<>:"|?*]/g, '_') + '.png');
      await mkdir(dirname(p), { recursive: true });
      await writeFile(p, Buffer.from(s.dataUrl.split(',')[1], 'base64'));
    }

    console.log(o.json ? JSON.stringify(report, null, 2) : summarize(report, o, file, outDir, runtimeVersion));
    const failed = (report.expectation && !report.expectation.ok) || report.warnings.some((w) => w.startsWith('NO MOTION'));
    process.exitCode = failed ? 1 : 0;
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => { console.error(e?.stack || e); process.exit(1); });
