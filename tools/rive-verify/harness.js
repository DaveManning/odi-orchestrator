// Runs inside headless Chromium. Loads the .riv with the real Rive runtime
// (@rive-app/canvas-advanced), steps it on a fixed virtual clock, renders every
// sample to a 2D canvas and diffs pixels. Everything is measured, nothing assumed.
import RiveFactory from '/rt/canvas_advanced.mjs';

const LOOP_NAMES = ['oneShot', 'loop', 'pingPong'];
const INPUT_TYPES = {};

window.runVerify = async (opts) => {
  // The module asks for "canvas_advanced.wasm"; the package ships it as rive.wasm.
  const rive = await RiveFactory({ locateFile: (f) => '/rt/' + (f === 'canvas_advanced.wasm' ? 'rive.wasm' : f) });
  INPUT_TYPES[rive.SMIInput.bool] = 'bool';
  INPUT_TYPES[rive.SMIInput.number] = 'number';
  INPUT_TYPES[rive.SMIInput.trigger] = 'trigger';

  let lastAssetChange = performance.now();
  rive.onAssetChange = () => { lastAssetChange = performance.now(); };

  const bytes = new Uint8Array(await (await fetch('/file.riv')).arrayBuffer());
  const file = await rive.load(bytes);

  const report = { fileBytes: bytes.length, artboards: [], warnings: [] };
  const shots = []; // { name, dataUrl }

  for (let a = 0; a < file.artboardCount(); a++) {
    const probe = file.artboardByIndex(a);
    const b = probe.bounds;
    const W = Math.round((b.maxX - b.minX) * opts.scale);
    const H = Math.round((b.maxY - b.minY) * opts.scale);
    const abReport = {
      name: probe.name,
      width: b.maxX - b.minX,
      height: b.maxY - b.minY,
      animations: [],
      stateMachines: [],
    };
    report.artboards.push(abReport);

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const renderer = rive.makeRenderer(canvas);
    const frame = { minX: 0, minY: 0, maxX: W, maxY: H };

    const draw = (ab) => {
      if (renderer.beginFrame) renderer.beginFrame(true); else renderer.clear();
      renderer.save();
      renderer.align(rive.Fit.contain, rive.Alignment.center, frame, ab.bounds);
      ab.draw(renderer);
      renderer.restore();
      rive.resolveAnimationFrame();
      return ctx.getImageData(0, 0, W, H).data;
    };
    const diff = (p, q) => {
      if (!p) return 0;
      let n = 0;
      for (let i = 0; i < p.length; i += 4) {
        if (Math.abs(p[i] - q[i]) > 8 || Math.abs(p[i + 1] - q[i + 1]) > 8 ||
            Math.abs(p[i + 2] - q[i + 2]) > 8 || Math.abs(p[i + 3] - q[i + 3]) > 8) n++;
      }
      return n;
    };
    const isBlank = (px) => {
      for (let i = 4; i < px.length; i += 4) {
        if (px[i] !== px[0] || px[i + 1] !== px[1] || px[i + 2] !== px[2] || px[i + 3] !== px[3]) return false;
      }
      return true;
    };
    const shot = (name) => shots.push({ name, dataUrl: canvas.toDataURL('image/png') });

    // Embedded images decode asynchronously; sampling before they land reads
    // as false motion at t=0. Wait until asset decoding has gone quiet.
    {
      const ab = file.artboardByIndex(a);
      const t0 = performance.now();
      while (performance.now() - t0 < 10000) {
        ab.advance(0);
        draw(ab);
        await new Promise((r) => setTimeout(r, 50));
        if (performance.now() - lastAssetChange > 750 && performance.now() - t0 > 500) break;
      }
      ab.delete();
    }

    // Motion segments: runs of changed samples, merging gaps shorter than mergeGap.
    const segments = (trace, step) => {
      const segs = [];
      let cur = null;
      for (const s of trace) {
        if (s.change >= opts.minPixels) {
          if (cur && s.t - cur.end <= opts.mergeGap) cur.end = s.t;
          else { cur = { start: s.t - step, end: s.t }; segs.push(cur); }
        }
      }
      return segs.map((s) => ({ start: +Math.max(0, s.start).toFixed(3), end: +s.end.toFixed(3) }));
    };

    // --- Linear animations: each played end to end on a fresh artboard ---
    for (let i = 0; i < probe.animationCount(); i++) {
      const ab = file.artboardByIndex(a);
      const anim = ab.animationByIndex(i);
      const inst = new rive.LinearAnimationInstance(anim, ab);
      // Metadata lives on the LinearAnimation, not the instance (the .d.ts says
      // otherwise; measured against 2.59.0). duration is in frames.
      const name = anim.name;
      const fps = anim.fps;
      const frames = anim.duration;
      const UNSET = 4294967295;
      const seconds = frames / fps;
      const step = opts.step;
      const total = seconds + opts.tail;
      inst.advance(0); inst.apply(1); ab.advance(0);
      let prev = draw(ab);
      const firstBlank = isBlank(prev);
      shot(`${abReport.name}/anim-${name}/t000.00`);
      const trace = [];
      let nextShot = opts.shotEvery;
      for (let t = step; t <= total + 1e-9; t += step) {
        inst.advance(step); inst.apply(1); ab.advance(step);
        const px = draw(ab);
        trace.push({ t: +t.toFixed(4), change: diff(prev, px) });
        prev = px;
        if (opts.shotEvery > 0 && t + 1e-9 >= nextShot) {
          shot(`${abReport.name}/anim-${name}/t${t.toFixed(2).padStart(6, '0')}`);
          nextShot += opts.shotEvery;
        }
      }
      const segs = segments(trace, step);
      abReport.animations.push({
        name,
        frames, fps, seconds: +seconds.toFixed(3),
        workArea: anim.enableWorkArea && anim.workStart !== UNSET ? [anim.workStart, anim.workEnd] : null,
        loop: LOOP_NAMES[anim.loopValue] ?? anim.loopValue,
        speed: anim.speed,
        firstFrameBlank: firstBlank,
        motion: segs,
        motionStart: segs.length ? segs[0].start : null,
        motionEnd: segs.length ? segs[segs.length - 1].end : null,
        peakPixels: Math.max(0, ...trace.map((s) => s.change)),
        trace: opts.trace ? trace.map((s) => s.change) : undefined,
      });
      inst.delete();
      ab.delete();
    }

    // --- State machines: run unattended, log state changes and events ---
    for (let i = 0; i < probe.stateMachineCount(); i++) {
      const ab = file.artboardByIndex(a);
      const sm = ab.stateMachineByIndex(i);
      const smi = new rive.StateMachineInstance(sm, ab);
      const inputs = [];
      for (let k = 0; k < smi.inputCount(); k++) {
        const inp = smi.input(k);
        inputs.push({ name: inp.name, type: INPUT_TYPES[inp.type] ?? inp.type });
      }
      const step = opts.step;
      const states = [];
      const events = [];
      const trace = [];
      smi.advance(0); ab.advance(0);
      let prev = draw(ab);
      shot(`${abReport.name}/sm-${sm.name}/t000.00`);
      let nextShot = opts.shotEvery;
      for (let t = step; t <= opts.smSeconds + 1e-9; t += step) {
        smi.advance(step);
        ab.advance(step);
        for (let k = 0; k < smi.stateChangedCount(); k++) {
          states.push({ t: +t.toFixed(3), state: smi.stateChangedNameByIndex(k) });
        }
        for (let k = 0; k < smi.reportedEventCount(); k++) {
          const ev = smi.reportedEventAt(k);
          if (ev) events.push({ t: +(t - (ev.delay || 0)).toFixed(3), name: ev.name, properties: ev.properties || {} });
        }
        const px = draw(ab);
        trace.push({ t: +t.toFixed(4), change: diff(prev, px) });
        prev = px;
        if (opts.shotEvery > 0 && t + 1e-9 >= nextShot) {
          shot(`${abReport.name}/sm-${sm.name}/t${t.toFixed(2).padStart(6, '0')}`);
          nextShot += opts.shotEvery;
        }
      }
      const segs = segments(trace, step);
      abReport.stateMachines.push({
        name: sm.name,
        inputs,
        ranSeconds: opts.smSeconds,
        stateChanges: states,
        events,
        motion: segs,
        lastMotion: segs.length ? segs[segs.length - 1].end : null,
        trace: opts.trace ? trace.map((s) => s.change) : undefined,
      });
      smi.delete();
      ab.delete();
    }

    renderer.delete();
    canvas.remove();
    probe.delete();
  }

  // Control rule (§4): if nothing anywhere moves, suspect the harness, not the file.
  const anyMotion = report.artboards.some((ab) =>
    ab.animations.some((x) => x.motion.length) || ab.stateMachines.some((x) => x.motion.length));
  if (!anyMotion) report.warnings.push('NO MOTION ANYWHERE — suspect the harness before the file (run a known-good control).');
  for (const ab of report.artboards) {
    for (const an of ab.animations) {
      if (an.firstFrameBlank) report.warnings.push(`${ab.name}/${an.name}: first frame is blank (uniform colour).`);
    }
  }
  return { report, shots };
};
window.harnessReady = true;
