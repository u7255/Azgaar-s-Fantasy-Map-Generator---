# FMG 1.160.0 中文同步：视觉验收与决策交接

日期：2026-12-06

状态：技术验证完成，进入用户视觉验收与修改决策阶段。当前改动尚未提交、未打包、未发布。

## 1. 工作位置

项目根目录：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目
```

旧版冻结工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source
branch: feat/zh-name-style-completion
HEAD:   7d948bb936ee7d83da5589782494ee33f462be58
```

继续工作的同步工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
branch: feat/fmg-1.160.0-sync
HEAD:   9b0f2d4a59a3be12fd2c84cf05181922f8744abe
```

当前同步树不 clean，存在本轮未提交的 29 个跟踪文件修改，以及本交接文档新增。不要 reset、rebase、重建分支、重新导入官方代码或覆盖冻结提交。

## 2. 版本与溯源

```text
Official tag:     v1.160.0
Upstream commit:  ee4c4aebdfc84945084b211a70b83341ca1d5b90
Official tree:    b9958613dfea60ba9979f1577cb29be244f2d242
Baseline merge:   6d49beb344bb3e6128c6e33b57e564947c3d706a
Chinese replay:   434b442e10543e71d54717962be0794479f47549
WIP:              57612c8e7199a42d5e8e1f048b9a2907d601c9f2
```

`package.json`、`package-lock.json` 和 `src/services/versioning.ts` 已统一为 `1.160.0`。

## 3. 必须保留

- 不删除 `source/release-t12-v1.0.5/`。
- 不清理 `.cache/official-v1.160.0*`。
- 不清理 `.cache/comparison-1157-1160/`、官方往返证据和 DPI 证据。
- 不回退安全检查、中文名称层、八套命名风格、名称质量修复或 UI 变体。
- 不修复两个已知 Windows `model/icon-sets.test.ts` 基线失败，除非用户另行要求。
- 不提前打包、发布或上传。

## 4. 已完成的技术工作

- 修复 TypeScript：商品倍率排序、字符串型 `Culture.base` 测试夹具、SVG E2E 类型、`FMG` 测试声明和统一 `NameEditor` 测试。
- 修复动态 `t()` 键，使 `extract-strings` 可静态提取。
- 补齐 1.159/1.160 简体中文文案；`zh.json` 相对英文目录缺失项和未翻译项均为 0。
- 八套命名风格已兼容官方新 names/nameBases 架构和字符串型 `Culture.base`。
- 统一 `NameEditor` 已保留中文名输入，覆盖城镇、州、省、路线、河流等实体。
- 战斗中的州、团、城镇、河流名称，以及经济总览、Chronicle 国家选项、Burgs 图表和限制选择器已接入中文显示层。
- 名称直读审计从 52 条降至 `followUp: 0`。
- UI 变体仍保存在 `options.app.ui.variant`，不进入 `.map`。
- 修复重量级命名测试在并发全量运行下的 10 秒超时。
- 手动补齐缺失的 `gifenc@1.0.3` 到 `source/node_modules`；`node_modules` 目录联接仍为：

```text
worktrees\fmg-1.160.0-sync\node_modules
  -> source\node_modules
```

## 5. 已验证结果

- TypeScript：`node node_modules/typescript/bin/tsc --noEmit` 通过。
- `npm run extract-strings` 和 `--check` 通过。
- `npm run lint-locales` 返回 0；其他语言仍有既有旧键/未翻译警告。
- 全量 Vitest：`3124 passed / 2 failed`。
- 两个失败均为 `model/icon-sets.test.ts` 已知 Windows 基线；本轮未复现 Assistant context 基线。
- 脚本测试：`76/76`。
- 相关 Playwright：`24/24`。
- Electron 单测：`9/9`。
- Electron 真实窗口：`4/4`。
- DPI 1.25/1.5：classic 3 列、refined 4 列，无横向溢出。
- Web 构建：通过。
- Electron 构建：通过。
- 官方 1.160.0 双向保存往返：通过。
- 官方往返抽测国家、城镇、文化的 `localizedNames`，官方加载并再次保存后均保留。
- `options.map.localization` 原样保留在地图 settings。
- `options.app.ui.variant` 从未进入 `.map`。

## 6. 本轮运行的本地环境修复

Playwright 自带 Chromium 未安装，使用系统 Chrome：

```text
C:\Program Files\Google\Chrome\Application\chrome.exe
```

运行 Playwright 前设置：

```powershell
$env:CHROMIUM_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
```

Electron 真实窗口测试需要沙箱外运行；Electron 目录已补：

```text
ALL APPLICATION PACKAGES:(OI)(CI)(RX)
```

该 ACL 修复是允许 Electron 读取自身运行目录，不代表关闭 Electron 沙箱。

## 7. 证据与对比图片

对比基线：

```text
左侧：旧版汉化冻结树 7d948bb9
右侧：当前 1.160.0 同步 WIP
seed：compare-1157-1160
两侧：1440x900、classic 界面
```

对比总览：

- `.cache\comparison-1157-1160\overview-compare.png`
- `.cache\comparison-1157-1160\layers-compare.png`
- `.cache\comparison-1157-1160\burg-editor-compare.png`
- `.cache\comparison-1157-1160\name-editing-compare.png`
- `.cache\comparison-1157-1160\namesbase-compare.png`
- `.cache\comparison-1157-1160\report.json`

官方保存往返：

```text
.cache\official-v1.160.0-localized-roundtrip.json
```

DPI：

```text
.cache\t15-electron-dpi\report.json
.cache\t15-electron-dpi\1.25-classic.png
.cache\t15-electron-dpi\1.25-refined.png
.cache\t15-electron-dpi\1.5-classic.png
.cache\t15-electron-dpi\1.5-refined.png
```

## 8. 用户待验收与决策项

以下项目需要用户在新对话中逐项说明要修改、保留或接受：

1. 同一 seed 在 1.157 与 1.160 上生成不同地貌、实体和名称，是否接受为官方生成算法变化。
2. 八套中文命名风格在新 names/nameBases 架构下的实际名称效果。
3. 统一 NameEditor 的布局、中文名输入、含义和名称库交互。
4. Namesbase 编辑器的 Names / Lexicon / Patterns / Rules 四页结构。
5. 战斗系统的界面、可读性和实际战斗流程。
6. 战斗地图中的中文州名、团名、城镇名和河流名。
7. Chronicle 的界面和事件文字；当前事件标题仍可能保留官方生成的英文专名。
8. 经济总览、Burgs 图表和限制选择器中的中文名称。
9. UI classic/refined 的视觉选择，以及 DPI 1.25/1.5 下的实际可用性。
10. 默认地图标签仍是英文，直到用户生成并确认中文 `localizedNames`；确认这是否符合预期。
11. 其他语言 locale 的旧键警告是否保留。
12. 两个已知 Windows icon-set 测试基线是否接受。
13. 完成视觉验收后的提交、打包和发布动作。

## 9. 风险评估

总体判断：中等风险，适合内部与视觉验收，不适合直接公开发布。

| 风险 | 等级 | 说明 |
|---|---:|---|
| 名称库与 Culture.base 迁移 | 中 | 官方数字索引已改字符串 ID；迁移和测试通过，但真实用户旧地图仍需抽查 |
| 八套中文风格与官方语义名称模型 | 中 | 自动测试通过，最终效果仍需用户视觉确认 |
| 战斗系统重写 | 中高 | 模型测试充分，但真实战斗界面与操作流程未完成用户验收 |
| 官方保存往返 | 中 | 已抽测国家、城镇、文化；16 类实体有集成测试，但未逐类走官方外部保存 |
| 默认英文标签 | 中 | 中文模式不会自动凭空创建中文名，仍需生成/确认 localizedNames |
| Chronicle 英文事件专名 | 中 | UI 中文化完成，但生成事件标题中的专名仍可能是英文 |
| 其他语言 locale 警告 | 低 | 不影响简体中文 |
| UI 变体与 DPI | 低 | Playwright、Electron 和 DPI 自动验收通过 |
| icon-set Windows 基线失败 | 低 | 已知测试环境问题，但降低了全量测试信号完整性 |

## 10. 建议的下一轮顺序

1. 先由用户明确本轮要修改的页面和行为。
2. 保持当前工作树，不重新合并官方代码。
3. 每次修改后运行 TypeScript 和相关聚焦测试。
4. 涉及命名、保存、战斗或 UI 时补充对应 Playwright/截图证据。
5. 用户完成视觉验收后再决定提交。
6. 提交并再次通过构建和验收后才讨论打包、发布和上传。

## 11. 当前预览

预览服务当前可访问：

```text
http://127.0.0.1:5173/Fantasy-Map-Generator/
```

如果服务已关闭，在同步工作树执行：

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
```

开启提示词见：

```text
docs\START_PROMPT_FMG_1.160.0_VISUAL_ACCEPTANCE_20261206.md
```
