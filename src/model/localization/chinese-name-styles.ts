import type { ChineseNameEntityType } from "./name-length-budget";

export const CHINESE_NAME_STYLE_IDS = [
  "western-medieval",
  "western-early-modern",
  "western-industrial",
  "western-modern",
  "chinese-classical",
  "chinese-early-modern",
  "chinese-modern",
  "mixed-chinese-slavic"
] as const;

export type ChineseNameStyleId = (typeof CHINESE_NAME_STYLE_IDS)[number];
export type ChineseNameTradition = "western" | "slavic" | "nordic" | "chinese" | "mixed";
export type ChineseNameRegister = "medieval" | "early-modern" | "industrial" | "modern";

export interface ChineseNameStyle {
  id: ChineseNameStyleId;
  /** English catalog key; the interface translates it like every other control label. */
  label: string;
  tradition: ChineseNameTradition;
  register: ChineseNameRegister;
  commonCharactersOnly: boolean;
  hybrid: boolean;
  /** Short semantic roots that suit the style better than the neutral fallback. */
  words: Readonly<Record<string, string>>;
  /** Style-specific translations for political or geographic type words. */
  typePhrases: Readonly<Record<string, string>>;
  /** Preferred endings by entity type. */
  suffixes: Readonly<Partial<Record<ChineseNameEntityType, readonly string[]>>>;
}

const MEDIEVAL_ROOTS = {
  ash: "灰",
  barrow: "冢",
  bastion: "堡垒",
  black: "黑",
  bridge: "桥",
  castle: "城堡",
  cold: "寒",
  crown: "王冠",
  dark: "暗",
  dawn: "晨",
  dragon: "龙",
  dusk: "暮",
  eagle: "鹰",
  ever: "永",
  field: "原野",
  forest: "林",
  ford: "渡",
  fort: "要塞",
  frost: "霜",
  gate: "门",
  glen: "幽谷",
  grave: "墓",
  haven: "港",
  high: "高",
  hill: "丘",
  hold: "堡",
  holy: "神圣",
  iron: "铁",
  keep: "堡",
  king: "国王",
  knight: "骑士",
  lake: "湖",
  light: "光",
  lord: "领主",
  lost: "失落",
  march: "边地",
  mere: "湖",
  mist: "雾",
  moon: "月",
  moor: "荒原",
  mountain: "山",
  oak: "橡",
  pass: "关隘",
  peak: "峰",
  plain: "平原",
  queen: "女王",
  raven: "鸦",
  realm: "境",
  ridge: "山脊",
  river: "河",
  ruin: "遗迹",
  run: "奔流",
  shadow: "影",
  shrine: "神龛",
  silver: "银",
  star: "星",
  stone: "石",
  storm: "风暴",
  sword: "剑",
  temple: "神殿",
  thorn: "荆棘",
  throne: "王座",
  tower: "塔",
  vale: "谷",
  valley: "谷",
  victory: "胜利",
  war: "战争",
  watch: "望",
  water: "水",
  white: "白",
  wind: "风",
  winter: "冬",
  wolf: "狼",
  wood: "林"
} as const;

const EARLY_MODERN_ROOTS = {
  academy: "学院",
  bank: "岸",
  bay: "湾",
  canal: "渠",
  charter: "特许",
  colony: "殖民",
  company: "商会",
  count: "伯爵",
  court: "宫廷",
  crown: "冠",
  customs: "税关",
  duke: "公爵",
  exchange: "交易所",
  fort: "堡",
  garrison: "驻军",
  guild: "行会",
  harbor: "港",
  haven: "港",
  house: "家族",
  king: "国王",
  law: "法",
  liberty: "自由",
  market: "市",
  merchant: "商",
  mere: "湖",
  navy: "海军",
  new: "新",
  parliament: "议会",
  port: "港",
  prince: "亲王",
  republic: "共和",
  royal: "王",
  saint: "圣",
  senate: "元老院",
  ship: "船",
  silver: "银",
  trade: "贸",
  town: "镇",
  treaty: "条约",
  university: "大学",
  watch: "卫"
} as const;

const INDUSTRIAL_ROOTS = {
  brass: "铜",
  bridge: "桥",
  canal: "运河",
  carbon: "碳",
  coal: "煤",
  copper: "铜",
  dock: "船坞",
  electric: "电",
  engine: "机",
  factory: "厂",
  forge: "炉",
  foundry: "铸造厂",
  fuel: "燃料",
  gear: "齿轮",
  harbor: "港",
  industrial: "工业",
  iron: "铁",
  machine: "机器",
  mere: "池",
  mill: "磨坊",
  mine: "矿",
  oil: "油",
  rail: "轨",
  railway: "铁路",
  silver: "银",
  smelt: "冶炼",
  station: "站",
  steam: "汽",
  steel: "钢",
  stone: "石",
  tunnel: "隧道",
  union: "工会",
  wagon: "车",
  works: "工场",
  yard: "场"
} as const;

const MODERN_ROOTS = {
  airport: "机场",
  avenue: "大道",
  boulevard: "大道",
  central: "中",
  city: "城",
  district: "区",
  downtown: "市中心",
  east: "东",
  expressway: "高速",
  garden: "花园",
  grand: "大",
  harbor: "港",
  hotel: "酒店",
  metro: "地铁",
  mere: "湖",
  new: "新",
  north: "北",
  park: "公园",
  plaza: "广场",
  port: "港",
  square: "广场",
  station: "站",
  street: "街",
  south: "南",
  tower: "塔",
  university: "大学",
  west: "西"
} as const;

const CHINESE_CLASSICAL_ROOTS = {
  autumn: "秋",
  bamboo: "竹",
  cloud: "云",
  crane: "鹤",
  dawn: "晨",
  dragon: "龙",
  dream: "梦",
  east: "东",
  evening: "暮",
  field: "野",
  flower: "花",
  forest: "林",
  frost: "霜",
  hill: "丘",
  jade: "玉",
  lake: "湖",
  lotus: "莲",
  mere: "泽",
  mist: "雾",
  moon: "月",
  mountain: "山",
  north: "北",
  osmanthus: "桂",
  phoenix: "凤",
  pine: "松",
  plum: "梅",
  river: "川",
  snow: "雪",
  south: "南",
  spring: "春",
  star: "星",
  stone: "石",
  sun: "日",
  temple: "寺",
  tiger: "虎",
  water: "水",
  west: "西",
  willow: "柳",
  wind: "风"
} as const;

const CHINESE_EARLY_MODERN_ROOTS = {
  academy: "书院",
  bridge: "桥",
  canal: "运河",
  county: "县",
  east: "东",
  harbor: "港",
  market: "市",
  merchant: "商",
  mere: "湖",
  mountain: "山",
  new: "新",
  north: "北",
  port: "港",
  railway: "铁路",
  river: "江",
  school: "学堂",
  south: "南",
  station: "车站",
  tea: "茶",
  west: "西"
} as const;

const CHINESE_MODERN_ROOTS = {
  airport: "机场",
  avenue: "大道",
  central: "中",
  city: "市",
  district: "区",
  east: "东",
  expressway: "高速",
  garden: "花园",
  harbor: "港",
  metro: "地铁",
  mere: "湖",
  new: "新",
  north: "北",
  park: "公园",
  plaza: "广场",
  port: "港",
  river: "江",
  south: "南",
  square: "广场",
  station: "站",
  street: "街",
  west: "西"
} as const;

const MIXED_ROOTS = {
  ash: "灰",
  barrow: "冢",
  black: "黑",
  bridge: "桥",
  castle: "堡",
  crown: "冠",
  dragon: "龙",
  frost: "霜",
  gate: "门",
  ghost: "魂",
  grave: "墓",
  harbor: "港",
  hill: "丘",
  iron: "铁",
  lake: "湖",
  mere: "湖",
  mountain: "山",
  moon: "月",
  raven: "鸦",
  river: "河",
  shadow: "影",
  silver: "银",
  star: "星",
  stone: "石",
  storm: "风暴",
  tower: "塔",
  vale: "谷",
  valley: "谷",
  white: "白",
  wolf: "狼",
  wood: "林"
} as const;

const WESTERN_MEDIEVAL_SUFFIXES = {
  state: ["王国", "公国"],
  province: ["郡", "领", "边区"],
  burg: ["堡", "镇", "村", "港", "寨"],
  river: ["河", "溪", "川"],
  route: ["道", "路", "径", "桥", "关"],
  feature: ["山", "湖", "谷", "林", "峰", "原"],
  marker: ["山", "湖", "谷", "林", "峰"],
  zone: ["地", "境", "谷", "林"],
  journey: ["之旅", "远征", "航路"],
  market: ["集", "港市", "市"],
  culture: ["族", "民"],
  religion: ["教会", "教团", "教派"],
  biome: ["林", "原", "漠", "地"],
  good: ["盐", "铁", "布", "粮"],
  regiment: ["团", "卫队", "舰队"],
  addedLabel: ["地", "境"],
  lore: ["界", "境"]
} as const;

const WESTERN_EARLY_MODERN_SUFFIXES = {
  state: ["王国", "共和国", "联邦"],
  province: ["省", "领", "边区"],
  burg: ["港", "城", "镇", "堡"],
  river: ["河", "江", "溪"],
  route: ["大道", "驿路", "桥"],
  feature: ["湾", "港", "岭", "湖"],
  marker: ["港", "城", "关"],
  zone: ["区", "领"],
  journey: ["航路", "远征"],
  market: ["市", "港市"],
  culture: ["族", "民"],
  religion: ["教会", "教团"],
  biome: ["林", "原"],
  good: ["盐", "茶", "布"],
  regiment: ["团", "卫队", "舰队"],
  addedLabel: ["港", "市"],
  lore: ["纪", "志"]
} as const;

const WESTERN_INDUSTRIAL_SUFFIXES = {
  state: ["联邦", "共和国"],
  province: ["省", "区"],
  burg: ["港", "城", "镇", "厂"],
  river: ["河", "渠"],
  route: ["铁路", "大道", "桥"],
  feature: ["矿", "岭", "湾"],
  marker: ["厂", "港", "站"],
  zone: ["区", "带"],
  journey: ["航线", "远征"],
  market: ["市", "集"],
  culture: ["族", "民"],
  religion: ["教会", "教团"],
  biome: ["林", "原"],
  good: ["煤", "铁", "布"],
  regiment: ["团", "舰队"],
  addedLabel: ["区", "站"],
  lore: ["志", "纪"]
} as const;

const WESTERN_MODERN_SUFFIXES = {
  state: ["共和国", "联邦"],
  province: ["省", "区"],
  burg: ["市", "城", "港", "镇"],
  river: ["河", "江"],
  route: ["大道", "公路", "桥"],
  feature: ["山", "湖", "湾"],
  marker: ["市", "港", "站"],
  zone: ["区", "带"],
  journey: ["航线", "之旅"],
  market: ["市", "港市"],
  culture: ["族", "民"],
  religion: ["教会", "教团"],
  biome: ["林", "原"],
  good: ["粮", "盐", "布"],
  regiment: ["团", "舰队"],
  addedLabel: ["市", "区"],
  lore: ["志", "纪"]
} as const;

const CHINESE_CLASSICAL_SUFFIXES = {
  state: ["国", "邦"],
  province: ["州", "郡", "府"],
  burg: ["城", "镇", "关", "驿"],
  river: ["河", "江", "溪", "川"],
  route: ["道", "路", "关", "桥"],
  feature: ["山", "湖", "谷", "林", "峰"],
  marker: ["山", "湖", "台", "亭"],
  zone: ["境", "地", "野"],
  journey: ["行记", "远行"],
  market: ["市", "集"],
  culture: ["族", "民"],
  religion: ["教", "宗"],
  biome: ["林", "野", "原"],
  good: ["米", "盐", "布"],
  regiment: ["军", "营"],
  addedLabel: ["地", "境"],
  lore: ["志", "录"]
} as const;

const CHINESE_EARLY_MODERN_SUFFIXES = {
  state: ["国", "邦", "共和国"],
  province: ["省", "州", "府"],
  burg: ["城", "镇", "港", "关"],
  river: ["江", "河", "渠"],
  route: ["大道", "驿路", "桥"],
  feature: ["山", "湖", "岭"],
  marker: ["港", "城", "关"],
  zone: ["区", "境"],
  journey: ["航路", "行记"],
  market: ["市", "港"],
  culture: ["族", "民"],
  religion: ["教会", "教团"],
  biome: ["林", "原"],
  good: ["米", "盐", "茶"],
  regiment: ["军", "团"],
  addedLabel: ["城", "港"],
  lore: ["志", "录"]
} as const;

const CHINESE_MODERN_SUFFIXES = {
  state: ["共和国", "联邦", "国"],
  province: ["省", "市", "区"],
  burg: ["市", "城", "港", "镇"],
  river: ["江", "河", "渠"],
  route: ["公路", "大道", "桥"],
  feature: ["山", "湖", "湾"],
  marker: ["市", "港", "站"],
  zone: ["区", "带"],
  journey: ["航线", "之行"],
  market: ["市", "港市"],
  culture: ["族", "民"],
  religion: ["教会", "教团"],
  biome: ["林", "原"],
  good: ["粮", "盐", "茶"],
  regiment: ["团", "舰队"],
  addedLabel: ["市", "区"],
  lore: ["志", "录"]
} as const;

const MIXED_SUFFIXES = {
  state: ["王国", "公国", "联邦"],
  province: ["郡", "领", "边区"],
  burg: ["港", "堡", "城", "镇"],
  river: ["河", "溪", "川"],
  route: ["大道", "驿路", "桥"],
  feature: ["山", "湖", "谷", "林"],
  marker: ["关", "港", "峰"],
  zone: ["境", "地"],
  journey: ["之旅", "航路"],
  market: ["市", "港市"],
  culture: ["族", "民"],
  religion: ["教会", "教团"],
  biome: ["林", "原"],
  good: ["盐", "铁", "布"],
  regiment: ["团", "卫队", "舰队"],
  addedLabel: ["地", "境"],
  lore: ["志", "录"]
} as const;

const WESTERN_MEDIEVAL_TYPE_PHRASES = {} as const;

const WESTERN_EARLY_MODERN_TYPE_PHRASES = {
  "free city": "自由港市",
  "high kingdom": "共主王国",
  march: "边省",
  province: "省",
  river: "江",
  route: "驿路",
  theocracy: "圣权国"
} as const;

const WESTERN_INDUSTRIAL_TYPE_PHRASES = {
  "free city": "自由工业市",
  "high kingdom": "联合王国",
  march: "工业边区",
  province: "工业省",
  river: "渠",
  route: "铁路",
  theocracy: "教权国"
} as const;

const WESTERN_MODERN_TYPE_PHRASES = {
  "free city": "自由市",
  "high kingdom": "联合王国",
  march: "边区",
  province: "省",
  river: "河",
  route: "公路",
  theocracy: "宪政神权国"
} as const;

const CHINESE_CLASSICAL_TYPE_PHRASES = {
  county: "郡",
  "free city": "自由城",
  "grand duchy": "公国",
  "high kingdom": "上国",
  kingdom: "国",
  march: "边郡",
  province: "州",
  republic: "共和邦",
  river: "川",
  route: "道",
  theocracy: "神道国"
} as const;

const CHINESE_EARLY_MODERN_TYPE_PHRASES = {
  county: "县",
  "free city": "自由市",
  "high kingdom": "王领",
  march: "边省",
  province: "省",
  republic: "共和国",
  river: "江",
  route: "官道",
  theocracy: "教权国"
} as const;

const CHINESE_MODERN_TYPE_PHRASES = {
  county: "县",
  "free city": "自由市",
  "high kingdom": "联合王国",
  march: "边区",
  province: "省",
  republic: "共和国",
  river: "河",
  route: "快速路",
  theocracy: "神权国"
} as const;

const MIXED_TYPE_PHRASES = {
  county: "郡",
  "free city": "自由城",
  "high kingdom": "联合王国",
  kingdom: "王国",
  province: "郡",
  route: "商路",
  river: "河"
} as const;

export const CHINESE_NAME_STYLES = [
  {
    id: "western-medieval",
    label: "Western medieval",
    tradition: "western",
    register: "medieval",
    commonCharactersOnly: true,
    hybrid: false,
    words: MEDIEVAL_ROOTS,
    typePhrases: WESTERN_MEDIEVAL_TYPE_PHRASES,
    suffixes: WESTERN_MEDIEVAL_SUFFIXES
  },
  {
    id: "western-early-modern",
    label: "Western early modern",
    tradition: "western",
    register: "early-modern",
    commonCharactersOnly: true,
    hybrid: false,
    words: EARLY_MODERN_ROOTS,
    typePhrases: WESTERN_EARLY_MODERN_TYPE_PHRASES,
    suffixes: WESTERN_EARLY_MODERN_SUFFIXES
  },
  {
    id: "western-industrial",
    label: "Western industrial",
    tradition: "western",
    register: "industrial",
    commonCharactersOnly: true,
    hybrid: false,
    words: INDUSTRIAL_ROOTS,
    typePhrases: WESTERN_INDUSTRIAL_TYPE_PHRASES,
    suffixes: WESTERN_INDUSTRIAL_SUFFIXES
  },
  {
    id: "western-modern",
    label: "Western modern",
    tradition: "western",
    register: "modern",
    commonCharactersOnly: true,
    hybrid: false,
    words: MODERN_ROOTS,
    typePhrases: WESTERN_MODERN_TYPE_PHRASES,
    suffixes: WESTERN_MODERN_SUFFIXES
  },
  {
    id: "chinese-classical",
    label: "Chinese classical",
    tradition: "chinese",
    register: "medieval",
    commonCharactersOnly: true,
    hybrid: false,
    words: CHINESE_CLASSICAL_ROOTS,
    typePhrases: CHINESE_CLASSICAL_TYPE_PHRASES,
    suffixes: CHINESE_CLASSICAL_SUFFIXES
  },
  {
    id: "chinese-early-modern",
    label: "Chinese early modern",
    tradition: "chinese",
    register: "early-modern",
    commonCharactersOnly: true,
    hybrid: false,
    words: CHINESE_EARLY_MODERN_ROOTS,
    typePhrases: CHINESE_EARLY_MODERN_TYPE_PHRASES,
    suffixes: CHINESE_EARLY_MODERN_SUFFIXES
  },
  {
    id: "chinese-modern",
    label: "Chinese modern",
    tradition: "chinese",
    register: "modern",
    commonCharactersOnly: true,
    hybrid: false,
    words: CHINESE_MODERN_ROOTS,
    typePhrases: CHINESE_MODERN_TYPE_PHRASES,
    suffixes: CHINESE_MODERN_SUFFIXES
  },
  {
    id: "mixed-chinese-slavic",
    label: "Mixed Chinese and Slavic",
    tradition: "mixed",
    register: "medieval",
    commonCharactersOnly: true,
    hybrid: true,
    words: MIXED_ROOTS,
    typePhrases: MIXED_TYPE_PHRASES,
    suffixes: MIXED_SUFFIXES
  }
] as const satisfies readonly ChineseNameStyle[];

export const DEFAULT_CHINESE_NAME_STYLE_ID: ChineseNameStyleId = "western-medieval";

const STYLE_BY_ID = new Map<string, ChineseNameStyle>(CHINESE_NAME_STYLES.map(style => [style.id, style]));

export function isChineseNameStyleId(value: unknown): value is ChineseNameStyleId {
  return typeof value === "string" && STYLE_BY_ID.has(value);
}

/** Unknown or missing values always fall back to the restrained medieval western style. */
export function resolveChineseNameStyle(value: unknown): ChineseNameStyle {
  return (
    (typeof value === "string" ? STYLE_BY_ID.get(value) : undefined) ?? STYLE_BY_ID.get(DEFAULT_CHINESE_NAME_STYLE_ID)!
  );
}
