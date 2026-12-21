# Fantasy Map Generator 深度汉化版

基于 [Azgaar's Fantasy Map Generator](https://github.com/Azgaar/Fantasy-Map-Generator) 官方
`1.163.0` 的社区简体中文版本。

当前品牌发布版本为 **2.0.0.1**，对应官方 `1.163.0`。应用内版本和安装包文件名仍为
`1.163.0`，便于与上游版本对应。

本项目完全免费、开源，无收费或 VIP 限制。

## 下载

前往 [最新 Release](https://github.com/u7255/Azgaar-s-Fantasy-Map-Generator---/releases/latest) 下载：

- Windows x64：`fmg-zh-CN-1.163.0-win-x64.exe`
- 校验文件：`SHA256SUMS.txt`

安装器 SHA-256：

```text
01FEBF08D087F456D2DDA366BA9E913030E039DF90035E7F96A8172E6ECF423A
```

`latest.yml` 和 `*.blockmap` 供应用内更新使用，通常不需要手动下载。
`SHA256SUMS.txt` 同时列出安装器、blockmap 与 `latest.yml` 的校验值。

安装包当前没有 Authenticode 代码签名。Windows SmartScreen 可能提示“未知发布者”，请在运行前核对
`SHA256SUMS.txt`。

## 2.0.0.1 更新

- 同步基于 Azgaar Fantasy Map Generator 官方 `1.163.0`。
- 应用内版本和安装包版本保持 `1.163.0`，对外产品发布版本使用 `2.0.0.1`。
- 接入官方 1.163 气候系统重构，包括 Köppen 气候分类、盛行风、季风、洋流环和气候异常编辑入口。
- 接入世界编辑器、生物群系规则编辑器，以及拆分后的州概览与州编辑器。
- 接入官方新的悬浮提示、消息 toast、底部状态栏与迁移目录。
- 保留既有中文名称、中文输入、字体和界面变体，并将其接入官方新入口。
- 完成西幻中世纪、西幻近代、西幻工业、西幻现代、中式古典、中式近代、中式现代和中西混合八套中文命名风格。
- 累计覆盖 306 条语言质量样本（240 条历史样本、66 条新增样本），并对重点问题样本完成定向复核。
- 完成 28760 条全图名称质量校验，异源软失败从 2499 条降至 0，硬失败和 true collision 均为 0。
- 官方 1.163 地图和官方 1.160 → 1.163 升级地图均在 Web 与 Electron 中完成保存、关闭、重开和重载验证；`zh`、`zhOverride`、`zhPreview`、`options.map.localization`、源名称、seed 与生成数据保持不变。
- 切换命名风格不会覆盖既有预览；只有明确点击“全部替换预览”才会更新可重生成的 `zhPreview`，并支持撤销。
- 清理简体中文陈旧 locale 键，中文目录缺失和硬错误均为 0。
- 补充部分生物群系的简体中文文案，并改善界面排版和长时间阅读时的可读性。
- 完成 TypeScript、全量 Vitest、场景、浏览器 DOM、Electron 单元与真实窗口/DPI、Web E2E、脚本、locale 与本地化质量门禁。
- Windows x64 安装器已在隔离目录完成安装、启动、官方地图保存重载和卸载验证；blockmap 与 `latest.yml` 的版本、大小和哈希均已核对。

## 中文版内容

- 简体中文界面、菜单、提示和退出确认。
- 中文名称持久化，支持与官方 `1.163.0` 地图互相打开。
- 国家、省份、城镇、河流、道路、地物、标记、区域、旅程、市场、文化、宗教、商品和军团等实体的中文名称。
- 中文、全拼、首字母和别名搜索。
- 深度本地化面板、名称审核、旧预览保留和用户覆盖。
- 小说地名志导出，支持 Markdown、CSV 和 JSON。
- 四套本地中文字体，不依赖在线字体。
- 长中文标签自动适配，减少截断和重叠。
- 桌面窗口大小、最大化和全屏状态记忆。

地图中的原始名称、ID、seed 和生成数据保持不变。中文名称作为扩展字段保存，不破坏官方格式。

## 发布平台

当前正式发布资产只提供 Windows x64。

Windows arm64、macOS 和 Linux 尚未在对应目标硬件完成安装和启动验收，因此不进入本版本稳定发布资产。

## 从源码运行

要求 Node.js 24 或更高版本。

```powershell
git clone https://github.com/u7255/Azgaar-s-Fantasy-Map-Generator---.git
cd Azgaar-s-Fantasy-Map-Generator---
npm ci
npm run build
npm run electron -- build
```

开发模式：

```powershell
npm run electron
```

## 构建 Windows 安装包

```powershell
npm run electron -- dist --win --publish never
```

产物输出到 `release/`。

## 验证

`2.0.0.1` 发布门禁覆盖 TypeScript、全量 Vitest、脚本测试、场景测试、Electron 单元测试、
Web E2E、Electron 窗口测试、本地化质量审计、Web 与 Electron 构建，以及 Windows x64 安装、
启动、官方地图保存重载和卸载验证。

详细验证记录位于 `docs/evidence/`。

## 已知限制

- 安装包未签名，Windows SmartScreen 可能提示未知发布者。
- 官方地图由上游官方程序再次保存时，地图级 `options.map.localization` 仍可能被上游程序丢弃；中文版自身保存重载不受影响，实体级中文名称也不会丢失。
- 其他语言的 locale 目录仍有既有缺失翻译警告，但不影响简体中文硬门禁。

## 交流

- QQ 群：`1128535442`
- Bilibili：`肆点叁拾`
- 问题与建议：[Issues](https://github.com/u7255/Azgaar-s-Fantasy-Map-Generator---/issues)

## 上游与许可证

- 上游项目：<https://github.com/Azgaar/Fantasy-Map-Generator>
- 上游版本：`1.163.0`
- 许可证：MIT

本仓库保留上游版权声明和许可证。提交问题时请注明品牌发布版本、应用内版本、操作系统、
复现步骤和相关地图文件。
