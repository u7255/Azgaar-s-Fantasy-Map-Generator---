# T16-1 软失败阶段化重构计划

日期：2026-12-12

状态：待执行

工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
```

分支：

```text
feat/fmg-1.160.0-sync
```

## 1. 目标

本阶段不追求把 1820 条软失败全部自然化，而是先把显示词干软失败稳定压到 `800` 条以内，同时保持：

- 全图硬失败为 `0`。
- 后缀集中组为 `0`。
- 人工名字库和高分人工建议不被覆盖。
- 同一来源、风格和实体键始终生成相同结果。
- 八套风格的自然度和时代感不出现明显回退。
- 不通过关闭审计、删除证据或把真实碰撞改成“忽略”来虚假达标。

本阶段结束后，剩余问题留给后续音译、形态学和更大词库版本。

## 2. 当前基线

人工名字库接入后的当前结果：

| 指标 | 当前值 |
| --- | ---: |
| 带预览实体 | 3595 |
| 硬失败 | 0 |
| 后缀集中组 | 0 |
| 软失败 | 1820 |
| 异源重复组 | 1491 |
| 双来源重复组 | 1170 |
| 同源自然复用组 | 106，未计软失败 |

实体分布：

| 类型 | 软失败 |
| --- | ---: |
| 城镇 | 1248 |
| 路线 | 408 |
| 省份 | 89 |
| 军团 | 34 |
| 市场 | 21 |
| 河流 | 8 |
| 标记 | 7 |
| 区域 | 5 |

启发式原因分布：

| 原因 | 软失败贡献 |
| --- | ---: |
| 同源较长前缀 | 640 |
| 同源较短前缀 | 386 |
| 共享来源词 | 339 |
| 音译直接塌缩 | 228 |
| 类型或结构变体 | 218 |

现有证据：

```text
.cache/t16-1-duplicate-stem-analysis-20261212-v18-full.json
.cache/t16-1-live-quality-audit-20261212-v23-full-analysis.json
docs/evidence/T16-1_SOFT_FAILURE_ANALYSIS_20261212.md
docs/evidence/T16-1_MANUAL_NAME_LIBRARY_REVIEW_20261212.md
```

## 3. 核心判断

不整体重写音译器。采用四层重构：

1. 来源分析层：识别修饰词、专名主体、类型词和形态后缀。
2. 词根身份层：区分自然同源复用和真实异源碰撞。
3. 候选生成层：音节变音、修饰词语义化、受控音节移动。
4. 批量分配层：每个冲突组保留一个主名，只对冲突方生成可读变体。

三个用户设想的使用顺序：

1. 高频音节变音，最先执行。
2. 受控部分音节移动，作为第二级回退。
3. 时代化军团兵种后缀，作为质量增强，不作为主要降数手段。

## 4. 非目标

本阶段不做：

- 整体替换现有转写引擎。
- 全量随机重排所有名称。
- 使用 `Math.random()` 或依赖地图遍历顺序。
- 自动确认中文名。
- 修改用户已填写的人工评分。
- 删除或覆盖 v17、v18、v20、v21、v22、v23 等证据。
- 为了降低软失败数量而取消完整名称唯一性。
- 在达到目标前打包、发布或上传。
- 修复已知 Windows model/icon-sets 基线失败，除非另立任务。

## 5. 目标指标

### 5.1 必须通过

| 门禁 | 目标 |
| --- | --- |
| 全图硬失败 | 0 |
| 后缀集中组 | 0 |
| 显示词干软失败 | `< 800` |
| 人工名字覆盖被改写 | 0 |
| 非确定性输出 | 0 |
| 完整中文名称重复 | 0 |
| 相邻叠字 | 0 |
| 非汉字输出 | 0 |
| 超过实体硬长度 | 0 |

### 5.2 语言质量

在本阶段开始前已有 65/66 条人工评分：

- 平均分 `4.585`。
- 4/5 分比例 `93.85%`。
- 无 1 分或 2 分。

阶段实施后仍需满足：

- 人工抽样平均分不低于 `4.0`。
- 4/5 分比例不低于 `85%`。
- 新引入变体不得出现明显无意义音节。
- 同一来源不能因为重复生成而出现多个随机结果。

### 5.3 性能

在不增加网络依赖的前提下：

- 3595 个实体全量重新生成不出现明显卡顿。
- 单次全图预览生成时间相对当前基线不得增加超过 30%。
- 批量分配不得依赖实体输入顺序。

## 6. 目标架构

### 6.1 来源分析器

新增模块建议：

```text
src/model/localization/source-name-analyzer.ts
src/model/localization/source-name-morphology.ts
```

输出结构建议：

```ts
interface AnalyzedSourceName {
  normalized: string;
  language: "polish" | "lithuanian" | "finnish" | "germanic" | "romance" | "english" | "unknown";
  modifiers: string[];
  head: string;
  typeWords: string[];
  morphology: {
    derivationalPrefix?: string;
    derivationalSuffix?: string;
    stem: string;
  };
  rootFamilyKey: string;
}
```

首轮只实现可确认规则：

- 结构词：`Ziemia / Kraina / Miasto / Gród / route / trail / lane / track / passage / water way`。
- 修饰词：`Nowa / Stary / Czarna / Biała / Wielka / Mała / The Echoing / The Sacred`。
- 波兰语后缀：`-ów / -owo / -owice / -ice / -iec / -ska / -ski`。
- 立陶宛语后缀：`-iškiai / -iškis / -ava / -iūnai / -ai`。
- 芬兰语后缀：`-järvi / -la / -lä / -nen / -mäki / -vaara`。

### 6.2 词根身份

`rootFamilyKey` 只用于碰撞判断，不直接显示给用户。

规则：

- 先规范大小写、空白、连线。
- 去除实体类型词和结构词。
- 识别同词根派生后缀。
- 保留专名主体和区分性修饰词。
- 人工覆盖和人工名字库可以显式指定 `rootFamilyKey`。

审计输出三类结果：

```text
raw-duplicate-stem
natural-root-family
true-collision
```

发布门禁仍要求显示词干软失败低于 800。`natural-root-family` 只用于解释和后续优化，不能作为唯一达标手段。

### 6.3 音节变体库

新增模块建议：

```text
src/model/localization/syllable-variants.ts
```

数据结构建议：

```ts
interface SyllableVariantRule {
  canonical: string;
  variants: readonly string[];
  language?: readonly string[];
  onset?: readonly string[];
  weight?: number;
}
```

首轮候选：

| 原音节 | 候选变体 |
| --- | --- |
| 斯 | 塞、希、索 |
| 特 | 泰、提、德 |
| 兹 | 泽、齐、西 |
| 阿 | 亚、艾、奥 |
| 尔 | 勒、瑞、里 |
| 伊 | 依、耶、维 |

约束：

- 不全局替换。
- 只在词干碰撞后启用。
- 人工名字库优先。
- 不同语言允许的变体不同。
- 每个候选都必须重新经过长度、叠字、汉字和风格检查。
- 选择结果必须确定性。

### 6.4 受控部分音节移动

只允许有限操作：

1. 相邻两个音节交换。
2. 末尾一个音节移动到首音节之后。
3. 首辅音簇与后一音节的合法重组。
4. 保留至少一个原始音节作为可辨识锚点。

禁止：

- 全名字符洗牌。
- 超过两个音节的移动。
- 对单词名称反复递归打乱。
- 对人工名字库覆盖项打乱。

所有移动使用确定性盐值：

```text
hash(mapSeed | styleId | entityType | entityKey | normalizedSource)
```

桶顺序示例：

1. 基础音译。
2. 单音节变体。
3. 双音节组合变体。
4. 相邻交换。
5. 尾音节移动到首音节后。
6. 最后才使用现有前缀变体。

### 6.5 批量碰撞优化器

建议先在现有 `allocateChineseNames` 内增量实现，不立即拆出独立大模块。

每个候选的代价建议：

```text
cost =
  duplicateStemPenalty * 1000
  + fullNameDuplicatePenalty * 10000
  + hardLengthPenalty * 1000
  + styleMismatchPenalty * 100
  + highFrequencyCharacterPenalty * 10
  + editDistancePenalty
  + lengthPenalty
```

分配规则：

1. 人工覆盖和人工名字库优先。
2. 主实体优先使用基础名称。
3. 同一重复组只修改必要的冲突方。
4. 不因全局频率而修改无冲突主名。
5. 同一来源和实体键结果稳定。
6. 候选耗尽后再使用“东、西、临、白”等前缀。

### 6.6 军团兵种层

新增模块建议：

```text
src/model/localization/unit-title-library.ts
```

兵种标题按风格和时代配置，不全局共用：

- 中世纪：骑兵团、弓兵团、长枪团、骑士团、征召军、雇佣兵团。
- 近代早期：火枪兵团、龙骑兵团、胸甲骑兵团、掷弹兵团、近卫团。
- 工业时代：步枪团、炮兵团、骠骑兵团、工兵团、铁路卫队。
- 现代：步兵旅、装甲团、机械化旅、空降团、守备旅。
- 中国古典：府兵营、边军营、神机营、铁骑营、水师营。
- 中国近代：新军营、巡防营、炮队、马队、标营。
- 中国现代：步兵团、炮兵团、装甲团、守备团、独立旅。

约束：

- 源名已明确 `cavalry / artillery / guard / fleet` 时优先服从语义。
- 未明确兵种时，可按实体键确定性分配，但不得出现与实体类型冲突的“舰队”。
- 兵种标题要与专名争夺长度时，优先保留至少两个专名字符。
- 兵种标题是完整名称成分，审计器必须识别，不能通过“审计器认不出来”降低软失败。

## 7. 分阶段执行

### P0：基线和分类固化

目标：

- 把当前 1820 条软失败按原因、类型、长度、风格和真实碰撞分类。
- 固定阶段基线，后续不得用变化过的统计口径比较。

任务：

1. 增加一个纯 Node 的软失败分类器脚本。
2. 输出 `rawDuplicateStem`、`naturalRootFamily`、`trueCollision`。
3. 固化双来源组、三来源组和同源复用组数量。
4. 建立基线 fixture，至少覆盖：
   - 同源较长前缀。
   - 同源较短前缀。
   - 共享修饰词。
   - 直接音译塌缩。
   - 路线类型变体。
5. 记录当前 3595 实体全图生成耗时。

交付物：

```text
.cache/t16-1-soft-failure-classification-20261212.json
docs/evidence/T16-1_SOFT_FAILURE_BASELINE_20261212.json
```

验收：

- 分类条数与 v18 完整重复组总数一致。
- 分类脚本可重复运行，结果稳定。
- 基线包含 1820 条显示词干软失败。

### P1：上下文音节变音

目标：

- 优先解决双来源碰撞。
- 不修改无冲突主名。

任务：

1. 建立音节变体规则和语言白名单。
2. 在基础音译之后增加 `buildSyllableVariantCandidates()`。
3. 只对碰撞实体生成变体。
4. 以全局字符频率和自然度排序候选。
5. 禁止人工名字库规则被自动变体覆盖。
6. 增加确定性哈希盐值。
7. 增加同输入重复 100 次结果一致测试。
8. 增加“无冲突名称不变化”测试。

预计效果：

- 软失败约降至 `1200-1450`。

验收：

- 至少 250 条双来源软失败消失。
- 硬失败仍为 0。
- 后缀集中仍为 0。
- 人工名字库变更数为 0。

### P2：修饰词语义化与来源形态

目标：

- 解决共享来源词和同源前缀问题。
- 避免只保留 `Nowa / Les / Miasto` 这样的共同词。

任务：

1. 实现 `analyzeSourceName()` 最小版本。
2. 翻译常见修饰词：
   - `Nowa -> 新`
   - `Stara -> 旧`
   - `Czarna -> 黑`
   - `Biała -> 白`
   - `Wielka -> 大`
   - `Mała -> 小`
3. 对英语路线修饰词增加语义候选：
   - `Echoing / Fabled / Sacred / Burning / Silent / Wild`。
4. 识别波兰语、立陶宛语、芬兰语派生后缀。
5. 生成 `rootFamilyKey`，先用于候选择优，再用于审计解释。
6. 增加共享修饰词组测试。

预计效果：

- 软失败约降至 `1000-1150`。

验收：

- 共享来源词类软失败至少减少 100 条。
- `Nowa Włość / Nowa Kraina / Nowa Ziemia` 中至少两个来源得到可区分的完整中文名。
- 语义翻译不造成新的非汉字、超长或后缀集中。

### P3：受控部分音节移动

目标：

- 在音节变体仍碰撞时提供更多候选。
- 限制在可读、可解释的局部移动。

任务：

1. 实现相邻音节交换。
2. 实现尾音节移动到首音节之后。
3. 实现合法的辅音簇重组。
4. 保留锚点音节。
5. 以确定性盐值选择候选。
6. 增加 1000 个随机来源的确定性测试，不使用真正随机源。
7. 增加失败回退测试。
8. 评估编辑距离和中文自然度。

预计效果：

- 软失败约降至 `800-950`。

验收：

- 至少再减少 100 条软失败。
- 新名称不出现相邻叠字或空专名。
- 1000 个来源重复生成结果完全一致。

### P4：批量代价优化和军团兵种层

目标：

- 稳定跨过 `<800`。
- 改善军团时代感和真实感。

任务：

1. 增加候选代价函数。
2. 只修改冲突组中的必要实体。
3. 统计音节和汉字频率，超过阈值时启用低频自然变体。
4. 加入 `unit-title-library.ts`。
5. 覆盖八套风格的兵团标题。
6. 保证 `fleet / naval / ship` 只进入舰队类候选。
7. 检查兵种标题不会被审计器误认为专名主体。

预计效果：

- 软失败稳定在 `650-800`。

验收：

- 全图软失败 `< 800`。
- 军团风格抽样人工评分不低于当前水平。
- 自定义或人工覆盖名称不变。

### P5：审计分层、人工复核和交接

目标：

- 固化结果，防止后续版本回退。
- 为后续 T16-2 留下真实碰撞基线。

任务：

1. 审计同时输出：
   - `rawDuplicateStem`
   - `naturalRootFamily`
   - `trueCollision`
2. 对新增变体生成人工抽样：
   - 至少 80 条，覆盖八套风格。
   - 重点覆盖城镇、路线和军团。
3. 用户完成复评前不宣称语言质量最终通过。
4. 更新交接文档和进度 JSON。
5. 保留所有阶段 `.cache` 证据。

交付物：

```text
docs/evidence/T16-1_SOFT_FAILURE_STAGE_RESULTS_20261212.json
docs/evidence/T16-1_VARIANT_MANUAL_REVIEW_20261212.md
docs/HANDOFF_T16-1_SOFT_FAILURE_REFACTOR_20261212.md
```

验收：

- 硬失败 0。
- 后缀集中组 0。
- 显示词干软失败 `<800`。
- 人工抽样完成或明确标记待复评。
- 所有报告可重建。

## 8. 候选选择伪代码

```ts
function buildCandidates(source, run, context) {
  const manual = getManualNameRule(...);
  if (manual) return trustedManualCandidates(manual);

  const analyzed = analyzeSourceName(source, run.style);
  const base = buildBaseSuggestion(analyzed, run);
  const candidates = [base];

  candidates.push(...buildSemanticModifierCandidates(analyzed, run));
  candidates.push(...buildSyllableVariantCandidates(base, analyzed, run));
  candidates.push(...buildPartialSyllableMoveCandidates(base, analyzed, run));
  candidates.push(...buildUnitTitleCandidates(analyzed, run));

  return rankCandidates(candidates, context);
}
```

批量选择：

```ts
for (const request of sortedRequests) {
  const candidates = buildCandidates(request.source, run, globalFrequency);
  const selected = chooseLowestCostFreeCandidate(candidates, occupied, frequency);
  reserve(selected);
}
```

## 9. 测试计划

### 9.1 每个阶段

```powershell
node node_modules/typescript/bin/tsc --noEmit
npx vitest run src/model/localization
npm run test:scripts
npm run audit:localization-quality
npm run extract-strings -- --check
git diff --check
```

### 9.2 本地化专项

必须覆盖：

- 同源派生词不误伤人工名字库。
- 无冲突名称保持不变。
- 双来源碰撞只修改冲突方。
- 三来源碰撞仍能产生唯一结果。
- 同一输入重复生成结果一致。
- 人工覆盖优先级最高。
- 不同风格对相同来源可以使用不同变体。
- 路线类型词不进入专名主体。
- 军团兵种标题不产生舰队误用。
- 新候选不超过实体硬长度。
- 新候选只含汉字。
- 新候选没有相邻叠字。

### 9.3 全图验证

每一阶段都要：

1. 启动本地预览。
2. 重新生成 Toria 八套预览。
3. 保存新的硬失败、软失败和集中度证据。
4. 不得覆盖旧版本文件。
5. 停止预览进程。

建议文件名：

```text
.cache/t16-1-live-quality-audit-20261212-v24-p1.json
.cache/t16-1-duplicate-stem-analysis-20261212-v19-p1.json
.cache/t16-1-live-quality-audit-20261212-v25-p2.json
.cache/t16-1-duplicate-stem-analysis-20261212-v20-p2.json
```

实际版本号按执行时已有编号递增。

## 10. 风险与控制

### 风险 1：随机打乱损害自然度

控制：

- 不使用真正随机。
- 只做局部音节操作。
- 每阶段人工抽检。
- 失败候选直接丢弃。

### 风险 2：为降低软失败而制造无意义名字

控制：

- 代价函数优先自然度和可辨识度。
- 人工名字库不可被覆盖。
- 每阶段保留名称变化清单。
- 人工平均分低于 4.0 时暂停进入下一阶段。

### 风险 3：审计分类掩盖真实碰撞

控制：

- 同时保留 `rawDuplicateStem` 和 `trueCollision`。
- `naturalRootFamily` 不能替代完整名称唯一性。
- 发布门禁仍要求显示词干软失败 `<800`。

### 风险 4：批量选择依赖输入顺序

控制：

- 固定实体排序：类型、实体键、来源。
- 使用确定性哈希。
- 增加乱序输入测试。

### 风险 5：变体规则过拟合 Toria

控制：

- 新规则必须基于语言音节或形态模式，不写完整地图专属名称。
- 至少增加一组非 Toria fixture。
- 人工名字库只保存高置信度特例。

### 风险 6：性能下降

控制：

- 每阶段记录全图耗时。
- 候选数量上限：每个实体默认不超过 32 个。
- 音节变体缓存。
- 频率统计按风格和实体类型分桶。

### 风险 7：军团兵种标题被审计误判

控制：

- 同步扩展实体结尾解析。
- 兵种标题作为显式结构化字段，不做字符串碰运气。
- 保持 `fleet` 语义隔离。

## 11. 阶段停止和回退条件

任一阶段出现以下情况时停止并回到上一阶段：

- 硬失败大于 0。
- 后缀集中组大于 0。
- 人工覆盖被修改。
- 同一输入生成结果不一致。
- 非汉字、超长或相邻叠字新增。
- 人工复核平均分低于 4.0。
- 4/5 分比例低于 85%。
- 全图耗时增加超过 30% 且无明确优化方案。

回退只回退本阶段新增的候选层，不回退用户已有修改，不使用 `git reset --hard`。

## 12. 推荐立即执行顺序

1. 完成 P0 分类器和基线 fixture。
2. 实现 P1 音节变体和碰撞方定向替换。
3. 跑 Toria 全图，比较是否达到约 `1200-1450`。
4. 只有 P1 达标后进入 P2 修饰词语义化。
5. P2 达标后进入 P3 部分音节移动。
6. P4 再处理军团兵种和代价优化。
7. P5 生成人工抽样，不在用户复评前关闭语言门禁。

## 13. 完成定义

本计划完成必须同时满足：

- 提交或待提交改动范围清晰。
- 新增规则有单元测试。
- 八套风格矩阵通过。
- 本地化测试通过。
- 脚本测试通过。
- 金样本和负样本门禁通过。
- Toria 全图硬失败为 0。
- Toria 全图后缀集中为 0。
- Toria 全图显示词干软失败低于 800。
- 人工名字库和人工覆盖未被改写。
- 新旧全图证据并存。
- 生成结果确定性测试通过。
- 新变体人工抽样完成或明确标记待复评。
