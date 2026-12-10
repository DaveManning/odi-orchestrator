# rive-verify

The verification loop from `program.md` §4 as one command. The Rive editor and the Rive
runtime do not always agree, so every export gets checked in the real runtime before
anything is built on it.

## Setup (once)

Needs Node 22+ and Microsoft Edge or Google Chrome. No browser download.

```sh
cd tools/rive-verify
npm install
```

## Run

```sh
node verify.mjs "C:/Users/dave/Downloads/monitors5.riv"
```

It loads the file in headless Edge with `@rive-app/canvas-advanced`, then:

1. **Reads structure:** artboards and sizes, every animation's frame count, fps,
   duration and loop mode, every state machine and its inputs.
2. **Plays every animation end to end** on its own fresh artboard, plus one second past
   the end, sampling every 1/30 s and diffing pixels. Reports where motion actually is.
3. **Runs every state machine unattended** for 60 s, logging each state change and each
   Rive event with its time.
4. **Writes** `out/<file>/report.json` and a PNG every second into `out/<file>/shots/`.

Example output (monitors4, 2026-12-10):

```text
Artboard "Artboard"  460 × 345
  Animations (4):
    Body           1440 frames @ 60fps = 24.000s, oneShot   motion 8.23s → 21.07s  (25 runs)
    Intro          1440 frames @ 60fps = 24.000s, oneShot   motion 0.23s → 8.27s  (14 runs)
    Glitch         1440 frames @ 60fps = 24.000s, oneShot   motion — → —  NONE
    Timeline 1     1440 frames @ 60fps = 24.000s, oneShot   motion 17.13s → 20.60s  (1 run)
  State machines (1):
    State Machine 1: 0 input(s)
      states: none
      events: none
```

## Checking the Panel 7 state machine

Once the state machine is authored (D9), check that it fires the events the live embed
listens for, in order:

```sh
node verify.mjs monitors5.riv --expect-events cueIntro,cueBody,cueGlitch
```

It prints `PASS` or `FAIL` and exits non-zero on failure. The event names are fixed by
`webflow/about-embed.html` (`CUE_EVENTS`); the state machine must use exactly these.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `--out <dir>` | `out/<file>` | Where report and snapshots go |
| `--step <sec>` | 1/30 | Sample interval |
| `--tail <sec>` | 1 | Keep sampling past each animation's end |
| `--sm-seconds <sec>` | 60 | How long to run each state machine |
| `--shot-every <sec>` | 1 | Snapshot interval; 0 for none |
| `--min-pixels <n>` | 1 | Changed pixels needed to count as motion |
| `--merge-gap <sec>` | 0.25 | Join motion runs closer than this |
| `--expect-events <a,b>` | — | Fail unless exactly these events fire, in order |
| `--trace` | off | Put per-sample changed-pixel counts in report.json |
| `--json` | off | Print the report as JSON |

## How to read it — rules from §4

- **Whole duration, always.** Every animation is played to its end and past it.
- **Control.** If nothing in the file moves at all, the tool prints a warning and exits
  non-zero: suspect the harness before the file. Run a known-good export to confirm.
- **Each animation is measured alone**, starting from design-time values. Under the state
  machine, properties an animation does not key keep whatever the previous state left
  behind, so a timeline can look different in sequence. Check the state machine's
  snapshots for the real sequence.
- **Virtual clock.** Time is stepped exactly, not played in real time, so timings are
  exact to one sample (1/30 s by default).

## Notes

- The runtime is pinned to **2.55.1** in `package.json`, the same version the live embed
  loads (`webflow/about-embed.html`). Change both together.
- Measured against 2.55.1 and 2.59.0: animation metadata (`duration` in frames, `fps`, `loopValue`)
  is on the `LinearAnimation`, not the instance, despite what the type file says. The
  WASM is requested as `canvas_advanced.wasm` but ships as `rive.wasm`.
