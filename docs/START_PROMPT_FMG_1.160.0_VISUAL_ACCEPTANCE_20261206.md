# 新对话开启提示词

```text
继续 FMG 1.157.0 简体中文版同步官方 1.160.0 的视觉验收与修改工作。

项目路径：
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目

原始源码工作树：
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source
分支：feat/zh-name-style-completion
冻结提交：7d948bb936ee7d83da5589782494ee33f462be58

继续工作的同步工作树：
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
分支：feat/fmg-1.160.0-sync
当前 HEAD：9b0f2d4a59a3be12fd2c84cf05181922f8744abe
当前版本：package.json、package-lock.json、VERSION 均为 1.160.0
当前状态：技术验证完成，工作树有未提交改动，尚未打包、发布或上传。

开始前必须完整读取：
1. C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\docs\HANDOFF_FMG_1.160.0_VISUAL_ACCEPTANCE_20261206.md
2. C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\docs\STATUS.md
3. 同步工作树中的 docs\HANDOFF_FMG_1.160.0_VISUAL_ACCEPTANCE_20261206.md
4. C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\docs\tasks\T15_SYNC_FMG_1.160.0.md

然后先执行：
git status --short --branch
git log --oneline --decorate -5
node node_modules/typescript/bin/tsc --noEmit

确认预览是否仍在：
http://127.0.0.1:5173/Fantasy-Map-Generator/
如果已关闭，在同步工作树运行：
npm run dev -- --host 127.0.0.1 --port 5173

本轮不要重新开始合并，不要重复导入官方代码，不要 reset、rebase、重建分支或覆盖冻结提交。
不要删除 source\release-t12-v1.0.5\，不要清理 .cache 中的官方、对比、往返和 DPI 证据。
不要回退中文名称层、八套命名风格、名称质量修复、UI 变体或安全检查。
不要修复两个已知 Windows model/icon-sets 基线失败，除非我明确要求。
不要在视觉验收和提交完成前打包、发布或上传。

我会在本轮逐项说明需要修改、保留或接受的页面和行为。请先读取交接书并核对当前状态，然后直接按我的修改要求实施与验证，不要只给计划。

已记录的主要待验收项：
- 同一 seed 在 1.157 与 1.160 上生成不同地貌、实体和名称。
- 八套中文命名风格在新 names/nameBases 架构下的实际效果。
- 统一 NameEditor 的中文名、含义和名称库交互。
- Namesbase 的 Names / Lexicon / Patterns / Rules 四页结构。
- 新战斗系统、战斗界面与战斗地图中文名称。
- Chronicle 界面及仍可能出现的英文事件专名。
- 经济总览、Burgs 图表和限制选择器的中文名称。
- UI classic/refined 在正常、DPI 1.25 和 1.5 下的视觉取舍。
- 默认地图标签在生成/确认 localizedNames 前仍为英文是否符合预期。
- 其他语言 locale 旧键警告是否保留。
- 两个 Windows icon-set 测试基线是否接受。
- 最终提交、打包和发布时机。

当前已通过：
- TypeScript、locale 提取与检查。
- 全量 Vitest：3124 通过 / 2 个已知 Windows icon-set 基线失败。
- 脚本测试 76/76。
- 相关 Playwright 24/24。
- Electron 9/9、真实窗口 4/4、DPI 1.25/1.5。
- Web 与 Electron 构建。
- 官方 1.160.0 双向保存往返。
```
