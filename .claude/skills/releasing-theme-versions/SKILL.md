---
name: releasing-theme-versions
description: Bumps the Butterfly-shell theme version, writes the matching docs/releases release notes, and runs the ordered test, build-zip and verify-release pipeline before a tag is pushed. Use when preparing a patch/minor/major release, editing release notes, fixing verify-release or release-workflow failures, or checking that package.json, theme.yaml and the ZIP agree.
---

# Releasing Theme Versions

Low freedom: run the steps in order and do not change script flags. Pushing a tag triggers `.github/workflows/release.yml`, which publishes a GitHub Release that is never replaced; ask before pushing any tag.

## Checklist

- [ ] 1. Pick the version: published tags and ZIPs are immutable, so any fix to a released version is a new patch version.
- [ ] 2. Bump both files. `pnpm release` is interactive (inquirer); in a non-interactive shell edit directly:
  - `package.json` → `"version": "X.Y.Z"`
  - `theme.yaml` → `spec.version: X.Y.Z` (the line `  version: X.Y.Z`)
- [ ] 3. Write `docs/releases/vX.Y.Z.md` using the structure in [reference/release-notes.md](reference/release-notes.md). CI uses it verbatim as the Release body.
- [ ] 4. Pre-flight (read-only, no dependencies):
  ```bash
  node .claude/skills/releasing-theme-versions/scripts/preflight.cjs . X.Y.Z
  ```
  Fix every `ERROR`, re-run until `PASSED`.
- [ ] 5. Full verification, same order as CI:
  ```bash
  pnpm install --frozen-lockfile
  pnpm test
  pnpm build-zip
  unzip -t theme-butterfly-dist.zip && sha256sum -c theme-butterfly-dist.zip.sha256
  ```
  `build-zip` does not run tests; both are required. `verify-release` needs `unzip`.
- [ ] 6. If `verify-release` fails, fix the cause (see table), then repeat from step 4.
- [ ] 7. Commit (`chore: release Butterfly-shell X.Y.Z` or `fix: ... for X.Y.Z`), open a PR, let CI pass. Only after merge and with the user's go-ahead: `git tag vX.Y.Z && git push origin vX.Y.Z`.
- [ ] 8. Remind the user of manual steps outside the repo: market listing version/ZIP/notes, `src/img/logo.png` as market icon, and the real-Halo page checks listed in `docs/development.md` (首页、文章、独立页、归档、分类、标签、分页、错误页、插件页；移动端、深浅色、评论).

## verify-release failures

| Message | Cause / fix |
| :--- | :--- |
| `package.json and theme.yaml versions differ` | Step 2 missed one file |
| `Missing release notes for X` | Notes file missing or ≤ 100 chars |
| `Release tag does not match the package` | Tag pushed for a different version; never move a published tag, cut a new patch |
| `The fork must use its independent Halo theme identity` / Setting / annotation names | Something renamed `theme-butterfly-shell*`; identity changes also need `scripts/migrate-theme-identity.cjs` and asset-path review |
| `Asynchronous assets must have content hashes` | A dynamic `import()` lost its chunk naming or `chunkFilename` changed in `gulpfile.js` |
| `Bundled theme logo differs` | `templates/` is stale; rebuild with `pnpm build-zip`, not `pnpm zip` |
| `Built Artalk lost its browser export` | Bad `src/plugins/artalk/Artalk.js` sync; re-run `pnpm sync-artalk` |
| `The ZIP contains stale theme metadata` | Ran `pnpm zip` without rebuilding |

## Do not

- Do not replace assets of an existing GitHub Release or re-tag.
- Do not commit `theme-butterfly-dist.zip*` (gitignored) or anything under `.release-checks/` (local, contains credentials).
- Do not claim the release is ready based on `verify-release` alone; it cannot replace real Halo and browser checks.

## Evaluation prompts

1. Normal: "发布 2.3.6，修复了目录高亮" → bumps both files, writes notes, preflight PASSED, test + build-zip pass, stops before tagging.
2. Edge: "v2.3.5 的包有问题，重新打一个 2.3.5" → refuses to replace; proposes 2.3.6.
3. Negative (should not trigger): "给侧栏加一个开关" → use `wiring-theme-settings` instead.

Without this skill an agent typically edits only `package.json`, skips release notes, or runs `pnpm zip` on stale `templates/`. Haiku should follow the checklist literally and run preflight before every build.
