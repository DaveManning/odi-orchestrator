# davemanning.com — Rive → Webflow Program

Living document. Purpose: ship the landing page, and in doing so produce a repeatable
process for building Rive-based interactive work and porting it to Webflow.

Last updated: 2026-12-10

---

## 1. Scope

One landing page, three animated sections:

| Section | Asset | Status |
| --- | --- | --- |
| Hero | Grease Pencil (Blender), 12s splash | In progress, separate track |
| About | Pinned 7-panel horizontal scroll, Rive finale on Panel 7 | Panels done; finale = `monitors.riv`, in progress |
| CASE | Six case-study graphics | Six sources + assets in repo; Rive rebuild not started |

Repos:

- `github.com/DaveManning/odi-orchestrator` — Webflow Cloud repo (Next.js app at `/app`).
  As of 2026-11-27 it holds only the scaffold placeholder; the Panel 7 integration code is
  not committed here yet. **Home of this document.**
- `github.com/DaveManning/Davemanning2026` — source repo for the six CASE graphics:
  original Three.js HTML in `html/`, 3D assets in `assets/`.

**Where this document lives (decided 2026-11-27):** the master copy is `program.md` in
the `odi-orchestrator` repo. It is the only copy that gets edited. The claude.ai project
holds a read-only snapshot, re-uploaded after significant changes. Davemanning2026 holds a
one-line pointer here instead of a copy.

**Keeping it current:** Dave reports changes — a decision, a finished task, a new
measurement — in a Claude Code session in this repo. Claude Code edits, commits and pushes.
Dave re-uploads the file to the claude.ai project after significant changes. If a
claude.ai session produces a revision, bring it here and merge it into the master
rather than replacing the file.

Tooling: Rive editor (beta 0.9.708), Rive CLI, Webflow MCP, GSAP + ScrollTrigger,
`@rive-app/canvas` web runtime, Blender, Figma, VS Code + Claude Code.

---

## 2. monitors.riv — the Panel 7 finale

**Narrative (three beats, one per timeline):**

1. **Intro** — "In 1983, Dave bought a second-hand Commodore 64, soon followed by an
   IBM 5170 for business and an Apple II for fun. The Digital Age, and its attendant
   Techno-Mania, had arrived." → C64 boot screen, `LOAD STAR LEAGUE BASEBALL` typed in,
   baseball bitmap loads.
2. **Body** — "Beyond technology and hardware, Dave was swept away by the deluge of
   learning and productivity tools... He plunged into this wealth of intellectual
   capital in a quest to create value and foster positive impacts." → rapid sequence of
   retro splash screens (Star League Baseball, MS Project for Windows, CompuServe,
   Visual Basic, and others).
3. **Glitch** — "Of course, he still loves the equipment, even rebuilding an old Silicon
   Graphics Indigo2...sort of." → the Indigo2 System Maintenance Menu, a sequence of failed attempts to boot,
   ending on an empty frame. See the beat sheet below.

**Glitch — beat sheet (decided 2026-11-27).** The source image is not an Indigo2
desktop; it is the **System Maintenance Menu**, the screen the machine shows when it
will not boot normally. The failure is already in the artwork. The true story: it
powered on, went through many boots and panics, ultimately a failed drive, and was
still being tinkered with when it got misplaced during a move.

The sequence uses the menu itself as the narrative, and inverts Intro: in 1983 one
typed command loads a game; in 1995 a far more powerful machine cannot be made to
start. Target length 8–10s.

| # | Beat | ~Time | Notes |
| --- | --- | --- | --- |
| 1 | Menu appears, settles | 0.5s | It powered on. So far so good. |
| 2 | Cursor clicks **Start System** | 2.0s | Click → black screen with a blinking block cursor → kernel panic (tearing, channel separation, static) → dumps back to the menu. |
| 3 | Clicks **Start System** again | 1.5s | He tried it again, because everyone does. Same failure, faster and uglier. Reuses beat 2's assets. The repetition is the characterization. |
| 4 | Clicks **Run Diagnostics** | 2.5s | The one click that works — and it works in order to report the failed drive. Needs to breathe; this is the reveal. |
| 5 | Cursor moves to **Recover System**, hovers, does not click | 1.5s | Where the self-deprecation lives. The pause is the joke; do not rush it. |
| 6 | The move | 1.0s | No static, no death. The whole screen slides out of frame, leaving the panel empty. Something lifted and carried away. |

**Assets — reallocated, not sourced:** `indigo2_1` is the menu screen. `thinSpots`,
`thinSlabs`, `static`, `fullSpirals`, `alert_4` become the panics in beats 2 and 3.
They were built as an ending; they belong four seconds earlier, where they are
motivated.

**Assets — to draw as vector in Rive:**

- **Cursor.** An X11 arrow, black fill with white outline. Vector, not bitmap: it moves
  across the screen and is the only actor in the scene.
- **Selection highlight.** A rectangle behind the clicked menu row. This is the entire
  click feedback — no modified screenshot needed.
- **Diagnostics panel** (beat 4). A small window, a few rows with pass indicators, one
  row going red.

**Constraint: invent no SGI system text.** A real diagnostics screen cannot be sourced,
and fabricated error strings would be the "Apple II ci" problem at 60 points. Keep the
panel abstract — the shape reads as "something failed a test" without claiming the
machine said words it did not. One word, `DISK`, is safe: it is what failed, not a
quoted message. Likewise in beats 2 and 3, use a black field with a blinking block
cursor rather than invented boot text.

**Optional bookend:** beat 4 could instead use **Enter Command Monitor** and a typed
`>>` command that errors out, reusing Intro's per-character reveal so Panel 7 opens and
closes on someone typing at a machine — once successfully, once not. The diagnostics
version is simpler and is the default.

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
`Body` / `Glitch` / `Timeline 1`. `State Machine 1` is not yet authored and renders a
frozen frame — do not wire it until it is. Test with the named animation `Intro`.

**Measured motion (monitors4, `tools/rive-verify`, 2026-12-10)** — each animation
played alone from design-time values, sampled every 1/30 s, any changed pixel counted:

- Intro: typing 0.23s → 4.77s, then screen swaps every ~0.5s to 6.43s; one cut at 8.23s
- Body: static 0 → 8.2s, then a splash cut every ~0.53s, 8.23s → 21.07s (25 cuts).
  Supersedes the earlier "~3s → 20s".
- Glitch: no change at all across 25s (playing behind `C64_1`)
- Timeline 1: 17.13s → 20.60s, one continuous run
- **Body, played alone, looks wrong:** the splash screens show only in a strip across the
  top, with the baseball screen below and ghosted `LOAD STAR LEAGUE` text over its
  scoreboard (snapshot at 9s and 14s). This is the shared-scene-graph gotcha (§5):
  Body does not key what Intro leaves on screen. Under the state machine it may look
  different, so recheck once the state machine exists.

---

## 3. Decisions

The full log, D1–D11. D1–D6 are carried over verbatim in substance from the original
decision log; D7–D11 were decided in the November sessions.

- **D1** (2026-07-28, executed 2026-09-11) Panel size 640 × 480 (4:3) → **720 × 480 (3:2)**.
  4:3 was too cramped for the editorial copy, Panel 6 worst. Height stayed at 480 and the
  panels only widened, so every element's y-position stayed valid. CSS is ratio-only:
  `.hs-panel { flex: 0 0 62vw; aspect-ratio: 3/2; max-height: 82vh }`. The GSAP script is
  ratio-agnostic (all vw/vh) — no script change was needed.
- **D2** (2026-07-28) — **superseded by D7 and D8.** Panel 7 was to be a Rive finale
  *scrubbed by scroll*: extra pinned dwell distance after Panel 7 centers driving a Rive
  timeline via a state-machine number input `progress` (0–100), with the three caption
  blocks revealing at scroll cues [0.15, 0.45, 0.75] off the same scroll value so they
  stayed in sync. Retained from D2: the three captions are the `.hs-cue` blocks, and the
  pinned horizontal scroll itself still runs on GSAP/ScrollTrigger.
- **D3** (2026-09-11) Rebuild the six CASE graphics in Rive, not Three.js. The concepts
  were strong but the Three.js version **failed on load** — a couple would render, never
  all six at once. WebGL/GPU weight, not a design problem. Not up for relitigation.
- **D4** (2026-09-11) UX and the message drive the sale. "I love the 3D interactive, but
  it's nice-to-have — it's not going to drive the sale. UX is the key." Favor the lean
  Rive baseline that nails the message; free 3D rotation is an optional flourish.
  **Per-graphic method:** classify (a) what is genuinely 3D — the real cost, (b) what is
  dressing Rive does better and lighter (glow, scan lines, pulsing nodes, connector lines,
  rings, HUD/number readouts), (c) the lean Rive baseline, (d) an optional Blender-baked
  turntable push only if warranted. One shared visual grammar so the six read as a system.
- **D5** (2026-09-11) Graphic #1 "Digital Twin" (truck axle). Story: "we build live digital
  twins with real-time telemetry + OEE tracking" — the axle is the subject, the
  instrumentation carries the message.
  **Baseline:** one strong rendered 3/4 hero still of the axle, plus all telemetry rebuilt
  in Rive — scan-line sweep, 9 staggered pulsing data nodes, digital-thread connector
  lines, rotating rings, glow, HUD panels with count-up OEE numbers (94.2% / availability
  / performance / quality).
  **Dropped:** live mouse-rotation of the mesh. **Shelved:** Blender-baked turntable.
  **Interaction default:** telemetry animates in on scroll-into-view, then idles with a
  subtle live pulse, reading as "monitoring."
- **D6** (2026-09-12/13) Build pipeline is RML + Rive CLI — `.riv` authored as text,
  compiled, and self-verified via headless screenshots. Pilot on Graphic #1; if an effect
  hits an RML wall, drop that one piece to lean SVG/Canvas and continue.
- **D7** monitors.riv **autoplays**; it is not scroll-scrubbed. Supersedes D2's `progress`
  0–100 scrub for Panel 7.
- **D8** Because of D7, the three caption blocks are driven by **Rive events** fired from
  the state machine, not by scroll cues. The animation becomes the clock; the captions
  follow it. Otherwise fast and slow scrollers desync. ScrollTrigger still pins the
  section and drives the horizontal panel scroll — only caption timing moved.
- **D9 (revised 2026-11-27)** The three narrative beats map 1:1 onto Intro / Body / Glitch
  and onto the three `.hs-cue` caption blocks. **The sequence is linear: Intro → Body →
  Glitch, each transitioning on completion, holding on Glitch's closing static** until the
  observer tears the instance down. Glitch is *not* a triggered interrupt — that phrasing
  was an error in the first draft of this document, inferred from the timeline's name
  rather than from the narrative, where it is simply the closing beat ("Of course, he
  still loves the equipment, even rebuilding an old Silicon Graphics Indigo2...sort of.").
  Consequence: the state machine needs **no inputs at all** — three states, two
  on-completion transitions, three events.
  **Amended 2026-11-27:** the terminal state is no longer Glitch's closing static. Per
  the Glitch beat sheet (§2), the piece ends on an empty frame after the screen slides
  out. Static is reassigned to the panics in beats 2 and 3. The state machine's final
  hold should match.
- **D10** Cost/benefit governs polish. The typing's residual leading-edge fade was
  accepted rather than rebuilt. A known imperfection with a documented alternative beats
  an open loop — record the trade, move on. This is D4 applied to execution, not just
  to scope.
- **D11** Panel 7 lifecycle: an `IntersectionObserver` scoped to the `.hs-viewport`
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
- **Clip-rectangle reveal — the alternative to the text modifier.** If a modifier's
  falloff can't be flattened enough, reveal text geometrically instead. Disable the
  modifier group so the run renders at full opacity, add a rectangle in the text's
  **Clip** section, and key its width with hold keyframes — 0, then one cell, two cells,
  on to the full run. Cell width is the text box width divided by the character count,
  and the font must be monospace for the cut to land on character boundaries. Because
  clipping is geometric, each character is either fully drawn or fully cut: no strength,
  no falloff, no partial state, and nothing the editor and runtime can disagree about.
  Costs the same number of keyframes as the modifier approach and the same rhythm pass.

---

## 6. Open items

### monitors.riv

- [x] **Leading-edge fade — accepted, 2026-11-18.** The last ~6–8 characters still ramp
      toward background at runtime, more than they do in the editor. Shipped as-is: six
      seconds inside a scrolling sales section does not justify rebuilding the reveal.
      The documented alternative is the clip-rectangle reveal, written up in §5.
- [ ] Trim Intro, Body, Glitch to real content length. All three are 24s containers;
      under a state machine the dead air becomes visible stalls between states.
- [ ] **Glitch, step 1: restructure under a Solo.** Create a Solo holding the screen
      states — menu (`indigo2_1`), black field, panic (`thinSpots`, `thinSlabs`,
      `static`, `fullSpirals`, `alert_4`), diagnostics panel. This sets draw order
      within the group and removes the ten-plus hand-placed opacity keys five loose
      objects would need on Intro and Body. Place the Solo above the Intro and Body
      imagery — the Solo orders its own children, not its position among everything else.
- [ ] **Glitch, step 2: re-verify Intro and Body after the restructure.** Moving
      `indigo2_1` and the glitch layers changes one shared scene graph. Export and play
      all four timelines before building on top — unverified hierarchy surgery is how
      Glitch ended up behind `C64_1`.
- [ ] **Glitch, step 3:** draw the cursor and selection highlight *above* the Solo, and
      the diagnostics panel *inside* it as one more state (§2 beat sheet).
- [ ] **Glitch, step 4:** block out all six beats with rough timing, export, run the
      verification loop (§4).
- [ ] **Glitch, step 5:** refine rhythm. Beats 3 and 5 carry the comedy and are pure
      timing — expect iteration.
- [ ] **Glitch, step 6:** trim to real length, 8–10s.
- [ ] **Keep `Timeline 1` until Glitch is built.** Measured in monitors4: Glitch renders
      zero change across 26s; Timeline 1 has motion at 17–20s. Timeline 1 is the original
      monolith the three were duplicated from and the only place that content survives.
      Delete after Glitch is built, not before. Costs no meaningful bytes — the whole
      scene graph is ~18 KB of a 2.4 MB file.
- [ ] Author the state machine per D9: three states, two on-completion transitions,
      three caption events, no inputs. The events must be named exactly **`cueIntro`,
      `cueBody`, `cueGlitch`** — the live embed listens for those names. Check with
      `node verify.mjs <file> --expect-events cueIntro,cueBody,cueGlitch`.
- [ ] Resolve the `ViewModel1` "text" binding — clear it or use it deliberately.
- [ ] Reduce 2.4 MB. Downsample the bitmaps; consider out-of-band assets if the screens
      need to be swappable at runtime.
- [ ] **The C64 screen does not fill the artboard.** It sits a few pixels short on the
      left, right and bottom, so the screens behind it show along those edges (harness
      snapshot, Intro at 1s; visible on the site). Scale `C64_1` to cover 460 × 345, or
      hide the other screens on Intro — the Solo restructure would do the latter.

### Panel 7 integration

- [x] `monitors4.riv` published to Webflow CDN, 2026-11-26, byte-identical to local:
      `https://cdn.prod.website-files.com/665dc6d404f483159d229613/6b08ca4f0bef7669cb49a3c8_monitors4.riv`
- [x] **Live site checked, 2026-12-10** (published HTML of `/`). The pinned GSAP scroll
      **is live**: GSAP 3.15.0 + ScrollTrigger load via Webflow's built-in GSAP
      integration (not custom code, which is why the 12-08 custom-code read missed it),
      and the panel script sits in an Embed element in ABOUT — `.hs-viewport`,
      `.hs-track`, `.hs-panel`, `.hs-cue`, `.hs-rive`, `ScrollTrigger.create`. The
      `overflow-x: auto` drag scroller in the page footer was older code (removed 12-10).
- [x] **Three.js r128 loader removed** from Site settings → Custom code → Head, and the
      site published with the 27 Nov Designer edits, 2026-12-10. Verified on the live
      site: no `three.min.js` on `/` or `/squeeze`; the panel scroll is still present.
- [x] **Panel 7 integration source in the repo, 2026-12-10:** `webflow/about-embed.html`
      is a snapshot of the live ABOUT Embed. Webflow holds the running copy (the Next.js
      app serves `/app`, not `/`). To change it: edit the file, paste into the Embed,
      publish, re-snapshot.
- [x] Captions wired to Rive events — already live. The embed listens for `cueIntro` /
      `cueBody` / `cueGlitch` and reveals the matching `.hs-cue`; scroll cues are gone.
- [x] Placeholder GIF replaced — the mount now holds a `C64_1.png` poster, swapped for
      the Rive canvas on load.
- [x] **Updated embed live, 2026-12-10.** Pasted and published; verified on the live
      site in headless Edge (enter → canvas + Intro caption; exit → teardown, poster back;
      re-enter → fresh instance). `webflow/about-embed.html` fixed four things:
      - **Captions were invisible** — they appeared only on Rive events, and monitors4
        has none. Now, with no state machine set, the Intro caption shows when Panel 7
        starts playing.
      - **"Apple II ci"** in the live caption → "Apple II".
      - **D11 lifecycle:** exit now tears the instance down and restores the poster;
        re-entry creates a fresh instance, so the sequence restarts. Was pause/play.
      - **Runtime pinned** to `@rive-app/canvas@2.55.1` (was the floating `@2`). The
        harness uses the same version.
      Also: showing one caption now hides the others, since all three share one spot.
- [x] **Drag-scroller scripts removed, 2026-12-10.** There were two copies, one in Site
      settings → Custom code → Footer code and one in Home Page settings → Custom code →
      Before `</body>` tag; the second threw `Identifier 'aboutSection' has already been
      declared` on every load. Both deleted and published. Verified live: no drag script,
      no page errors, marquee still animating, Panel 7 behaviour unchanged.
- [ ] Leftover CSS in Home Page settings → Before `</body>` tag: the `.case_card`
      "reveal 3D" styles and the `section[class*="ABOUT"] { overflow-x: auto; cursor:
      grab }` rules (no drag script remains to use the grab cursor). Keep the marquee
      `@keyframes` there — it's now the only copy.
- [x] **Trade Gothic purged, 2026-12-11.** Replaced everywhere by `Archivoexpanded 125`
      (WOFF2 custom font: 400 default, 600, 700), which also settles the old decode error.
      All styles, the `body` tag and the font variable were switched, then the Trade Gothic
      files deleted. Verified live on `/` and `/squeeze`: no Trade Gothic in HTML or CSS.
      Note: both pages carry the class `Body 3`, which overrides the `body` tag; set the
      page default there.
- [x] **Red Hat Display loads from Site settings → Custom code → Head, 2026-12-11.** The
      ABOUT embed needs 600, 800 and 900 italic; Webflow's font picker stops at 700, so a
      Google Fonts `<link>` supplies them. Don't remove it: without it the ABOUT headlines
      fall back to a system font, wrap and overlap. It replaced a script fragment, left
      behind without its `<script>` tag, that printed as text at the top of both pages.
- [x] **Layout fixes live, 2026-12-11:** `/squeeze` pricing stacks at 991px and below
      (classes `pricing stack`, `pricing plan 2`, `pricing plan 3`) and the stapler section
      at 767px; Home header and case-study lists fit phones; `page wrapper` is 100% wide at
      1920px+ (Home was 9,293px). Checked in headless Edge from 320 to 1920px.
- [ ] Layout leftovers: the Home hero image runs off phones and small tablets (fixed 140px
      left margin); at 1920px+ `/squeeze` has Open Sans on `Bold Text 5` and dark grey
      pricing intro text on blue; `/squeeze` testimonials overflow slightly at 320px.
- [ ] `/squeeze` pricing descriptions are still "Lorem ipsum" on the live site.
- [ ] Rive Events are deprecated in favour of data binding (runtime console warning,
      "will be removed in a future major version"). Fine on pinned 2.x; revisit D8
      before any move to a 3.x runtime.

### Six CASE graphics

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

### Tooling

- [x] Rive CLI installed and smoke-tested on the Windows build machine, 2026-11-16
      (PowerShell installer + `rive doctor`).
- [x] `rivet` confirmed, 2026-11-27: a design-variant tool (`rivet_design_context`,
      `rivet_variants`, `rivet_status`), not a Rive server. It does not read or write `.riv`.
- [x] **§4 verification harness committed, 2026-12-10:** `tools/rive-verify`. One
      command per export; see its README. Calibrated against monitors4: frame counts
      match, Intro typing starts at 0.23s (doc: 0.25s), Glitch shows no motion,
      Timeline 1 moves at 17–20s — all as previously measured.
- [ ] Decide whether a Rive MCP exists and is needed; until then, Rive work goes through
      the editor, Rive CLI, and the npm runtime harness (§4).

### Document hygiene

- [x] Master copy decided, 2026-11-27: `odi-orchestrator/program.md` (see §1).
- [x] Davemanning2026 copy replaced with a pointer to this file, 2026-11-27.
