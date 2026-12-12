# T16-1 保留项收口记录

日期：2026-12-12

状态：完成

## 范围

按用户决定，只处理原审查发现中的第 1-4 项；第 5-7 项移出本轮范围。

### 1. 统计口径

T16-1 的“100%”只代表本轮定向复核集：

- P1 的最终唯一术语集。
- P2/P3/P4 的定向变化项。
- P5 的 80 条变体抽样。

不宣称历史 240/66 条全部名称已重新逐条评分。

### 2. rootFamilyKey 统一

`scripts/classify-localization-soft-failures.mjs` 现在直接加载 `source-name-analyzer.ts`：

- 自然根族优先使用共享 `rootFamilyKey`。
- 分类标签仍保留。
- 真实碰撞和需复核关系仍可见。

### 3. P4 统一候选代价

`allocateChineseNames()` 现在使用显式代价：

```text
后缀使用
词干使用
候选顺序
软长度
字符频率
```

权重顺序保证已确认名称和非碰撞选择稳定。

### 4. P3 首辅音簇重组

碰撞回退新增：

- 交换前两个音节的首辅音簇。
- 保留韵核和尾音。
- 重新生成汉字候选。
- 至少保留一个原位锚点。
- 继续经过汉字、叠字和长度过滤。

## 最终全图

- v38：28760 条全部通过。
- 硬失败：0。
- 异源软失败：0。
- 后缀集中组：0。
- raw duplicate stem：142 组 / 371 条。
- natural root family：142 组 / 371 条。
- true collision：0。
- 最终耗时：42356.0 ms。
- 相对 P1 39532.4 ms：增加约 7.14%。

## 人工复核影响

P5 80 条中 79 条名称未变，原 5 分继续有效。

1 条名称发生变化：

```text
Lutosławów
旧：东卢托萨城
新：图洛萨沃城
```

该条已单独复评并以 5 分通过：

```text
docs/evidence/T16-1_P5_VARIANT_RESCORE_V2_20261212.md
```

## 证据

```text
.cache/t16-1-live-quality-audit-20261212-v38-retained-followups-stable.json
.cache/t16-1-duplicate-stem-analysis-20261212-v33-retained-followups-stable.json
.cache/t16-1-preview-timing-20261212-retained-followups.json
```

## 结论

保留项 1-4 已完成技术收口。T16-1 总状态完成。
