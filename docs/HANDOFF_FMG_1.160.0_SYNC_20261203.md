# FMG 1.160.0 同步 WIP 交接

日期：2026-12-03

状态：官方 1.160.0 已导入并合并为精确 tree；中文层正在回接，当前为未验证 WIP 检查点。

## 1. 必须保留

原始工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source
branch: feat/zh-name-style-completion
HEAD:   7d948bb936ee7d83da5589782494ee33f462be58
```

冻结提交：

```text
7d948bb936ee7d83da5589782494ee33f462be58
feat(zh): complete naming quality and switchable UI variants
```

冻结提交前已验证：

- TypeScript、聚焦 Vitest 174 项、相关 Playwright 16/16、Electron 9/9。
- Web 和 Electron 构建、locale、Biome、`git diff --check` 通过。
- Electron DPI 1.25/1.5 通过。
- 用户视觉验收已通过。

`source/release-t12-v1.0.5/` 仍未跟踪，禁止删除或提交。

## 2. 当前同步工作树

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
branch: feat/fmg-1.160.0-sync
HEAD:   run `git rev-parse HEAD`; handoff commits are descendants of the WIP commit below
WIP:    57612c8e7199a42d5e8e1f048b9a2907d601c9f2
```

当前工作区 clean。最新提交是 WIP，不代表已通过编译或测试。

已创建目录联接：

```text
worktrees\fmg-1.160.0-sync\node_modules
  -> source\node_modules
```

它是本地运行依赖，不进 Git。若丢失，在同步工作树执行：

```powershell
New-Item -ItemType Junction -Path node_modules -Target "C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source\node_modules"
```

## 3. 官方 1.160.0 溯源

```text
Official tag:     v1.160.0
Upstream commit:  ee4c4aebdfc84945084b211a70b83341ca1d5b90
Official tree:    b9958613dfea60ba9979f1577cb29be244f2d242
Archive SHA256:   A10864F7C709EF49FF685622AEF86BFE119CF594F67C92BDEAC0B2DC332DC893
```

GitHub Git 传输持续被重置，因此通过 GitHub API 下载官方 tag 归档。归档中 5 个文件被本机换行过滤器改写；使用 `hash-object --no-filters` 重建后，临时 index 精确得到官方 tree SHA。

本地对象：

```text
official-v1.160.0       -> 9c82602cf70f9f257fa0054c08446eebd5903557
official-v1.160.0^{tree} -> b9958613dfea60ba9979f1577cb29be244f2d242
```

原始官方对象不含本地中文历史；为保持“不 rebase、不重建”，创建了：

```text
f222fb9dc1f3dfeda8c16695bda0174ad6309b64
  merge: relate Chinese work to official FMG 1.157.0 baseline

6d49beb344bb3e6128c6e33b57e564947c3d706a
  merge: sync official FMG 1.160.0
  tree 精确等于 b9958613dfea60ba9979f1577cb29be244f2d242

434b442e10543e71d54717962be0794479f47549
  replay: Chinese FMG 1.157.0 localization and UI freeze

57612c8e7199a42d5e8e1f048b9a2907d601c9f2
  wip: reapply Chinese localization onto FMG 1.160.0

The handoff document may sit on one or more documentation-only commits after this WIP.
```

不要删除 `.cache/official-v1.160.0*`；其中保存官方归档、commit/tree JSON 和临时精确 tree index。

## 4. 已完成的回接

- 官方 1.160 的 `names`、`nameBases`、battle schema 和 1.159 战斗结构保留。
- `options.map.localization` 与 `options.app.ui.variant` 已重新加入官方 schema。
- `Feature`、`River`、`Regiment`、`Culture`、Lore 的 `localizedNames` 字段与 rename 后刷新已回接。
- `Lore.getName()` 和地图标题中文解析已回接。
- label data 已重新使用统一中文显示解析。
- tooltip 悬停清理修复已回接。
- Assistant 地图名称、附庸关系、中文名提及和中文 key 检测已回接。
- 官方统一 `NameEditor` 已增加中文名输入，覆盖使用它的路线、河流、城镇、州、省等实体。
- 路线、河流、城镇、州、省、地理要素概览已开始回接中文名称、排序、筛选和 CSV 字段。
- locale 以官方 1.160 为底，补入冻结版缺失键；`zh` 补入旧版已有中文翻译；全部语言继续移除 `Support Ukraine`。
- 战斗限定选择器已开始补 `entityType`，用于中文州/文化/宗教/生物群系/商品名称。
- UI variant 注册表、首屏根属性、选项选择器代码随冻结提交已进入同步树，尚需在 1.160 上重新验证。

## 5. 当前 TypeScript 状态

命令：

```powershell
node node_modules/typescript/bin/tsc --noEmit
```

当前代码错误集中在：

```text
src/controllers/economy/goods/good-editor.ts:628
  Entity.name 不存在（两处）

src/controllers/omnibar.test.ts:180,184
  number 不能赋给 string

tests/e2e/long-localized-labels.spec.ts:63,64,119,120,161
  HTMLElement -> SVGTextElement/SVGPathElement 需先转 unknown

tests/e2e/t12-name-styles.spec.ts
  FMG 全局类型在新分支丢失，并有连带 implicit any
```

优先用：

```powershell
node node_modules/typescript/bin/tsc --noEmit
```

不要用 `npx tsc`：当前 Windows npm cache 返回 `EPERM`，不是源码错误。

## 6. 继续顺序

1. 先修复上述 TypeScript 错误；优先恢复 `FMG` 全局测试声明，不改生产 API。
2. 对 `good-editor.ts` 按官方 1.160 新 `Entity` 类型修改，不能把旧 `name` 字段强加回数据模型。
3. 运行 `npm run extract-strings`，补齐 1.159 战斗、1.160 名称编辑器、Chronicle、Namesbase 等新增简体中文文案。
4. 运行 `npm run lint-locales`，确认 `zh.json` 新增键完整；其他语言既有缺项不可误报。
5. 审查官方新 `NameEditor`、`namesbase-editor`、`namesbases-overview`、`name-bases/*` 与八套中文命名风格的运行时兼容，尤其是 `Culture.base` 已从数字索引改为字符串 ID。
6. 重新验证保存/加载：
   - 实体级 `localizedNames` 在官方 1.160 保存往返后保留。
   - `options.map.localization` 仍不污染官方数据契约。
   - `options.app.ui.variant` 不进入 `.map`。
7. 重建并运行聚焦 Vitest、Playwright、Electron DPI、Web/Electron 构建。
8. 全部通过后才提升 `package.json` 与 `package-lock.json` 版本；当前 `package.json` 故意保持 `1.157.0`，`package-lock.json` 已被官方合并为 `1.160.0`。
9. 不打包、不发布、不上传、不删除旧 release。

## 7. 固定边界

- 不 reset、不重建分支、不覆盖冻结提交。
- 不回退安全检查、中文名称层、八套命名风格、名称质量修复或 UI 变体。
- 不修复 3 个已知 Windows Vitest 基线失败。
- 官方功能优先，然后中文层，再 UI，最后文案和版本。
- 保留 `release-t12-v1.0.5/`。

## 8. 2026-12-03 续接结果

- `node node_modules/typescript/bin/tsc --noEmit` 通过。
- `extract-strings` 与 `--check` 通过；`zh.json` 相对英文目录缺失项、未翻译项均为 0。
- `lint-locales` 返回 0；其他语言和旧 1.159 键仍有既有目录噪声。
- 八套命名风格、字符串型 `Culture.base`、官方 `NameEditor`、Namesbase 和 Chronicle 已兼容。
- 全量 Vitest：3124 通过 / 2 失败；失败仅为 `model/icon-sets.test.ts` 的已知 Windows 路径基线。本轮未复现 Assistant context 基线。
- `npm run test:scripts`：76/76 通过；名称直读审计 `followUp: 0`。
- 相关 Playwright：24/24 通过。
- Electron：单测 9/9、真实窗口 4/4；DPI 1.25/1.5 下 classic 3 列、refined 4 列，无横向溢出。
- Web 与 Electron 构建通过；`package.json`、`package-lock.json` 和运行时常量均为 1.160.0。
- 官方 1.160.0 双向保存往返通过：国家、城镇、文化 `localizedNames` 保留；`options.map.localization` 原样留在地图 settings；`options.app.ui.variant` 不进入 `.map`。
- 官方往返证据：`.cache\official-v1.160.0-localized-roundtrip.json`。
- DPI 截图与证据：`.cache\t15-electron-dpi\`。
- 当前改动尚未提交、未打包、未发布；等待用户最终视觉验收。
