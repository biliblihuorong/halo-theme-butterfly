# Butterfly-shell（halo-theme-butterfly）

Halo 2.x 博客主题，社区派生版。源码在 `src/`，`templates/` 是 Gulp 构建产物（被 Git 忽略，不要手改）。

## 命令

```bash
pnpm install --frozen-lockfile   # Node >=22.13.0, pnpm 11.29.1
pnpm test                        # node --test，跑 test/*.test.cjs
pnpm build                       # clean + subset:fa + 全量构建到 templates/
pnpm dev                         # 只监听 html/scss/js/artalk，不做首次构建
pnpm build-zip                   # build + zip + verify-release（不含 test）
```

按范围构建：`pnpm build-html` / `build-css` / `build-js` / `copy-folder`。交付前必须 `pnpm test` + `pnpm build-zip`（与 `.github/workflows/release.yml` 一致）。

## 全局约定

- 主题标识固定为 `theme-butterfly-shell`；`theme.yaml` 的 `settingName`/`configMapName`、`settings.yaml` 的 `metadata.name`、`annotation-setting.yaml` 的资源名必须同前缀，`scripts/verify-release.cjs` 会断言。
- 版本号同时存在于 `package.json` 与 `theme.yaml`（`spec.version`），且需要 `docs/releases/v<版本>.md`。
- 前端只用原生 DOM API（已移除 jQuery）。
- Font Awesome 子集 `src/plugins/fontawesome/` 是 `pnpm subset:fa` 生成物；后台配置用到的图标加进 `scripts/fontawesome-whitelist.txt`。
- 已发布的标签和制品不改，整改走新补丁版本。
- 面向用户的文档：`docs/configuration.md`（设置项按 group 分节）、`docs/development.md`（构建与发布细节）。

## Module Map

先在此表定位模块，再打开该目录下的文件以加载其本地 `CLAUDE.md`。

| Module Path | Responsibility & Keywords | Primary Entry Point |
| :--- | :--- | :--- |
| `src/html/` | Thymeleaf 页面模板、布局、`th:inline` 配置注入、错误页 | `src/html/views/layout.html` |
| `src/js/` | 页面入口、`@App` 注册、core/modules 分层、懒加载资源 | `src/js/core/App.js` |
| `src/scss/` | 样式：`common.scss`（`@use 'core'`）输出 `common.min.css`；`page/*.scss` 只写页面差异，不要再 `@use '../core'` | `src/scss/common.scss` |
| `src/plugins/` | Prism 主题、Artalk 客户端（`pnpm sync-artalk`）、Font Awesome 子集、OpenCC、loading | `gulpfile.js` 的 `copy-folder` |
| `settings.yaml` | Console 主题设置表单（group: base/style/loading/nav/aside/index/page_hero/render/umami/comment/performance） | `settings.yaml` |
| `annotation-setting.yaml` | 菜单图标、单篇文章代码复制等元数据扩展 | `annotation-setting.yaml` |
| `scripts/` | Prism 打包、资源版本化、FA 子集、配置迁移（page_hero、主题标识）、发行包校验 | `scripts/verify-release.cjs` |
| `test/` | Node 内置测试；用 `test-support/load.cjs` 在 vm 中加载源码 | `test-support/load.cjs` |
| `docs/releases/` | 每版发布说明，CI 发布时作为 Release notes | `docs/releases/v<版本>.md` |
| `gulpfile.js` | 构建任务：css/js/html/prism/copy-folder/zip/release | `gulpfile.js` |

## Project Skills

- `.claude/skills/releasing-theme-versions/`：版本号、发布说明、构建与发行包校验。
- `.claude/skills/wiring-theme-settings/`：新增或修改主题设置项的完整链路。
- `.claude/skills/halo-theme-dev/`：通用 Halo 主题开发知识（Finder、模板变量等）。
