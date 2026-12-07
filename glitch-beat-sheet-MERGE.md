# Merge instructions — Glitch beat sheet

Three edits to `program.md`. Written 2026-11-27.

---

## EDIT 1 — §2, add after the Narrative list (before "File facts")

```markdown
**Glitch — beat sheet (decided 2026-11-27).** The source image is not an Indigo2
desktop; it is the **System Maintenance Menu**, the screen the machine shows when it
will not boot normally. The failure is already in the artwork. The true story: it
powered on, went through many boots and panics, ultimately a failed drive, and was
still being tinkered with when it got misplaced during a move.

The sequence uses the menu itself as the narrative, and inverts Intro: in 1983 one
typed command loads a game; in 1995 a far more powerful machine cannot be made to
start. Target length 8–10s.

| # | Beat | ~Time | Notes |
|---|---|---|---|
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
```

---

## EDIT 2 — §3, append to D9

```markdown
  **Amended 2026-11-27:** the terminal state is no longer Glitch's closing static. Per
  the Glitch beat sheet (§2), the piece ends on an empty frame after the screen slides
  out. Static is reassigned to the panics in beats 2 and 3. The state machine's final
  hold should match.
```

---

## EDIT 3 — §6, monitors.riv list

Replace:

```
- [ ] Get Glitch out from behind `C64_1` — key it to 0% on Glitch, or restructure with Solos.
- [ ] Build Glitch content (Indigo2 + glitch layers + static).
```

with:

```
- [ ] **Glitch, step 1: draw order.** The glitch layers sit at the bottom of the
      Hierarchy, behind everything; they need to be above `indigo2_1`. Do this before
      animating a single beat — animating what you cannot see is what cost a week on
      the Intro typing.
- [ ] **Glitch, step 2:** draw the cursor, selection highlight and diagnostics panel
      (§2 beat sheet).
- [ ] **Glitch, step 3:** block out all six beats with rough timing, export, run the
      verification loop (§4).
- [ ] **Glitch, step 4:** refine rhythm. Beats 3 and 5 carry the comedy and are pure
      timing — expect iteration.
- [ ] **Glitch, step 5:** trim to real length, 8–10s.
- [ ] **Restructure the Glitch elements under a Solo before building.** Five new objects
      on a scene graph shared by four timelines means ten-plus hand-placed opacity keys
      on Intro and Body to hide them. A Solo makes switching screens one property.
      Doing it now costs an hour; doing it after hand-keying costs the rebuild.
```
