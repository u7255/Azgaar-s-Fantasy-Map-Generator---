# T16 发布验证交接计划

日期：2026-12-12

状态：阶段 1-3 已通过；最终源码 HEAD 为 `7e4279788785ee518505c0660de64ef37cbbc07d`；正在执行阶段 4-5

## 1. 工作位置

项目根目录：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目
```

工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
```

分支：

```text
feat/fmg-1.160.0-sync
```

HEAD：

```text
aa271823affd2077a7e01ea6de902867ed88d59f
```

当前工作树包含大量 T16-1 未提交改动，这是预期状态。不得 reset、rebase、checkout、重建分支或覆盖冻结工作树。

冻结工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source
```

不得修改冻结工作树。

## 2. 新对话先读

按顺序读取：

```text
docs/HANDOFF_T16_RELEASE_VALIDATION_20261212.md
docs/evidence/T16-1_COMPLETION_20261212.md
docs/evidence/T16-1_COMPLETION_20261212.json
docs/evidence/T16-1_RETAINED_FOLLOWUPS_20261212.md
docs/evidence/T16-1_RETAINED_FOLLOWUPS_20261212.json
docs/evidence/T16-1_SOFT_FAILURE_STAGE_RESULTS_20261212.json
docs/evidence/T16-1_QUALITY_PROGRESS_20261212_V26.json
docs/HANDOFF_T16-1_20261209.md
```

然后检查关键证据：

```text
.cache/t16-1-live-quality-audit-20261212-v38-retained-followups-stable.json
.cache/t16-1-duplicate-stem-analysis-20261212-v33-retained-followups-stable.json
.cache/t16-1-preview-timing-20261212-retained-followups.json
```

## 3. 当前已验证基线

T16-1 语言软失败阶段已完成：

```text
风格：8
全图条目：28760
通过：28760
硬失败：0
异源软失败：0
后缀集中组：0
raw duplicate stem：142 组 / 371 条
natural root family：142 组 / 371 条
true collision：0
最终耗时：42356.0 ms
相对 P1 耗时增加：约 7.14%
```

测试：

```text
TypeScript：pass
本地化 Vitest：23 文件 / 484 项 / 0 失败
脚本测试：91/91
金样本：640/640
负样本：192/192
extract-strings --check：pass
git diff --check：pass
```

人工复核：

```text
P1：最终 47 条唯一术语集均分 5.0
P2：3/3 为 5 分
P3：3/3 为 5 分
P4：重平衡后 1/1 为 5 分
P5：80/80 为 5 分
```

统计口径：

- “100%”只表示本轮定向复核集。
- 没有把旧 240/66 条历史样本全部重新逐条评分。
- 不得把本轮定向复核写成历史全量样本全部通过。

## 4. 用户已确定的范围

保留并完成：

1. 修正语言门禁统计口径。
2. 统一 `rootFamilyKey` 与审计分类来源。
3. 增加 P4 统一候选代价函数。
4. 增加 P3 首辅音簇合法重组。

明确移出本轮：

5. 英语路线修饰词扩展。
6. 持久化 P5 抽样选择脚本。
7. 3595/3598 预览计数对账。

不要把第 5-7 项重新加回发布阻塞条件，除非用户明确要求。

## 5. 强制约束

- 不修改冻结工作树。
- 不覆盖已确认中文名。
- 不删除 `.cache` 证据。
- 不使用 `Math.random()`。
- 不为了指标修改审计通过条件。
- 不把定向复核结论扩大成历史全量结论。
- 不用 `npm run lint` 做只读检查，因为该命令带 `--write`。
- 不执行 `--publish always`。
- 打包前必须是干净、可复现、已提交的源码基线。
- 正式发布前必须完成阶段 1-4，阶段 5 由用户确认。

## 6. 阶段 1：冻结源码基线

目标：把当前已通过的 T16-1 改动整理成明确 commit，发布构建只能从该 commit 生成。

执行：

```powershell
git status --short --branch
git diff --stat
git diff --check
git rev-parse HEAD
```

任务：

1. 审核所有已修改和未跟踪文件。
2. 确认代码、测试、任务文档和证据文档属于预期范围。
3. 确认 `.cache` 证据保留但通常不提交。
4. 不提交临时文件、发布产物或本机绝对路径缓存。
5. 提交 T16-1 改动。
6. 提交后重新执行 `git status` 和 `git rev-parse HEAD`。

验收：

- 工作树干净，或仅剩明确忽略的 `.cache`。
- 存在可复现 commit。
- 记录新 HEAD。
- 没有回退用户改动。

建议证据：

```text
docs/evidence/T16-RELEASE_BASELINE_20261212.md
```

### 2026-12-12 执行记录

阶段 1 通过。

```text
Original HEAD: aa271823affd2077a7e01ea6de902867ed88d59f
T16-1 commit: 72ccfa60fdd473ae83f4556d6b99861037d54904
T16-1 tree: 6d47e58c60f5348a3b943f5f8da8ea8785051a1b
Post-commit status: clean
Untracked files: 0
```

证据：

```text
docs/evidence/T16-RELEASE_BASELINE_20261212.md
```

阶段 2-4 必须从上述源码树生成。`.cache` 证据保持忽略状态并由基线证据记录哈希。

## 7. 阶段 2：完整自动化和构建验证

目标：从冻结 commit 验证全部测试、Web 构建和 Electron 构建。

执行：

```powershell
npx vitest run
npm run test:scripts
npm run test:scenarios
npm run test:electron
npm run test:e2e
npm run test:electron-window
npm run audit:localization-quality
npm run extract-strings -- --check
npm run lint-locales
git diff --check
```

构建：

```powershell
npm run build
npm run electron build
```

额外检查：

```powershell
npx biome check .
```

注意：

- `npm run lint` 会写文件，只读验证使用 `npx biome check .`。
- Playwright 或 Electron 测试若需要 GUI 或下载浏览器，按环境要求申请权限。
- 任何失败必须先定位，不得通过减少测试范围规避。

验收：

- 全量 Vitest 通过。
- 脚本、场景、Electron、Web E2E 和 Electron 窗口测试通过。
- Web 构建成功。
- Electron main/preload/renderer 构建成功。
- 本地化审计、字符串、locale 和 Biome 检查通过。
- 八套风格视觉抽检无回归。

建议证据：

```text
docs/evidence/T16-RELEASE_FULL_VALIDATION_20261212.md
docs/evidence/T16-RELEASE_FULL_VALIDATION_20261212.json
```

### 2026-12-12 执行记录

阶段 2 通过。

```text
T16-1 source commit: 72ccfa60fdd473ae83f4556d6b99861037d54904
Validation fix commit: 08402d03fef2aa712de033787c221a680a27768e
Final source HEAD: de1906296093a272abc3e9495201819097912a6c
Final source tree: fb19807ee4434064ebd02c31561e350ef44c1450
```

结果：

```text
Vitest: 258 files / 3177 tests / 0 failed
Scripts: 91/91
Scenarios: 123 passed, 1 skipped
Electron unit: 9/9
Web E2E: 43/43
Electron window: 4/4
Web build: pass
Electron main/preload/renderer build: pass
Biome: pass (2 existing infos)
```

环境说明：

- Playwright Chromium 下载被 CDN 重置，使用系统 Chrome。
- 内建 preview server 收尾偶发不退出，完整 43 项 E2E 改用独立 `vite preview` 和同一生产 `dist`。
- Biome 使用 `--line-ending=auto` 适配 Windows CRLF。

八套风格视觉抽检通过，各 3598 个预览且全部为唯一汉字。Toria 仅用于补充视觉抽检。

证据：

```text
docs/evidence/T16-RELEASE_FULL_VALIDATION_20261212.md
docs/evidence/T16-RELEASE_FULL_VALIDATION_20261212.json
.cache/t16-release-eight-style-visual/
```

## 8. 阶段 3：官方 1.160.0 地图保存往返

目标：验证真实官方地图在 Web 和 Electron 中保存、关闭、重载后，源数据不变，中文名可恢复。

输入：

- 用户提供或确认的官方 1.160.0 地图。
- Toria 地图只能作为补充，不能替代官方地图往返。

流程：

1. 打开官方地图。
2. 记录地图标题、实体名称、标签、记录和关键统计哈希。
3. 生成八套风格预览。
4. 确认一套中文名。
5. 保存 `.map`。
6. 完全关闭应用。
7. 重新载入保存文件。
8. 比较源字段和关键数据。
9. 检查 `localizedNames.zh`、`zhPreview`、`zhOverride` 和旧预览回退。
10. Web 和 Electron 各执行一次。

验收：

- 地图标题、源名称、标签、记录、生成数据和结构不变化。
- 只新增或保留允许的 `localizedNames.*`。
- 已确认中文名可读。
- 预览可重新生成。
- 旧预览不会导致错误读取或覆盖已确认名称。

建议证据：

```text
docs/evidence/T16-EXTERNAL_ROUNDTRIP_20261212.md
docs/evidence/T16-EXTERNAL_ROUNDTRIP_20261212.json
```

### 2026-12-12 执行记录

阶段 3 通过。

官方地图不是 Toria，而是从精确标签 `official-v1.160.0` 导出官方源码、构建官方 1.160.0 程序后生成：

```text
Official commit: 9c82602cf70f9f257fa0054c08446eebd5903557
Official tree: b9958613dfea60ba9979f1577cb29be244f2d242
Seed: t16-official-160-roundtrip
Baseline SHA-256: D79C0A75D39045AE20EC8D5A8C09F26D2E4179F5293F23C181E42FD38115D7B5
```

Web 和 Electron 均完成：

```text
8 styles generated
state:1 Guillenia confirmed as 长河公国
saved, fully closed and reloaded
source records/settings unchanged after stripping allowed localizedNames
confirmed name preserved
old preview fallback preserved
no page errors
```

证据：

```text
docs/evidence/T16-EXTERNAL_ROUNDTRIP_20261212.md
docs/evidence/T16-EXTERNAL_ROUNDTRIP_20261212.json
.cache/t16-external-roundtrip/
```

## 9. 阶段 4：Windows 测试安装器

目标：先生成测试安装器，完成安装、运行、保存和卸载验证。

构建：

```powershell
npm run electron -- dist --win --x64 --publish never
```

预期产物：

```text
release/fmg-zh-CN-1.160.0-win-x64.exe
```

验证：

- 可修改安装目录。
- 桌面和开始菜单快捷方式正确。
- 程序能启动。
- 中文字体、图标和地图加载正常。
- Web 和 Electron 渲染无空白。
- 地图保存和重载正常。
- 卸载行为合理。
- 检查安装包签名状态并记录。

x64 通过后再评估：

```powershell
npm run electron -- dist --win --arm64 --publish never
```

不得使用 `--publish always`。

建议证据：

```text
docs/evidence/T16-WINDOWS_INSTALLER_20261212.md
docs/evidence/T16-WINDOWS_INSTALLER_20261212.json
```

## 10. 阶段 5：关闭剩余发布门禁

目标：在阶段 1-4 全部通过后，确认正式发布候选。

检查：

- T16-4 locale 和用户可见文案。
- T16-5 旧预览说明和读取契约。
- T16-6 Windows 发布候选。
- 版本号 `1.160.0`。
- 发布说明和变更记录。
- 安装器文件哈希。
- GitHub Release 草稿内容。
- 是否需要 arm64/x64 双包。
- 是否允许签名、上传和发布。

只有用户明确确认后才能：

- 生成正式发布包。
- 上传 GitHub Release。
- 发布更新源。

## 11. 完成定义

正式发布候选必须同时满足：

- 干净 commit 和可复现 HEAD。
- 全量测试、E2E、Electron 测试通过。
- Web 和 Electron 正式构建通过。
- 官方 1.160.0 地图双端往返通过。
- Windows x64 安装器安装/运行/卸载通过。
- 八套风格视觉验收通过。
- locale、旧预览和契约检查通过。
- 发布说明、版本号和文件哈希完整。
- 用户明确批准发布。

## 12. 当前不要做的事

- 不要从当前脏工作树直接发布。
- 不要只因为 T16-1 完成就上传 Release。
- 不要把本地化抽样 100% 写成历史 240/66 全量通过。
- 不要删除 v28/v29/v30/v31/v32/v33/v35/v37/v38 等历史证据。
- 不要在阶段 2 失败时继续打包。
- 不要在没有官方地图往返的情况下发布候选。

## 13. 建议新对话开场

```text
继续执行 T16 发布验证。
工作树：C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
先完整读取 docs/HANDOFF_T16_RELEASE_VALIDATION_20261212.md，
然后从阶段 1 开始，完成阶段 1-5。保留所有证据，不从脏工作树直接发布。
```
