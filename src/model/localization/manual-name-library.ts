import type { ChineseNameStyleId } from "./chinese-name-styles";
import type { ChineseNameEntityType } from "./name-length-budget";
import reviewedNameRules from "./reviewed-name-library.json";

export interface ManualNameRule {
  reviewed?: boolean;
  styleId: ChineseNameStyleId;
  entityType: ChineseNameEntityType;
  source: string;
  preferred?: string;
  collisions?: readonly string[];
}

const CURATED_MANUAL_NAME_RULES: readonly ManualNameRule[] = [
  {
    styleId: "western-medieval",
    entityType: "state",
    source: "Rytvaldė",
    preferred: "圣里特约教权国"
  },
  { styleId: "western-medieval", entityType: "province", source: "Jędzia", preferred: "杰德佩郡" },
  { styleId: "western-medieval", entityType: "province", source: "Aldonija", preferred: "阿尔多尼领" },
  { styleId: "western-medieval", entityType: "burg", source: "Zdrój", preferred: "泽德尔奥寨" },
  { styleId: "western-medieval", entityType: "marker", source: "Ruined City", collisions: ["破败之城"] },
  { styleId: "western-medieval", entityType: "culture", source: "Litvan", preferred: "利特宛" },
  {
    styleId: "western-medieval",
    entityType: "religion",
    source: "Warownese Church",
    preferred: "奥内赛战争教派"
  },
  {
    styleId: "western-medieval",
    entityType: "regiment",
    source: "1st (Kraina Karska) Regiment",
    preferred: "第一喀尔斯克兵团"
  },
  {
    styleId: "western-early-modern",
    entityType: "state",
    source: "Ziemia Steska",
    collisions: ["斯特卡斯特同盟"]
  },
  {
    styleId: "western-early-modern",
    entityType: "state",
    source: "Blanchie",
    preferred: "布拉恩亲王国"
  },
  {
    styleId: "western-early-modern",
    entityType: "province",
    source: "Nowa Kraina",
    preferred: "诺瓦科瑞娜伯爵领"
  },
  {
    styleId: "western-early-modern",
    entityType: "marker",
    source: "Ruined Pyramid",
    preferred: "破碎金字塔",
    collisions: ["遗落金字塔"]
  },
  { styleId: "western-early-modern", entityType: "culture", source: "Shwazen", preferred: "施瓦岑" },
  {
    styleId: "western-early-modern",
    entityType: "regiment",
    source: "3rd (Rysiec) Regiment",
    preferred: "第三林猫兵团"
  },
  {
    styleId: "western-early-modern",
    entityType: "province",
    source: "Ziemia Bodzka",
    collisions: ["伯德喀郡"]
  },
  {
    styleId: "western-industrial",
    entityType: "state",
    source: "Ziemia Steska",
    collisions: ["瑟特卡密联邦"]
  },
  {
    styleId: "western-industrial",
    entityType: "province",
    source: "Nowa Marchia",
    preferred: "阿诺玛男爵领"
  },
  {
    styleId: "western-industrial",
    entityType: "burg",
    source: "Stanisławiec",
    preferred: "斯塔沃瑟镇"
  },
  { styleId: "western-industrial", entityType: "river", source: "Bystra", preferred: "比斯特拉河" },
  {
    styleId: "western-industrial",
    entityType: "route",
    source: "Infernal route",
    preferred: "地狱之路",
    collisions: ["英菲尔婼大道", "荆棘径", "罪咒路"]
  },
  {
    styleId: "western-industrial",
    entityType: "marker",
    source: "Ruined Mausoleum",
    collisions: ["婼尤尼德湾"]
  },
  {
    styleId: "western-industrial",
    entityType: "zone",
    source: "Jotautagojus Crusade",
    collisions: ["卓陶区"]
  },
  {
    styleId: "western-industrial",
    entityType: "market",
    source: "Przystanów",
    collisions: ["普尔伊塔集"]
  },
  { styleId: "western-industrial", entityType: "culture", source: "Angshire", preferred: "安恩格希" },
  {
    styleId: "western-industrial",
    entityType: "religion",
    source: "Shwazen Pantheon",
    preferred: "斯赫沃教派"
  },
  {
    styleId: "western-industrial",
    entityType: "biome",
    source: "Hot desert",
    preferred: "炎热沙漠"
  },
  {
    styleId: "western-industrial",
    entityType: "regiment",
    source: "2nd (Włocowia) Regiment",
    preferred: "第二弗沃茨瓦军团"
  },
  {
    styleId: "western-industrial",
    entityType: "marker",
    source: "House of Sędziwój",
    collisions: ["瑟迪兹沃之家", "呼斯峰"]
  },
  {
    styleId: "western-modern",
    entityType: "state",
    source: "Ziemia Steska",
    collisions: ["柯塔兹玛国", "厄兹斯塔克国"]
  },
  {
    styleId: "western-modern",
    entityType: "province",
    source: "Fronania",
    preferred: "富丹娜伯爵领"
  },
  { styleId: "western-modern", entityType: "burg", source: "Leszczec", preferred: "里茨泽科镇" },
  {
    styleId: "western-modern",
    entityType: "river",
    source: "Krasnowica",
    preferred: "柯瑞安水道"
  },
  {
    styleId: "western-modern",
    entityType: "route",
    source: "Skirmanto Miestelis path",
    collisions: ["密兹斯曼通大道", "玛通米色特公路"]
  },
  { styleId: "western-modern", entityType: "route", source: "Eagle trail", preferred: "老鹰公路" },
  {
    styleId: "western-modern",
    entityType: "marker",
    source: "Travelling Extraordinary Circus",
    collisions: ["超级巡回马戏团"]
  },
  {
    styleId: "western-modern",
    entityType: "zone",
    source: "Bisian Dearth",
    preferred: "比思安区"
  },
  {
    styleId: "western-modern",
    entityType: "zone",
    source: "Wordan Proselytism",
    preferred: "沃尔丹传教区"
  },
  {
    styleId: "western-modern",
    entityType: "market",
    source: "Uusi-Seponvuori",
    preferred: "乌乌斯商业区"
  },
  {
    styleId: "western-modern",
    entityType: "regiment",
    source: "2nd (Rubież Łogilska) Regiment",
    collisions: ["第二露比厄通部队", "第二洛杰瑞斯兵团"]
  },
  {
    styleId: "western-modern",
    entityType: "regiment",
    source: "1st (Konstancyn) Regiment",
    preferred: "第一康斯坦钦军团"
  },
  {
    styleId: "western-modern",
    entityType: "marker",
    source: "House of Sędziwój",
    collisions: ["基沃德斯之家", "歇吉沃之家"]
  },
  {
    styleId: "chinese-classical",
    entityType: "state",
    source: "Kvassland",
    preferred: "巴山君国"
  },
  {
    styleId: "chinese-classical",
    entityType: "route",
    source: "Warcisławowan route",
    collisions: ["鱼贯道"]
  },
  {
    styleId: "chinese-classical",
    entityType: "regiment",
    source: "2nd (Włocowia) Regiment",
    collisions: ["第二威山军"]
  },
  {
    styleId: "chinese-classical",
    entityType: "regiment",
    source: "2nd (Gumuva) Regiment",
    collisions: ["第二靖江营"]
  },
  {
    styleId: "chinese-early-modern",
    entityType: "state",
    source: "Żurawia Ziemia",
    preferred: "弘治诸侯国"
  },
  {
    styleId: "chinese-early-modern",
    entityType: "regiment",
    source: "1st (Stara Kraina) Regiment",
    collisions: ["第一镇边营", "第一安息营"]
  },
  {
    styleId: "chinese-early-modern",
    entityType: "regiment",
    source: "2nd (Gumuva) Regiment",
    collisions: ["第二常胜营"]
  },
  {
    styleId: "chinese-modern",
    entityType: "marker",
    source: "Random encounter",
    preferred: "偶遇地点",
    collisions: [
      "随机遭遇点",
      "随机事件点",
      "奇遇发生地",
      "奇遇现场",
      "邂逅地点",
      "邂逅之地",
      "不期而遇处",
      "意外相遇处",
      "意外邂逅地",
      "突发遭遇点",
      "突发奇遇点",
      "偶发事件地",
      "偶遇之所",
      "偶遇现场",
      "机缘相遇处",
      "随机奇遇地",
      "随机相遇点",
      "临时遭遇点",
      "意外遭遇处",
      "不期邂逅处",
      "奇遇触发点",
      "随机事件地",
      "意外事件点"
    ]
  },
  {
    styleId: "chinese-modern",
    entityType: "regiment",
    source: "1st (Rycerska Rubież) Regiment",
    collisions: ["第一西夷辅兵团", "第一华南安全部队"]
  },
  {
    styleId: "chinese-modern",
    entityType: "regiment",
    source: "2nd (Gumuva) Regiment",
    collisions: ["第二安邦团", "第二华北内卫部队"]
  },
  {
    styleId: "mixed-chinese-slavic",
    entityType: "state",
    source: "Ziemia Steska",
    collisions: ["密匝卡邦", "米斯特卡邦"]
  },
  {
    styleId: "mixed-chinese-slavic",
    entityType: "province",
    source: "Osmonsalmi",
    collisions: ["奥斯曼领"]
  },
  {
    styleId: "mixed-chinese-slavic",
    entityType: "burg",
    source: "Gród Antoniowy",
    collisions: ["奥托韦伊城"]
  },
  {
    styleId: "mixed-chinese-slavic",
    entityType: "route",
    source: "Tranquil water way",
    collisions: ["瓦特尔商路", "特安维驿路"]
  },
  {
    styleId: "mixed-chinese-slavic",
    entityType: "marker",
    source: "House of Treniota",
    collisions: ["特尔恩塔之家", "霍瑟峰"]
  },
  {
    styleId: "mixed-chinese-slavic",
    entityType: "zone",
    source: "Bisian Dearth",
    collisions: ["蒂尔斯境"]
  },
  {
    styleId: "mixed-chinese-slavic",
    entityType: "market",
    source: "Skomantiškis",
    collisions: ["斯穆特斯克"]
  },
  {
    styleId: "mixed-chinese-slavic",
    entityType: "regiment",
    source: "1st (Rycerska Rubież) Regiment",
    collisions: ["第一罗布兹尔旗队", "第一瑞卡瑞兹军团"]
  },
  {
    styleId: "mixed-chinese-slavic",
    entityType: "burg",
    source: "Dobrowice",
    collisions: ["多布韦城"]
  }
];

const REVIEWED_MANUAL_NAME_RULES = reviewedNameRules as readonly ManualNameRule[];

function normalizeSource(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[‘’]/gu, "'")
    .replace(/[‐‑‒–—―]/gu, "-")
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, " ");
}

const RULE_INDEX = new Map<string, ManualNameRule>();
for (const rule of [...CURATED_MANUAL_NAME_RULES, ...REVIEWED_MANUAL_NAME_RULES]) {
  RULE_INDEX.set(`${rule.styleId}\u0000${rule.entityType}\u0000${normalizeSource(rule.source)}`, rule);
}

export const MANUAL_NAME_RULES: readonly ManualNameRule[] = [...RULE_INDEX.values()];

export function getManualNameRule(
  styleId: string,
  entityType: ChineseNameEntityType | undefined,
  source: string
): ManualNameRule | undefined {
  if (!entityType) return undefined;
  return RULE_INDEX.get(`${styleId}\u0000${entityType}\u0000${normalizeSource(source)}`);
}
