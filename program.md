# davemanning.com — Rive → Webflow Program

Living document. Purpose: ship the landing page, and in doing so produce a repeatable
process for building Rive-based interactive work and porting it to Webflow.

Last updated: 2026-11-27

---

## 1. Scope

One landing page, three animated sections:

| Section | Asset | Status |
|---|---|---|
| Hero | Grease Pencil (Blender), 12s splash | In progress, separate track |
| About | Pinned 7-panel horizontal scroll, Rive finale on Panel 7 | Panels done; finale = `monitors.riv`, in progress |
| CASE | Six case-study graphics | Not started (one handbag file in repo) |

Repos:
- `github.com/DaveManning/odi-orchestrator` — Webflow Cloud repo (Next.js app mounted at
  `/app`). As of 2026-11-27 it holds only the scaffold placeholder (`pages/index.js`); the
  Panel 7 integration code is not committed here yet.
- `github.com/DaveManning/Davemanning2026` — source repo for the six CASE graphics:
  original Three.js HTML in `html/`, 3D assets in `assets/`.

**This document is canonical in the claude.ai project.** Copies live in both repos so
Claude Code can read it. They drift — the Davemanning2026 copy was already one revision
behind within the hour. Pick one repo copy as the canonical mirror, stub the other, and
refresh it deliberately rather than editing in place (open item, §6).

Tooling: Rive editor (beta 0.9.708), Rive CLI, Webflow MCP, GSAP + ScrollTrigger,
`@rive-app/canvas` web runtime, Blender, Figma, VS Code + Claude Code.

---

## 2. monitors.riv — the Panel 7 finale

**Narrative (three beats, one per timeline):**

1. **Intro** — "In 1983, Dave bought a second-hand Commodore 64, soon followed by an
   IBM 5170 for business and an Apple II ci for fun. *[Verify before publishing: no product
   was named "Apple II ci" — Apple IIc (1984) or Macintosh IIci (1989)?]* The Digital Age, and its attendant
   Techno-Mania, had arrived." → C64 boot screen, `LOAD STAR LEAGUE BASEBALL` typed in,
   baseball bitmap loads.
2. **Body** — "Beyond technology and hardware, Dave was swept away by the deluge of
   learning and productivity tools... He plunged into this wealth of intellectual
   capital in a quest to create value and foster positive impacts." → rapid sequence of
   retro splash screens (Star League Baseball, MS Project for Windows, CompuServe,
   Visual Basic, and others).
3. **Glitch** — "Of course, he still loves the equipment, even rebuilding an old Silicon
   Graphics Indigo2...sort of." → Indigo2 bitmap with glitch graphics, ending in static.

**File facts (measured from export, not assumed):**

- Artboard 460 × 345.
- Four animations — Body, Intro, Glitch, Timeline 1 — each exactly 1440 frames @ 60fps
  = 24.000s, loop mode one-shot. All four are the same length because Intro/Body/Glitch
  were duplicated from Timeline 1.
- `State Machine 1` exists with **zero inputs**.
- File is 2.41 MB. The scene graph is ~18 KB; the rest is embedded bitmaps.
- A `ViewModel1` exists with a string property defaulting to `"text"`. The text run's
  Bind row points at it. Left unbound it renders the literal word "text".

**Embed values (monitors4):** artboard `Artboard` (460 × 345), animations `Intro` /
`Body` / `Glitch` / `Timeline 1`. `State Machine 1` has zero inputs and renders a frozen
frame — do not wire it until it is authored. Test with the named animation `Intro`.

**Measured motion (monitors3/4):**

- Intro: typing 0.25s → 4.75s, screen swap at 5.0s, second swap at 6.75s
- Body: ~3s → 20s
- Glitch: no visible change (playing behind `C64_1`)
- Timeline 1: ~15s → 23s

---

## 3. Decisions

Carried forward from the earlier decision log (D1–D6), plus new. D1 and D5 are not
reproduced here — *[add one-line summaries or link to the earlier log]*.

- **D2** Panel 7 scroll-scrubbed via a `progress` input 0–100, captions on scroll cues at
  0.15 / 0.45 / 0.75. **Superseded by D7/D8.**
- **D3** Rebuild the six CASE graphics in Rive, not Three.js. The Three.js version failed
  on load — six WebGL scenes at once. Not up for relitigation.
- **D4** UX and message drive the sale. Favor the lean Rive baseline; free 3D rotation is
  a flourish, not a requirement.
- **D6** Build pipeline is RML + Rive CLI — `.riv` authored as text, compiled, and
  self-verified via headless screenshots.
- **D7 (new)** monitors.riv **autoplays**; it is not scroll-scrubbed. This supersedes D2's
  `progress` 0–100 scrub for Panel 7.
- **D8 (new)** Because of D7, the three caption blocks must be driven by **Rive events**
  fired from the state machine, not by scroll cues at 0.15 / 0.45 / 0.75. The animation
  becomes the clock; the captions follow it. Otherwise fast and slow scrollers desync.
- **D9 (new)** The three narrative beats map 1:1 onto Intro / Body / Glitch and onto the
  three `.hs-cue` caption blocks. State machine shape: Intro → Body on completion, with
  Glitch as a triggered interrupt. *Open: nothing yet defines what triggers Glitch. If no
  trigger is planned, it should be Body → Glitch on completion, matching the narrative.*
- **D10 (new)** Cost/benefit governs polish. The typing's residual leading-edge fade was
  accepted rather than rebuilt. A known imperfection with a documented alternative beats
  an open loop — record the trade, move on. This is D4 applied to execution, not just
  to scope.
- **D11 (new)** Panel 7 lifecycle: an `IntersectionObserver` scoped to the `.hs-viewport`
  clip region watches the Panel 7 mount. On entry it lazily loads `@rive-app/canvas`,
  instantiates and plays; on exit it tears down and resets the three captions to hidden.
  Re-entry starts the sequence from scratch — captions and animation reset together.
  Implementation note (measured, `@rive-app/canvas` 2.34.2 in headless Chromium):
  `pause()` freezes in place and `play()` resumes from that point, but `stop()` did not
  rewind and `play()` afterwards did not revive the instance; `reset({animations, autoplay})`
  produced no visible rewind either. Restart is therefore **teardown and re-instantiate**,
  not a reset call. That also frees the canvas while offscreen, which suits the load budget.

---

## 4. The verification loop

This is the part worth keeping. The Rive editor and the Rive runtime **do not agree**,
and in this project that gap caused more lost time than any other single thing.

The loop:

1. Export `.riv` from the editor.
2. Load it headlessly in `@rive-app/canvas` (plus `canvas-advanced` for structure) and
   drive it with Playwright.
3. Read structure: artboard size, animation names, exact frame counts and durations,
   state machine names and input counts.
4. Play each animation **end to end** and diff frames to find where motion actually is.
5. Where precision matters, measure pixels directly rather than eyeballing screenshots.

Rules learned the hard way:

- **Sample the whole duration.** Sampling the first few seconds of a 24-second timeline
  produced a confident, wrong "nothing animates."
- **Always run a control.** Measure a timeline known to animate. If the control shows no
  motion, the harness is broken, not the file.
- **Measure the whole subject.** Measuring the first 14 of 25 characters produced a
  confident, wrong "the gradient is fixed."
- Container network is allowlisted — npm and GitHub work, `releases.rive.app` does not,
  so the Rive CLI can't be installed container-side. Runtime verification happens via the
  npm packages; CLI work happens on the Windows machine.

---

## 5. Gotchas (Rive)

- **The Hierarchy is draw order, not narrative order.** Top of the list draws in front.
  Reordering it to read Intro → Body → Glitch put Intro's artwork on top of everything
  later in the story, which is why Glitch rendered entirely behind `C64_1`.
- **One scene graph, shared by every timeline.** Timelines hold keyframes, not objects.
  Anything not keyed sits at its design-time value, so every timeline must explicitly
  hide what it doesn't use. At scale, use a **Solo** container instead of hand-keying
  each object's opacity — the state machine blends animations on transition, and
  properties keyed in one but not the other stick or pop.
- **Design mode edits base values; Animate mode creates keyframes.** A value that should
  never animate must be set in Design mode, or it will auto-key and then revert when the
  key is deleted. A single lone keyframe is a workable alternative — it holds for the
  whole timeline.
- **Two vocabularies for the same property.** The Inspector shows Range as two unlabeled
  boxes (Start / End); the timeline calls them Range From / Range To. Same for Falloff.
- **Text modifier polarity is not obvious.** In this file, characters outside the range
  are invisible and characters inside take the modifier's opacity — the modifier
  *reveals* rather than hides. Verify polarity empirically before building keys.
- **The falloff curve lives behind an unlabeled icon** next to Range, in the "Text
  Modifier Range" panel. It defaults to a linear ramp, which scales strength across the
  range — so every character keeps brightening as the range grows. The From/To boxes are
  only the endpoints of that curve; setting both to 1 does not flatten it. Falloff
  Interpolation must be switched to the Bézier option and the left handle dragged to the
  top-left corner.
- **Hold interpolation has no adjustable shape.** For per-character typing, one hold key
  per character on Range To. 25 characters ≈ 10 minutes, and individual keys are what let
  you give the typing a human rhythm.

---

## 6. Open items

**monitors.riv**
- [x] **Leading-edge fade — accepted, 2026-11-18.** The last ~6–8 characters still ramp
      toward background at runtime, more than they do in the editor. Shipped as-is: six
      seconds inside a scrolling sales section does not justify rebuilding the reveal.
      The documented alternative is a clip-rectangle reveal in place of the text
      modifier; it is not yet written up in detail — add it to §5 if it's ever revisited.
- [ ] Trim Intro, Body, Glitch to real content length. All three are 24s containers;
      under a state machine the dead air becomes visible stalls between states.
- [ ] Get Glitch out from behind `C64_1` — key it to 0% on Glitch, or restructure with Solos.
- [ ] Build Glitch content (Indigo2 + glitch layers + static).
- [ ] Add state machine inputs and the three caption events.
- [ ] Resolve the `ViewModel1` "text" binding — clear it or use it deliberately.
- [ ] Reduce 2.4 MB. Downsample the bitmaps; consider out-of-band assets if the screens
      need to be swappable at runtime.

**Panel 7 integration**
- [x] `monitors4.riv` published to Webflow CDN, 2026-11-26, byte-identical to local:
      `https://cdn.prod.website-files.com/665dc6d404f483159d229613/6b08ca4f0bef7669cb49a3c8_monitors4.riv`
- [ ] Commit the Panel 7 integration code to this repo (embed values are in §2).
- [ ] Rewire the three `.hs-cue` captions from scroll cues to Rive events.
- [ ] Replace the placeholder GIF.
- [ ] Implement the D11 lifecycle: lazy-instantiate on entry, tear down on exit,
      re-instantiate on re-entry.
- [ ] **Keep `Timeline 1` until Glitch is built.** Measured in monitors4: Glitch renders
      zero change across 26s; Timeline 1 has motion at 17–20s. Timeline 1 is the original
      monolith the three were duplicated from and the only place that content survives.
      Delete after Glitch is built, not before. Costs no meaningful bytes — the whole
      scene graph is ~18 KB of a 2.4 MB file.

**Six CASE graphics**
- [x] Set confirmed in repo, 2026-11-26 — `html/` holds exactly six files:
      truck-axle-digital-twin, aerospace-gear-am, design-system-viewer,
      handbag-version-a-absurdist, phone-dashboard, libs-analyzer.
- [x] `handbag-version-b-quiet-luxury` removed from the active path.
- [ ] No `.riv` or RML in the repo yet — the Rive work on the six has not started.
- [ ] Axle assets are in place (`atlasTruck-Truck005.gltf` + `.bin`, baseColor, metallicRoughness,
      normal) so the Digital Twin hero still is a Blender render away. Still missing: the real
      OEE figures, HUD labels, and the case-study name/client.
- [ ] Four-part read per graphic: what is genuinely 3D / what Rive does better / the lean
      baseline / optional push.
- [ ] Pilot #1 (Digital Twin) in RML with acceptance gates: compiles with `--verify`,
      screenshots read at desktop and phone widths, size under budget.
- [ ] Extract the shared token + timing layer after the pilot, before #2.
- [ ] Final gate: all six on one page, mid-tier phone, throttled network — the exact test
      that killed the Three.js version.

**Tooling**
- [x] `rivet` confirmed, 2026-11-27: a design-variant tool (`rivet_design_context`,
      `rivet_variants`, `rivet_status`), not a Rive server. It does not read or write `.riv`.
- [ ] Decide whether a Rive MCP exists and is needed; until then, Rive work goes through
      the editor, Rive CLI, and the npm runtime harness (§4).

**Document hygiene**
- [ ] Pick the canonical repo mirror of this file (odi-orchestrator or Davemanning2026)
      and stub the other with a pointer.
