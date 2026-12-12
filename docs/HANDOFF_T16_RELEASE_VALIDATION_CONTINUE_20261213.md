# T16 发布验证继续交接

日期：2026-12-13

状态：阶段 1-3 已通过；阶段 4 x64 测试安装器已构建并静默安装，运行、保存、卸载和快捷方式门禁尚未完成；阶段 5 未开始。

## 1. 工作位置

工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync
```

分支：

```text
feat/fmg-1.160.0-sync
```

上一对话结束时 HEAD：

```text
86139ee90e864be471a4ed8225f154062c347488
```

该 HEAD 包含阶段 1-3 的源码修复和证据。工作树当时 clean。冻结工作树：

```text
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\source
```

不得修改冻结工作树，不得 reset、rebase、checkout 或重建分支。

## 2. 新对话必须先读

按顺序完整读取：

```text
docs/HANDOFF_T16_RELEASE_VALIDATION_CONTINUE_20261213.md
docs/HANDOFF_T16_RELEASE_VALIDATION_20261212.md
docs/evidence/T16-RELEASE_BASELINE_20261212.md
docs/evidence/T16-RELEASE_FULL_VALIDATION_20261212.md
docs/evidence/T16-RELEASE_FULL_VALIDATION_20261212.json
docs/evidence/T16-EXTERNAL_ROUNDTRIP_20261212.md
docs/evidence/T16-EXTERNAL_ROUNDTRIP_20261212.json
docs/evidence/T16-WINDOWS_INSTALLER_20261213_PARTIAL.json
```

然后检查：

```powershell
git status --short --branch
git rev-parse HEAD
git log --oneline --decorate -8
```

## 3. 已完成阶段

### 阶段 1：源码基线

```text
T16-1 commit: 72ccfa60fdd473ae83f4556d6b99861037d54904
Validation fix: 08402d03fef2aa712de033787c221a680a27768e
Source formatting: de1906296093a272abc3e9495201819097912a6c
```

证据：

```text
docs/evidence/T16-RELEASE_BASELINE_20261212.md
```

### 阶段 2：全量验证和构建

通过：

```text
Vitest: 258 files / 3177 tests
Scripts: 91/91
Scenarios: 123 passed, 1 skipped
Electron unit: 9/9
Web E2E: 43/43
Electron window: 4/4
Localization audit: golden 640/640, negative 192/192
Web build: pass
Electron main/preload/renderer build: pass
Biome: pass, 2 existing infos
Eight-style visual sample: pass
```

环境例外：

- Playwright Chromium 下载被 CDN 重置，使用系统 Chrome 和 `CHROMIUM_PATH`。
- Playwright 内建 preview server 收尾偶发不退出，完整 E2E 使用独立 `vite preview`。
- Biome 使用 `--line-ending=auto` 适配 Windows CRLF。

证据：

```text
docs/evidence/T16-RELEASE_FULL_VALIDATION_20261212.md
docs/evidence/T16-RELEASE_FULL_VALIDATION_20261212.json
.cache/t16-release-eight-style-visual/
```

### 阶段 3：官方 1.160.0 地图往返

官方输入不是 Toria。使用精确标签 `official-v1.160.0` 构建官方程序并生成：

```text
Official commit: 9c82602cf70f9f257fa0054c08446eebd5903557
Official tree: b9958613dfea60ba9979f1577cb29be244f2d242
Seed: t16-official-160-roundtrip
Baseline SHA-256: D79C0A75D39045AE20EC8D5A8C09F26D2E4179F5293F23C181E42FD38115D7B5
```

Web 和 Electron 均通过：

```text
8 styles generated
state:1 Guillenia confirmed as 长河公国
saved, fully closed and reloaded
source records/settings unchanged after stripping allowed localizedNames
confirmed name preserved
old preview fallback preserved
no page errors
```

证据：

```text
docs/evidence/T16-EXTERNAL_ROUNDTRIP_20261212.md
docs/evidence/T16-EXTERNAL_ROUNDTRIP_20261212.json
.cache/t16-official-160-baseline.map
.cache/t16-external-roundtrip/
```

## 4. 阶段 4 当前状态

### 已构建

x64 测试安装器：

```text
release\fmg-zh-CN-1.160.0-win-x64.exe
Bytes: 137035025
SHA-256: 453535993998BE063B70374F8FD780E5F36E26727513E12F5A1484F850DD3532
FileVersion: 1.160.0
ProductVersion: 1.160.0
SignatureStatus: NotSigned
```

构建时解决了两个环境问题：

```text
NODE_OPTIONS=--use-system-ca
ELECTRON_BUILDER_CACHE=<local cache copy>
```

最终成功命令：

```powershell
$env:NODE_OPTIONS='--use-system-ca'
$env:ELECTRON_BUILDER_CACHE=(Resolve-Path '.cache\t16-electron-builder-cache').Path
npm run electron -- dist --win --x64 --publish never `
  --config.electronDist=node_modules/electron/dist `
  --config.win.signAndEditExecutable=false
```

注意：

- `electron-builder.yml` 的 `win.target` 同时声明 x64 和 arm64，因此上述命令还额外产出了 arm64 安装器。
- arm64 文件不进入候选，也没有验证；不得发布。
- `signAndEditExecutable=false` 表示本次测试安装器未签名，且未写入自定义 exe 图标/版本资源。安装器本身的 NSIS 版本仍为 1.160.0。
- 后续应使用临时配置或其他方式明确限制只构建 x64，或到阶段 5 再决定是否正式支持 arm64。

### 已安装

静默安装退出码：

```text
0
```

安装目录：

```text
.cache\t16-installer-install-20261213
```

关键哈希：

```text
FMG-zh-CN.exe SHA-256:
0772AB79891794620103F49EF614888B5BFB114493B688BD6626813F0A9182BE

Uninstall FMG-zh-CN.exe SHA-256:
4775D5824628A7D0B5A0E5CCA2CD8DF9BD609614D718ACC976D6127FB6DD163E
```

安装目录可自定义，已实际安装到上述隔离目录。安装后的 `Uninstall FMG-zh-CN.exe` FileVersion 为 `1.160.0`；主程序 FileVersion 显示 Electron `43.8.3`，这是关闭资源编辑后的结果。

### 未完成

- 标准用户桌面和开始菜单目录中没有找到新创建的 `.lnk`，静默安装的快捷方式门禁未通过或未确认。
- 尚未启动安装后的 `FMG-zh-CN.exe`。
- 尚未验证安装版中文字体、图标、地图加载、Web/Electron 非空白。
- 尚未在安装版执行官方地图保存、关闭、重载。
- 尚未检查安装目录修改选项的实际 UI。
- 尚未运行卸载器或验证卸载后文件、快捷方式和注册项清理。
- 阶段 4 仍未通过，阶段 5 不得开始。

## 5. 建议继续顺序

### 4.1 先处理快捷方式和 x64-only 构建

二选一：

1. 重新构建测试安装器，显式设置：

```yaml
nsis:
  createDesktopShortcut: always
  createStartMenuShortcut: true
```

同时用临时配置把 `win.target` 限制为仅 x64。

2. 以交互方式安装现有安装器，确认安装向导中的目录、桌面和开始菜单选项。

验收：

- 桌面快捷方式存在且目标为安装后的 `FMG-zh-CN.exe`。
- 开始菜单快捷方式存在。
- 快捷方式名称和图标合理。

### 4.2 启动安装版

优先使用 Playwright `_electron.launch`，指定：

```text
executablePath:
.cache\t16-installer-install-20261213\FMG-zh-CN.exe

FMG_USER_DATA_DIR:
.cache\t16-installed-smoke-userdata-20261213
```

检查：

- 首次窗口出现。
- 中文菜单和正文使用本地中文字体。
- 图标无缺失。
- 地图画布非空白。
- 无页面错误。

### 4.3 安装版地图往返

载入：

```text
.cache\t16-official-160-baseline.map
```

执行：

1. 生成或读取中文预览。
2. 确认 `state:1` 或任一实体的中文名。
3. 保存地图。
4. 退出安装版。
5. 重新启动安装版。
6. 载入保存文件。
7. 比较源记录/设置和 `localizedNames`。

可直接复用：

```text
.cache\t16-external-roundtrip.mjs
```

但应改为安装版 executable 路径并输出到新的 `.cache` 子目录。

### 4.4 卸载

运行：

```text
.cache\t16-installer-install-20261213\Uninstall FMG-zh-CN.exe
```

优先使用其静默卸载参数，等待退出码，然后检查：

- 安装目录程序文件已删除。
- 桌面和开始菜单快捷方式已删除。
- HKCU 卸载注册项已删除。
- 用户地图数据目录不被误删。

如需手动清理，只能处理明确属于本次测试安装的 `.cache` 路径，并在递归删除前验证绝对路径位于当前工作树。

### 4.5 写阶段 4 证据

完成上述门禁后创建：

```text
docs/evidence/T16-WINDOWS_INSTALLER_20261213.md
docs/evidence/T16-WINDOWS_INSTALLER_20261213.json
```

然后提交阶段 4 文档。

## 6. 阶段 5 门禁

阶段 4 全部通过后才可检查：

- T16-4 locale 和用户可见文案。
- T16-5 旧预览说明和读取契约。
- T16-6 Windows 发布候选。
- 版本号 `1.160.0`。
- 发布说明和变更记录。
- 正式安装器 SHA-256。
- GitHub Release 草稿内容。
- 是否正式支持 arm64。
- 是否需要代码签名证书。

禁止：

- 不从脏工作树发布。
- 不使用 `--publish always`。
- 不上传 GitHub Release。
- 不发布更新源。
- 不把未验证的 arm64 文件作为候选。
- 不把阶段 4 的部分安装结果写成通过。

## 7. 新对话开场提示词

```text
继续执行 T16 发布验证阶段 4-5。

工作树：
C:\Users\Vz\Documents\ChatGPT\学习\fmg1.157.0汉化工作项目\worktrees\fmg-1.160.0-sync

分支：
feat/fmg-1.160.0-sync

上一对话结束 HEAD：
86139ee90e864be471a4ed8225f154062c347488

请先按顺序完整读取：
docs/HANDOFF_T16_RELEASE_VALIDATION_CONTINUE_20261213.md
docs/HANDOFF_T16_RELEASE_VALIDATION_20261212.md
docs/evidence/T16-RELEASE_BASELINE_20261212.md
docs/evidence/T16-RELEASE_FULL_VALIDATION_20261212.md
docs/evidence/T16-EXTERNAL_ROUNDTRIP_20261212.md
docs/evidence/T16-WINDOWS_INSTALLER_20261213_PARTIAL.json

阶段 1-3 已通过，不要重做，除非新证据证明必须回归。
阶段 4 当前只完成了 x64 安装器构建和静默安装；快捷方式、安装版启动、地图保存重载和卸载尚未通过。
阶段 5 尚未开始。

请从阶段 4 当前安装继续：
1. 先明确限制 x64-only，避免未验证 arm64 混入候选。
2. 确认或修复桌面和开始菜单快捷方式。
3. 启动安装版，验证中文、字体、图标、地图画布和 no page errors。
4. 用官方 1.160.0 地图完成安装版保存、退出、重载验证。
5. 运行卸载并验证文件、快捷方式和注册项清理。
6. 写 docs/evidence/T16-WINDOWS_INSTALLER_20261213.md/json 并提交。
7. 阶段 4 全通过后，再按交接文档检查阶段 5 发布门禁。

不要 reset、rebase、checkout、重建分支或修改冻结工作树。
不要覆盖人工评分、备注、已确认名称或 .cache 证据。
不要从脏工作树发布，不使用 --publish always。
正式上传、发布或生成最终正式包前必须等待用户明确批准。
```
