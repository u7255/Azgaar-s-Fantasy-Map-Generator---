# T16 Windows x64 测试安装器验证

日期：2026-12-13

状态：通过

阶段 5 后续修复了旧预览和发布范围，最终候选安装器以
`docs/evidence/T16-RELEASE_GATE_20261213.md` 为准；本文保留阶段 4 当时的构建哈希和验证记录。

## 源码基线

```text
Branch: feat/fmg-1.160.0-sync
Final HEAD: 144fa15e48d55de2154d6deda42236e68b483b3e
x64-only build config: 124a8655e911dd2d3c3038f6a8281edddecee902
Font fix: 144fa15e48d55de2154d6deda42236e68b483b3e
Worktree: clean
```

Windows NSIS target 已从 `[x64, arm64]` 收窄为 `[x64]`。有效构建配置确认：

```text
win.target: nsis
win.target.arch: [x64]
```

旧 arm64 安装器和旧测试包已隔离到 `.cache`，不作为候选。arm64 未在本阶段验证，不得发布。

## 安装器

```text
Path: release/fmg-zh-CN-1.160.0-win-x64.exe
Bytes: 137048664
SHA-256: 355FCA7364B02046EAC293C4263085F5CD295E6259B545A16009CD9F1F88670A
FileVersion: 1.160.0
ProductVersion: 1.160.0
SignatureStatus: NotSigned
```

最终测试构建命令：

```powershell
$env:NODE_OPTIONS='--use-system-ca'
$env:ELECTRON_BUILDER_CACHE=(Resolve-Path '.cache\t16-electron-builder-cache').Path
npm run electron -- dist --win --x64 --publish never `
  --config.electronDist=node_modules/electron/dist `
  --config.win.signExecutable=false
```

`signExecutable=false` 只跳过代码签名，保留 exe 图标、产品名和版本资源。

安装后的主程序：

```text
FMG-zh-CN.exe SHA-256:
AD8FB3F21D820BE92FF636E4C05743C1E1AACBDDAEB63D5A73080753606A3A19

FileVersion: 1.160.0
ProductVersion: 1.160.0.0
FileDescription: FMG 简体中文版
ProductName: FMG 简体中文版
```

品牌图标已从 exe 和快捷方式分别提取检查；快捷方式图标带 FMG 地图图案，不是 Electron 默认图标。

## 安装与快捷方式

安装器使用隔离目录静默安装：

```text
Install exit code: 0
Install directory: .cache/t16-installer-install-x64-20261213
```

桌面快捷方式：

```text
C:\Users\Vz\Desktop\FMG 简体中文版.lnk
Target: .cache/t16-installer-install-x64-20261213\FMG-zh-CN.exe
Icon: .cache/t16-installer-install-x64-20261213\FMG-zh-CN.exe,0
Description: 用于创作和编辑奇幻地图的免费桌面应用。
```

开始菜单快捷方式：

```text
C:\Users\Vz\AppData\Roaming\Microsoft\Windows\Start Menu\Programs\FMG 简体中文版.lnk
Target: .cache/t16-installer-install-x64-20261213\FMG-zh-CN.exe
Icon: .cache/t16-installer-install-x64-20261213\FMG-zh-CN.exe,0
```

卸载注册项：

```text
Key: HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\64507b3a-95d4-5971-ba0e-e845d921329b
DisplayName: FMG 简体中文版 1.160.0
DisplayVersion: 1.160.0
Publisher: Azgaar
QuietUninstallString: "...\Uninstall FMG-zh-CN.exe" /currentuser /S
```

## 安装版启动与界面

使用 Playwright `_electron.launch` 启动安装后的 `FMG-zh-CN.exe`，确认：

```text
app.isPackaged: true
app.getVersion(): 1.160.0
process.arch: x64
Document lang: zh
Window title: Azgaar 的奇幻地图生成器 v1.160.0
Menu: 文件 / 编辑 / 视图 / 窗口 / 帮助
```

中文界面、提示栏、菜单、本地化面板和地图标签正常显示。地图画布非空白：

```text
Canvas size: 1428 x 839
Initial map elements: 1913
Reloaded map elements: 1905
```

图标字体已加载，可见按钮图标和帮助按钮无缺失。页面错误为 0，控制台 error 为 0。

截图：

```text
.cache/t16-installed-roundtrip-20261213-attempt6/installed-initial.png
.cache/t16-installed-roundtrip-20261213-attempt6/installed-official-map.png
.cache/t16-installed-roundtrip-20261213-attempt6/installed-confirmed.png
.cache/t16-installed-roundtrip-20261213-attempt6/installed-reloaded.png
```

## 中文字体修复

阶段 4 检查发现：加载已保存地图时，`Styles.writeAll()` 在标签绘制后把原始
`font-family="Almendra SC"` 覆盖回标签组，导致所选“宋刻 / Noto Serif SC”没有实际作用于中文标签。

修复提交：

```text
144fa15e48d55de2154d6deda42236e68b483b3e
fix(styles): preserve Chinese map fonts after load
```

修复后，本地化样式投影对标签 `font-family` 统一调用现有
`getConfiguredMapFontFamily()`。重载官方地图后，中文标签 computed font 为：

```text
"Noto Serif SC", "Almendra SC", "Source Han Serif SC", "Songti SC", STSong, SimSun, serif
```

字体回归测试：

```text
Browser DOM: 9/9 pass
Node Vitest: 65/65 pass
TypeScript: pass
Biome: pass
```

## 官方 1.160.0 地图往返

输入为阶段 3 官方地图：

```text
.cache/t16-official-160-baseline.map
SHA-256: D79C0A75D39045AE20EC8D5A8C09F26D2E4179F5293F23C181E42FD38115D7B5
```

安装版流程：

1. 启动安装后的程序。
2. 载入官方地图。
3. 使用 `chinese-modern`，生成缺失预览。
4. 确认 `state:1`。
5. 保存地图。
6. 完全退出应用。
7. 重新启动安装版并载入保存文件。

确认结果：

```text
Entity: state:1
Source name: Guillenia
Confirmed Chinese name: 长河公国
Style: chinese-modern
Preview count: 1539
```

保存文件：

```text
.cache/t16-installed-roundtrip-20261213-attempt6/installed-saved.map
Bytes: 2984319
SHA-256: 312C7DF930B49BC8DE1EFA00D3CFDC3C10ABADC75CF683A1E4AAC206911A41FD
```

重载检查全部通过：

```text
source generation unchanged
source settings unchanged
title unchanged
seed unchanged
confirmed name survives
source name survives
style persisted
map canvas nonblank after reload
no page errors
```

机器证据：

```text
.cache/t16-installed-roundtrip-20261213-attempt6.json
Bytes: 37091
SHA-256: 30A6BF2F9DA5280B49B1193903F928FAF47B7ABB036AAC3919F2C8984E466BA4
```

## 卸载

静默卸载：

```text
Exit code: 0
```

清理结果：

```text
Install directory removed: yes
Remaining files: 0
Desktop shortcut removed: yes
Start menu shortcut removed: yes
Uninstall registry key removed: yes
```

用户数据哨兵验证：

```text
.cache/t16-installed-userdata-20261213-attempt6/t16-sentinel/user-map-data.map
Before SHA-256: B1018E609C9B5B9B978E7B78CBF2DF451E867DBCE5C6BD0B550A22C592A0E28B
After SHA-256:  B1018E609C9B5B9B978E7B78CBF2DF451E867DBCE5C6BD0B550A22C592A0E28B
Preserved: yes
```

## 验证范围与边界

- 本阶段只验证 Windows x64 测试安装器。
- arm64 未验证，不进入候选。
- 安装器未签名，正式发布前仍需决定代码签名。
- 正式安装器SHA-256以上述最终构建为准。
- 未上传 GitHub Release，未发布更新源，未生成正式发布包。
- 阶段 5 发布门禁在本文档完成后单独执行。

