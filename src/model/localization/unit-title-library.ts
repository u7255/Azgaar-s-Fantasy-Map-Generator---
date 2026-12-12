import type { ChineseNameStyleId } from "./chinese-name-styles";

export type RegimentRole = "fleet" | "cavalry" | "artillery" | "guard" | "infantry" | "general";

const UNIT_TITLES: Readonly<Record<ChineseNameStyleId, readonly string[]>> = {
  "western-medieval": ["骑兵团", "弓兵团", "长枪团", "骑士团", "征召军", "雇佣兵团"],
  "western-early-modern": ["火枪兵团", "龙骑兵团", "胸甲骑兵团", "炮兵团", "掷弹兵团", "近卫团"],
  "western-industrial": ["步枪团", "炮兵团", "骠骑兵团", "工兵团", "铁路卫队"],
  "western-modern": [
    "步兵旅",
    "装甲旅",
    "机械化旅",
    "空降旅",
    "骑兵部队",
    "炮兵部队",
    "近卫部队",
    "装甲部队",
    "守备部队"
  ],
  "chinese-classical": ["府兵营", "边军营", "神机营", "铁骑营"],
  "chinese-early-modern": ["新军营", "巡防营", "炮队", "马队", "标营"],
  "chinese-modern": ["步兵团", "炮兵团", "装甲团", "守备团", "独立旅"],
  "mixed-chinese-slavic": ["旗队", "卫队", "边防团", "骑兵团", "炮兵团"]
};

const FLEET_TITLES: Readonly<Record<ChineseNameStyleId, readonly string[]>> = {
  "western-medieval": ["舰队"],
  "western-early-modern": ["舰队"],
  "western-industrial": ["舰队"],
  "western-modern": ["舰队"],
  "chinese-classical": ["水师"],
  "chinese-early-modern": ["舰队"],
  "chinese-modern": ["舰队"],
  "mixed-chinese-slavic": ["舰队"]
};

export const REGIMENT_UNIT_TITLE_ENDINGS: readonly string[] = [
  ...new Set([...Object.values(UNIT_TITLES).flat(), ...Object.values(FLEET_TITLES).flat(), "舰队", "水师"])
];

function stableIndex(value: string, length: number): number {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.codePointAt(0)!;
    hash = Math.imul(hash, 16777619);
  }
  return length ? (hash >>> 0) % length : 0;
}

export function regimentRoleFor(source: string): RegimentRole {
  const text = source.normalize("NFKC").toLowerCase();
  if (/\b(?:fleet|naval|navy|ship|marine|squadron)\b/u.test(text)) return "fleet";
  if (/\b(?:cavalry|mounted|horse|dragoon|hussar|cuirassier)\b/u.test(text)) return "cavalry";
  if (/\b(?:artillery|cannon|gunner)\b/u.test(text)) return "artillery";
  if (/\b(?:guard|guardian)\b/u.test(text)) return "guard";
  if (/\b(?:infantry|rifle|archer|spear|halberd)\b/u.test(text)) return "infantry";
  return "general";
}

function roleCandidates(candidates: readonly string[], role: RegimentRole): readonly string[] {
  const patterns: Partial<Record<RegimentRole, RegExp>> = {
    cavalry: /骑|马/u,
    artillery: /炮/u,
    guard: /卫/u,
    infantry: /步|枪|府兵|边军|标营/u
  };
  const pattern = patterns[role];
  const compatible = pattern ? candidates.filter(candidate => pattern.test(candidate)) : [];
  return compatible.length ? compatible : candidates;
}

export function regimentUnitTitle(styleId: ChineseNameStyleId, source: string, seed = source): string {
  const role = regimentRoleFor(source);
  if (role === "fleet") {
    const titles = FLEET_TITLES[styleId];
    return titles[stableIndex(`${seed}|fleet`, titles.length)];
  }
  const titles = roleCandidates(UNIT_TITLES[styleId], role);
  return titles[stableIndex(`${seed}|${role}`, titles.length)];
}

export function regimentUnitTitles(styleId: ChineseNameStyleId): readonly string[] {
  return UNIT_TITLES[styleId];
}

export function regimentFleetTitles(styleId: ChineseNameStyleId): readonly string[] {
  return FLEET_TITLES[styleId];
}
