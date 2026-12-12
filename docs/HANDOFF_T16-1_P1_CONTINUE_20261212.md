# T16-1 P1 继续工作交接

日期：2026-12-12

状态：P1 技术门禁已通过，等待人工复评 58 条合并样本。

## 1. 工作位置

项目根目录：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目
```

当前工作树：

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

冻结工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source
```

冻结工作树不得读取后修改、不得 reset、不得重建分支。

预览服务当前已停止。

## 2. 新对话先读

按顺序读取：

```text
docs/HANDOFF_T16-1_P1_CONTINUE_20261212.md
docs/evidence/T16-1_P1_COMPLETION_20261212.md
docs/evidence/T16-1_P1_COMPLETION_20261212.json
docs/evidence/T16-1_P1_CONSOLIDATED_RESCORE_20261212.md
docs/tasks/T16-1_SOFT_FAILURE_STAGED_REFACTOR_PLAN_20261212.md
docs/evidence/T16-1_SOFT_FAILURE_BASELINE_20261212.json
```

然后检查：

```text
.cache/t16-1-live-quality-audit-20261212-v28-p1-reviewed4.json
.cache/t16-1-duplicate-stem-analysis-20261212-v23-p1-reviewed4.json
.cache/t16-1-preview-timing-20261212-p1.json
```

## 3. 开始前命令

```powershell
cd C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
git status --short --branch
git log --oneline --decorate -5
git rev-parse HEAD
node node_modules/typescript/bin/tsc --noEmit
npx vitest run src/model/localization
npm run test:scripts
npm run audit:localization-quality
git diff --check
```

预期：

- 工作树仍有大量未提交改动。
- TypeScript 通过。
- 本地化 Vitest：21 个文件、456 项通过。
- 脚本测试：90/90。
- 金样本 640/640。
- 负样本 192/192。
- 历史 Toria 修复前基线仍显示 8 硬失败、118 软失败，这是固定历史基线，不是当前全图结果。
- `git diff --check` 通过。

## 4. 当前全图结果

最终 P1 证据：

```text
.cache/t16-1-live-quality-audit-20261212-v28-p1-reviewed4.json
.cache/t16-1-duplicate-stem-analysis-20261212-v23-p1-reviewed4.json
```

| 指标 | P0 | P1 |
| --- | ---: | ---: |
| 硬失败 | 0 | 0 |
| 后缀集中组 | 0 | 0 |
| 异源软失败 | 1820 | 0 |
| 全图预览耗时 | 41203.9 ms | 39268.6 ms |

P1 已达到并超过本版本 `<800` 软失败目标，且性能改善约 4.7%。

不能因为软失败为 0 就直接关闭语言质量门禁。P1 改变了 44 个抽样名称，人工复评尚未完成。

## 5. P0 已完成内容

P0 新增：

```text
scripts/classify-localization-soft-failures.mjs
scripts/classify-localization-soft-failures.test.mjs
scripts/measure-localization-preview.mjs
tests/fixtures/localization/soft-failure-classification.json
```

P0 分类器与审计严格对账：

```text
reportedSoftFailures: 1820
rawDuplicateStem: 1820
groupCount: 1491
reconcilesReported: true
```

原因分类：

| 分类 | 软失败 |
| --- | ---: |
| 同源较长形态 | 633 |
| 同源较短前缀 | 386 |
| 共享修饰词碰撞 | 351 |
| 类型或结构变体 | 230 |
| 直接音译塌缩 | 220 |

词根关系：

| 关系 | 软失败 |
| --- | ---: |
| 自然同源族 | 1249 |
| 需要复核 | 351 |
| 真实碰撞 | 220 |

P0 证据：

```text
docs/evidence/T16-1_P0_COMPLETION_20261212.md
docs/evidence/T16-1_P0_COMPLETION_20261212.json
docs/evidence/T16-1_SOFT_FAILURE_BASELINE_20261212.json
```

## 6. P1 已完成内容

### 6.1 上下文音节变体

文件：

```text
src/model/localization/syllable-variants.ts
src/model/localization/syllable-variants.test.ts
```

规则：

- 只在发生碰撞时启用。
- 最多替换两个音节。
- 优先使用当前实体类型里频率较低的音节。
- 禁止相邻叠字、非汉字和空词干。
- 使用确定性哈希，不使用 `Math.random()`。

### 6.2 分配器重构

文件：

```text
src/model/localization/transliteration-engine.ts
```

关键行为：

- 词干占用从 `Set<stem>` 改为“stem -> source identity set”。
- 同一来源可以自然复用词干。
- 不同来源词干碰撞时才生成变体。
- 音节变体优先于机械前缀。
- 前缀回退保留实体后缀，不截断“河、林、草原、湿地”等类型。
- 国家继续优先保持国号多样性和完整名称唯一。
- 碰撞候选上限 1024，只对冲突实体生成。

### 6.3 高分名称库

文件：

```text
src/model/localization/reviewed-name-library.json
scripts/build-reviewed-name-library.mjs
```

从 240 条首轮评分和 66 条复评分数中提取：

- 193 个 4/5 分名称。
- 192 条高分规则。
- 高分规则带 `reviewed: true`。
- 高分名称作为第一候选。
- 重复来源发生完整名称冲突时仍允许生成唯一变体。

重新生成命令：

```powershell
npm run build:reviewed-name-library
```

### 6.4 人工精修名字库

文件：

```text
src/model/localization/manual-name-library.ts
```

原有 59 条人工名字规则继续作为最高优先级。

P1 后人工精修库对应样本变化数为 0。

## 7. 人工评分当前状态

### 7.1 首轮 240 条

首轮评分仍保存在：

```text
docs/evidence/T16-1_MANUAL_LANGUAGE_SAMPLES_20261210.md
```

这些评分对应旧名称，不能直接用于 P1 新名称。

### 7.2 66 条复评

文件：

```text
docs/evidence/T16-1_RESCORE_MANUAL_FORMATTED_20261211.md
```

历史结果为：

- 已评 65。
- 未评 1。
- 平均 4.585。
- 4/5 分比例 93.85%。

由于后续名字库和 P1 又修改了部分名称，这组结果只能作为历史上下文。

### 7.3 合并后续复评

最终待评文件：

```text
docs/evidence/T16-1_P1_CONSOLIDATED_RESCORE_20261212.md
```

条目数：58。

当前评分：

- 已评 0。
- 空白 58。

必须只按该文件中的“当前建议中文”评分，不能沿用旧名称评分。

## 8. 新对话第一项判断

先检查合并复评文件是否已填写：

```powershell
node -e "const fs=require('fs');const s=fs.readFileSync('docs/evidence/T16-1_P1_CONSOLIDATED_RESCORE_20261212.md','utf8');const vals=s.split(/\r?\n/).filter(x=>x.startsWith('- **评分（1-5）：**')).map(x=>x.slice('- **评分（1-5）：**'.length).trim());console.log({entries:vals.length,blank:vals.filter(x=>x.includes('____')).length,scored:vals.filter(x=>/^[1-5]$/.test(x.replaceAll('*','').replaceAll('_','').trim())).length})"
```

如果仍为 0 条已评：

- 不要修改名称。
- 把 58 条按原始格式列成表格发给用户。
- 等待用户复评。

如果已经填写：

- 统计平均分、4/5 分比例、分风格、分实体类型和低于 3 分样本。
- 只针对真实低分继续修改。
- 不得自动改写用户评分。

## 9. 复评通过后的下一步

人工复评通过后：

1. 更新 P1 状态为 closed。
2. 更新进度 JSON。
3. 保留 v28、v23 和 P1 耗时证据。
4. 开始 P2。

P2 内容：

- 来源名称分析器。
- 修饰词语义翻译。
- 波兰语、立陶宛语、芬兰语形态后缀。
- `rootFamilyKey`。
- 共享来源词消歧。

P2 仍以显示词干软失败 `<800` 为约束，但当前 P1 已是 0，P2 不得回升。

## 10. P2 首轮任务

建议按以下顺序：

1. 新建 `source-name-analyzer.ts`。
2. 支持 `Nowa / Stara / Czarna / Biała / Wielka / Mała`。
3. 支持 `route / trail / lane / path / way / passage` 类型词。
4. 支持波兰语 `-ów / -owice / -owo / -ice`。
5. 支持立陶宛语 `-iškiai / -iškis / -ava / -iūnai`。
6. 支持芬兰语 `-järvi / -la / -lä / -nen`。
7. 先只用于候选排序和解释，不直接改变审计结果。
8. 人工名字库和高分名称库继续优先。

## 11. 全图复核方法

启动预览：

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
```

只读质量审计：

```powershell
node .cache\live-map-quality-audit.mjs
```

如果需要完整重复组：

- 复制 `.cache/t16-1-duplicate-stem-analysis-20261212-v23-p1-reviewed4.mjs`。
- 修改新脚本的 `OUTPUT` 和 `LIVE_OUTPUT`。
- 使用新版本号。
- 不得覆盖 v23 或 v28。

完成后停止 5173 服务。

## 12. 性能基线

P1：

```text
总耗时：39268.6 ms
```

| 风格 | 耗时 |
| --- | ---: |
| 西部中世纪 | 1236.5 ms |
| 西部近代早期 | 3271.7 ms |
| 西部工业时代 | 2993.4 ms |
| 西部现代 | 3487.2 ms |
| 中国古典 | 8699.8 ms |
| 中国近代 | 8451.0 ms |
| 中国现代 | 8759.2 ms |
| 中斯拉夫混合 | 2369.8 ms |

P2 总耗时不得比 P1 增加超过 30%。

## 13. 关键代码文件

```text
src/model/localization/syllable-variants.ts
src/model/localization/syllable-variants.test.ts
src/model/localization/manual-name-library.ts
src/model/localization/reviewed-name-library.json
src/model/localization/transliteration-engine.ts
src/model/localization/name-style-matrix.test.ts
src/model/localization/transliteration-dictionary.ts
```

关键脚本：

```text
scripts/build-reviewed-name-library.mjs
scripts/classify-localization-soft-failures.mjs
scripts/classify-localization-soft-failures.test.mjs
scripts/measure-localization-preview.mjs
scripts/localization-quality-audit.mjs
```

## 14. 重要证据

最终 P1：

```text
.cache/t16-1-live-quality-audit-20261212-v28-p1-reviewed4.json
.cache/t16-1-duplicate-stem-analysis-20261212-v23-p1-reviewed4.json
.cache/t16-1-preview-timing-20261212-p1.json
```

P0：

```text
.cache/t16-1-soft-failure-classification-20261212.json
.cache/t16-1-preview-timing-20261212.json
docs/evidence/T16-1_SOFT_FAILURE_BASELINE_20261212.json
```

完整人工名字库审查：

```text
docs/evidence/T16-1_MANUAL_NAME_LIBRARY_REVIEW_20261212.md
docs/evidence/T16-1_MANUAL_NAME_LIBRARY_REVIEW_20261212.json
```

## 15. 当前未提交范围

工作树仍包含未提交代码、测试和文档。

不要 reset、rebase、checkout 或重建分支。

不要删除：

- `docs/evidence/`
- `.cache/t16-1-*`
- `tests/fixtures/localization/`
- 人工评分和备注

## 16. 禁止事项

- 不修改冻结工作树。
- 不 reset、rebase、重建分支。
- 不覆盖人工评分。
- 不把旧评分套到 P1 新名称。
- 不删除或覆盖 `.cache` 证据。
- 不自动确认中文名。
- 不为了软失败指标修改审计通过条件。
- 不在人工复评前声称语言质量最终通过。
- 不在全部 T16 验收前打包、发布或上传。

## 17. 已知风险

### 17.1 P1 结果过强

软失败为 0，低于目标 800。当前结果通过“不同来源词干唯一”实现，但仍可能有个别名称自然度下降。

处理：

- 依赖 58 条人工复评。
- 只针对低分类型收紧变体规则。
- 不回退全部 P1。

### 17.2 同源多实体的高分名称

同一来源在地图上有多个实体时，不能全部共享同一个完整名称。高分名称作为第一候选，后续实体使用唯一变体。

### 17.3 高分名称库作用域

高分库按“风格 + 实体类型 + 来源”定位。若未来地图有大量同源实例，仍可能触发变体。

## 18. 新对话推荐开场操作

1. 读取本文件。
2. 执行开始前命令。
3. 检查 58 条合并复评文件。
4. 如果用户尚未评分，列出表格等待评分。
5. 如果已经评分，汇总并继续处理低分项。
6. 人工复评通过后才进入 P2。

## 19. 不得误报

当前可以说：

- P1 技术门禁通过。
- 全图硬失败为 0。
- 全图后缀集中为 0。
- 全图异源软失败为 0。
- P1 性能通过。
- P1 人工复评待完成。

当前不能说：

- 全部语言质量最终通过。
- 官方 1.160.0 外部往返通过。
- Web/Electron 构建通过。
- Windows 安装器通过。
- T16 全部完成。
