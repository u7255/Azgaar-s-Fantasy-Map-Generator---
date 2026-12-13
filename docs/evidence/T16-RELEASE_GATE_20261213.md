# T16 阶段 5 发布门禁

日期：2026-12-13

状态：门禁通过，等待用户明确批准正式打包与发布

## 源码基线

```text
Branch: feat/fmg-1.160.0-sync
Final HEAD: 37e8e3740108414722382668d7dcbfe13ed67615
Release source HEAD: b05f176d7d04249dc2572ba0ae84d0119df42366
Final HEAD difference: docs/release-notes.md only
Worktree: clean
```

相关提交：

```text
124a8655 fix(build): restrict Windows installer target to x64
144fa15e fix(styles): preserve Chinese map fonts after load
0900e125 fix(localization): enforce locale and preview gates
10a7db43 chore(release): scope desktop release to Windows x64
37e8e374 docs(release): keep release note marker
```

`37e8e374` 只保留发布说明标记，不进入安装在应用包。正式包获批后仍建议从最终干净 HEAD 重建。

## T16-4 Locale 与可见文案

状态：通过

`scripts/lint-locales.mjs` 现在对硬错误设置非零退出码。英文和简体中文是发布阻塞目录；其他语言的陈旧键与缺失翻译单独警告，不污染中文硬门禁。

新增能力：

```text
--prune-stale <code>  删除英文目录已不存在的陈旧键
LINT_LOCALES_DIR      测试用目录覆盖
```

清理结果：

```text
zh.json removed stale keys: 114
English keys: 4365
Chinese keys: 4345
Chinese missing: 0
Chinese stale: 0
```

中文键少于英文是正常的：中文只使用 `_other` 复数形式，不重复保存 `_one`。

验证：

```text
node scripts/lint-locales.mjs: exit 0
node scripts/lint-locales.mjs hard-error fixture: exit non-zero
node scripts/extract-strings.mjs --check: pass
npm run test:scripts: 94 / 94 pass
```

其他语言当前仍有 118-136 条既有缺失翻译警告，按本阶段口径单独保留，不作为简体中文发布阻塞。

Locale 日志：

```text
.cache/t16-lint-locales-20261213.log
Bytes: 2614
SHA-256: F734F218D45E90ACE2FC2F4B2259EB6F1268DB6436D9C4A9A2F233C5BD5BD57C
```

## T16-5 旧预览与读取契约

状态：通过

行为修正：

- 打开深度本地化且存在预览时，显示非阻塞说明。
- 切换命名风格只更新设置，不再自动重算并覆盖已有 `zhPreview`。
- 只有“生成缺失”“应用预览”或单行“重新生成”等显式操作才产生/应用新预览。
- 已确认名称不会被风格切换覆盖。

中文提示：

```text
已有预览会保留；切换风格不会覆盖它们，请明确接受或重新生成。
```

验证：

```text
Localization panel: 12 / 12 pass
Localization model suite: 24 files / 496 tests pass
Installed app preview notice visible: true
Existing preview preserved after style change: true
```

读取副作用、stale 推导、保存和旧预览回退契约由现有本地化模型测试覆盖。

## T16-6 Windows 发布候选

状态：Windows x64 测试候选通过

最终测试安装器：

```text
Path: release/fmg-zh-CN-1.160.0-win-x64.exe
Bytes: 137048797
SHA-256: AAF43D077648DC4577BABEED6DDA0BFDCBAEFE62965EFE7CB78B80735B60D085
FileVersion: 1.160.0
ProductVersion: 1.160.0
SignatureStatus: NotSigned
```

配套文件：

```text
Blockmap:
release/fmg-zh-CN-1.160.0-win-x64.exe.blockmap
Bytes: 143026
SHA-256: 2215FA412F89DE0597DD9FBF48E6A84663F0F689CAAFA925EBBAD25295AA018E

Updater metadata:
release/latest.yml
Bytes: 357
SHA-256: EFBD340DCBB85AC41C395D85CC2AFF6A2A55CE9F851E647BA874357212DB745D

Effective build config:
release/builder-effective-config.yaml
Bytes: 1200
SHA-256: E7C5B570224B2AA6A558288703E94982298CCFCCE74E8583401321EB8E1CA3F0

Checksum manifest:
release/SHA256SUMS.txt
Bytes: 281
SHA-256: 2C2410FB9E5FB57F49C73B88FD7FFE7244E3EA8E1A74502D2290F892A3D58164
```

安装后的主程序：

```text
FMG-zh-CN.exe SHA-256:
F1540548111732E21F8FD6BC88D165603B2CFB4A56356E5ED2947B48DE4C17D0

FileVersion: 1.160.0
ProductVersion: 1.160.0.0
FileDescription: FMG 简体中文版
ProductName: FMG 简体中文版
```

快捷方式目标、开始菜单项、品牌图标和卸载注册项均正确。安装版重新通过：

```text
Chinese UI and menu
Noto Serif SC map labels
Application and shortcut icons
Map canvas nonblank
Official 1.160.0 map save / close / reload
old preview notice visible
source generation/settings/title/seed unchanged
confirmed name 长河公国 survives
no page errors
no console errors
```

最终安装版机器证据：

```text
.cache/t16-installed-roundtrip-20261213-attempt8.json
Bytes: 37159
SHA-256: CECDA417B8BF001A810D1E282B8B88BAD4C6A92776727B3910F20FB446BA44D1
```

最终截图：

```text
.cache/t16-installed-roundtrip-20261213-attempt8/installed-initial.png
.cache/t16-installed-roundtrip-20261213-attempt8/installed-official-map.png
.cache/t16-installed-roundtrip-20261213-attempt8/installed-confirmed.png
.cache/t16-installed-roundtrip-20261213-attempt8/installed-reloaded.png
```

最终卸载结果：

```text
Exit code: 0
Install directory removed: yes
Remaining files: 0
Desktop shortcut removed: yes
Start menu shortcut removed: yes
Uninstall registry key removed: yes
User map data sentinel preserved: yes
```

## 版本与平台范围

```text
VERSION: 1.160.0
package.json version: 1.160.0
sync-version --check: pass
Windows architecture target: x64 only
arm64: excluded, not tested on Windows ARM hardware
```

发布范围已同步：

- `.github/workflows/desktop-build.yml` 的桌面构建矩阵只保留 `windows-latest`。
- 上传路径只收集 Windows 安装器、blockmap 和 `latest*.yml`。
- `.github/release-notes.md` 只说明 Windows x64。

Release notes SHA-256：

```text
07E2A4885CB035C556DFD4D6A997030A54CDE05A13434B4360BA91DDF23E46EE
```

Workflow SHA-256：

```text
B31105C266818D8D4CAB0798E9852703A2075F3B1DB6E3636DD73C2CAAB60819
```

## 拟用 GitHub Release 草稿

Tag：

```text
v1.160.0
```

标题：

```text
FMG 简体中文版 1.160.0
```

正文草案：

```markdown
## Which file do I need?

本版本提供经过安装、启动、保存重载和卸载验证的 Windows x64 安装包：

| 系统 | 下载 |
| --- | --- |
| Windows x64 | `fmg-zh-CN-1.160.0-win-x64.exe` |

SHA-256: `AAF43D077648DC4577BABEED6DDA0BFDCBAEFE62965EFE7CB78B80735B60D085`

### 本次重点

- 基于 Azgaar's Fantasy Map Generator 1.160.0。
- 完成八套中文命名风格的发布验证。
- 官方 1.160.0 地图保存、关闭和重载后，源数据不变，已确认中文名保留。
- 修复地图重载后中文标签未使用所选宋刻字体的问题。
- 切换命名风格不再自动覆盖已有预览；只有明确操作才会生成或应用预览。
- 清理简体中文陈旧 locale 键，中文目录缺失和硬错误均为 0。

### 平台与已知限制

- 本版本只提供 Windows x64。
- Windows arm64、macOS 和 Linux 在目标硬件验证前不进入本版本发布资产。
- 安装包未签名，Windows 会提示未知发布者。
- `latest.yml`、`.blockmap` 供应用内更新使用，普通用户无需下载。
```

## 待用户决定

1. 接受未签名测试安装器，或提供 Windows 代码签名证书后重建。
2. 批准从最终干净 HEAD 生成正式包并复核最终 SHA-256。
3. 批准创建 `v1.160.0` tag、GitHub Release 草稿、上传资产或正式发布。
4. 确认 arm64 继续排除，直到 Windows ARM 实机安装和启动通过。

当前未执行：

```text
tag creation: no
GitHub Release creation/upload: no
update source publication: no
formal release publication: no
```

