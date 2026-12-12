# T16-1 人工名字库接入审查

日期：2026-12-12

## 结论

- 人工名字规则：59 条。
- 抽样中实际发生名称变化：45 条。
- 原 66 条复评样本中受影响：12 条。
- 全图硬失败：0。
- 后缀集中组：0。
- 软失败：1838 降至 1820，减少 18。
- 示例 `Ziemia Steska` 在中斯拉夫混合风格下使用“密匝卡邦”。
- `诺瓦·科瑞娜伯爵领` 因含中圆点触发非汉字硬失败，规范为 `诺瓦科瑞娜伯爵领`。
- 后续补评文件：`docs/evidence/T16-1_RESCORE_MANUAL_LIBRARY_FOLLOWUP_20261212.md`。

## 分风格变化

| 风格 | 变化前软失败 | 变化后软失败 | 变化 |
| --- | ---: | ---: | ---: |
| 西部中世纪 | 182 | 181 | -1 |
| 西部近代早期 | 294 | 293 | -1 |
| 西部工业时代 | 519 | 513 | -6 |
| 西部现代 | 554 | 549 | -5 |
| 中国古典 | 8 | 7 | -1 |
| 中国近代 | 8 | 7 | -1 |
| 中国现代 | 4 | 4 | 0 |
| 中斯拉夫混合 | 269 | 266 | -3 |

## 抽样名称变化

### 西部中世纪

| 序号 | 类型 | 地图原名 | 变化前 | 变化后 |
| ---: | --- | --- | --- | --- |
| 02 | state | Rytvaldė | 里特教权国 | 圣里特约教权国 |
| 03 | province | Jędzia | 杰德齐郡 | 杰德佩郡 |
| 04 | province | Aldonija | 阿尔多尼贾领 | 阿尔多尼领 |
| 06 | burg | Zdrój | 泽德尔奥杰寨 | 泽德尔奥寨 |
| 20 | culture | Litvan | 利特范 | 利特宛 |
| 22 | religion | Warownese Church | 战争奥内塞教派 | 奥内赛战争教派 |
| 27 | regiment | 1st (Kraina Karska) Regiment | 第一卡尔斯卡军团 | 第一喀尔斯克兵团 |

### 西部近代早期

| 序号 | 类型 | 地图原名 | 变化前 | 变化后 |
| ---: | --- | --- | --- | --- |
| 02 | state | Blanchie | 布拉阿恩亲王国 | 布拉恩亲王国 |
| 03 | province | Nowa Kraina | 诺阿伯爵领 | 诺瓦科瑞娜伯爵领 |
| 13 | marker | Ruined Pyramid | 废墟金字塔 | 破碎金字塔 |
| 13 | marker | Ruined Pyramid | 废墟金字塔遗址 | 遗落金字塔 |
| 20 | culture | Shwazen | 斯赫沃阿泽恩 | 施瓦岑 |
| 27 | regiment | 3rd (Rysiec) Regiment | 第三里西克团 | 第三林猫兵团 |

### 西部工业时代

| 序号 | 类型 | 地图原名 | 变化前 | 变化后 |
| ---: | --- | --- | --- | --- |
| 01 | state | Ziemia Steska | 斯特斯卡联邦 | 瑟特卡密联邦 |
| 03 | province | Nowa Marchia | 诺阿男爵领 | 阿诺玛男爵领 |
| 05 | burg | Stanisławiec | 斯塔阿镇 | 斯塔沃瑟镇 |
| 07 | river | Bystra | 比斯河 | 比斯特拉河 |
| 09 | route | Infernal route | 因费尔大道 | 罪咒路 |
| 15 | zone | Jotautagojus Crusade | 乔塔区 | 卓陶区 |
| 17 | market | Przystanów | 普尔泽伊集 | 普尔伊塔集 |
| 19 | culture | Angshire | 阿恩格希伊雷 | 安恩格希 |
| 22 | religion | Shwazen Pantheon | 斯赫沃阿教派 | 斯赫沃教派 |
| 24 | biome | Hot desert | 热沙漠 | 炎热沙漠 |
| 27 | regiment | 2nd (Włocowia) Regiment | 第二沃科亚兵团 | 第二弗沃茨瓦军团 |

### 西部现代

| 序号 | 类型 | 地图原名 | 变化前 | 变化后 |
| ---: | --- | --- | --- | --- |
| 03 | province | Fronania | 弗罗奥伯爵领 | 富丹娜伯爵领 |
| 05 | burg | Leszczec | 莱斯泽克镇 | 里茨泽科镇 |
| 07 | river | Krasnowica | 克拉阿水道 | 柯瑞安水道 |
| 09 | route | Skirmanto Miestelis path | 斯基伊尔大道 | 密兹斯曼通大道 |
| 10 | route | Eagle trail | 鹰步道 | 老鹰公路 |
| 15 | zone | Bisian Dearth | 比西区 | 比思安区 |
| 16 | zone | Wordan Proselytism | 沃尔带 | 沃尔丹传教区 |
| 17 | market | Uusi-Seponvuori | 乌西商业区 | 乌斯商业区 |
| 28 | regiment | 1st (Konstancyn) Regiment | 第一康斯坦钦部队 | 第一康斯坦钦军团 |

### 中国古典

| 序号 | 类型 | 地图原名 | 变化前 | 变化后 |
| ---: | --- | --- | --- | --- |
| 02 | state | Kvassland | 巴君国 | 巴山君国 |
| 09 | route | Warcisławowan route | 云关道 | 鱼贯道 |
| 27 | regiment | 2nd (Włocowia) Regiment | 勇平营 | 第二威平军 |

### 中国近代

| 序号 | 类型 | 地图原名 | 变化前 | 变化后 |
| ---: | --- | --- | --- | --- |
| 02 | state | Żurawia Ziemia | 弘治侯国 | 弘治诸侯国 |
| 30 | regiment | 2nd (Gumuva) Regiment | 镇义团 | 第二常胜营 |

### 中斯拉夫混合

| 序号 | 类型 | 地图原名 | 变化前 | 变化后 |
| ---: | --- | --- | --- | --- |
| 01 | state | Ziemia Steska | 斯特斯卡邦 | 密匝卡邦 |
| 03 | province | Osmonsalmi | 奥斯领 | 奥斯曼领 |
| 05 | burg | Gród Antoniowy | 格罗奥德城 | 奥托韦伊城 |
| 15 | zone | Bisian Dearth | 比西境 | 蒂尔斯境 |
| 17 | market | Skomantiškis | 斯科奥墟 | 斯科奥坊 |
| 27 | regiment | 1st (Rycerska Rubież) Regiment | 第一里塞尔旗队 | 第一瑞卡瑞兹军团 |
| 30 | burg | Dobrowice | 多布城 | 多布韦城 |
