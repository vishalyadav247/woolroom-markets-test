# Project progress log

Running worklog for the Woolroom theme. **Newest entry on top.** Each session,
add an entry as the *last* step. Keep it short — the git history is the full
record of *what changed*; this log is for *where we are and why*.

Entry template:
```
## YYYY-MM-DD — <short title>   [status: done | in progress | blocked]
- Done:      what was completed this session
- Next:      the immediate next step to resume on
- Decisions: choices made (and rejected alternatives) worth remembering
- Open Qs:   anything waiting on the user / unresolved
- Commits:   <hash(es)> if committed
```

---

## 2026-07-14 — Theme Blocks Section: background system + sizing   [status: done]
- Done (follow-ups 2):
  - **Overlay bug fix**: the empty overlay `<div>` was being hidden by base.css `div:empty
    { display:none }` (specificity 0,1,1 > the plain class 0,1,0) — the *same* reset that bit the
    divider spacer. Fixed with the compound `.tb-grid-section__overlay:empty` selector (0,2,0) +
    explicit `display:block`.
  - **Separate mobile/desktop background image**: added `background_image_mobile` (optional). Both
    render as absolute cover layers; `--desktop` / `--mobile` classes + a `__bg--has-mobile`
    container flag swap them at 749px. Empty mobile image → desktop shows everywhere (no regression).
- Done (follow-ups):
  - **Aspect-ratio height mode**: `height_type` now Auto / Aspect ratio / Fixed. Aspect adds
    desktop + mobile ratio selects (incl. "Adapt to media" → reads the image's / Shopify video's
    own `aspect_ratio`; external URL falls back to 16/9). CSS var `--tb-section-aspect(-mobile)`.
  - **Background focal point**: `background_position` select (auto + 9 keywords) → `object-position`
    on the bg image/video (`--tb-bg-position`). "Auto" uses `image.presentation.focal_point`.
    Not applied to YouTube/Vimeo (iframe can't crop by object-position).
  - **Video thumbnail**: `background_video_poster` image_picker. Shopify video uses it as `poster`
    (falls back to the video's preview frame); URL embeds render it as an `<img>` layer *behind*
    the iframe so it shows while the embed loads, then the opaque iframe covers it.
  - Confirmed background video has no controls/play icon and is autoplay+muted+loop on all 3 paths.
- Done:
  - Extended the section (`sections/theme-blocks-section.liquid`) with a full background system,
    all additive (existing setting IDs kept, so saved settings_data survives):
    - **Background type** select — Color / Image / Video. Video source sub-select: Shopify-hosted
      (`video` picker) or YouTube/Vimeo (`video_url`). Shopify video renders a muted/loop/autoplay
      `<video>`; URL renders an autoplay/muted/loop background `<iframe>` (YT `playlist=id` loop,
      Vimeo `background=1`).
    - **Overlay** — `show_overlay` + color + opacity (0–100% → decimal). Absolute layer at z-index 1
      between media (0) and content (2).
    - **Section height** — Auto / Fixed with separate desktop/mobile min-heights (CSS vars, default
      `auto`).
    - **Content alignment** — horizontal (→ `margin-inline` on the constrained inner) + vertical
      (→ `justify-content` on the now-flex section).
  - CSS (`assets/section-theme-blocks.css`): section is `position:relative; overflow:hidden;`
    flex column; added `__bg` / `__bg-img` / `__bg-video` (object-fit cover), `__bg-iframe`
    (viewport cover-hack), `__overlay`, and `__inner` z-index:2.
- Decisions:
  - Background lives on `.tb-grid-section` (page-width when not full-width), matching the prior
    bg-color behaviour — so with "Full width" off the background spans the content column, not the
    viewport. Turn on Full width for edge-to-edge hero backgrounds.
  - Horizontal alignment is meaningful only with "Limit content width" on; vertical only with a
    fixed height. Noted in the "Content alignment" header info.
  - iframe background uses the viewport-based cover hack (100vw/56.25vw + min 177.78vh) — tuned for
    full-width sections; may over-crop in a narrow constrained column.
- Verify:  `shopify theme check` → 0 offenses on both edited files.
- Next:    Visual QA in `shopify theme dev` (375/768/1280) once store handle/theme ID are available —
           esp. autoplay behaviour + iframe cover fit at each background type.
- Open Qs: Should overlay/alignment also apply edge-to-edge when the section isn't full width? (would
           need a full-bleed background wrapper — deferred, current behaviour matches legacy bg-color.)

## 2026-06-18 — Theme Blocks Section: row behaviour + scroll/countdown tweaks   [status: done]
- Done:
  - **Tag/Pill + Icon row behaviour**: replaced the fit/full *width* option with a *row*
    option — the pill/icon is always fit-content; a wrapper controls the row. `share` =
    `flex:0 0 auto` (tags sit side by side and wrap); `own` = `flex:0 0 100%` wrapper (tag keeps
    its natural width but takes the whole row, so the next tag starts a new line). Wrapper aligns
    its child via the inherited `--tb-item-align`.
  - **Scroll To Section**: now a trigger only — Button (primary/secondary/outline) or Text link
    with label + `#target` + alignment. Removed the anchor-id/offset target half and the
    `.tb-scroll-to__anchor` CSS.
  - **Countdown**: added an Alignment setting (left/center/right) → `justify-content` on the units
    row and `text-align` on the message (CSS vars `--tb-cd-justify` / `--tb-cd-text-align`).
- Verify: `shopify theme check` — 0 offenses on all new files; report byte-identical (no new
  offenses). Visual QA in `theme dev` still pending.
- Decisions:
  - Row behaviour via a fit-content pill inside a flex-basis wrapper (can't force a flex item to
    break to its own line while staying content-width without the wrapper).
  - Scroll To is purely a jump *trigger* now; targets are section/anchor ids the merchant manages
    elsewhere (no in-grid anchor block).

---

## 2026-06-18 — Theme Blocks Section: block refinements   [status: done]
- Done (per-block improvements):
  - **Rich Text**: all descendant tags (h1–h6/p/li/a…) now inherit the block's chosen colour —
    CSS uses compound `.tb-rich-text.rte hN` to outrank the theme's `.rte h2 {…}`.
  - **Image**: added a Focal point dropdown (auto + 9 keyword positions) → `object-position`.
  - **Divider**: invisible spacer now keeps its height — `.tb-divider.tb-divider--spacer:empty`
    overrides base.css `div:empty { display:none }` (base.css:621-633).
  - **Product Card**: optional Add-to-cart switcher (+ label) via the theme `<product-form>`
    element (loads product-form.js; AJAX cart drawer where present, native submit fallback).
  - **Countdown**: unit number/label font sizes, gap between units; message font size + margin
    top/bottom (wired as CSS vars; ua_tb-countdown.css consumes them).
  - **Tag/Pill**: font size; Primary (filled) vs Outline (border = text colour); fit/full width;
    static (inline) or absolute (4 corners + offset) relative to the Grid Item.
  - **Icon**: fit/full width so multiple icons share a row.
  - **Multiple tags/icons in one row**: Grid Item inner refactored to `flex-wrap` row flow —
    block-level blocks take a full row (`flex:0 0 100%`), fit-content tags/icons flow inline & wrap.
  - **Scroll To Section**: still an anchor target, now also an optional Button (primary/secondary/
    outline) or text link with label + `#target`; smooth scroll via `html{scroll-behavior}`. Anchor
    marker is a `<span>` (avoids div:empty hide) positioned absolute so it adds no gap.
  - **Video**: fixed Shopify-hosted thumbnail — render `<video>` manually with a real `poster`
    (cover image, else `video.preview_image`) instead of relying on `video_tag`.
  - **Timed Visibility**: added a Timezone select (same options as Countdown); datetimes get the
    offset appended before server-side comparison ("Store timezone" = shop default).
- Verify: `shopify theme check` — 0 offenses on all new files; report byte-identical to prior run
  (no new offenses introduced). Visual QA in `theme dev` still pending (needs store/theme id).
- Decisions:
  - Grid Item inner is now `flex-wrap` row flow (not a single column) so fit-content tags/icons
    can sit side by side; everything else is forced to 100% width to keep its own line.
  - ATC button intentionally adds the first available variant (quick-add); full variant UI is out
    of scope for a grid card.

---

## 2026-06-18 — Theme Blocks Section section + theme blocks   [status: done]
- Done:
  - Implemented `.claude/specs/theme-blocks-section.md` as **modern OS 2.0 theme blocks** — purely
    additive, no existing section/template/config/locale touched.
  - New host section `sections/theme-blocks-section.liquid` (`{% content_for 'blocks' %}`,
    `"blocks":[{"type":"@theme"}]`, preset under "Custom").
  - Created the `blocks/` directory (greenfield) with 14 blocks: `grid`, `grid-item`, `text`,
    `rich-text`, `image`, `button`, `divider`, `product-card`, `countdown`, `tag-pill`,
    `scroll-to`, `timed-visibility`, `icon`, `video`. `grid`/`grid-item`/`timed-visibility`
    accept `@theme` children and nest via `content_for`.
  - New assets: `section-theme-blocks-section.css`, `ua_tb-countdown.js`, `ua_tb-countdown.css`.
  - Reused existing components: `card-product` snippet, `icon-*` snippets, `<deferred-media>`
    (global.js) for video, `.button*` classes (base.css), `image_tag` responsive srcset.
  - `shopify theme check` clean on all new files (report lists only offending files; none of
    ours appear). CLI OOMs on its default text formatter — use
    `NODE_OPTIONS=--max-old-space-size=8192 shopify theme check --output json`.
- Next: Visual QA in `shopify theme dev` — drop the section on a page, exercise all 14 blocks,
  verify 375/768/1280px + no horizontal scroll, and countdown/timed-visibility editor behavior.
  Needs store handle + theme ID (still deferred).
- Decisions:
  - Built a self-contained `<ua-countdown>` element instead of reusing the stock
    `<countdown-timer>` — the latter dereferences `.announcement-bar`/`.pdp__info--banner`
    ancestors (ua_countdown-timer.js:75) and would throw inside a grid.
  - Timed-visibility gates **server-side in Liquid** (shop timezone) + always renders in
    `request.design_mode`; no JS needed (avoids FOUC).
  - Grid spans use CSS `grid-column: span min(--span, --cols)` so an oversized span can't create
    implicit columns / horizontal scroll. `--tb-grid-cols*` inherit from `.tb-grid` to items.
  - Schema labels are plain English strings (matches `ua_` sections; no edits to 52 locales).
  - **Enforced hierarchy via block targeting** (not free `@theme`): Section → `grid` only;
    `grid` → `grid-item` only; `grid-item` → the 12 content blocks; `timed-visibility` → 11 leaf
    content blocks (no nested grids / self-nesting). So "Add block" only ever offers the valid
    next level — content can only land inside a Grid Item. Section/Grid presets seed a 3-item row.
- Open Qs: store handle/theme ID still not wired — required before live preview QA.
- Commits: (uncommitted — awaiting review)

---

## 2026-06-17 — Project bootstrap & tooling   [status: done]
- Done:
  - Wrote `.claude/CLAUDE.md` (architecture: Dawn fork, Shopify Markets, `ua_` JS, pub/sub).
  - Added project-scoped tooling: `.theme-check.yml`, `.gitignore`, `.claude/settings.json` (safe-command allow-list), and the `theme-block` skill.
  - Confirmed Shopify CLI 4.2.0 installed; theme uses **no modern theme blocks yet** (`blocks/` is greenfield).
  - Established this PROGRESS.md as the cross-session resume log.
- Next: Start the `theme-blocks-section` spec (or whatever task the user picks next).
- Decisions:
  - Progress lives in a single `PROGRESS.md` (user choice over per-spec files).
  - `shopify theme push/publish` intentionally NOT in the allow-list — deploys need explicit OK.
  - Store handle/theme ID deferred ("skip for now") — wire up before any live `theme dev`/`pull`.
- Open Qs: none.
- Commits: not yet committed (setup files staged for user to commit).
