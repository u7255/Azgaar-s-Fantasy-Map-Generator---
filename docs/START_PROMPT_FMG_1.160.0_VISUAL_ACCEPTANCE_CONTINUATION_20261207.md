# FMG 1.160.0 视觉验收续接开启提示词

```text
继续 FMG 1.157.0 简体中文版同步官方 1.160.0 的视觉验收与修改工作。

项目根目录：
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目

冻结的 1.157.0 工作树：
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source
分支：feat/zh-name-style-completion
冻结提交：7d948bb936ee7d83da5589782494ee33f462be58

继续工作的同步工作树：
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
分支：feat/fmg-1.160.0-sync
当前 WIP 提交：6f3337e2
版本：1.160.0
当前状态：视觉验收进行中，修改已保存为 WIP 检查点，尚未打包、发布或上传。

开始前必须完整读取：
1. 同步工作树 docs\HANDOFF_FMG_1.160.0_VISUAL_ACCEPTANCE_CONTINUATION_20261207.md
2. 项目根目录 docs\STATUS.md
3. 项目根目录 docs\HANDOFF_FMG_1.160.0_VISUAL_ACCEPTANCE_20261206.md
4. 项目根目录 docs\tasks\T15_SYNC_FMG_1.160.0.md

然后先执行：
git status --short --branch
git log --oneline --decorate -5
node node_modules/typescript/bin/tsc --noEmit

确认预览是否在线：
http://127.0.0.1:5173/Fantasy-Map-Generator/

如果服务已关闭，在同步工作树运行：
npm run dev -- --host 127.0.0.1 --port 5173

不要重新合并或重新导入官方代码。
不要 reset、rebase、重建分支或覆盖冻结提交。
不要删除 source\release-t12-v1.0.5\。
不要清理 .cache 中的官方、对比、往返和 DPI 证据。
不要回退中文名称层、八套命名风格、名称质量修复、UI 变体或安全检查。
不要修复两个已知 Windows model/icon-sets 基线失败，除非我明确要求。
不要在全部视觉验收完成前打包、发布或上传。

当前已完成的技术状态：
- 30 国真实地图下，八套风格国家名均为 30/30 唯一。
- 全部实体总重名率为 0%–0.6%，最差单类为路线 2.62%。
- 河流、标记、军团、商品等均已低于 20%。
- 中式“王国 + 公国”占比已降到 16.7%–30%。
- 国号支持大X、朝、皇朝、王朝、侯国、君国、王邦、联合王国、二元君主国、
  君主立宪国、宪制共和国、联邦共和国、民主共和国、共和联盟、联邦帝国、
  邦联、自治领、托管地等形式。
- “精修界面”已改为“近视友好”。
- 关于页边缘整块文本误作工具提示的问题已修复。
- 已实际完整打完一场 1.160 战斗；标题、国家、军团、地物、兵种、日志和结算
  均为中文，完整战斗期间控制台错误为 0。
- 更新说明弹窗不再在战斗中途遮挡界面。
- 比例尺与缩放初始化 SVG NaN 错误已修复。

最近验证：
- TypeScript 通过。
- 国号与命名聚焦单测 111/111 通过。
- 相关 Playwright 16/16 通过。
- 完整中文战斗 E2E 通过。
- 字符串提取检查最新。
- Web 构建通过。
- 两个 Windows icon-set 基线失败仍按约定未修复。

已有地图中的旧预览不会自动重算。检查新规则时，需要切换一次命名风格再切回，
或生成新地图后重新生成预览。切换风格只重新生成未确认预览，不覆盖已确认名称。

我会在新对话中逐项说明需要修改、保留或接受的页面和行为。
请先读取交接书并核对状态，然后直接按我的修改要求实施与验证，不要只给计划。

仍需逐项完成的主要视觉验收：
- 同 seed 在 1.157 与 1.160 上的官方生成差异。
- 八套中文风格、国号比例和长国号提示。
- 统一 NameEditor。
- Namesbase 四页结构。
- 战斗界面、可读性和实际流程。
- 战斗地图中的中文州名、团名、城镇名和河流名。
- Chronicle 事件专名。
- 经济总览、Burgs 图表和限制选择器中文名。
- UI classic/refined 与 DPI。
- 默认英文标签直到生成并确认 localizedNames 是否符合预期。
- 其他语言 locale 旧键警告。
- 两个已知 Windows icon-set 测试基线。
- 最终提交整理、打包和发布时机。
```

