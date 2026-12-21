# FMG 1.163.0 / 产品 2.0.0.1 GitHub Release 发布回执

日期：2026-12-21
状态：已发布为 Latest

## 发布地址

```text
Release ID: 491311717
Tag: 2.0.0.1
Title: FMG 简体中文版 2.0.0.1
URL: https://github.com/u7255/Azgaar-s-Fantasy-Map-Generator---/releases/tag/2.0.0.1
Draft: false
Prerelease: false
Latest ID: 491311717
PublishedAt: 2026-12-21T14:08:50Z
Target commit: 59f1b8371ce57b6b2f0be34c4994550872d30948
```

## 分支与标签

发布提交：

```text
Branch: feat/fmg-1.163.0-sync
Remote branch commit: 59f1b8371ce57b6b2f0be34c4994550872d30948
```

中文发布标签：

```text
2.0.0.1
  annotated tag object: 33f7fa37a9052297b1b533ca1571b42b404f6ada
  target commit:        59f1b8371ce57b6b2f0be34c4994550872d30948

Remote v1.163.0
  annotated tag object: be4b66681532bc51c58d2b600333c7bd98145085
  target commit:        59f1b8371ce57b6b2f0be34c4994550872d30948
```

官方溯源引用保持不变：

```text
Local v1.163.0: 6724489453d619e035779b131d612e0676ac5eb4
```

本地官方 `v1.163.0` 没有被移动或推送。远端 `v1.163.0` 是通过显式 refspec
从发布提交构造的新 annotated tag，未复用本地官方引用。

旧标签保持不变：

```text
2.0.0 tag object/commit: 9fee996332ac50decd5064cf5e61cef8eca45f6f
v1.160.0 annotated tag:  8836ad77caa13df90160b6bbb25597f7c35c2f69
v1.160.0 target commit:  9fee996332ac50decd5064cf5e61cef8eca45f6f
```

## Release 资产

| 资产 | 大小 | GitHub SHA-256 digest | 状态 |
| --- | ---: | --- | --- |
| `fmg-zh-CN-1.163.0-win-x64.exe` | 145940505 | `sha256:01febf08d087f456d2dda366ba9e913030e039df90035e7f96a8172e6ecf423a` | uploaded |
| `fmg-zh-CN-1.163.0-win-x64.exe.blockmap` | 151655 | `sha256:ea9dfbfa39b669d6e81a781bd0e9101b7988e4fa8b09718660e0ac4bd36e3178` | uploaded |
| `latest.yml` | 357 | `sha256:25759cfffd5f0ab2ef72d9229d19bba60940ba3a8db71db4cd2a70dff579572b` | uploaded |
| `SHA256SUMS.txt` | 278 | `sha256:6bbda8093bf8dcbe3a6cfc271acb2e957786d595be9cb2300c423a40417dbad5` | uploaded |

发布流程：

1. 创建草稿 Release `491311717`，正文使用 `docs/RELEASE_NOTES_FMG_2.0.0.1.md`。
2. 以流式二进制上传四项资产。
3. 草稿阶段逐项核对 GitHub size 与 `sha256:` digest，四项全部与本地文件一致。
4. 正式发布并设为 Latest。
5. 通过公开 API 再次确认 `releases/latest` 为 Release `491311717` / tag `2.0.0.1`。
6. 复核旧 Latest Release `480190522` / tag `2.0.0` 的标题、四项资产大小与 digest 全部未变化。

## 发布前审计

发布前只读审计确认：

- fork 现有 Latest 为 `2.0.0`，Release ID `480190522`。
- 远端已有 `2.0.0`、`v1.160.0` 等旧标签，没有 `2.0.0.1`、`v1.163.0`。
- 远端没有 `feat/fmg-1.163.0-sync` 分支。
- fork 当前账号具有 admin / maintain / push 权限。

## 机器证据

```text
.cache/fmg-1.163-github-release-audit-20261221.json
SHA-256: 042401AEC5B510F9DF1109D4F3FFBCC26EACA9C2F4E5FA6AC86AA278BB52579A

.cache/fmg-1.163-release-20261221/release-state.json
SHA-256: 7378491E903A36447CFA65D731A4C6EDF1EC3D41FFF3F254E2BF7C5D0F76D05F

.cache/fmg-1.163-release-20261221/upload-verification.json
SHA-256: 8475EC5598D749AA950B3A5B055546920B735A4218F53DA94D4708CA112F16D9

.cache/fmg-1.163-github-release-verification-20261221.json
SHA-256: 8761DF6F202A569919764D0FA8BC5C93C4A7E138DD9FB0F0D913E43F5650DD64
```

Release 正文源文件：

```text
docs/RELEASE_NOTES_FMG_2.0.0.1.md
SHA-256: 7E46AC3524A151980F44A1335FA9FDC5562752ACAF1859E6C6BE2C98927D68F7
```

## 发布边界

- 仅发布 Windows x64 资产。
- 未上传 arm64、macOS 或 Linux 资产。
- 未修改、删除或覆盖 `2.0.0`、`v1.160.0` 及其资产。
- 安装包保持未签名，README 与 Release 正文均已注明。
