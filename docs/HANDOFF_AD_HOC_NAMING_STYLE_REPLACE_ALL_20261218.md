# 临时任务交接：命名风格“全部替换”按钮

日期：2026-12-18

状态：待新对话实现

## 1. 工作位置

```text
Worktree:
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync

Branch:
feat/fmg-1.160.0-sync

交接时 HEAD:
0df828befbf7c58f56188774b1bd1e376e5ddc23

状态:
clean
```

当前品牌发布版本为 `2.0.0`，程序内部版本为 `1.160.0`。发布已完成，本任务属于新的后续改进，不沿用原 T16 工作计划。

冻结工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source
```

不得修改冻结工作树。

## 2. 背景与目标

此前为了避免切换命名风格时自动覆盖用户在意的预览，`0900e125` 已移除“切换风格即自动重算全部预览”的行为。

当前行为：

- 在深度本地化面板选择新命名风格时，只更新地图设置并保存。
- 已有 `zhPreview` 保持不变。
- 用户若想整体切换风格，只能逐条点击重新生成，效率低。

目标：

- 保留“切换下拉框本身不覆盖预览”的安全行为。
- 在深度本地化面板中增加显式的“全部替换”操作。
- 用户点击一次后，将所有可重生成的 `zhPreview` 一次性替换为当前所选命名风格。
- 不覆盖已确认名称 `zh`、`zhOverride` 或任何源名称字段。
- 不自动把预览应用为正式名称；正式应用仍由“应用预览”负责。

## 3. 现有实现入口

控制器：

```text
src/controllers/localization-panel.ts
```

当前风格切换逻辑：

```text
localizationNameStyle change:
  options.map.localization.nameStyle = target.value
  Options.save()
  render("Name style updated. Existing previews and confirmed names were not changed.")
```

两个 UI 布局都需要改动：

- refined 面板的操作区
- classic 面板的操作区

现有按钮入口：

```text
localizationGenerateMissing
localizationRegenerateLong
localizationApplyPreviews
localizationUndo
```

模型：

```text
src/model/localization/name-review.ts
```

已有批量方法：

```text
nameReview.regenerateStylePreviews()
```

该方法当前已经：

- 选择 `candidate.slot === "zhPreview"` 且 `canRegenerate` 的行。
- 使用当前 `options.map.localization.nameStyle` 重新分配预览。
- 写入 `zhPreview`，保留其他 `localizedNames` 槽位。
- 在批量写入前建立 undo 快照。

控制器此前已经接入过这个方法，应优先复用，不要重新实现分配逻辑。

## 4. 建议 UI 行为

按钮语义应与“应用预览”明确区分：

```text
中文：全部替换
English: Replace all previews
```

建议要求：

- 仅当存在可替换预览时启用，或在无预览时不显示/禁用。
- 可在切换风格后保留按钮，让用户自行决定是否整体替换。
- 不弹出阻塞式模态框；“全部替换”按钮本身就是明确操作。
- 点击后传回状态消息，例如复用 `Generated {{count}} previews`。
- 若无任何预览被替换，显示明确的无操作消息。
- 支持“撤销上批处理”，继续使用现有 undo 快照。
- refined 与 classic 布局必须保持一致行为。

需要在新对话中确认的细节：

- 按钮是始终显示并禁用，还是只在 `stats.preview > 0` 时显示。
- 文案最终采用“全部替换”还是“全部替换预览”。

## 5. 实现步骤

1. 阅读本交接文档，检查 `git status`、分支和 HEAD。
2. 查看 `localization-panel.ts` 中两个渲染模板、点击处理和风格变更处理。
3. 在 refined 与 classic 操作区增加显式的全部替换按钮。
4. 在点击处理中调用新增控制器方法。
5. 控制器调用 `nameReview.regenerateStylePreviews()`。
6. 仅当 `result.changed > 0` 时调用 `refreshMap()`。
7. 使用 `this.render(...)` 显示结果，并保持 undo 可用。
8. 通过字符串提取更新 `en.json` / `zh.json`。
9. 补齐单元测试并提交。

## 6. 验收与测试

必须覆盖：

```text
1. 仅切换风格，不变更任何已有预览。
2. 点击“全部替换”后，全部可重生成预览切换到当前所选风格。
3. 已确认的 zh / zhOverride 不被改写。
4. 源名称、fullName、seed、ID 和生成数据不变。
5. 预览替换后可撤销。
6. stale、冲突和不可重生成行的行为符合现有模型契约。
7. refined 和 classic 两种 UI 都有入口且行为一致。
8. 没有预览时按钮状态合理。
9. 再次执行结果保持确定性。
```

建议最小命令：

```powershell
node node_modules/typescript/bin/tsc --noEmit
npx vitest run src/model/localization/name-review.test.ts src/controllers/localization-panel.test.ts
npm run test:scripts
node scripts/extract-strings.mjs --check
node scripts/lint-locales.mjs
npx biome check --line-ending=auto src/controllers/localization-panel.ts src/controllers/localization-panel.test.ts src/model/localization/name-review.ts src/model/localization/name-review.test.ts
git diff --check
```

若改动到实际渲染或控制器交互，再补一次 Web/Electron 聚焦烟测。

## 7. 约束

- 不 reset、rebase、checkout 或重建分支。
- 不修改冻结工作树。
- 不删除 `.cache` 证据。
- 不修改已发布 Release、tag `2.0.0` / `v1.160.0` 或已上传资产。
- 不在未获批准时上传、发布或生成新正式包。
- 不改变“确认名称不自动覆盖”和“旧预览安全保留”的既有原则。
- 不修改源名称或生成数据。
- 不引入随机性；同一地图、风格和来源必须保持确定性。
- 不重建整套 T16 阶段计划；如无证据表明回归，只跑受影响范围测试。

## 8. 新对话开场提示

```text
继续处理临时改进：为深度本地化增加“全部替换预览”按钮。

工作树：
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync

分支：
feat/fmg-1.160.0-sync

请先完整读取：
docs/HANDOFF_AD_HOC_NAMING_STYLE_REPLACE_ALL_20261218.md

这是独立于 T16 的新工作，不需要重读或沿用 T16 工作计划。
要求保留“切换风格不自动覆盖旧预览”，新增显式的“全部替换”操作，
一次性把所有可重生成的预览切换到当前命名风格，但不覆盖已确认名称。
完成后补测试、更新 locale、检查工作树并提交。
```

