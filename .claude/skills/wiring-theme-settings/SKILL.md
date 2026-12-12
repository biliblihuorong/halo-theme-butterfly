---
name: wiring-theme-settings
description: Adds, renames, or removes a Butterfly-shell theme setting end to end — settings.yaml form field, Thymeleaf read with safe defaults, window.MainApp.conf injection, JS consumption, per-post annotations, config migration, docs/configuration.md and tests. Use when a change introduces a new option or toggle in the Halo Console theme settings, moves fields between groups, or debugs a setting that has no effect.
---

# Wiring Theme Settings

Medium freedom: follow the chain below; field names and wording are yours, the order and safety rules are not.

## Data flow

```
settings.yaml (group.field, value: default)
  → Halo ConfigMap theme-butterfly-shell-configmap (only after "重载主题配置")
  → template: theme.config.group?.field ?: default
      ├─ server-side markup in src/html/**
      ├─ src/html/views/config.html        → window.MainApp.conf   (global, every page)
      └─ src/html/views/render-config.html → MainApp.conf / MainApp.attrs (post & page body rendering)
  → src/js/** reads MainApp.conf.<key>
```

## Checklist

- [ ] 1. **Place the field** in the matching `settings.yaml` group (`base`, `style`, `loading`, `nav`, `aside`, `index`, `page_hero`, `render`, `umami`, `comment`, `performance`). Use `snake_case`, a Chinese `label`/`help`, and always a `value:` default. Nested sections use `$formkit: group` + `children`; lists use `repeater`.
- [ ] 2. **Read it defensively.** Existing installs lack the field until the user reloads theme config, so every read is `theme.config.<group>?.<field> ?: <same default as settings.yaml>`. Booleans: `?: false` is wrong when the default is `true`; use `!= false` or an explicit default.
- [ ] 3. **Expose to JS only if JS needs it.** Add one key to `MainApp.conf` in `views/config.html` (global) or `views/render-config.html` (body rendering) using `/*[[${...}]]*/ <JS default>`; the literal after the comment must be valid JS because tests execute these scripts. Keep secrets and unused values out of the page.
- [ ] 4. **Consume in JS** via `MainApp.conf.<key>` with optional chaining; missing elements or values must no-op, not throw. Heavy features stay lazy-loaded behind the setting.
- [ ] 5. **Per-post or per-menu option?** Add an `AnnotationSetting` to `annotation-setting.yaml` named `theme-butterfly-shell-<purpose>` (never `generateName`), read with `#annotations.getOrDefault(resource, 'key', 'default')` (values are strings), and pass through `MainApp.attrs`.
- [ ] 6. **Icons**: if users type Font Awesome classes into the new field, add the presets to `scripts/fontawesome-whitelist.txt`; icons hard-coded in `src/html`/`src/js`/`settings.yaml` are picked up by `pnpm subset:fa`.
- [ ] 7. **Renaming or moving a field** breaks saved configs: extend `scripts/migrate-page-hero.js` (`migrateConfig` must stay idempotent, keep existing new values, `false` and empty strings) and add cases to `test/config-migration.test.cjs`. Pure additions need no migration.
- [ ] 8. **Docs**: update the `### <label> \`<group>\`` section of `docs/configuration.md`; mention the new field and its default in the next `docs/releases/v*.md`.
- [ ] 9. **Test** JS logic with a `test/<feature>.test.cjs` that loads the source through `test-support/load.cjs` (keep `import`/`export`/`@App` statements single-line so its regexes strip them).
- [ ] 10. **Verify** (loop until clean):
  ```bash
  node .claude/skills/wiring-theme-settings/scripts/check-setting-refs.cjs .
  pnpm test
  pnpm build-html && pnpm build-js
  ```
  `check-setting-refs` fails on any `theme.config.*` reference that `settings.yaml` does not define (typos, removed fields). It needs `pnpm install` for `js-yaml`.
- [ ] 11. **Real Halo check** (state as not done if you could not run it): reload theme config, toggle the setting both ways, view the rendered `<script id="baseScript">` to confirm serialization, and check desktop + mobile.

## Pitfalls seen in this repo

- Halo's restricted SpEL rejects `T(...)` type references; split lines with `#strings.listSplit(value, '&#10;')`.
- Default asset paths in `settings.yaml` use `/themes/theme-butterfly-shell/assets/...`; templates must use `assets_site`/`assets_link` (computed from `#theme.assets('/')` in `views/layout.html`), and legacy `/themes/theme-butterfly/...` defaults are mapped in `views/layout.html`.
- Serializing the whole `site` object (not individual Bean properties) keeps optional Halo fields such as `routes` safe on older versions; apply the same idea to optional Halo data.

## Evaluation prompts

1. Normal: "在侧栏加一个是否显示标签云的开关" → field in `aside`, guarded read in `views/aside.html`, docs section updated, check script PASSED.
2. Edge: "把 render.code_theme_light 挪到 style 分组" → adds migration + migration tests, not just a YAML move.
3. Negative (should not trigger): "发布 2.3.6" → use `releasing-theme-versions`.

Without this skill agents typically read `theme.config.x.y` without `?.`/defaults (500 on un-reloaded sites), move fields without migration, or forget docs. Haiku should run step 10 after every edit rather than once at the end.
