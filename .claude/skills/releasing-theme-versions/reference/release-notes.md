# Release notes structure (docs/releases/vX.Y.Z.md)

Follow the latest existing file in `docs/releases/` for tone; write in Chinese.

```markdown
# Butterfly-shell vX.Y.Z

<一段话：本版做了什么。>

Butterfly-shell 是由 shell 维护的社区派生版本，不代表 Halo 官方、上游 Halo 移植版维护者或 Hexo Butterfly 原作者。来源、差异和上游贡献的实际状态见[派生与应用市场说明](https://github.com/biliblihuorong/halo-theme-butterfly/blob/vX.Y.Z/docs/marketplace.md)。

## 新增功能 / 改进与修复

- **<主题>**：<行为变化，用户能观察到的结果；必要时附提交链接>。

<是否新增主题配置字段；若新增，说明默认值并提醒“重载主题配置”。>

## 安装与升级

1. 备份 Halo 数据与当前主题设置，保留当前版本 ZIP……
2. 全新安装……
3. 从上一版本升级：`theme-butterfly-shell` 详情页 **··· → 升级**……
4. 从 v2.3.3 及以前的 `theme-butterfly` 迁移：必须“安装主题”，见配置迁移说明。
5. 自定义 CDN：同步完整资源，确认资源参数 `v=X.Y.Z`。
```

Rules:
- Links to repo docs use `/blob/vX.Y.Z/`, matching the new tag.
- State facts only; mark items that still need manual market-side or Halo-side verification as pending, not done.
- If the release adds or renames settings, say whether old configs need `scripts/migrate-page-hero.js` or another migration.
