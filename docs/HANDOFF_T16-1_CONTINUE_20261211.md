# T16-1 继续工作交接

日期：2026-12-11

状态：T16-1 进行中。全图硬失败为 0，后缀集中度为 0。首轮人工评分已完成大部分，针对已修改低分样本的第二轮复评尚未开始。

## 1. 工作位置

项目根目录：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目
```

当前工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
```

当前分支：

```text
feat/fmg-1.160.0-sync
```

当前 HEAD：

```text
aa271823affd2077a7e01ea6de902867ed88d59f
```

冻结工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source
```

冻结分支和提交：

```text
feat/zh-name-style-completion
7d948bb936ee7d83da5589782494ee33f462be58
```

预览服务已停止。不要修改冻结工作树。

## 2. 新对话先读

按顺序读取：

```text
docs/HANDOFF_T16-1_CONTINUE_20261211.md
docs/HANDOFF_T16-1_20261209.md
docs/tasks/T16_FINAL_REPAIR_AND_LANGUAGE_QUALITY.md
docs/evidence/T16-1_QUALITY_PROGRESS_20261211.json
docs/evidence/T16-1_MANUAL_LANGUAGE_SAMPLES_20261210.md
docs/evidence/T16-1_RESCORE_CHANGED_20261211.md
```

然后检查：

```text
.cache/t16-1-live-quality-audit-20261211-v17.json
.cache/t16-1-duplicate-stem-analysis-20261211-v12.json
.cache/live-map-quality-audit.mjs
.cache/t16-1-duplicate-stem-analysis.mjs
```

其中重复词干分析 JSON 较大，应使用结构化解析或分块读取，不要只依赖截断输出。

## 3. 开始前命令

```powershell
cd C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
git status --short --branch
git log --oneline --decorate -5
git rev-parse HEAD
node node_modules/typescript/bin/tsc --noEmit
npm run audit:localization-quality
```

预期：

- 当前改动仍未提交。
- TypeScript 通过。
- 金样本 640/640、负样本 192/192。
- 历史 Toria 修复前基线仍显示 8 个硬失败和 118 个软失败，这是预期历史基线，不是当前全图结果。

## 4. 当前全图结果

地图：

```text
D:/FMG_map/Toria 2026-12-06-23-08.map
```

最新审计：

```text
.cache/t16-1-live-quality-audit-20261211-v17.json
```

结果：

| 风格 | 硬失败 | 软失败 | 后缀集中 |
| --- | ---: | ---: | ---: |
| western-medieval | 0 | 184 | 0 |
| western-early-modern | 0 | 303 | 0 |
| western-industrial | 0 | 521 | 0 |
| western-modern | 0 | 556 | 0 |
| chinese-classical | 0 | 8 | 0 |
| chinese-early-modern | 0 | 8 | 0 |
| chinese-modern | 0 | 4 | 0 |
| mixed-chinese-slavic | 0 | 271 | 0 |

合计：

- 3595 个带预览的实体。
- 硬失败：0。
- 后缀集中组：0。
- 软失败：1855，全部为不同来源的 `duplicate-stem`。

## 5. 已实现修复

### 5.1 语义实体

- 商品使用固定语义词典，不再音译并附加盐、布、粮等商品后缀。
- 标准 biome 使用跨风格固定中文名。
- 常用标记使用自然概念，例如：

```text
Ruined City -> 废墟城
The Good Tavern -> 好酒馆
Pirates -> 海盗营地
House of X -> X家族
X — gemstones mining town -> X宝石矿镇
```

- 固定语义候选不再被后缀候选压过。
- 同名标记仍会通过确定性变体避免完整名称碰撞。

### 5.2 路线

- `lane / trail / path / highway / rail` 会限制到语义兼容后缀。
- 小路不再被分配为“关”。
- `Shadow lane` 映射为“阴影道”，`Infernal route` 映射为“地狱之路”。

### 5.3 军团

- 会剥离 `1st / 2nd / regiment` 等结构。
- 优先翻译括号内的专名。
- 最终名称会补回中文序数。
- 避免把完整军团专名压缩成一个字。

### 5.4 通用名称

- 丢弃 `Ziemia / Kraina / Włość / Terra / Terre` 等通用前置词。
- `Norse` 文化名映射为“诺斯”。
- `shadow` 在普通地名中仍保持“影”，只有在路线固定搭配中使用“阴影道”，避免全局回归。

### 5.5 质量审计

- 后缀表同步生成器实际使用的上下文结尾。
- 同一来源的重复实例不再计为 `duplicate-stem`。
- 不同来源共享词干仍计为软失败。
- 标准 biome 名称即使整个名称就是类型概念，也不再判为缺少专名词干。
- `兵团` 被识别为完整后缀，不再误算为“团”集中。

### 5.6 审计刷新

地图中保存的旧 `zhPreview` 不会被普通读取自动覆盖。

`.cache/live-map-quality-audit.mjs` 和 `.cache/t16-1-duplicate-stem-analysis.mjs` 已显式调用：

```js
nameReview.regenerateStylePreviews()
```

新对话继续全图审计时必须保留这个显式刷新步骤，否则会审计到旧预览。

## 6. 人工评分

原始人工标注：

```text
docs/evidence/T16-1_MANUAL_LANGUAGE_SAMPLES_20261210.md
```

首轮结果：

- 总样本：240。
- 已识别评分：235。
- 未识别/未填评分：5。
- 平均分：4.179。
- 4/5 分比例：74.47%。
- 该结果针对修改前名称，不能直接作为当前名称的最终结论。

5 条未评分样本：

```text
western-early-modern / marker / Ruined Pyramid
western-modern / province / Fronania
western-modern / river / Lėvuo
western-modern / marker / House of Sędziwój
mixed-chinese-slavic / lore / Toria
```

本轮修补实际修改了 240 条原样本中的 92 条。

其中 66 条旧评分不高于 4，已生成第二轮复评文件：

```text
docs/evidence/T16-1_RESCORE_CHANGED_20261211.md
```

第二轮文件每条的“上次建议中文”对应旧评分，“当前建议中文”才是需要复评的新结果。

## 7. 新对话下一步

### 7.1 优先

1. 读取第二轮复评文件。
2. 如果用户已完成 66 条复评，汇总：
   - 每套风格平均分。
   - 每类实体平均分。
   - 4/5 分比例。
   - 仍然低于 3 分的具体样本。
3. 补齐首轮 5 条漏评。
4. 只针对第二轮真实低分项继续修补。

### 7.2 未完成复评时

如果用户尚未填写第二轮评分，可以继续处理明显低分类型，但不要声称语言质量门禁已通过。

优先检查：

- 保留下来的复合状态名和省份名。
- 长文化名的音节压缩。
- 多词标记名的结构和长度。
- 西方军团在批量分配中的专名完整性。

### 7.3 全图复核命令

启动预览：

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
```

另开命令运行：

```powershell
node .cache\t16-1-duplicate-stem-analysis.mjs
```

注意：运行前先把脚本内的 `OUTPUT` 和 `LIVE_OUTPUT` 改成新版本文件名，禁止覆盖已有证据。

单风格快速检查：

```powershell
$env:LIVE_STYLES='western-modern'
node .cache\live-map-quality-audit.mjs
```

完成后停止预览服务。

## 8. 验证基线

本轮已通过：

```text
node node_modules/typescript/bin/tsc --noEmit
npx vitest run src/model/localization
npm run test:scripts
npm run audit:localization-quality
npm run extract-strings -- --check
git diff --check
```

结果：

- 本地化 Vitest：20 个文件、448 项通过。
- 脚本测试：86/86。
- 金样本：640/640。
- 负样本：192/192。
- 字符串提取检查：通过。
- `git diff --check`：通过。

尚未在本轮重新执行：

- 全量 Vitest。
- 全量 Playwright 测试集。
- 官方 1.160.0 外部保存往返。
- Web/Electron 构建。
- Windows 安装器。

不能把这些写成已经通过。

## 9. 当前未提交范围

已修改的跟踪文件主要集中在：

```text
src/model/localization/transliteration-engine.ts
src/model/localization/transliteration-dictionary.ts
src/model/localization/name-styles/*.ts
src/model/localization/*.test.ts
src/model/localization/name-styles/*.test.ts
package.json
```

未跟踪的新增内容：

```text
docs/HANDOFF_T16-1_20261209.md
docs/HANDOFF_T16-1_CONTINUE_20261211.md
docs/evidence/
docs/tasks/
scripts/build-localization-quality-fixtures.mjs
scripts/localization-quality-audit.mjs
scripts/localization-quality-audit.test.mjs
tests/fixtures/localization/
```

不要 reset、rebase、重建分支或覆盖这些改动。

## 10. 禁止事项

- 不修改冻结工作树。
- 不 reset、rebase、重建分支。
- 不重新合并或重新导入官方代码。
- 不删除 `source/release-t12-v1.0.5/`。
- 不清理 `.cache` 中的官方、对比、往返、DPI 或 T16 质量证据。
- 不覆盖用户的人工评分和备注。
- 不为了提高评分而自动确认名称。
- 不把历史基线失败误报为当前全图失败。
- 不在最终语言和视觉验收前打包、发布或上传。
- 不修复两个已知 Windows model/icon-sets 基线失败，除非用户明确要求。

## 11. 关键结论

- T16-1 当前硬门禁通过：全图硬失败为 0。
- 当前后缀集中门禁通过：所有分组均为 0。
- 剩余软失败全部是异源重复词干，不能直接当作“全图已经良好”。
- 首轮人工评分低于最终门禁，但第二轮只复评实际变化的 66 条，工作量已经显著缩小。
- 下一阶段应先收口第二轮评分，再决定是否需要继续修改，或进入 T16-2。
