# T16-1 软失败阶段化重构交接

日期：2026-12-12

状态：完成

## 当前基线

```text
分支：feat/fmg-1.160.0-sync
HEAD：aa271823affd2077a7e01ea6de902867ed88d59f
工作树：C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
```

全图：八套风格各 3595 条，共 28760 条。

```text
硬失败：0
异源软失败：0
后缀集中组：0
raw duplicate stem：142 组 / 371 条
natural root family：142 组 / 371 条
true collision：0
耗时：42356.0 ms
```

## 已完成阶段

- P1：上下文音节变体、来源感知词干占用、随机遭遇地丰富化。已人工通过。
- P2：来源分析器、波兰修饰词、形态后缀和 rootFamilyKey。已人工通过。
- P3：受控相邻交换和尾字符移动。已人工通过。
- P4：八套风格军团兵种标题、显式兵种、舰队隔离。技术通过。
- P5：审计分层和 80 条跨风格人工抽样。技术通过。

## 人工复核结果

### P4 重平衡

```text
docs/evidence/T16-1_P4_UNIT_TITLES_RESCORE_V2_20261212.md
```

1/1 为 5 分：`第一索罗炮兵部队`。

### P5 变体

```text
docs/evidence/T16-1_P5_VARIANT_MANUAL_REVIEW_20261212.md
```

80/80 为 5 分，包括首辅音簇重组后的更新名称。

## 完成情况

- P4 重平衡样例：通过。
- P5 80 条变体：全部通过。
- P4/P5 状态、阶段结果和进度 JSON：已更新。
- T16-1 软失败阶段：完成。
- 打包、发布或上传尚未执行。

## 关键证据

```text
.cache/t16-1-live-quality-audit-20261212-v38-retained-followups-stable.json
.cache/t16-1-duplicate-stem-analysis-20261212-v33-retained-followups-stable.json
.cache/t16-1-preview-timing-20261212-retained-followups.json
docs/evidence/T16-1_P5_AUDIT_LAYERS_20261212.md
docs/evidence/T16-1_SOFT_FAILURE_STAGE_RESULTS_20261212.json
```
