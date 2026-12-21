# FMG 1.163.0 Windows x64 安装器验收

日期：2026-12-21
分支：`feat/fmg-1.163.0-sync`
验证基线提交：`e7e7ca3b`

## 构建环境

为满足 lock 文件版本且不修改冻结 `source`，在隔离目录 `.cache/release-build` 中执行：

```powershell
npm ci --ignore-scripts --no-audit --no-fund
node scripts/electron.mjs dist --win --publish never --config.electronDist=<isolated>/node_modules/electron/dist
```

关键版本与 `package-lock.json` 完全一致：

```text
Node.js 24.19.0
Vite 8.4.4
Vitest 5.0.5
Electron 43.8.3
electron-builder 26.18.1
TypeScript 5.9.3
```

Electron 二进制为与 lock 同版本的 43.8.3，复制自既有依赖，不修改 source。
构建时启用 `NODE_OPTIONS=--use-system-ca` 以通过系统证书库校验安装器辅助包。

## 产物

输出已复制到根 `release/`：

| 文件 | 字节 | SHA-256 |
| --- | ---: | --- |
| `fmg-zh-CN-1.163.0-win-x64.exe` | 145940505 | `01FEBF08D087F456D2DDA366BA9E913030E039DF90035E7F96A8172E6ECF423A` |
| `fmg-zh-CN-1.163.0-win-x64.exe.blockmap` | 151655 | `EA9DFBFA39B669D6E81A781BD0E9101B7988E4FA8B09718660E0AC4BD36E3178` |
| `latest.yml` | 357 | `25759CFFFD5F0AB2EF72D9229D19BBA60940BA3A8DB71DB4CD2A70DFF579572B` |

`latest.yml` 核对：

```text
version: 1.163.0
path: fmg-zh-CN-1.163.0-win-x64.exe
size: 145940505
sha512: W13xTjmcHY7bIz79WrYg8sU3DGOXvdjIaQV0TcoK9lajfQKN+EGciNAIWsutJb1abp5p6v6QDpvSEfd5ctEUfQ==
```

- 实际安装器 SHA-512 与 `latest.yml` 完全一致。
- 实际安装器大小与 `latest.yml` 完全一致。
- blockmap 为 gzip JSON v2，含 1 个文件、6915 个校验块。
- ASAR 内 `productName=FMG 简体中文版`、`version=1.163.0`、`main=dist-electron/main.js`。
- `win-unpacked/FMG-zh-CN.exe` 的 FileVersion 为 `1.163.0`，ProductVersion 为 `1.163.0.0`。
- 安装器未签名，`Get-AuthenticodeSignature` 状态为 `NotSigned`，与 README 已知限制一致。

## 隔离安装

静默安装到独立目录：

```text
.cache/fmg-1.163-installed-x64
退出码: 0
```

安装后生成 `FMG-zh-CN.exe`、`.asar`、本地字体/图标资源与
`Uninstall FMG-zh-CN.exe`。

## 已安装程序启动与保存重载

真实启动已安装的 `FMG-zh-CN.exe`，使用独立 userData，并完成：

1. 新用户首次启动，验证中文菜单、中文界面、离线中文字体、图标和地图渲染。
2. 载入官方 1.163 基线地图。
3. 设置 `displayMode=bilingual`、`mapFont=wen-kai`、`nameStyle=chinese-modern`。
4. 生成 1416 条预览，接受 `state:1`：
   `Quenaun` / `Quenaunese Theocracy` → `华平神权国`。
5. 写入 `zhOverride=用户覆盖样本`。
6. 保存地图，退出已安装进程。
7. 用同一 userData 重新启动已安装程序，载入保存地图并再次保存。

20/20 项检查全部通过：

- `app.isPackaged=true`、`app.getVersion()=1.163.0`、`arch=x64`、`locale=zh-CN`。
- 菜单为 `文件 / 编辑 / 视图 / 窗口 / 帮助`。
- 初始与重载地图均非空白，中文界面、中文字体与图标字体加载。
- `zh`、`zhOverride`、`zhPreview` 保留，确认名和覆盖均通过重载。
- `options.map.localization` 精确保持 `bilingual / wen-kai / chinese-modern`。
- seed、标题、源名称、规范化设置与生成记录哈希保持不变。
- 页面错误为 0。

已安装版保存文件：

```text
.cache/fmg-1.163-installed-roundtrip-20261221/installed-saved.map
SHA-256: 9FACCC12AC64189A899ADA61FD069C6A460FDA422A655A301F93A942B996ED9D
```

该哈希与 Electron 1.163 往返保存文件一致，说明安装包内程序与已验收构建一致。

机器证据：

```text
.cache/fmg-1.163-installed-roundtrip-20261221/installed-roundtrip-20261221.json
SHA-256: E12DBCE84888A9804F159FEEBCAE376D04441E4EFCE33707C87CB192DF1B1783
```

已人工检查截图：

- `.cache/fmg-1.163-installed-roundtrip-20261221/installed-initial.png`
- `.cache/fmg-1.163-installed-roundtrip-20261221/installed-confirmed.png`
- `.cache/fmg-1.163-installed-roundtrip-20261221/installed-reloaded.png`

## 卸载

运行安装目录内卸载器：

```text
Uninstall FMG-zh-CN.exe /S
退出码: 0
安装目录已移除: true
开始菜单快捷方式已移除: true
用户数据 sentinel 仍存在: true
```

## 下一步

- 将安装器实际 SHA-256 写入 README 并完善发布说明。
- 执行最终差异检查并提交发布文档 checkpoint。
- 阶段 7 创建草稿 GitHub Release，上传资产并逐项核对哈希后正式发布为 Latest。
