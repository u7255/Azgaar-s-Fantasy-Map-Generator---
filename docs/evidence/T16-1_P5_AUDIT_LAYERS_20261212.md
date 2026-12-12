# T16-1 P5 审计分层与人工抽样

日期：2026-12-12

状态：已关闭，技术、分层和人工语言门禁通过

## 审计分层

`auditCollection()` 现在为每条结果提供：

```json
{
  "rawDuplicateStem": true,
  "naturalRootFamily": true,
  "trueCollision": false
}
```

同时输出汇总与分组：

- `duplicateLayerSummary`
- `duplicateGroups`

现有 `duplicate-stem` 失败判定、阈值和通过条件未改变。

## 最终全图结果

- v38：八套风格各 3595 条，共 28760 条全部通过。
- 硬失败：0。
- 异源软失败：0。
- 后缀集中组：0。
- raw duplicate stem：142 组，371 条。
- natural root family：142 组，371 条。
- true collision：0 组，0 条。
- needs review：0 组。
- 最终耗时：42356.0 ms。
- 相对 P1 39532.4 ms：增加约 7.14%。

## 人工抽样

[T16-1_P5_VARIANT_MANUAL_REVIEW_20261212.md](T16-1_P5_VARIANT_MANUAL_REVIEW_20261212.md)

- 总数：80。
- 风格：8/8。
- 城镇：16。
- 路线：16。
- 军团：16。
- 省份、河流、标记、市场：各 8。
- 有效评分：80/80。
- 平均分：5.0。
- 4/5 分比例：100%。

## 验证

```text
TypeScript：pass
本地化 Vitest：23 文件 / 484 项 / 0 失败
脚本测试：91/91
金样本：640/640
负样本：192/192
extract-strings --check：pass
git diff --check：pass
```

## P4 重平衡

全图复核发现 western-modern 军团“团”后缀曾达到 34/57，超过 50% 集中阈值。兵种标题池已改为“旅 / 部队”混合，v38 集中组归零。

该修复使 1 条西部现代 P4 样例发生变化，需人工确认：

```text
第一索罗炮兵部队
```

## 证据

```text
.cache/t16-1-live-quality-audit-20261212-v38-retained-followups-stable.json
.cache/t16-1-duplicate-stem-analysis-20261212-v33-retained-followups-stable.json
.cache/t16-1-preview-timing-20261212-retained-followups.json
```

## 结论

P5 审计分层和保留项技术收口完成。P4 重平衡样例为 5 分；P5 更新后的 80 条变体全部为 5 分。P4、P5 人工语言门禁均已关闭。
