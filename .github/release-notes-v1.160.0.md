## Which file do I need?

本版本提供经过安装、启动、保存重载和卸载验证的 Windows x64 安装包：

| 系统         | 下载                                |
| ------------ | ----------------------------------- |
| Windows x64 | `fmg-zh-CN-1.160.0-win-x64.exe`     |

SHA-256: `AAF43D077648DC4577BABEED6DDA0BFDCBAEFE62965EFE7CB78B80735B60D085`

`SHA256SUMS.txt` 同时列出安装器、blockmap 和更新元数据的校验值。

## 本次重点

- 基于 Azgaar's Fantasy Map Generator 1.160.0。
- 完成八套中文命名风格的发布验证。
- 官方 1.160.0 地图保存、关闭和重载后，源数据不变，已确认中文名保留。
- 修复地图重载后中文标签未使用所选宋刻字体的问题。
- 切换命名风格不再自动覆盖已有预览；只有明确操作才会生成或应用预览。
- 清理简体中文陈旧 locale 键，中文目录缺失和硬错误均为 0。

## 平台与已知限制

- 本版本只提供 Windows x64。
- Windows arm64、macOS 和 Linux 在目标硬件验证前不进入本版本发布资产。
- 安装包未签名，Windows 会提示未知发布者。请在确认下载来源后选择“更多信息” → “仍要运行”。
- `latest.yml`、`.blockmap` 和 `SHA256SUMS.txt` 供更新与校验使用，普通用户无需打开。

