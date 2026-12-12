# Thymeleaf 模板（src/html）

拥有主题所有 Halo 模板源码；构建后经 htmlmin 压缩输出到 `templates/`。不负责样式与交互逻辑（见 `src/scss/`、`src/js/`）。

## Key Files (Lookup Map)
- `views/layout.html`：唯一布局片段 `layout (page,title,pin,header,main)`；在根 `th:with` 用 `#theme.assets('/')` 计算 `assets_site`，再得出 `assets_link`；在 `<head>` 同步加载 `css/common.min.css` 与 `css/<page>.min.css`；在 `body th:with` 一次性查询 `stats`、`contributor`、`menuItems`、`tagTotal`；末尾按序 `defer` 加载 `js/common.min.js` 与 `js/<page>.min.js`。
- `views/config.html`：首屏同步脚本，构造 `window.MainApp.conf`（全局设置）、`usePreview` 预览图规则、首屏配色；以及 `th:inline="css"` 的 CSS 变量。
- `views/render-config.html`：片段 `config(resource)`，向 `MainApp.conf` 追加正文/代码块设置，向 `MainApp.attrs` 写入文章注解（如 `enable_code_copy`）。
- `views/aside.html`、`nav.html`、`footer.html`、`components.html`、`artalk.html`：侧栏、导航、页脚、公共组件、评论。
- `<page>.html`：每个页面一个模板；文件名即 `page` 值，必须与 `src/js/page/<page>.js`、`src/scss/page/<page>.scss` 对应。
- `links.html`、`moments.html`、`photos.html`、`archives.html`、`categories.html`、`tags.html`：同时注册为 `theme.yaml` 的 `customTemplates.page`。
- `error/404.html`、`error/500.html`：错误页。

## Interfaces & Data Ownership
- **读取**：`theme.config.<group>.<field>`（来自 `settings.yaml`）、`theme.metadata.name`、`theme.spec.version`、`site`、Halo Finder（`siteStatsFinder`、`contributorFinder`、`menuFinder`、`tagFinder` 等）。
- **输出给 JS**：`window.MainApp.conf` / `window.MainApp.attrs`，JS 侧只从这里读设置。

## Module Rules & Pitfalls
- 新设置项在用户“重载主题配置”前不存在：一律写 `theme.config.group?.field ?: 默认值`，不要假设字段存在。
- `th:inline="javascript"` 中用 `/*[[${...}]]*/ 默认值` 自然模板写法；注释外的默认值必须是合法 JS，`test/preview-images.test.cjs` 会直接执行 `config.html` 的脚本。htmlmin 的 `ignoreCustomComments` 依赖这一形式保留表达式。
- 首屏脚本带 `data-cfasync="false"`，防止 Cloudflare Rocket Loader 推迟配色。
- Halo 受限 SpEL 禁止 `T(java.lang.System)` 等类型引用；按行拆分用 `#strings.listSplit(x, '&#10;')`。
- canonical / OG / 描述由 Halo HeadProcessor 注入，模板不要再写（`verify-release` 断言 `layout.html` 无 `rel="canonical"`）。
- 侧栏自定义路由读序列化后的 `site.routes`（Halo 2.22+），不要在服务端直接访问旧版可能不存在的 Bean 属性。
- 循环内不要额外调用 Finder；需要的总数放在 `layout` 的 `body th:with` 共享。
- 资源 URL 带 `?v=${theme.spec.version}`；本站资源根路径用 `assets_site`/`assets_link`（来自 `#theme.assets`），不要硬编码 `/themes/theme-butterfly…`。

## Local Verification
```bash
pnpm build-html && pnpm test
```
`th:inline` 改动还需在真实 Halo 中查看渲染后的脚本（自然模板能跑不代表服务端渲染正确）。
