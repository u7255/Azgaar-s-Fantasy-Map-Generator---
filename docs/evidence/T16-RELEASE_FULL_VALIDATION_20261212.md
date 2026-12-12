# T16 发布验证阶段 2 全量验证

日期：2026-12-12

状态：通过

## 源码基线

```text
Branch: feat/fmg-1.160.0-sync
T16-1 source commit: 72ccfa60fdd473ae83f4556d6b99861037d54904
Validation fix commit: 08402d03fef2aa712de033787c221a680a27768e
Final source HEAD: de1906296093a272abc3e9495201819097912a6c
Final source tree: fb19807ee4434064ebd02c31561e350ef44c1450
Worktree: clean
```

最终 Web 和 Electron 构建均从 `de1906296093a272abc3e9495201819097912a6c` 生成。

## 验证环境

- Windows x64，系统 Chrome `C:\Program Files\Google\Chrome\Application\chrome.exe`。
- Playwright 自带 Chromium 下载被 CDN `ECONNRESET` 拦截，因此 Web E2E 使用项目支持的 `CHROMIUM_PATH`。
- Playwright 内建 Vite preview 子进程在测试结束后偶发不退出；完整 E2E 因而改为单独启动 `vite preview`，使用同一 `dist` 和临时 `.cache` config 执行全部 43 项测试。
- Biome 全局检查使用 `--line-ending=auto`，以适配当前 Windows CRLF 工作树。

## 自动化结果

| 项目 | 结果 |
| --- | --- |
| TypeScript `tsc --noEmit` | 通过 |
| 全量 Vitest | 258 文件 / 3177 项 / 0 失败 |
| 脚本测试 | 91 / 91 |
| 场景测试 | 123 通过 / 1 跳过 |
| Electron 单元测试 | 9 / 9 |
| Web E2E | 43 / 43 |
| Electron 窗口测试 | 4 / 4 |
| 本地化质量审计 | 金样本 640/640；负样本 192/192 |
| `extract-strings -- --check` | 通过 |
| `lint-locales` | 退出码 0 |
| Biome 全局检查 | 通过；仅 2 条既有 `String.raw` info |
| `git diff --check` | 通过 |

本地化质量审计保留固定 Toria 历史基线；该基线记录修复前债务，不属于当前 fixture 门槛失败。

## 构建结果

### Web

```text
npm run build: pass
Vite modules transformed: 2751
PWA precache files: 501
dist/index.html SHA-256: 33BE67DA6D25EAF27950E4A354FE90C68D3C5535675C6E342BC6D5E6F7FF4322
dist/sw.js SHA-256: 739DDB3868CF2862097DF76464FDAB4C12A991C5C41E943EC4240C341AF2729C
```

### Electron

```text
npm run electron build: pass
dist-electron/main.js SHA-256: 4C54E49D013CBC2E1BE764D35BB5576FC4978397821167B3DF600B94DE288EC3
dist-electron/preload.js SHA-256: B3EEC1586C4EB7548354271A6B0AEA96D9D4B3A99C3F49A77B4C6F393797A177
dist-electron/renderer/index.html SHA-256: 0D761B03AC674394BFE0B6396B22406A0E63AE98EC1C47BCE29C0BFF1C4223C5
```

main、preload、renderer 三层均构建成功。

## 阶段 2 修复

### Windows 图标测试

`readdirSync` 在 Windows 返回反斜杠路径，而运行时图标目录使用 `/`。测试现在先归一化路径分隔符，再生成符号 ID。

### River specify 确定性

英文和俄文界面生成同一 seed 时，河流类型和名称曾因 `Rivers.specify()` 继承调用方的全局随机状态而出现 26 条差异。现在：

- `specify()` 使用 `${options.map.seed}:rivers:specify` 的独立 PRNG。
- 完成后恢复环境 `Math.random`。
- 锁定河流仍保留名称和类型。
- 新增单元测试，证明不同 ambient random state 下生成类型一致。

### 预览测试口径

`t12-name-styles` E2E 从单一旧后缀期望改为当前合法后缀集合；中文名仍必须是 `霜湖` 词干加当前风格允许的实体结尾。

## 八套风格视觉抽检

使用最终 Web 构建加载 Toria 补充地图，逐套生成并截图：

| 风格 | 预览数 | 全汉字 | 唯一 |
| --- | ---: | ---: | ---: |
| western-medieval | 3598 | 3598 | 3598 |
| western-early-modern | 3598 | 3598 | 3598 |
| western-industrial | 3598 | 3598 | 3598 |
| western-modern | 3598 | 3598 | 3598 |
| chinese-classical | 3598 | 3598 | 3598 |
| chinese-early-modern | 3598 | 3598 | 3598 |
| chinese-modern | 3598 | 3598 | 3598 |
| mixed-chinese-slavic | 3598 | 3598 | 3598 |

截图目录：

```text
.cache/t16-release-eight-style-visual/
```

汇总：

```text
.cache/t16-release-eight-style-visual-20261212.json
SHA-256: 5CD539B3821FCD0C209EA6FFB4B712F1A77C16A830DE35E05158C0DF41629734
```

八张截图均已逐套目视检查：本地化面板完整显示，预览表、统计、页面导航和底部详情无重叠；西式四种、中文三种和混合风格在政体词、词干和历史感上可区分。

## 边界

- 本阶段视觉抽检使用 Toria 补充地图，不作为阶段 3 官方地图往返的替代。
- Toria 历史基线债务仍保留，不改写为全量人工通过。
- 未打包安装器，未上传或发布 Release。
