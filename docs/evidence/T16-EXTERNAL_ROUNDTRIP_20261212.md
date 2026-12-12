# T16 官方 1.160.0 地图保存往返

日期：2026-12-12

状态：通过

## 官方地图来源

本机现有 `.map` 中只有 Toria 为 1.160.0，按交接文档仅作补充，不作为官方往返输入。因此从仓库内精确官方标签导出并构建官方程序：

```text
Tag: official-v1.160.0
Commit: 9c82602cf70f9f257fa0054c08446eebd5903557
Tree: b9958613dfea60ba9979f1577cb29be244f2d242
```

官方程序构建通过，并由该程序生成地图：

```text
Seed: t16-official-160-roundtrip
Version: 1.160.0
Size: 1024x768
States: 9
Provinces: 150
Burgs: 637
Rivers: 177
Routes: 534
Markers: 78
Cells: 10005
```

基线文件：

```text
.cache/t16-official-160-baseline.map
SHA-256: D79C0A75D39045AE20EC8D5A8C09F26D2E4179F5293F23C181E42FD38115D7B5
```

## 双端流程

Web 和 Electron 各执行一次：

1. 载入官方 1.160.0 地图。
2. 依次生成八套风格预览。
3. 切换到 `chinese-modern`。
4. 确认 `state:1` 的中文名。
5. 在 `burg:2` 注入旧式 `zhPreview`，验证旧预览回退。
6. 保存 `.map`。
7. Web 关闭浏览器上下文；Electron 退出进程并重新启动。
8. 重新载入保存文件。

确认结果：

```text
Entity: state:1
Source name: Guillenia
Confirmed Chinese name: 长河公国
Old preview fallback: 旧预览回退样本
Final style: chinese-modern
Map title after reload: Antia
```

## 数据一致性

比较方法：

- 地图头版本、seed、尺寸分别核对。
- 地图 settings 去除允许新增的 `localization` 和所有 `localizedNames` 后比较。
- 除旧 SVG 记录外，逐记录比较 JSON；比较前递归移除 `localizedNames`。
- 逐记录哈希组合成 source payload hash。
- 重载后的 in-memory 地图再次序列化后比较，而不是只比较保存文件。

结果：

| 检查 | Web | Electron |
| --- | --- | --- |
| source generation unchanged | 通过 | 通过 |
| source settings unchanged | 通过 | 通过 |
| title unchanged | 通过 | 通过 |
| seed unchanged | 通过 | 通过 |
| confirmed name present | 通过 | 通过 |
| confirmed name matches | 通过 | 通过 |
| source name unchanged | 通过 | 通过 |
| old preview preserved | 通过 | 通过 |
| style persisted | 通过 | 通过 |
| eight styles generated | 通过 | 通过 |
| no page errors | 通过 | 通过 |

## 保存文件

```text
Web saved: .cache/t16-external-roundtrip/web-saved.map
SHA-256: ED4AF7F8014EB5A51DD300F1A5B4FC3702710830748D27FE142F71C30761EEA5

Electron saved: .cache/t16-external-roundtrip/electron-saved.map
SHA-256: E793082A769719D432B1FAEDBB1752BC1714CBE30E3DA4350BF2823C7E66455C
```

重载截图：

```text
.cache/t16-external-roundtrip/web-reloaded.png
SHA-256: 2D41E333A07460786C053633C1C66FA5FD71D6F5887A78420CBDB22B335B83CC

.cache/t16-external-roundtrip/electron-reloaded.png
SHA-256: C98CC69D4C62727EFD1DEA013E0EB38C06F21D7D5D25096B066A041561B59DE9
```

两张截图均在加载动画结束后采集，地图、中文标签、字体、比例尺和界面完整显示。

## 结论

官方 1.160.0 地图在 Web 和 Electron 中保存、完全关闭、重载后，源名称、标题、seed、设置、生成数据与结构保持不变；只新增或保留允许的中文 `localizedNames`。已确认中文名和旧预览回退均正常。

完整机器证据：

```text
.cache/t16-external-roundtrip-20261212.json
SHA-256: 6C30A1DBCA120C2B90FF810BBEE8B647E0CE9E14AB1D686303C4F0FF64F3B28B
```
