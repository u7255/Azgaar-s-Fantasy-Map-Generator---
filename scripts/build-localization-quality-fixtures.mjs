import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUTPUT = path.join(ROOT, "tests", "fixtures", "localization");
const GENERATED_AT = "2026-12-09";

const STYLES = [
  "western-medieval",
  "western-early-modern",
  "western-industrial",
  "western-modern",
  "chinese-classical",
  "chinese-early-modern",
  "chinese-modern",
  "mixed-chinese-slavic"
];

const ENTITY_TYPES = [
  "state",
  "province",
  "burg",
  "river",
  "route",
  "feature",
  "marker",
  "zone",
  "journey",
  "market",
  "culture",
  "religion",
  "biome",
  "good",
  "regiment",
  "lore"
];

const ROOTS = {
  state: ["霜湖", "银岸", "赤橡", "北望", "高野"],
  province: ["桤林", "石桥", "青谷", "晨河", "黑岩"],
  burg: ["东渡", "鸦港", "白石", "柳溪", "铁门"],
  river: ["蓝水", "长流", "雾源", "金沙", "冷河"],
  route: ["王", "盐", "星", "北", "林"],
  feature: ["镜", "灰", "翡翠", "龙", "月"],
  marker: ["古", "龙", "风", "红", "暗"],
  zone: ["灰烬", "日光", "寒雾", "红沙", "幽影"],
  journey: ["朝圣", "归乡", "寻龙", "北境", "星海"],
  market: ["银", "盐", "香料", "石", "远帆"],
  culture: ["林", "海", "岚", "铁", "月"],
  religion: ["太阳", "月神", "古树", "星辰", "火誓"],
  biome: ["泰加", "高地", "盐碱", "温带雨", "冻"],
  good: ["盐", "铁", "琥珀", "羊毛", "青金石"],
  regiment: ["前锋", "守备", "弓兵", "骑兵", "炮兵"],
  lore: ["瓦尔卡亚", "霜境", "银湾", "赤月", "星陨"]
};

const SOURCES = {
  state: ["Frostmere", "Silver Coast", "Red Oak", "Northwatch", "Highfield"],
  province: ["Alderwood", "Stonebridge", "Greenvale", "Dawnriver", "Blackcrag"],
  burg: ["Eastford", "Ravenport", "Whitehaven", "Willowbrook", "Ironhold"],
  river: ["Bluewater", "Longrun", "Mistbrook", "Goldwash", "Coldwater"],
  route: ["Kingsway", "Salt Road", "Star Path", "North Post", "Forest Way"],
  feature: ["Mirror Lake", "Grey Peak", "Emerald Bay", "Dragonstone", "Moon Isle"],
  marker: ["Old Shrine", "Dragon Bone", "Wind Stone", "Red Tower", "Dark Gate"],
  zone: ["Ashen Waste", "Sunlit Wood", "Cold Fen", "Red Sand", "Shade Ridge"],
  journey: ["Pilgrimage", "Homeward Road", "Dragon Hunt", "Northward", "Star Sea"],
  market: ["Silver Market", "Salt Market", "Spice Row", "Stone Fair", "Far Sail"],
  culture: ["Forest Folk", "Sea Folk", "Mist Folk", "Iron Folk", "Moon Folk"],
  religion: ["Sun Circle", "Moon Cult", "Old Grove", "Star Church", "Fire Oath"],
  biome: ["Taiga", "Highland Grass", "Salt Flat", "Temperate Rainforest", "Tundra"],
  good: ["Salt", "Iron", "Amber", "Wool", "Lapis"],
  regiment: ["1st Vanguard Regiment", "2nd Guard Regiment", "3rd Archer Regiment", "4th Horse Regiment", "5th Gun Regiment"],
  lore: ["Valcaia", "Frostland", "Silver Sea", "Red Moon", "Starfall"]
};

const BASE_SUFFIXES = {
  province: ["郡", "伯爵领", "省", "领地", "州"],
  burg: ["堡", "镇", "港", "村", "寨"],
  river: ["河", "溪", "川", "江", "水"],
  route: ["道", "路", "径", "驿道", "山道"],
  feature: ["山", "岛", "湾", "湖", "峰"],
  marker: ["祠", "碑", "塔", "门", "石"],
  zone: ["荒原", "林地", "沼泽", "幽谷", "盆地"],
  journey: ["之路", "行", "途", "旅程", "航路"],
  market: ["集", "市", "埠", "坊", "街"],
  culture: ["族", "民", "人", "部", "裔"],
  religion: ["教团", "教派", "教会", "信仰", "教"],
  biome: ["林", "原", "地", "谷", "荒"],
  good: ["", "", "", "", ""],
  regiment: ["团", "军团", "营", "卫队", "旅"],
  lore: ["境", "地", "海", "原", "界"]
};

const STYLE_RULES = {
  "western-medieval": {
    state: ["王国", "公国", "帝国", "亲王国", "共和国"]
  },
  "western-early-modern": {
    state: ["联合王国", "二元君主国", "君主立宪国", "联邦共和国", "自治领"],
    province: ["郡", "省", "总督区", "州", "边区"],
    burg: ["城", "镇", "港", "市", "村"],
    river: ["江", "河", "溪", "运河", "水道"],
    route: ["官道", "驿路", "商道", "山径", "渡道"],
    religion: ["教团", "教派", "教会", "信众", "教"],
    regiment: ["团", "营", "卫队", "旅", "军团"]
  },
  "western-industrial": {
    state: ["联邦", "共和联盟", "帝国", "邦联", "保护国"],
    province: ["州", "省", "联邦州", "行政区", "工业区"],
    burg: ["市", "城", "港", "工业镇", "车站"],
    river: ["河", "运河", "水道", "江", "渠"],
    route: ["铁路", "公路", "驿路", "大道", "关道"],
    religion: ["教团", "教派", "教会", "信仰", "教"],
    regiment: ["团", "旅", "营", "炮兵团", "骑兵团"]
  },
  "western-modern": {
    state: ["共和国", "联邦共和国", "人民共和国", "民主共和国", "共和联盟"],
    province: ["省", "市", "自治区", "都会区", "行政州"],
    burg: ["市", "区", "港", "新城", "镇"],
    river: ["河", "江", "水道", "溪", "渠"],
    route: ["公路", "铁路", "大道", "快速路", "环线"],
    religion: ["教团", "教派", "教会", "信仰", "教"],
    regiment: ["团", "旅", "营", "卫队", "军团"]
  },
  "chinese-classical": {
    state: ["大霜", "银岸侯国", "赤橡王朝", "北望王邦", "高野公国"],
    province: ["郡", "州", "府", "道", "侯国"],
    burg: ["城", "镇", "关", "驿", "坞"],
    river: ["川", "江", "溪", "河", "水"],
    route: ["官道", "驿道", "山道", "关道", "径"],
    religion: ["教团", "教派", "寺庙", "道观", "教"],
    regiment: ["团", "营", "卫", "旅", "军团"]
  },
  "chinese-early-modern": {
    state: ["联合王国", "君主立宪国", "二元君主国", "北望朝", "自治领"],
    province: ["省", "府", "道", "厅", "直隶州"],
    burg: ["城", "镇", "港", "市", "关"],
    river: ["江", "河", "溪", "渠", "运河"],
    route: ["官道", "驿路", "商道", "关口道", "山径"],
    religion: ["教团", "教派", "教会", "信众", "教"],
    regiment: ["团", "营", "卫队", "旅", "军团"]
  },
  "chinese-modern": {
    state: ["共和国", "联邦共和国", "人民共和国", "邦联", "共和联盟"],
    province: ["省", "市", "自治区", "特区", "地区"],
    burg: ["市", "区", "港", "新城", "街道"],
    river: ["河", "江", "渠", "水道", "溪"],
    route: ["公路", "铁路", "大道", "快速路", "线路"],
    religion: ["教团", "教派", "教会", "信仰", "教"],
    regiment: ["团", "旅", "营", "卫队", "军团"]
  },
  "mixed-chinese-slavic": {
    state: ["王邦", "公国", "汗国", "联邦", "自治领"],
    province: ["州", "省", "领地", "边区", "督府"],
    burg: ["堡", "城", "关", "驿", "镇"],
    river: ["河", "川", "江", "溪", "渠"],
    route: ["驿道", "官道", "商路", "山径", "关道"],
    religion: ["教团", "教派", "教会", "信众", "教"],
    regiment: ["团", "营", "卫队", "旅", "军团"]
  }
};

const suffixFor = (style, type, index) => {
  const rule = STYLE_RULES[style]?.[type] ?? BASE_SUFFIXES[type];
  return rule[index % rule.length];
};

const titleFor = (style, index) => {
  if (style === "chinese-classical") return STYLE_RULES[style].state[index];
  return `${ROOTS.state[index]}${STYLE_RULES[style].state[index]}`;
};

const targetFor = (style, type, index) => {
  if (type === "state") return titleFor(style, index);
  if (type === "good") return ROOTS.good[index];
  if (type === "regiment") {
    const ordinal = ["一", "二", "三", "四", "五"][index];
    return `第${ordinal}${ROOTS.regiment[index]}${suffixFor(style, type, index)}`;
  }
  return `${ROOTS[type][index]}${suffixFor(style, type, index)}`;
};

const goldenEntries = [];
for (const style of STYLES) {
  for (const type of ENTITY_TYPES) {
    for (let index = 0; index < 5; index++) {
      const text = targetFor(style, type, index);
      const suffix = suffixFor(style, type, index);
      const source = SOURCES[type][index];
      const expect = {};
      if (suffix) expect.mustEndWith = [suffix];
      if (type === "good") expect.mustInclude = [ROOTS.good[index]];
      if (type === "state") expect.mustEndWith = [STYLE_RULES[style].state[index]];
      goldenEntries.push({
        id: `golden-${style}-${type}-${index + 1}`,
        kind: "golden",
        style,
        entityType: type,
        source,
        sourceFullName: type === "state" ? `${["Kingdom", "Duchy", "Empire", "Principality", "Republic"][index]} of ${source}` : source,
        text,
        rating: 5,
        expect
      });
    }
  }
}

const BAD_SUFFIX = {
  state: ["王国", "公国"],
  province: ["郡", "省"],
  burg: ["镇", "港"],
  river: ["河", "江"],
  route: ["大道"],
  feature: ["山", "岛"],
  marker: ["标记"],
  zone: ["区域"],
  journey: ["旅程"],
  market: ["市场"],
  culture: ["族"],
  religion: ["教团"],
  biome: ["生物群系"],
  good: ["商品"],
  regiment: ["军团"],
  lore: ["地图"]
};

const negativeEntries = [];
for (const type of ENTITY_TYPES) {
  const suffix = BAD_SUFFIX[type][0];
  const secondSuffix = BAD_SUFFIX[type][1] ?? suffix;
  const entries = [
    [`generic-${type}-1`, suffix, ["missing-proper-stem", "suffix-overconcentration"]],
    [`generic-${type}-2`, suffix, ["missing-proper-stem", "suffix-overconcentration"]],
    [`generic-${type}-3`, secondSuffix, ["missing-proper-stem", "suffix-overconcentration"]],
    [`repeat-${type}`, `阿阿${suffix}`, ["adjacent-repeat", "suffix-overconcentration"]],
    [`latin-${type}`, `Frostmere${suffix}`, ["non-han", "suffix-overconcentration"]],
    [`long-${type}`, `${"极".repeat(28)}${suffix}`, ["too-long", "suffix-overconcentration"]],
    [`empty-${type}`, "", ["empty"]],
    [`forbidden-${type}`, `霜帕恩${suffix}`, ["forbidden-substring", "suffix-overconcentration"]],
    [`duplicate-stem-a-${type}`, `霜阿阿${suffix}`, ["adjacent-repeat", "duplicate-stem", "suffix-overconcentration"]],
    [`duplicate-stem-b-${type}`, `霜阿阿${secondSuffix}`, ["duplicate-stem", "suffix-overconcentration"]],
    [`duplicate-name-a-${type}`, `霜湖${suffix}`, ["suffix-overconcentration"]],
    [`duplicate-name-b-${type}`, `霜湖${suffix}`, ["duplicate-name", "suffix-overconcentration"]]
  ];
  for (const [id, text, expectedFailures] of entries) {
    negativeEntries.push({
      id: `negative-${id}`,
      kind: "negative",
      style: "western-medieval",
      entityType: type,
      source: id.startsWith("duplicate-stem-b-") ? `Bad ${type} source B` : `Bad ${type} source A`,
      text,
      rating: 1,
      expectedFailures,
      forbiddenSubstrings: expectedFailures.includes("forbidden-substring") ? ["帕恩"] : undefined
    });
  }
}

const manifest = {
  version: 1,
  generatedAt: GENERATED_AT,
  generator: "scripts/build-localization-quality-fixtures.mjs",
  reviewStatus: "editorial-seed",
  reviewNote: "T16 rule-development baseline; final human approval is still required before release.",
  goldenCount: goldenEntries.length,
  negativeCount: negativeEntries.length
};

mkdirSync(OUTPUT, { recursive: true });
writeFileSync(
  path.join(OUTPUT, "quality-golden.zh.json"),
  `${JSON.stringify({ ...manifest, kind: "golden", entries: goldenEntries }, null, 2)}\n`
);
writeFileSync(
  path.join(OUTPUT, "quality-negative.zh.json"),
  `${JSON.stringify({ ...manifest, kind: "negative", entries: negativeEntries }, null, 2)}\n`
);

console.log(`Wrote ${goldenEntries.length} golden and ${negativeEntries.length} negative entries to ${OUTPUT}`);
