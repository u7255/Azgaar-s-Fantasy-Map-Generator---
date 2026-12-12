# T16-1 P2 来源修饰词与形态分析

日期：2026-12-12

状态：已关闭，技术、人工语言和性能门禁通过

## 已完成

- 新增 `source-name-analyzer.ts`。
- 识别 `Nowa / Stara / Czarna / Biała / Wielka / Mała` 及常见词形。
- 识别省名结构词 `ziemia / kraina / włość`。
- 路线类型词 `route / trail / lane / path / way / passage` 不进入专名主体。
- 支持波兰语 `-ów / -owo / -owice / -ice / -iec / -ska / -ski`。
- 支持立陶宛语 `-iškiai / -iškis / -ava / -iūnai / -ai` 对应形态族。
- 支持芬兰语 `-järvi / -la / -lä / -nen / -mäki / -vaara`。
- 生成确定性 `rootFamilyKey`，用于来源族解释和后续候选排序。
- 修饰词语义候选先于普通音译，但人工名字库和高分名字库仍优先。

## 样例结果

| 来源 | P2 建议 |
| --- | --- |
| `Nowa Włość` | 新沃斯克省 |
| `Nowa Kraina` | 新克拉艾省 |
| `Nowa Ziemia` | 新齐米区 |

人工库保护示例：

```text
western-early-modern / Nowa Kraina
=> 诺瓦科瑞娜伯爵领
```

## 全图验证

- v31：八套风格各 3595 条，共 28760 条全部通过。
- 硬失败：0。
- 异源软失败：0。
- 后缀集中组：0。
- 不同来源重复条目：0。
- P2 总耗时：39331.1 ms。
- 相对 P1 39532.4 ms：下降约 0.51%，满足不超过 30% 的约束。

首次 v30 审计曾出现 1 条异源重复。原因是 Chinese Modern 省份后缀包含单字“塞”，而审计词干口径不把“塞”作为类型后缀。没有修改审计条件；分配器改为保守词干判断，把“塞”计入词干，v31 恢复为 0。

## 验证

```text
TypeScript：pass
本地化 Vitest：22 文件 / 473 项 / 0 失败
脚本测试：90/90
金样本：640/640
负样本：192/192
extract-strings --check：pass
git diff --check：pass
```

## 证据

```text
.cache/t16-1-live-quality-audit-20261212-v30-p2-source-modifiers.json
.cache/t16-1-duplicate-stem-analysis-20261212-v25-p2-source-modifiers.json
.cache/t16-1-live-quality-audit-20261212-v31-p2-source-modifiers-fixed.json
.cache/t16-1-duplicate-stem-analysis-20261212-v26-p2-source-modifiers-fixed.json
.cache/t16-1-preview-timing-20261212-p2-source-modifiers.json
```

人工复评：

```text
docs/evidence/T16-1_P2_SOURCE_MODIFIERS_RESCORE_20261212.md
```

人工结果：

```text
3/3 为 5 分
平均分 5.0
4/5 分比例 100%
```

## 结论

P2 的来源修饰词与形态分析层已通过，3 条新语义名称全部获得 5 分人工确认。P2 可以关闭，后续进入 P3。
