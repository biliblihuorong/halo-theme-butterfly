# 前端脚本（src/js）

拥有所有页面交互逻辑，由 Webpack 5 + Babel（legacy 装饰器）打包到 `templates/assets/js/`。不负责设置值的来源（来自 `src/html/views/config.html` 写入的 `window.MainApp`）。

## Key Files (Lookup Map)
- `core/App.js`：`@App([模块...])` 类装饰器。注入 `useTheme`/`useCommon`/`useScroll`/`useMessage`，按原型顺序执行所有 `run_*` 方法（单个异常只记录、不中断），再实例化页面模块和固定追加的 `ReadingLayout`、`CommentShortcut`、`ChineseConversion`，存入 `MainApp.modules[mod.name]`。
- `core/common.js`：全站公共逻辑（首屏背景、运行天数、Umami 访问量、侧栏 `site.routes`）。
- `core/theme.js`：配色切换，规则须与 `views/config.html` 首屏脚本保持一致。
- `core/_util.js`：`useDebounce`、`useThrottle`、`useReducedMotion`、`useClearPage`、ECharts 懒加载等工具。
- `core/_image.js`：图片懒加载、预览图与失败回退。
- `modules/*.js`：可复用页面模块（`Render` 目录/锚点、`CodeBlock`、`AmplifyImg` 灯箱、`ArtalkComment`、`Pagination`、`PartialNavigation`、`ChineseConversion` 等），每个类有 `name` 字段。
- `page/<page>.js`：Webpack 入口，gulp 自动读取 `src/js/page/` 下全部文件；文件名必须等于模板传入的 `page` 值。

## Interfaces & Data Ownership
- **读取**：`window.MainApp.conf`（全局设置）、`window.MainApp.attrs`（文章注解）、`window.MainApp.usePreview`。
- **产物**：`<page>.min.js`；被 ≥2 个入口共享的代码与 runtime 合并为 `common.min.js`（layout 先于页面脚本加载）；动态 `import()` 生成 `[name].[contenthash:12].chunk.min.js`。
- **本地存储键**：`data-color-scheme`、`butterfly-reading-wide` 等，改名需兼容旧值。

## Module Rules & Pitfalls
- 新页面行为写成 `run_*` 方法或独立模块，放进 `@App([...])` 列表；不要在模块顶层直接操作 DOM。
- 元素可能因设置关闭而不存在（如关闭文章首屏），缺失时直接 `return`，不要抛错。
- 大依赖必须懒加载并写 `/* webpackChunkName: "..." */`：`echarts`、`fancybox`、`chinese-conversion`、Prism（按代码块需要）、Artalk（接近评论区才加载）。`verify-release` 要求 chunk 文件名带 12 位哈希。ECharts 的动态 import 还要在 `webpackExports` 列出用到的图表/组件，新增图表时同步补上。
- 测试用 `test-support/load.cjs` 在 `vm` 中加载源文件：它用正则删掉 `import` 行、`@App(...)` 行和 `export`，并把 echarts 的动态 import 替换为 `loadChartModule`。保持这些语句单行、位于行首，否则测试加载会失败。
- `useClearPage` 会在 `load` 后删除 id 含 `Script` 的 `<script>`；需要保留的内联脚本不要用这种 id。
- 新增会改写 DOM 的区域时考虑简繁转换：用户输入、代码渲染、插件维护的 DOM 加 `translate="no"`。
- 尊重 `useReducedMotion()`；动画、平滑滚动走它判断。

## Local Verification
```bash
pnpm build-js && node --test test/<相关>.test.cjs
```
