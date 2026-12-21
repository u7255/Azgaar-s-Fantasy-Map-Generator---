# FMG 1.163.0 简体中文同步：阶段 6 续接交接

日期：2026-12-21

状态：阶段 0 至阶段 5 已提交；阶段 6 大部分本地验证通过，Electron 窗口、地图往返、Windows 安装器和 GitHub 发布尚未完成。

## 1. 工作边界

工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.163.0-sync
branch: feat/fmg-1.163.0-sync
```

原始计划：`docs/HANDOFF_FMG_1.163.0_SYNC_PLAN_20261218.md`

继续遵守：

- 不重读或沿用旧 T16 工作计划。
- 不 reset、rebase、force-push，不移动或覆盖已发布 `2.0.0`、`v1.160.0`、旧分支和旧 Release 资产。
- 不修改冻结 source 工作树，不删除 `.cache` 历史证据。
- 不运行全局 `biome --write`；hooks 仍会执行该命令，因此提交前跑安全检查，并使用 `SKIP_SIMPLE_GIT_HOOKS=1` 仅跳过该次 hook。
- `official-v1.160.0` 是旧精确树桥接 `9c82602c`；真实官方 1.160 是 `upstream-v1.160.0` = `ee4c4aeb`，树 `b9958613`。
- 官方 1.163 是 `official-v1.163.0^{}` = `67244894`，树 `a8df42ad`。
- 本地 `v1.163.0` 仍指官方提交 `67244894`。发布门禁前不要把它当中文版标签或推送到 fork。中文版发布标签与官方溯源标签要在阶段 7 明确区分。

## 2. 已提交里程碑

```text
00979828 merge: align 1.163.0 sync history with official 1.160.0
827d4747 merge: sync official FMG 1.163.0
4ee8c5de fix(localization): reconnect 1.163 localized entry points
914e58b1 test(localization): cover 1.163 entry points
dd137764 test(ui): follow injected options styles
5c5f0d2c chore(locales): rebuild catalogs from official 1.163
6e6c656f chore(release): prepare 2.0.0.1 on FMG 1.163.0
```

本交接文档和当前阶段 6 小修应在下一次提交中形成最新 checkpoint。

已完成内容：

- 对齐提交第一父 `27ea29ee`、第二父 `ee4c4aeb`，树与对齐前完全一致，diff 为空。
- 官方 1.163 三方合并实际冲突 86 项：30 locale、56 代码/配置；未复活旧模块。
- `Styles` 写入迁入 `StyleWriter`，中文地图字体投影已回接。
- `states-editor` 拆分为 `states-overview` + `state-editor` 后，中文名称、表单、搜索、CSV 和本地化刷新均已回接。
- climate、world-editor、biome-rules、temperature-graph、新 tooltip/status-line 均已接入中文名称边界。
- `d9030011` 的“全部替换预览”行为完整保留：切换风格不改旧预览，显式按钮只替换可重生成 `zhPreview`，支持撤销。
- locale 以官方 1.163 为底重建：30 个目录均移除 “Support Ukraine”；中文 4427 键，4273 条来自 `d9030011` 记忆，154 条来自官方中文，缺失 0。
- `package.json`、`package-lock.json`、`src/services/versioning.ts` 均为 `1.163.0`。
- README 首页产品版本为 `2.0.0.1`，安装包名为 `fmg-zh-CN-1.163.0-win-x64.exe`。
- `electron-builder.yml` 已保留 fork 身份、`appId`、`FMG-zh-CN`、动态版本和 GitHub 发布目标，无需改结构。

## 3. 阶段 6 已验证

- TypeScript：`node node_modules/typescript/bin/tsc --noEmit` 通过。
- 场景测试：127 通过，1 跳过。
- `node --test scripts/*.test.mjs`：94/94 通过。
- 浏览器 DOM 测试：69/69 通过。
- Electron 单元测试：9/9 通过。
- 本地化质量审计：Golden 640/640，Negative 192/192；legacy baseline 为已知历史债，fixture gate 通过。
- `extract-strings --check`、`lint-locales`、名称直读审计通过，follow-up = 0。
- Web 构建与 PWA precache 通过。
- Electron build（main + preload + renderer）通过。
- 关键 Web E2E：
  - `deep-localization.spec.ts` 通过，含 480px、显式替换和撤销。
  - `t12-name-styles.spec.ts` 通过，已改为显式“全部替换预览”契约。
  - `t14-ui-variants.spec.ts` 5/5 通过，已更新到 `#hoverTooltip` 和短叶节点裁切保护。
  - 新增 `official-1-163-localization.spec.ts` 通过，覆盖气候编辑器、世界编辑器、生物群系规则、国家概览/编辑器和地图 hover 状态栏中文名。
- 完整 Web E2E 首轮 41/44；3 个陈旧测试已修复，相关文件分支复跑通过。最终仍需在最新提交上完整重跑一次。

最近阶段 6 未提交的小修已经处理：

- Node 测试环境下给 `window.addEventListener` 增加保护。
- 两处 E2E 从 `pack.biomes` 改到 `options.map.biomes`。
- `t12-name-editors` 从已删除的 `StatesEditor` 改到 `StatesOverview`，并修正 route fixture 与分页搜索。
- 新增官方 1.163 中文入口 E2E。

## 4. 仍需完成

1. 在最新 checkpoint 上重跑 TypeScript、全量 Vitest，确认无回归。此前全量 3369/3370；唯一超时在重负载并行时出现，单独复跑 23/23 通过，仍需一次干净的完整通过记录。
2. 完整重跑 `scripts/*.test.mjs`、浏览器 DOM、Electron 单元、extract/lint/name-read/quality。
3. 完整 Web E2E 最终重跑，建议：

```powershell
$env:CHROMIUM_PATH='C:\Program Files\Google\Chrome\Application\chrome.exe'
node node_modules/@playwright/test/cli.js test --project=chromium --reporter=line --workers=2 --timeout=60000
```

不要用默认 10 workers；本机 20MB 本地字体加载在 10 并发下会假超时。

4. Electron 真实窗口与 DPI：

```powershell
node node_modules/@playwright/test/cli.js test --config=playwright.electron.config.ts
```

5. 官方地图往返：
   - 官方 1.163 地图在中文版打开、保存、关闭、重载。
   - 官方 1.160 地图升级到 1.163 后保存、重载。
   - 核对 `localizedNames`（zh/override/preview）、`options.map.localization`、seed、源名称、生成数据不丢失。
   - 证据写入新的 `docs/evidence/`，不要删旧 `.cache`。
6. Windows x64 安装器：
   - `node scripts/electron.mjs dist --win --publish never`
   - 安装到隔离目录、启动、保存重载、卸载。
   - 核对版本 `1.163.0`、文件名 `fmg-zh-CN-1.163.0-win-x64.exe`、SHA-256、blockmap、`latest.yml`。
7. 将实际安装器 SHA-256 写入 README，替换“待发布门禁确认”，并完善发布说明。
8. 阶段 7 GitHub Release：
   - 先查 fork 现有标签和 Release，不能改 `2.0.0` / `v1.160.0`。
   - 本地 `v1.163.0` 当前是官方提交，绝不能把它推到 fork 当中文版标签。
   - 明确创建并核对中文发布提交上的 `2.0.0.1`；`v1.163.0` 的中文发布标签方案须先核对远端命名与用户约束，不能误推本地官方引用。
   - Release 标题用 `FMG 简体中文版 2.0.0.1`。
   - 先草稿，上传后逐项核对 size/hash，再正式发布并设为 Latest。

## 5. 环境注意

- 新工作树的 `node_modules` 是指向 source `node_modules` 的 junction；冻结 source 的受跟踪内容和 HEAD 未动。
- 构建日志显示共享依赖 Vite 为 8.3.5，而官方 `package.json` 已写 `^8.4.4`。若发布前要求依赖与 lock 完全一致，需要在独立依赖目录核对或安装，避免污染 source。
- 本机没有 Playwright 管理的 `chromium-1248`，浏览器测试用系统 Chrome + `CHROMIUM_PATH`。
- 本次中途 sandbox 辅助账户曾因 Windows error 1909 被锁；获准 escalated 执行后继续。新会话若遇同样错误，使用批准的 escalated 命令；escalated 账户需对每个 git 命令加 `git -c safe.directory=<worktree>`，不要改全局配置。
- Vite 对 CJS 配置有警告，不影响构建。

## 6. 关键证据位置

- 当前分支 git log。
- `docs/HANDOFF_FMG_1.163.0_SYNC_PLAN_20261218.md`
- `src/locales/zh.json`：4427 键，缺失 0。
- `tests/e2e/official-1-163-localization.spec.ts`
- `tests/e2e/deep-localization.spec.ts`
- `tests/e2e/t12-name-styles.spec.ts`
- `tests/e2e/t14-ui-variants.spec.ts`
- `scripts/t12-name-read-audit.mjs`
- `electron-builder.yml`

不要删除 `.cache` 中历史 T06/T16/官方往返等证据。
