# FMG 1.163.0 阶段 6 验证矩阵

日期：2026-12-21
基线提交：`bb26dc96001e7e0f43dadc9f5db9c83abc397ec0`
分支：`feat/fmg-1.163.0-sync`

本阶段在最新 checkpoint 上重新运行验证，不修改产品代码。运行环境：

- Node.js `v24.19.0`
- Chrome `159.0.8154.108`
- `CHROMIUM_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe`

## 结果

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| TypeScript | `node node_modules/typescript/bin/tsc --noEmit` | 通过，0 错误 |
| 全量 Vitest | `node node_modules/vitest/vitest.mjs run --reporter=verbose` | 271 个文件，3371/3371 通过 |
| 场景测试 | `node node_modules/vitest/vitest.mjs run --config vitest.scenarios.config.ts --reporter=verbose` | 9 个文件，127 通过、1 跳过 |
| 浏览器 DOM | `CHROMIUM_PATH=... node node_modules/vitest/vitest.mjs run --config vitest.browser.config.ts --reporter=verbose` | 9 个文件，69/69 通过 |
| Electron 单元 | `node node_modules/vitest/vitest.mjs run --config vitest.electron.config.mts --reporter=verbose` | 1 个文件，9/9 通过 |
| 脚本测试 | `node --test scripts/*.test.mjs` | 94/94 通过 |
| 字符串提取 | `node scripts/extract-strings.mjs --check` | `src/locales/en.json is up to date` |
| locale lint | `node scripts/lint-locales.mjs --missing` | 通过；`zh.json` 缺失 0，其他语言仅保留既有缺失警告 |
| 名称直读审计 | `node scripts/t12-name-read-audit.mjs` | `integrated=342`、`source=370`、`nonName=865`、`followUp=0`，总计 1577 |
| 本地化质量审计 | `node scripts/localization-quality-audit.mjs` | Golden 640/640、Negative 192/192、fixture gate 通过 |
| Web E2E | `CHROMIUM_PATH=... node node_modules/@playwright/test/cli.js test --project=chromium --reporter=line --workers=2 --timeout=60000` | 44/44 通过，耗时 1.5 分钟 |

## 说明

- 质量审计的 legacy Toria baseline 仍为已知历史债：124/243 clean、8 hard failures、118 soft failures；
  fixture gate 通过，未出现新的简体中文硬失败。
- Web E2E 首次运行时，全部 44 项启动并执行到末尾，浏览器进程退出后，Playwright 在
  Windows dev-server 清理阶段失去响应。改为预先启动隐藏的 Vite 服务，让 Playwright 复用已有服务后，
  完整 44 项测试重新执行并以 `44 passed (1.5m)` 干净退出。
- Vite 配置加载器提示 CJS/ESM 警告，以及 Node 脚本测试提示 typeless package 警告，均不影响退出码。
- 工作树 `node_modules` 仍为冻结 source 的 junction；本轮未修改 source 或其受跟踪内容。

## 剩余风险与下一步

- 仍需完成 Electron 真实窗口、classic/refined 和 DPI 验收。
- 仍需完成官方 1.163 地图往返与官方 1.160 -> 1.163 升级往返。
- 仍需构建并验收 Windows x64 安装器，随后更新 README SHA-256 并执行阶段 7 草稿发布。
