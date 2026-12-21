# FMG 1.163.0 阶段 6 Electron 真实窗口与 DPI 验收

日期：2026-12-21
分支：`feat/fmg-1.163.0-sync`
基线提交：`4b592958`

## 结果

运行命令：

```powershell
node node_modules/@playwright/test/cli.js test --config=playwright.electron.config.ts
```

最终结果：**7/7 通过，20.5 秒**。

覆盖范围：

- 既有真实窗口验收 4 项：可见且可调整大小、旧全屏状态迁移、窗口 bounds 保存恢复、全屏状态保存恢复。
- 新增 `tests/electron/window-layout.spec.ts` 3 项：
  - 真实窗口中切换 classic/refined，分别验证 3 列和 4 列图层菜单、About 版式，且 seed、状态源名称和单元格数不变。
  - 125% `deviceScaleFactor` 下两种 UI 变体均位于窗口内，无横向溢出，地图与菜单保持可用。
  - 150% `deviceScaleFactor` 下两种 UI 变体均位于窗口内，无横向溢出，地图与菜单保持可用。

## 截图证据

截图保存在被忽略的历史证据目录 `.cache/fmg-1.163-electron/`：

- `classic-window.png`
- `refined-window.png`
- `classic-dpi-125.png`
- `refined-dpi-125.png`
- `classic-dpi-150.png`
- `refined-dpi-150.png`

已人工查看 1280 级别与 150% DPI 截图：加载层已完全隐藏，classic/refined 文本可读，菜单、地图和底栏无重叠或横向裁切。

## 环境说明

- 在当前 Codex 受限执行令牌下，Electron 会在创建窗口前因 Windows AppContainer 自检失败而退出；
  以本机非受限上下文运行后 7 项全部通过。
- 未修改冻结 `source` 工作树、Electron 依赖文件或全局权限配置。
- `node_modules/typescript/bin/tsc --noEmit` 在新增测试后再次通过。

## 下一步

- 执行官方 1.163 地图保存/重载往返。
- 执行官方 1.160 -> 1.163 升级往返并核对中文扩展、设置、seed 与生成数据。
- 构建并验收 Windows x64 安装器。
