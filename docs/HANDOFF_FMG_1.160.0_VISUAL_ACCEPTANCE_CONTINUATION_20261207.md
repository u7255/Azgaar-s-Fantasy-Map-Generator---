# FMG 1.160.0 视觉验收续接交接

日期：2026-12-07

状态：视觉验收进行中。本轮修改已作为 WIP 检查点保存，尚未打包、发布或上传。

## 1. 工作位置

项目根目录：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目
```

冻结的 1.157.0 工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source
branch: feat/zh-name-style-completion
HEAD:   7d948bb936ee7d83da5589782494ee33f462be58
```

继续工作的同步树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
branch: feat/fmg-1.160.0-sync
```

本轮 WIP 检查点之前的分支 HEAD：

```text
9b0f2d4a59a3be12fd2c84cf05181922f8744abe
```

包含本交接书的最新 WIP 提交请用：

```powershell
git log -1 --oneline --decorate
```

## 2. 开始新对话时先执行

工作目录切换到同步树，然后依次执行：

```powershell
git status --short --branch
git log --oneline --decorate -5
node node_modules/typescript/bin/tsc --noEmit
```

预览服务未运行时：

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
```

预览地址：

```text
http://127.0.0.1:5173/Fantasy-Map-Generator/
```

## 3. 禁止事项

- 不重新合并或重新导入官方 1.160.0 代码。
- 不 reset、rebase、重建分支或覆盖冻结提交。
- 不删除 `source/release-t12-v1.0.5/`。
- 不清理 `.cache/official-v1.160.0*`、`.cache/comparison-1157-1160/`、官方往返证据或 DPI 证据。
- 不回退中文名称层、八套风格、名称质量修复、UI 变体或安全检查。
- 不修复两个已知 Windows `model/icon-sets.test.ts` 基线失败，除非用户另行明确要求。
- 视觉验收完成前不打包、不发布、不上传。

## 4. 本轮已完成

### 4.1 名称重复率

- 修复超量河流候选被截断在 160 条的问题。
- 对河流、标记、军团、商品、宗教、文化等超量类别按需生成组合候选。
- 批量分配优先跨类型避让。
- 同批国家使用国号均衡，避免集中堆到同一后缀。
- 军团来源复用按所属国家分组，不同国家的“第一团”不再误报。
- 面板冲突只统计实际中文全名/词干重复，不再把复用同一英文原名算作中文重名。

实测条件：

```text
seed: 191544135
statesNumber: 30
```

结果：

- 八套风格每套均为 `30/30` 唯一国家名。
- 全部实体总重名率：`0%–0.6%`。
- 最差单类：路线 `2.62%`。
- 河流、标记、军团、商品、文化等均低于 `20%`。

### 4.2 国号与政体后缀

- 中式风格不再机械固定为“王国/公国”。
- 支持中式历史形式：大X、国、邦、朝、皇朝、王朝、侯国、君国、王邦、盟、属国等。
- 支持近现代形式：联合王国、二元君主国、君主立宪国、宪制共和国、联邦共和国、民主共和国、人民共和国、共和联盟、联合共和国、联邦帝国、邦联、自治领、托管地、海外领地等。
- 非中式风格同样使用政体家族逻辑，并按各自时代词库输出。
- “大”字国号在中式风格会取专名末字形成单字“大X”，不强制二字国名。

实际 30 国中“王国 + 公国”占比：

```text
中式古典       16.7%
中式近代       23.3%
中式现代       30.0%
其余五套风格   20%–30%
```

长国号如“二元君主国”“君主立宪国”可能触发现有“偏长”软提示，但不截断。

### 4.3 UI 与工具提示

- “精修界面”已改为“近视友好”。
- 修复关于页/面板边缘把整块面板文本误当成裁切提示的问题。
- 空工具提示不再保留透明背景。

### 4.4 战斗系统实机验证与修复

已实际生成并完整打完一场 1.160 战斗，随后应用结果。

修复：

- 战斗标题接入中文模板，例如“河46之战”。
- 战场所在地物优先使用实体中文名。
- 征召兵、步兵、弓兵、骑兵、炮兵、舰队名称接入统一中文显示。
- 战斗日志、兵种表、战斗结算和战斗图叠加文字使用中文兵种名。
- 军事总览和团列表使用同一套兵种译名。
- 更新说明弹窗不再于战斗模式中途弹出遮挡。
- 比例尺和缩放初始化增加有限数值保护，消除 SVG `NaN` 控制台错误。

最终战斗验证：

- 标题、国家、军团、地物、兵种、日志和结算均为中文。
- 完整战斗期间控制台错误为 `0`。

## 5. 已验证结果

- TypeScript：通过。
- 国号与命名聚焦单测：`111/111`。
- 相关 Playwright：`16/16`。
- 完整中文战斗 E2E：通过。
- 静态字符串提取：最新。
- Web 构建：通过。
- `git diff --check`：通过。
- `lint-locales`：退出码 0；其他语言仍有既有旧键/未翻译警告。

## 6. 关键证据

国号多样性预览：

```text
.cache\state-title-variety-preview-clean.png
```

中文完整战斗：

```text
.cache\battle-zh-final-initial.png
.cache\battle-zh-final-result.png
```

原有对照与 DPI 证据保持不动：

```text
.cache\comparison-1157-1160\
.cache\official-v1.160.0-localized-roundtrip.json
.cache\t15-electron-dpi\
```

## 7. 关键代码入口

```text
src\model\localization\transliteration-engine.ts
src\model\localization\name-review.ts
src\model\localization\name-styles\chinese-early-modern.ts
src\controllers\political\battle\battle-screen.ts
src\model\political\battle\battle-rules.ts
src\model\political\battle\battle-site.ts
src\model\political\military-units.ts
src\renderers\battle\draw-battle-overlay.ts
src\renderers\draw-scalebar.ts
src\ui\map\zoom.ts
src\ui\tooltips.ts
src\services\release-notes.ts
src\services\versioning.ts
```

## 8. 仍需用户视觉验收

新对话应继续由用户逐项说明“修改、保留或接受”：

1. 同 seed 在 1.157 与 1.160 上的官方生成差异。
2. 八套中文风格及新国号分布的实际效果。
3. 统一 NameEditor。
4. Namesbase 四页结构。
5. 战斗界面、可读性和实际流程。
6. 战斗地图中的中文州名、团名、城镇名和河流名。
7. Chronicle 事件专名。
8. 经济总览、Burgs 图表和限制选择器中文名。
9. UI classic/refined 与 DPI。
10. 默认英文地图标签，直到生成并确认中文 `localizedNames`。
11. 其他语言 locale 旧键警告。
12. 两个已知 Windows icon-set 测试失败。
13. 最终提交、打包和发布时机。

另需用户决定：

- 长国号触发“偏长”软提示是否接受。
- 中式近代/现代中“联合王国、二元君主国、君主立宪国”等词是否继续保留或调整比例。
- 是否还需要进一步降低非中式风格的“王国/公国”占比。

## 9. 当前预览注意事项

已有地图中的旧预览不会自动重算。检查新规则时：

1. 在深度本地化中切换一次命名风格，再切回目标风格。
2. 或生成新地图后点击“生成缺失”。

切换风格会重新生成现有未确认预览，但不会覆盖已确认名称。

## 10. 建议的新对话顺序

1. 读取本文件、`docs\STATUS.md` 和原始视觉验收交接书。
2. 核对分支、WIP 提交、工作区状态和 TypeScript。
3. 启动预览并等待用户第一条具体验收意见。
4. 每次修改后只运行对应聚焦单测和相关 Playwright，再做最终全量验证。
5. 用户确认全部视觉项后再讨论最终提交整理、打包和发布。

