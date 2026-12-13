# T16 GitHub Release 发布回执

日期：2026-12-13

状态：已发布

## 发布地址

```text
Release ID: 480190522
Tag: v1.160.0
Title: FMG 简体中文版 1.160.0
URL: https://github.com/u7255/Azgaar-s-Fantasy-Map-Generator---/releases/tag/v1.160.0
Draft: false
Prerelease: false
Latest: true
PublishedAt: 2026-12-13T07:51:34Z
```

发布提交：

```text
Commit: 9fee996332ac50decd5064cf5e61cef8eca45f6f
Annotated tag object: 8836ad77caa13df90160b6bbb25597f7c35c2f69
Branch pushed: feat/fmg-1.160.0-sync
```

## Release 资产

| 资产 | 大小 | GitHub SHA-256 digest |
| --- | ---: | --- |
| `fmg-zh-CN-1.160.0-win-x64.exe` | 137048797 | `sha256:aaf43d077648dc4577babeed6dda0bfdcbaefe62965efe7cb78b80735b60d085` |
| `fmg-zh-CN-1.160.0-win-x64.exe.blockmap` | 143026 | `sha256:2215fa412f89de0597dd9fbf48e6a84663f0f689caafa925ebbad25295aa018e` |
| `latest.yml` | 357 | `sha256:efbd340dcbb85ac41c395d85cc2aff6a2a55ce9f851e647ba874357212db745d` |
| `SHA256SUMS.txt` | 281 | `sha256:2c2410fb9e5fb57f49c73b88fd7ffe7244e3ea8e1a74502d2290f892a3d58164` |

公开 API 已确认：

```text
Tag: v1.160.0
Draft: false
Prerelease: false
Latest tag: v1.160.0
All assets state: uploaded
All asset sizes match local files
All asset digests match local SHA-256
```

## 正式安装器

```text
Path: release/fmg-zh-CN-1.160.0-win-x64.exe
Bytes: 137048797
SHA-256: AAF43D077648DC4577BABEED6DDA0BFDCBAEFE62965EFE7CB78B80735B60D085
FileVersion: 1.160.0
ProductVersion: 1.160.0
SignatureStatus: NotSigned
```

正式包从干净 HEAD 重建，并对该精确文件完成了安装、启动、中文字体/图标、官方地图保存重载和卸载验证。

最终安装版证据：

```text
.cache/t16-installed-roundtrip-20261213-attempt8.json
Bytes: 37159
SHA-256: CECDA417B8BF001A810D1E282B8B88BAD4C6A92776727B3910F20FB446BA44D1
Pass: true
Page errors: 0
Console errors: 0
```

## 上传修复记录

首次发布后，公开 API 显示 blockmap 和 `latest.yml` 的上传 digest 与本地文件不一致，安装器 digest 已在复传后正确。Release 随即切回草稿，删除错误资产，并用流式二进制上传重新提交 blockmap 与 `latest.yml`。

最终四项资产全部通过 size 和 digest 校验后才重新发布为 Latest。未把错误资产保留在正式 Release 中。

公开 API 验证快照：

```text
.cache/t16-github-release-verification-20261213.json
Bytes: 1636
SHA-256: 443BFEB84877194A40B50D9C9416421412144D9E3FB6B613F1F18B17070D0F4A
```

## 发布边界

- 正式资产只包含 Windows x64。
- arm64、macOS 和 Linux 未上传。
- 用户已明确接受未签名安装包。
- Release 正文只说明 Windows x64 和未签名提示。
- 更新元数据 `latest.yml` 已作为资产发布。

