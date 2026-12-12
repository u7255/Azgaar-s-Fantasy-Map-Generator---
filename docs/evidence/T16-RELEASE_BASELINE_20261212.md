# T16 发布验证阶段 1 基线

日期：2026-12-12

状态：通过

## 工作位置

```text
Worktree: C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
Branch: feat/fmg-1.160.0-sync
Original HEAD: aa271823affd2077a7e01ea6de902867ed88d59f
T16-1 commit: 72ccfa60fdd473ae83f4556d6b99861037d54904
T16-1 tree: 6d47e58c60f5348a3b943f5f8da8ea8785051a1b
```

提交信息：

```text
feat(localization): complete T16-1 language quality refactor
```

阶段 2-4 应从 `72ccfa60fdd473ae83f4556d6b99861037d54904` 的源码树生成。后续只允许追加发布验证证据和交接状态，不得从脏工作树构建。

## 提交范围

- 94 个文件：34159 行新增，173 行删除。
- 包含本地化引擎、八套风格、人工复核名称库、质量审计脚本、测试和固定夹具。
- 包含 T16-1 任务、阶段证据、人工评分和交接文档。
- 不包含 `.cache`、`dist`、`dist-electron`、`release` 或安装器产物。
- `.cache` 关键证据保留在本机并由本文件记录 SHA-256。

提交后检查：

```text
git status --short --branch: clean
git diff --check: pass
untracked files: 0
```

## 关键源码哈希

| SHA-256 | 文件 |
| --- | --- |
| `EFF2D0726978FA31759CC1CF1EFDFEF767F3572E073067182884AFD31C0F7162` | `src/model/localization/transliteration-engine.ts` |
| `D9D61A64CCD7847D33570F028D6BD46ADD7CE98402350D335D5895DB64B48752` | `src/model/localization/transliteration-dictionary.ts` |
| `77EDB5460DEA0FEB69C990978A70A2D4F73803414CCDE4CC9A05DA74D16DC296` | `src/model/localization/source-name-analyzer.ts` |
| `E4ACE5BB9B992A19BB1519101765E1B75B06C4E111A8BED4478347E00BA3B319` | `src/model/localization/syllable-variants.ts` |
| `FFF7B8E5A1AFC994B26989A6362B27C9A19CAD07B5AF5ED7494BAC8EC4E1CC19` | `src/model/localization/unit-title-library.ts` |
| `E1AEA4B7EC37CF1BA3F07D5EB2A0BE1E41BF0E5BF19AA7ADFEDD5C9E450D0B1E` | `src/model/localization/manual-name-library.ts` |
| `3ACD8D433D63B3B029F550EF3DFA8A670510652D4D51CB75FF5B6B8EA360AD43` | `src/model/localization/reviewed-name-library.json` |
| `5F5FB5ACF92AC718BA8AF0643D0FEECF578326BC0D7A6E56CFFFFE243E6A04F0` | `scripts/localization-quality-audit.mjs` |
| `060EBDB658B67E47748DC98A7B3F64FC174648B02FD9BEBF93A4E0DE3F5E0A72` | `scripts/classify-localization-soft-failures.mjs` |
| `9B2FE3180A7C56EF2AF2D7BE6486A7140EF4EE7E8DCCE00CF40841250399E1B4` | `tests/fixtures/localization/quality-golden.zh.json` |
| `037C413DBB15660DBD1B9573F0DEFA9858775B1637466B2C49515F0FEB2DA501` | `tests/fixtures/localization/quality-negative.zh.json` |

## 保留的缓存证据

| SHA-256 | 文件 |
| --- | --- |
| `3830CD60FDA2721BD9573C208F4819386A52124565A9FE3382453499C2845E69` | `.cache/t16-1-live-quality-audit-20261212-v38-retained-followups-stable.json` |
| `FD0079E4DCFB2A0F2ACF47EEAED3D6CE125AE330AF18EE58655A99A67E195D9B` | `.cache/t16-1-duplicate-stem-analysis-20261212-v33-retained-followups-stable.json` |
| `32A5B762A2E41177E8ACFFD584DEBAB2D25F0DA34C3CBA2CC321F570C2CDD78A` | `.cache/t16-1-preview-timing-20261212-retained-followups.json` |

缓存摘要：

- 8 套风格，28760/28760 通过。
- 硬失败 0，软失败 0。
- raw duplicate stem 142 组 / 371 条。
- natural root family 142 组 / 371 条。
- true collision 0。
- 八套预览生成总耗时 42356.0 ms。

## 提交前验证

```text
node node_modules/typescript/bin/tsc --noEmit: pass
npx vitest run src/model/localization: 23 files / 484 tests / 0 failed
npm run test:scripts: 91 / 91 pass
npm run audit:localization-quality: golden 640/640, negative 192/192
git diff --check: pass
```

本地化质量审计同时保留固定 Toria 历史基线；该基线记录修复前债务，不属于当前 fixture 门槛失败。

## 全局 Biome 说明

`npx biome check .` 当前会扫描 Windows 工作树中的大量历史 CRLF 文件，并报告换行格式差异和既有格式问题。未执行会写文件的修复，也未扩大本次改动范围。阶段 2 将使用不修改工作树的检查方式复核本次源码范围，并记录全局检查的最终状态。

## 结论

阶段 1 通过。T16-1 改动已形成干净、可复现源码提交，可以进入阶段 2 全量测试和构建。
