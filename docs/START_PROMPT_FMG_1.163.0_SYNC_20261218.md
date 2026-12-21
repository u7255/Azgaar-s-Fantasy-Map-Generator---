# 新对话启动提示词：FMG 1.163.0 简体中文同步

```text
继续完成 FMG 简体中文版从官方 1.163.0 的同步与发布工作。

工作树：
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.163.0-sync

分支：
feat/fmg-1.163.0-sync

请先完整读取并严格遵循：
docs/HANDOFF_FMG_1.163.0_SYNC_PLAN_20261218.md

这是新的 1.163.0 同步任务，不要重读或沿用旧 T16 工作计划。先检查 git status、当前分支、HEAD、worktree 和标签，不要埋头直接合并。

必须保留的事实：
- 本次“全部替换预览”操作优化属于同步范围，已经包含在提交 d9030011 中。
- 新分支从 d9030011 继承；后续历史对齐、合并、冲突解决和版本提升都不能丢失该行为。
- 保留“切换命名风格不自动覆盖旧预览”；“全部替换预览”必须显式触发，只替换可重生成的 zhPreview，不覆盖 zh、zhOverride 或源名称字段，支持撤销，refined 与 classic 行为一致。
- 冻结工作树 fmg1.157.0汉化工作项目\source、上一版 feat/fmg-1.160.0-sync 分支、tag 2.0.0、tag v1.160.0 和已发布 GitHub Release 资产都不得修改。
- official-v1.160.0 是旧的精确树桥接；真实官方 1.160 是 upstream-v1.160.0，提交 ee4c4aebdfc84945084b211a70b83341ca1d5b90，树 b9958613dfea60ba9979f1577cb29be244f2d242。
- official-v1.163.0 提交 6724489453d619e035779b131d612e0676ac5eb4，树 a8df42ad70ce53be6fc4c1db083f9baecfeed5e5。
- 本地 v1.163.0 当前指向上游官方标签；在发布门禁前不要把它当成中文版发布标签，也不要误推送到 fork。

执行顺序：
1. 按计划先创建零内容变更的历史对齐合并提交：第一父提交为当前分支 HEAD，第二父提交为 upstream-v1.160.0^{}，提交树必须与第一父提交完全一致。验证与对齐前 HEAD 的 diff 为空。
2. 对齐后再合并 official-v1.163.0^{}，使用 --no-commit 先审查真实冲突。正确基线下的预期规模是 86 项冲突，其中 30 项为 locale JSON；若有显著变化先记录原因。
3. 冲突按官方核心、中文名称层、UI/字体、名称生成、迁移、locale、版本号的顺序分层解决。不得用旧文件覆盖官方 1.163 新功能或恢复官方已删除模块。
4. 30 个 locale 不做逐行合并。以官方 1.163 为底，保留既有 fork locale 规则，再运行字符串提取、补齐全部新增中文翻译并通过 locale lint。
5. 重点审计官方 1.163 的 climate、world-editor、biome-rules-editor、state-editor/states-overview、hover-tooltip、toasts、migrations，确保中文名称、中文输入、字体和 UI 变体接入新入口。
6. 旧模块只迁移能力，不复活：auto-update -> migrations/map-update，styles-legacy -> migrations/styles-update，world-configurator -> world-editor，temperature-graph 迁入 climate，tooltips -> hover-tooltip/toasts，options-legacy 并入当前 options/migration。
7. 全部功能和测试通过后才提升内部版本到 1.163.0：package.json、package-lock.json、src/services/versioning.ts 以及同步脚本保持一致。
8. 对外产品版本定为 2.0.0.1。README 首页、Release 标题和发布回执使用 2.0.0.1；应用内部版本和 Windows 安装包文件名使用 1.163.0。
9. 最终目标是提交并发布 Windows x64 最新同步版到 u7255/Azgaar-s-Fantasy-Map-Generator---。先完成全量验证、草稿 Release、资产哈希核对，再正式发布为 Latest；不得删除或覆盖旧 Release 和旧标签。

必须覆盖的验证：
- “切换风格不覆盖旧预览”“全部替换预览”、已确认名称保护、stale/冲突/不可重生成、undo、确定性，以及 refined/classic 两种布局。
- 更新 t12-name-styles 中仍假设“切换风格自动重算”的陈旧用例，改为当前显式“全部替换预览”契约。
- deep-localization Playwright，包括 480px 窄屏。
- TypeScript、全量 Vitest、场景测试、脚本测试、locale、字符串提取、本地化质量审计、README/Release 构建。
- 官方 1.163 地图往返，以及官方 1.160 地图升级到 1.163 后 localNames、options.map.localization、seed、源名称和生成数据不丢失。
- Web 与 Electron 构建、Electron 窗口与 DPI、Windows x64 安装、启动、保存重载和卸载。

流程约束：
- 不 reset、不 rebase、不 force-push、不重建或改写旧分支和旧标签。
- 不修改冻结工作树，不删除 .cache 中的历史证据。
- 不运行会批量改写 900 个文件换行的全局 biome --write。只检查受影响和变更文件，并使用 --line-ending=auto，提交前核对 git status 与 git diff --check。
- 每个阶段完成后提交独立 checkpoint，并在进入下一阶段前报告证据、剩余风险和下一步。
- 遇到无法确定语义的冲突时停下来记录，不要用猜测覆盖官方行为。

请先只完成阶段 0 复核和阶段 1 历史对齐准备，向用户报告对齐提交与验证结果后，再继续阶段 2。
```
