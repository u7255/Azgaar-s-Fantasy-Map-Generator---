# FMG 1.163.0 官方地图与 1.160 升级往返验收

日期：2026-12-21
分支：`feat/fmg-1.163.0-sync`
验证基线提交：`e0ef04ba`

## 官方输入

### 官方 1.163.0 地图

从精确官方标签导出源码并运行官方 1.163.0 渲染器生成：

```text
Tag: official-v1.163.0
Commit: 6724489453d619e035779b131d612e0676ac5eb4
Tree: a8df42ad70ce53be6fc4c1db083f9baecfeed5e5
Seed: fmg-1.163-official-roundtrip
Size: 1024x768
States: 26
Provinces: 130
Burgs: 501
Rivers: 181
Routes: 519
Markers: 86
Cells: 10005
SHA-256: 7CA092A49B5D8BA00592711DA6C17F6E421C170D973EEAB24E34A451DF54C6AD
```

文件：`.cache/fmg-1.163-roundtrip/official-1.163-baseline.map`

### 官方 1.160.0 地图

```text
Tag: upstream-v1.160.0
Commit: ee4c4aebdfc84945084b211a70b83341ca1d5b90
Tree: b9958613dfea60ba9979f1577cb29be244f2d242
Seed: t16-official-160-roundtrip
Size: 1024x768
SHA-256: D79C0A75D39045AE20EC8D5A8C09F26D2E4179F5293F23C181E42FD38115D7B5
```

文件：`.cache/fmg-1.163-roundtrip/official-1.160-baseline.map`

## 流程

Web 与真实 Electron 各自执行两条流程：

1. 载入官方输入地图。
2. 设置 `options.map.localization` 为：
   `displayMode=bilingual`、`mapFont=wen-kai`、`nameStyle=chinese-modern`。
3. 生成中文预览，接受 `state:1` 的确认名，并用名称边界写入用户覆盖。
4. 保存地图，关闭 Web context 或退出 Electron 进程。
5. 用全新 Web context 或同 userData 的新 Electron 进程重新打开。
6. 载入保存文件，核对实体级中文槽位、设置、seed、源名称和逐记录生成数据。
7. 再次保存，确认重载前后稳定。

每条流程 17 项检查全部为 true，合计 **4 × 17 项通过**。

## 结果

| 流程 | seed / title | 确认名 | 覆盖 | 保留预览 | `zh` / `override` / `preview` |
| --- | --- | --- | --- | --- | --- |
| Web 1.163 | `fmg-1.163-official-roundtrip` / `Rarzi'voth` | `Quenaun` → 华平神权国 | 用户覆盖样本 | `Wanland` → 河洛侯国 | 1 / 1 / 1416 |
| Electron 1.163 | 同上 | 同上 | 同上 | 同上 | 1 / 1 / 1416 |
| Web 1.160→1.163 | `t16-official-160-roundtrip` / `Antia` | `Guillenia` → 长河公国 | 用户覆盖样本 | `Raskija` → 金阳神国 | 1 / 1 / 1539 |
| Electron 1.160→1.163 | 同上 | 同上 | 同上 | 同上 | 1 / 1 / 1539 |

逐项确认：

- 保存文件内部和重载后的 `options.map.localization` 均精确等于
  `{ displayMode: "bilingual", mapFont: "wen-kai", nameStyle: "chinese-modern" }`。
- `.map` settings 未写入 `app` 或 `ui` 偏好。
- `zh`、`zhOverride`、`zhPreview` 的文本、来源、状态、源名称和 `sourceHash` 均保持。
- 实体源名称、完整名称、seed、地图标题和 1820/1914 条源名称指纹保持不变。
- 规范化设置哈希与生成记录哈希在首次升级保存、关闭重载和再次保存之间保持不变。
- 页面错误为 0。

## 1.160 → 1.163 官方迁移差分

首次载入官方 1.160 地图时只改变以下三个记录，均属于官方 1.163 迁移范围：

```text
record 3  biomes 移入 options.map.biomes，记录 3 留空
record 48 官方 1.163 气候/样式迁移
record 50 图层状态迁移
```

其余生成记录不变；完成首次迁移后，后续保存与重载不再产生记录变化。

## 机器证据

完整 JSON：

```text
.cache/fmg-1.163-roundtrip/roundtrip-report-20261221.json
SHA-256: C8418D11ED6C8D257F7AB2AFF42ECF0D1690FEB8B5FF7AD52368D5CE52449AC6
```

保存文件：

| 文件 | SHA-256 |
| --- | --- |
| `web-1.163-saved.map` | `B60E195F5CEA3FD686DD5DEDD11C5319E0C559D401462BF07307994E7D036577` |
| `web-1.163-saved-reloaded.map` | `8640B83A034E014E118FE52F3062E3B8EC595E2447350697B57E426C592B3C00` |
| `electron-1.163-saved.map` | `9FACCC12AC64189A899ADA61FD069C6A460FDA422A655A301F93A942B996ED9D` |
| `electron-1.163-saved-reloaded.map` | `69E51A3A3504C532966C486D8BE88BDA1FF4949E3FE1F9DE3A21803EDE4FE27B` |
| `web-1.160-saved.map` | `3FA718D2039A0EBEFFDC065369310F39EA266F7E91A71ADC4ECDC12DBBD09B20` |
| `web-1.160-saved-reloaded.map` | `3089337B9DDE7289AA76388333530B31C049A4DE2DC6D690788171CA69C5C0BE` |
| `electron-1.160-saved.map` | `1E21309FD0FE64F3A7F911B581AA043B69A0E1386B9C0B4C18911652465EFCB7` |
| `electron-1.160-saved-reloaded.map` | `8C77F6BE87D0A3A5B4F2AC132F728F843E2B9ECB5351A8C58F439F33B381A7FE` |

已完成人工截图检查：

```text
.cache/fmg-1.163-roundtrip/web-1.163-reloaded.png
.cache/fmg-1.163-roundtrip/electron-1.163-reloaded.png
.cache/fmg-1.163-roundtrip/web-1.160-reloaded.png
.cache/fmg-1.163-roundtrip/electron-1.160-reloaded.png
```

截图显示加载层已消失，中文名称、双语标签、用户覆盖和地图内容正常呈现。

## 下一步

- 构建 Windows x64 安装器。
- 在隔离目录完成安装、启动、保存重载和卸载。
- 核对安装器哈希、blockmap 与 `latest.yml`，更新 README 后进入阶段 7。
