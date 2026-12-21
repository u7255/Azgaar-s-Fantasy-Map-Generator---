# 新对话启动提示词：继续 FMG 1.163.0 同步

继续完成 FMG 简体中文版从官方 1.163.0 的同步、验证与发布。

工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.163.0-sync
```

分支：`feat/fmg-1.163.0-sync`

开始前先：

1. 检查 `git status`、当前分支、HEAD、worktree、tag 和远端引用，确认工作树 clean。
2. 完整读取：

```text
docs/HANDOFF_FMG_1.163.0_SYNC_CONTINUE_20261221.md
```

3. 原计划仍作为约束参考：

```text
docs/HANDOFF_FMG_1.163.0_SYNC_PLAN_20261218.md
```

不要重读或沿用旧 T16 工作计划。

必须保留的事实：

- 阶段 0 至 5 已提交；阶段 6 部分通过，不能重做已完成合并或改写历史。
- 新分支从 `d9030011` 继承；“全部替换预览”行为及其测试不能丢失。
- 切换命名风格不自动覆盖旧预览；显式“全部替换预览”只替换可重生成 `zhPreview`，不覆盖 `zh`、`zhOverride` 或源字段，支持撤销，refined/classic 一致。
- 冻结 source 工作树、旧 `feat/fmg-1.160.0-sync` 分支、tag `2.0.0`、tag `v1.160.0`、旧 GitHub Release 和资产不得修改。
- `official-v1.160.0` 是旧桥接 `9c82602c`；真实官方 1.160 是 `upstream-v1.160.0` = `ee4c4aeb`。
- `official-v1.163.0` = `67244894`。
- 本地 `v1.163.0` 仍指官方提交 `67244894`，发布门禁前不要当成中文版标签，也绝不能误推送到 fork。
- 不 reset、rebase、force-push；不删除 `.cache` 历史证据。
- 不运行全局 `biome --write`；提交前跑安全检查，必要时用 `SKIP_SIMPLE_GIT_HOOKS=1` 仅跳过本次 hook。
- 新工作树 `node_modules` 是 source 依赖的 junction；不要通过修改 source 来更新依赖。
- 浏览器测试本机使用 `CHROMIUM_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe`，E2E 用 `--workers=2 --timeout=60000`。

当前目标：

1. 在最新提交上重跑 TypeScript、全量 Vitest、脚本、场景、DOM、Electron 单元、locale/extract/name-read/quality，并保存干净通过结果。
2. 完整重跑 Web E2E。
3. 完成 Electron 真实窗口与 DPI 测试。
4. 完成官方 1.163 地图往返和官方 1.160 -> 1.163 升级往返，核对 localizedNames、options.map.localization、seed、源名称和生成数据。
5. 构建 Windows x64 安装器，完成安装、启动、保存重载和卸载；核对哈希、blockmap、latest.yml。
6. 更新 README 实际 SHA-256 与发布说明。
7. 阶段 7 先建草稿 Release，上传并逐项核对资产哈希，再正式发布为 Latest。Release 标题使用 `FMG 简体中文版 2.0.0.1`，内部版本和安装包版本为 `1.163.0`。

任何失败先记录证据并修复；遇到语义无法确定时停止并报告，不要猜测覆盖官方行为。每完成一个大阶段提交独立 checkpoint 并报告证据、剩余风险和下一步。
