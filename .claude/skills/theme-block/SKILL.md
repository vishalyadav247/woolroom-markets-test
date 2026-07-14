---
name: theme-block
description: Build a new reusable theme block, content block, or section in the Underscore/Woolroom Shopify theme. Use when implementing a spec from .claude/specs/, adding a section, creating a theme block under blocks/, or wiring section settings/schema. Triggers on "new section", "theme block", "grid block", "build a block", "add a section", "implement spec".
---

# Building blocks & sections in this theme

This theme is a customized Shopify Dawn fork ("Underscore"). Read `.claude/CLAUDE.md`
first for the big picture — this skill is the how-to for adding building blocks.

## Decide: section vs. theme block

- **Section** (`sections/<name>.liquid`) — a top-level, page-composable unit chosen
  in a JSON template or section group. Has its own `{% schema %}` with `presets`.
- **Theme block** (`blocks/<name>.liquid`) — a reusable unit that lives *inside*
  sections/other blocks and can be added anywhere blocks are accepted. This theme
  does **not** use `blocks/` yet (no `blocks/` dir, no `content_for 'blocks'`).
  A spec asking for a "blank canvas" / nestable building blocks (e.g.
  `.claude/specs/theme-blocks-section.md`) means **modern theme blocks** — create the
  `blocks/` directory and use `{% content_for 'blocks' %}`.

## Theme block anatomy (`blocks/<name>.liquid`)

```liquid
{% comment %} blocks/grid.liquid {% endcomment %}
<div class="tb-grid" style="--cols: {{ block.settings.columns }};">
  {% content_for 'blocks' %}   {# renders nested child blocks the merchant adds #}
</div>

{% schema %}
{
  "name": "Grid",
  "tag": null,
  "settings": [
    { "type": "range", "id": "columns", "label": "Columns", "min": 1, "max": 6, "step": 1, "default": 3 }
  ],
  "blocks": [{ "type": "@theme" }],   // "@theme" = accept any theme block; or list specific types
  "presets": [{ "name": "Grid" }]
}
{% endschema %}
```

- `{% content_for 'blocks' %}` renders the merchant-arranged child blocks. A block
  that accepts children must declare a `"blocks"` array in its schema
  (`"@theme"` for any, `"@app"` for app blocks, or explicit type names).
- A **section** that should host theme blocks needs `{% content_for 'blocks' %}` in
  its Liquid and `"blocks": [{ "type": "@theme" }]` in its schema.
- Access a block's own settings with `block.settings.*`; never reach into a parent.

## Conventions to follow (non-negotiable for this theme)

1. **Scoped CSS.** Add `assets/<thing>.css` and load it from the block/section
   (`{{ 'block-grid.css' | asset_url | stylesheet_tag }}`). No global style edits,
   no preprocessor. Mirror the `component-*.css` / `section-*.css` naming.
2. **JS = custom elements.** Any interactivity (countdown, timed visibility) is a
   `customElements.define(...)` class. Store-custom JS uses the **`ua_` prefix**
   (e.g. `assets/ua_countdown-timer.js`); reuse existing ones where they fit. Use
   the pub/sub bus (`assets/pubsub.js`, `PUB_SUB_EVENTS` in `constants.js`) for
   cross-component signals instead of direct calls.
3. **Reuse snippets.** Product card → `{% render 'card-product' %}`; icons →
   `{% render 'icon-<name>' %}` (existing set only — no custom uploads per spec).
   Check `snippets/` before building anything new.
4. **i18n.** User-facing labels via the `t` filter and `locales/*.json` — never
   hardcode copy. Schema labels should use translation keys where the theme does.
5. **Market parity.** If you change a base `templates/*.json`, `sections/*.json`
   section group, or `config/*` that has `.context.<market>.json` siblings, update
   the siblings too. Markets: united-states, canada, europe, europe-euro,
   rest-of-world. Don't hand-edit auto-generated `config/markets.json` /
   `settings_data.json`.

## Responsive & mobile (enforced by the grid spec)

- Test/verify at **375px, 768px, 1280px**. No horizontal scroll at any width.
- Images: responsive `srcset` (use `image_tag` / the theme's image snippet with a
  `widths` list) — never fixed-width output.
- Provide mobile column count + per-item "hide on mobile / hide on desktop" toggles
  via CSS that keys off block settings.

## Editor-time behavior

- Timed/scheduled content (countdown, timed-visibility) must **always render in the
  theme editor** so merchants can edit it regardless of schedule. Gate the
  hide/show logic on `request.design_mode` (true in the editor) — when design_mode
  is on, always show.

## Before finishing

- Run `shopify theme check` and clear new warnings (preserve existing
  `{% # theme-check-disable %}` comments).
- Sanity-check the block in `shopify theme dev` across at least one non-default
  market and the three breakpoints.
