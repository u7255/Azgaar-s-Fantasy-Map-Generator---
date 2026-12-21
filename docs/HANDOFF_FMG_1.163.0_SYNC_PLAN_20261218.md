# FMG 1.163.0 同步计划

日期：2026-12-18

状态：已完成初步准备，尚未开始官方代码合并

## 1. 工作边界

新同步工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.163.0-sync
branch: feat/fmg-1.163.0-sync
start:  d9030011
```

保留不动：

```text
冻结源工作树：fmg1.157.0汉化工作项目\source
上一版同步分支：feat/fmg-1.160.0-sync @ d9030011
已发布标签：2.0.0、v1.160.0
已发布 GitHub Release 及其资产
```

`d9030011` 已包含本次“全部替换预览”优化及测试，是所有新版工作的固定祖先。

目标：

- 官方代码基线同步到 `1.163.0`。
- 程序内部版本、安装包版本和自动更新版本保持上游对应的 `1.163.0`。
- 对外产品发布版本使用 `2.0.0.1`。
- 保留全部中文名称、八套命名风格、字体、UI 变体、深度本地化面板和本次“全部替换预览”改进。
- 发布到 `u7255/Azgaar-s-Fantasy-Map-Generator---`，不覆盖旧版 Release、tag 或 Latest 资产。

## 2. 已核对的官方基线

```text
Official 1.160 tag:       upstream-v1.160.0
Official 1.160 commit:    ee4c4aebdfc84945084b211a70b83341ca1d5b90
Official 1.160 tree:      b9958613dfea60ba9979f1577cb29be244f2d242

Imported 1.160 bridge:    9c82602cf70f9f257fa0054c08446eebd5903557
Imported 1.160 tree:      b9958613dfea60ba9979f1577cb29be244f2d242

Official 1.163 tag:       official-v1.163.0
Official 1.163 commit:    6724489453d619e035779b131d612e0676ac5eb4
Official 1.163 tree:      a8df42ad70ce53be6fc4c1db083f9baecfeed5e5
```

当前本地 `v1.163.0` 是从上游拉取的官方标签，只作为上游溯源引用。发布前不得把它误推送为中文版标签；中文版发布标签在发布门禁中单独创建并核对。

## 3. 为什么不能直接合并

当前 `feat/fmg-1.160.0-sync` 使用的 1.160 官方对象是精确树桥接提交 `9c82602c`，其父提交仍是官方 1.157，而不是真实官方 1.160 提交 `ee4c4aeb`。直接合并 1.163 会让 Git 把 1.160 已同时存在的文件误判为重复新增，产生大量假冲突。

差异规模：

```text
当前中文层相对官方 1.160：371 个文件
官方 1.160 -> 1.163：690 个文件
双方重合文件：140 个
```

未对齐历史直接模拟合并：约 931 行冲突输出，包含大量 add/add 假冲突。

使用真实官方 1.160 作为显式基线后模拟合并：86 项真实冲突，其中 30 项是 locale JSON，其余主要是必须有意识回接的中文名称、字体、UI 变体、迁移和版本文件。

因此采用“先对齐历史，再做真实三方合并”的方案。该方案不改写旧分支、不改写旧标签，只在新分支新增历史对齐提交，并让以后继续同步 1.164、1.165 时获得干净的三方合并基线。

## 4. 分阶段执行计划

### 阶段 0：冻结与准备

已完成：

- 确认 `d9030011` 工作树 clean，提交和测试完整。
- 创建新工作树 `worktrees/fmg-1.163.0-sync`。
- 创建新分支 `feat/fmg-1.163.0-sync`，起点为 `d9030011`。
- 拉取真实官方 `v1.160.0`，保存为 `upstream-v1.160.0`。
- 拉取官方 `v1.163.0`，保存为 `official-v1.163.0`。
- 完成官方差异、中文层重合面和显式基线冲突统计。

不修改冻结工作树，不移动旧分支，不修改旧 Release。

### 阶段 1：历史对齐提交

在新分支新增一个仅用于历史对齐的合并提交：

- 第一父提交：`d9030011`
- 第二父提交：`upstream-v1.160.0^{}`
- 提交树：必须精确等于 `d9030011` 的树

验收：

- 新对齐提交的树哈希等于 `d9030011^{tree}`。
- `git diff d9030011 <alignment>` 为空。
- 与官方 `v1.163.0` 的 merge-base 变为真实官方 `v1.160.0`。

该提交不改变任何文件内容，只修复后续同步使用的历史关系。

### 阶段 2：合并官方 1.163.0

在对齐提交上执行 `--no-commit` 三方合并，先保留全部官方新增功能，再回接中文层。冲突统一按下列顺序处理：

1. 官方英文算法、数据模型、schema、迁移和默认行为优先。
2. 中文名称扩展、显示解析、字体、UI 变体和深度本地化面板回接到官方新结构。
3. 产品名、仓库地址、打包配置、发布说明等 fork 身份信息保留。
4. locale 不做逐行冲突合并，按独立重建流程处理。
5. 版本号最后统一修改，不在合并过程中提前改版本。

禁止把旧文件整文件覆盖到新官方结构上。官方删除或重构的文件必须接受新结构，并把中文能力迁移到替代模块。

### 阶段 3：按功能层回接中文能力

#### 3.1 核心本地化层

优先保留并复核：

- `src/model/localization/**`
- `src/controllers/localization-panel.ts`
- `src/ui/entity-name.ts`
- `src/ui/ui-variants.ts`
- 四套本地中文字体及其许可证、预缓存和加载逻辑

重点确认：

- 源名称、ID、seed 和生成数据仍不被中文写入修改。
- 切换命名风格仍不自动覆盖预览。
- “全部替换预览”仍只替换可重生成的 `zhPreview`，保留 `zh` / `zhOverride`。
- 单条撤回和整批撤销仍有效。
- `refined` 与 `classic` 布局保持一致。

#### 3.2 官方新功能与改版入口

官方 1.163 引入了气候系统重构、世界编辑器、州编辑器拆分、生物群系规则编辑器、新 tooltip/toast 系统和新迁移目录。需要逐个审计：

- `src/controllers/physical/climate/**`
- `src/controllers/physical/world-editor.ts`
- `src/controllers/physical/biome-rules-editor.ts`
- `src/controllers/political/state-editor.ts`
- `src/controllers/political/states-overview.ts`
- `src/ui/hover-tooltip.ts`
- `src/ui/toasts.ts`
- `src/ui/status-line.ts`

所有实体名称展示、选择器、提示、图表、导出和编辑回写必须经过统一中文名称边界，不能直接显示英文源名称。

#### 3.3 已删除、重命名和迁移模块

确认官方结构变化并迁移中文逻辑：

```text
src/services/io/auto-update.ts        -> src/services/migrations/map-update.ts
src/services/io/styles-legacy.ts      -> src/services/migrations/styles-update.ts
src/model/options/options-legacy.ts   -> 1.163 当前 options/migration 机制
src/controllers/world-configurator.ts -> src/controllers/physical/world-editor.ts
src/controllers/physical/temperature-graph.ts -> src/controllers/physical/climate/temperature-graph.ts
src/controllers/political/states-editor.ts -> states-overview.ts + state-editor.ts
src/ui/tooltips.ts                    -> hover-tooltip.ts + toasts.ts
```

不得恢复已删除的旧模块。中文输入、中文显示、字体和 UI 变体必须迁入替代模块。

迁移验收必须覆盖：

- 官方 1.160 地图升级到 1.163 后，源数据与生成数据不变。
- 实体级 `localizedNames.zh`、`zhOverride`、`zhPreview` 不丢失。
- `options.map.localization` 保留正确默认与用户选择。
- `options.app.ui.variant` 不写入 `.map`，但浏览器设置恢复正确。
- 官方 1.163 程序读取中文版保存的地图时，不因未知中文扩展破坏源数据。

#### 3.4 名称生成、基础数据和确定性

官方 1.163 修改了名称基础数据、气候 biome 数据、居住地名、语义命名和若干生成器。处理原则：

- 以官方 1.163 数据为底，不回滚官方新增词条。
- 中文转写只消费官方名称和元数据，不修改官方名称。
- 全图名称质量、八种风格、固定 seed、重复运行确定性必须重新审计。
- 官方词源变化导致的预期样本变化需要逐项解释，不盲目批量覆盖 golden fixture。
- 任意同图、同风格、同来源的两次生成结果必须一致。

### 阶段 4：locale 重建

30 个 locale JSON 的冲突不做三方文本合并。流程：

1. 以官方 1.163 的全部 locale 文件为底。
2. 保留 fork 既有规则：移除 “Support Ukraine” 条目并保持语言目录排序。
3. 运行 `node scripts/extract-strings.mjs` 生成最新英文目录。
4. 以官方 1.163 的 `zh.json` 与现有中文翻译记忆为来源，补齐新增键。
5. 逐项翻译 1.163 新增的气候、世界编辑器、tooltip、toast、州编辑器和迁移文案。
6. 运行 `node scripts/lint-locales.mjs` 和 `--missing`，要求简体中文硬错误为 0、缺失为 0。
7. 检查其他语言只保留官方内容与 fork 既定移除规则，不引入新的翻译噪声。

### 阶段 5：版本与产品标识

全部代码和测试通过后再统一版本：

```text
程序内部版本：1.163.0
package.json：1.163.0
package-lock.json：1.163.0
src/services/versioning.ts：1.163.0
Windows 安装包：fmg-zh-CN-1.163.0-win-x64.exe
对外产品版本：2.0.0.1
```

保留 fork 打包配置：

- `appId: com.azgaar.fantasy-map-generator.zhcn`
- `productName: FMG 简体中文版`
- Windows 可执行文件名 `FMG-zh-CN`
- GitHub 发布目标 `u7255/Azgaar-s-Fantasy-Map-Generator---`

发布标题和主页使用产品版本 `2.0.0.1`，应用内和自动更新继续使用上游对应版本 `1.163.0`。发布标签遵循现有双标签习惯，并在发布门禁中明确区分上游 `official-v1.163.0` 与中文版发布标签。

### 阶段 6：验证矩阵

按风险从小到大执行，任何一步失败都先修复再进入打包：

1. 受影响测试：
   - 本地化模型、命名风格、名称审核、深度本地化面板
   - options schema、配置和 1.163 地图迁移
   - 中文名称边界与所有新增编辑器
   - 标签、tooltip、字体、UI 变体
2. 全量 TypeScript：`node node_modules/typescript/bin/tsc --noEmit`。
3. 全量 Vitest 与场景测试；对已知 Windows 基线失败单独列出，不混淆新回归。
4. 脚本测试、字符串提取、locale lint、中文名称质量审计、名称直读审计。
5. Biome 只检查受影响文件和最终变更文件，并显式使用自动换行；不得再运行会批量改写 900 个文件换行的全局 `--write` 而不检查污染。
6. Web E2E：
   - `deep-localization.spec.ts`，覆盖“全部替换预览”、撤销和 480px
   - 名称风格、名称编辑器、长标签、UI 变体、字体和小说地名志
   - 官方 1.163 新增气候、世界编辑器、州编辑器和 tooltip 交互
   - 更新仍假设“切换风格会自动重算”的陈旧 `t12-name-styles` 用例，改为当前显式“全部替换预览”契约
7. Electron：
   - 桌面单元测试
   - 真实窗口、classic/refined、DPI 缩放
   - Web 与 Electron 构建
8. 往返测试：
   - 官方 1.163 地图在中文版打开、保存、关闭、重载
   - 官方 1.160 地图升级到 1.163 后再保存重载
   - 中文实体级名称、源名称、设置、seed 和生成数据逐项对比
9. Windows x64 安装器：
   - 安装、启动、字体与图标、保存重载、卸载
   - 校验版本、SHA-256、blockmap 与 `latest.yml`

### 阶段 7：发布到 GitHub

发布前必须满足：

- 新同步分支 clean，所有验收证据已记录。
- `v1.163.0` 与 `2.0.0.1` 指向同一个已验证发布提交，且不覆盖旧标签。
- Release 明确标记产品版本 `2.0.0.1`。
- 上传资产与本地哈希逐项一致。
- 先建草稿并验证资产，再正式发布并设为 Latest。
- 不删除、不覆盖 `2.0.0`、`v1.160.0` 及旧资产。
- 更新 README 首页、下载文件名、SHA-256、更新内容和已知限制。
- 写入新的发布回执到 `docs/evidence/`。

## 5. 本次已确定的流程优化

1. 每个大版本使用独立工作树和分支，不再复用已发布同步分支直接改历史。
2. 官方版本用 `official-vX.Y.Z` 标签固定，真实 1.160 历史用 `upstream-v1.160.0` 固定。
3. 先做历史对齐，再做真实三方合并；每次同步都保留真实的官方祖先关系。
4. 冲突按官方核心、中文层、UI/字体、locale、版本五层顺序处理，并分层提交。
5. locale 采用“官方新底 + 生成 + 翻译”流程，不做 JSON 逐行合并。
6. 版本号最后提升，避免版本改动淹没同步冲突。
7. biome 使用 `--line-ending=auto` 和变更文件范围，避免 Windows 上误改全仓换行。
8. 每次同步先输出差异和冲突清单，再开始改代码；每个阶段均可独立回退。

## 6. 下一步

先完成阶段 1 的零内容变更历史对齐提交，并验证对齐后的 1.163 模拟合并只保留上述 86 个真实冲突；确认后再进入阶段 2。版本号、打包、远端推送和 GitHub 发布仍放在全量验证之后。
