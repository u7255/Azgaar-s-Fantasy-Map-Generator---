import {
  CHINESE_NAME_STYLE_IDS,
  type ChineseNameRegister,
  type ChineseNameStyle,
  type ChineseNameStyleId,
  resolveChineseNameStyle
} from "./chinese-name-styles";
import { createLocalizedName, type LocalizedName } from "./localized-names";
import { getManualNameRule, type ManualNameRule } from "./manual-name-library";
import { analyzeSourceName, SOURCE_STRUCTURAL_WORDS } from "./source-name-analyzer";
import { buildPartialSyllableMoveVariants, buildSyllableVariants } from "./syllable-variants";
import { REGIMENT_UNIT_TITLE_ENDINGS, regimentUnitTitle } from "./unit-title-library";
import {
  assessChineseNameLength,
  type ChineseNameEntityType,
  type ChineseNameLengthAssessment,
  countChineseNameCharacters,
  getChineseNameLengthBudget
} from "./name-length-budget";
import {
  type ChineseNameDictionaryExtension,
  type ChineseNameRuleLayer,
  BIOME_TRANSLATIONS,
  CULTURE_TRANSLATIONS,
  COMPLETE_NAME_DICTIONARY,
  CONSONANT_CLUSTER_TRANSLATIONS,
  CONSONANT_CLUSTERS,
  CONSONANT_CODA_TRANSLATIONS,
  PHONETIC_SYLLABLE_OVERRIDES,
  SIMPLE_ONSET_TRANSLATIONS,
  SIMPLE_ONSET_VOWEL_SYLLABLES,
  SINGLE_CHARACTER_FALLBACK,
  GOOD_TRANSLATIONS,
  MARKER_TRANSLATIONS,
  MARKER_DESCRIPTOR_TRANSLATIONS,
  ROUTE_TRANSLATIONS,
  TYPE_DEDUPLICATION_ENDINGS,
  TYPE_PHRASE_TRANSLATIONS,
  VOWEL_COMBINATIONS,
  WORD_TRANSLATIONS
} from "./transliteration-dictionary";

export type { ChineseNameEntityType } from "./name-length-budget";

export interface ChineseNameSource {
  name: string;
  fullName?: string;
  /** A river or feature type already stored separately from its source name. */
  type?: string;
  /** Optional map-derived role such as port, capital, fleet or inland settlement. */
  context?: ChineseNameSourceContext;
}

export interface ChineseNameSourceContext {
  role?: string;
  sourceType?: string;
  form?: string;
}

export type ChineseNameOverrides = Readonly<Record<string, string>> | ReadonlyMap<string, string>;

export interface ChineseNameSuggestionOptions {
  /** Manual review data. Values only replace preview text and never confirm a name. */
  overrides?: ChineseNameOverrides;
  /** Additional auditable names, words and type phrases. */
  dictionary?: ChineseNameDictionaryExtension;
  /** Entity type selects the short-name budget and preferred suffixes. */
  entityType?: ChineseNameEntityType;
  /** Global map style. Unknown or missing values fall back to western medieval. */
  style?: ChineseNameStyle | ChineseNameStyleId | string;
}

export interface ChineseNameSuggestion {
  localizedName: LocalizedName;
  /** First-use order of the six rule layers, plus any manual override. */
  layers: ChineseNameRuleLayer[];
  /** Present when an entity type supplied a short-name budget. */
  length?: ChineseNameLengthAssessment;
}

export interface ChineseNameAllocationRequest {
  source: string | ChineseNameSource;
  entityType: ChineseNameEntityType;
  /** The map entity identity. It takes precedence over every source-name fallback. */
  entityKey: string;
}

export interface ChineseNameAllocationReservation {
  entityType: ChineseNameEntityType;
  entityKey: string;
  text: string;
}

export type ChineseNameAllocationOptions = Omit<ChineseNameSuggestionOptions, "entityType"> & {
  reservations?: readonly ChineseNameAllocationReservation[];
};

export type ChineseNameConflictKind = "text-collision" | "stem-collision" | "cross-type-name" | "source-reuse";
export type ChineseNameConflictSeverity = "hard" | "soft";

export interface ChineseNameConflictEntity {
  entityType: ChineseNameEntityType;
  entityKey: string;
}

export interface ChineseNameConflict {
  kind: ChineseNameConflictKind;
  severity: ChineseNameConflictSeverity;
  /** NFKC-normalized text used for comparison. */
  text: string;
  entities: ChineseNameConflictEntity[];
}

export interface ChineseNameAllocation {
  entityType: ChineseNameEntityType;
  entityKey: string;
  localizedName: LocalizedName;
  candidates: LocalizedName[];
  selectedCandidateIndex: number;
  unresolvedHardConflict: boolean;
  softConflict: boolean;
}

export interface ChineseNameAllocationResult {
  allocations: ChineseNameAllocation[];
  conflicts: ChineseNameConflict[];
}

export interface ChineseNameCollision {
  text: string;
  sourceNames: string[];
}

interface RuntimeDictionary {
  names: ReadonlyMap<string, string>;
  words: ReadonlyMap<string, string>;
  wordKeys: readonly string[];
  typePhrases: ReadonlyMap<string, string>;
  typePhraseKeys: readonly string[];
}

interface SuggestionRun {
  dictionary: RuntimeDictionary;
  overrides: ReadonlyMap<string, string>;
  layers: ChineseNameRuleLayer[];
  style: ChineseNameStyle;
  entityType?: ChineseNameEntityType;
}

interface Syllable {
  source: string;
  onset: string;
  nucleus: string;
  coda: string;
}

const VOWEL_CHARACTERS = new Set(["a", "e", "i", "o", "u", "y"]);
const HAN_CHARACTERS = /\p{Script=Han}/u;
const LETTERS_ONLY = /[^a-z]/g;
const SORTED_VOWEL_KEYS = Object.keys(VOWEL_COMBINATIONS).sort((a, b) => b.length - a.length);
const VALID_ONSETS = new Set<string>([...CONSONANT_CLUSTERS, ...Object.keys(SIMPLE_ONSET_TRANSLATIONS)]);
const DROPPED_PROPER_NAME_WORDS = new Set([
  "the",
  "of",
  "ziemia",
  "kraina",
  "włość",
  "włosc",
  "terra",
  "terre"
]);
const GENERIC_SOURCE_TYPES = new Set<ChineseNameEntityType>([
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
]);
const ENTITY_TYPE_WORDS: Readonly<Partial<Record<ChineseNameEntityType, readonly string[]>>> = {
  route: ["route", "road", "trail", "track", "way", "path", "lane", "highway", "street"],
  religion: ["religion", "beliefs", "belief", "spirits", "spirit", "pantheon", "church", "cult", "faith", "circle", "order"],
  regiment: ["regiment", "battalion", "company", "unit", "fleet"]
};
const GENERIC_PROPER_STEMS = new Set([
  "大",
  "小",
  "新",
  "旧",
  "古",
  "高",
  "低",
  "东",
  "西",
  "南",
  "北",
  "某",
  "商品",
  "货物",
  "标记",
  "区域",
  "市场",
  "旅程",
  "地图",
  "生物群系"
]);
const ENTITY_ENDING_OVERRIDES: Readonly<Partial<Record<ChineseNameEntityType, readonly string[]>>> = {
  route: ["快速路", "高速路", "铁路", "公路", "大道", "官道", "驿路", "商路", "线路"],
  market: ["商业区", "市场", "集市", "商埠"],
  religion: ["宗教共和国", "教团", "教派", "教会", "信仰", "信众"],
  regiment: ["炮兵团", "骑兵团", "军团", "卫队", "舰队"]
};
const SIMPLE_VOWEL_HEADS = new Set(["a", "e", "i", "o", "u", "y"]);
const CHINESE_NATIVE_ENTITY_TYPES = new Set<ChineseNameEntityType>([
  "state",
  "province",
  "burg",
  "river",
  "route",
  "feature",
  "marker",
  "zone",
  "market",
  "religion",
  "regiment",
  "culture"
]);
const BUILT_IN_STYLE_IDS = new Set<string>(CHINESE_NAME_STYLE_IDS);
const SPECIFIC_NAME_ROLES = new Set(["port", "capital", "gate", "station", "ford", "bridge", "fleet"]);
const HYBRID_PREFIXES = ["临", "云", "青", "白"] as const;
const COLLISION_VARIANT_PREFIXES = [
  "东",
  "西",
  "南",
  "北",
  "上",
  "下",
  "新",
  "旧",
  "大",
  "小",
  "临",
  "滨",
  "清",
  "安",
  "永",
  "兴",
  "嘉",
  "华",
  "云",
  "海",
  "江",
  "河",
  "山",
  "川",
  "平",
  "宁",
  "泰",
  "和",
  "顺",
  "丰",
  "盛",
  "明",
  "元",
  "长",
  "广",
  "远",
  "德",
  "文",
  "武",
  "瑞",
  "景",
  "昭",
  "承",
  "启",
  "弘",
  "隆",
  "崇",
  "庆",
  "甲",
  "乙",
  "丙",
  "丁",
  "戊",
  "己",
  "庚",
  "辛",
  "壬",
  "癸",
  "子",
  "丑",
  "寅",
  "卯",
  "辰",
  "巳",
  "午",
  "未",
  "申",
  "酉",
  "戌",
  "亥",
  "春",
  "夏",
  "秋",
  "冬",
  "中",
  "左",
  "右",
  "前",
  "后",
  "金",
  "木",
  "水",
  "火",
  "土",
  "赤",
  "橙",
  "黄",
  "绿",
  "青",
  "蓝",
  "紫",
  "仁",
  "义",
  "礼",
  "智",
  "信",
  "福",
  "禄",
  "寿",
  "喜"
] as const;
const COLLISION_VARIANT_ENTITY_TYPES = new Set<ChineseNameEntityType>([
  "state",
  "province",
  "burg",
  "river",
  "route",
  "feature",
  "marker",
  "zone",
  "market",
  "journey",
  "addedLabel",
  "regiment",
  "culture",
  "religion",
  "biome",
  "good"
]);
type StateFormFamily =
  | "imperial"
  | "royal"
  | "princely"
  | "republican"
  | "federal"
  | "confederal"
  | "protected"
  | "theocratic"
  | "free"
  | "other";
const STATE_FORM_FAMILIES: Readonly<Record<string, StateFormFamily>> = {
  caliphate: "imperial",
  empire: "imperial",
  "divine empire": "imperial",
  "high kingdom": "royal",
  kingdom: "royal",
  "constitutional monarchy": "royal",
  "dual monarchy": "royal",
  "united kingdom": "royal",
  electorate: "royal",
  tsardom: "imperial",
  duchy: "princely",
  "grand duchy": "princely",
  archduchy: "princely",
  principality: "princely",
  republic: "republican",
  "federal republic": "federal",
  federation: "federal",
  confederation: "confederal",
  commonwealth: "confederal",
  protectorate: "protected",
  dominion: "protected",
  colony: "protected",
  theocracy: "theocratic",
  "free city": "free"
};
const STATE_FORM_KEYS = Object.entries(STATE_FORM_FAMILIES).sort(
  ([left], [right]) => right.length - left.length
);
const STATE_TITLES: Readonly<
  Record<ChineseNameRegister, Readonly<Partial<Record<StateFormFamily, readonly string[]>>>>
> = {
  medieval: {
    imperial: ["帝国", "皇朝", "朝", "汗国", "国", "大"],
    royal: ["国", "王朝", "王邦", "侯国", "公国", "王国", "大"],
    princely: ["公国", "侯国", "国", "君国", "大"],
    republican: ["共和邦", "共和国", "同盟"],
    federal: ["盟邦", "联邦", "同盟"],
    confederal: ["邦联", "同盟"],
    protected: ["属国", "保护国"],
    theocratic: ["教国", "神权国", "教权国"],
    free: ["自由城", "自由邦"],
    other: ["国", "邦", "盟"]
  },
  "early-modern": {
    imperial: ["帝国", "皇朝", "朝", "联合帝国", "国", "大"],
    royal: ["国", "联合王国", "二元君主国", "君主立宪国", "王朝", "王国", "公国", "大"],
    princely: ["公国", "大公国", "侯国", "君合国", "国"],
    republican: ["共和国", "共和", "宪制共和国", "联邦共和国", "民主共和国"],
    federal: ["联邦", "联邦共和国", "联合共和国", "邦联"],
    confederal: ["邦联", "联邦", "联合邦", "同盟"],
    protected: ["保护国", "自治领", "属国", "托管地"],
    theocratic: ["教权国", "神权国", "教国"],
    free: ["自由市", "自由城", "自治市", "自由邦"],
    other: ["国", "邦", "联合体"]
  },
  industrial: {
    imperial: ["帝国", "联邦帝国", "皇朝", "国"],
    royal: ["联合王国", "君主立宪国", "二元君主国", "王国", "王朝", "国", "大"],
    princely: ["大公国", "公国", "侯国", "君合国"],
    republican: ["共和国", "共和", "宪制共和国", "联邦共和国", "民主共和国", "人民共和国"],
    federal: ["联邦", "联邦共和国", "联合共和国", "邦联"],
    confederal: ["邦联", "联邦", "联合邦", "共和邦联"],
    protected: ["保护国", "自治领", "托管地", "海外领地"],
    theocratic: ["教权国", "神权国", "教国"],
    free: ["自由市", "自治市", "自由邦"],
    other: ["国", "共和国", "联邦"]
  },
  modern: {
    imperial: ["帝国", "联邦帝国", "君主国"],
    royal: ["联合王国", "君主立宪国", "二元君主国", "王国", "公国", "大"],
    princely: ["大公国", "公国", "侯国", "君合国"],
    republican: ["共和国", "共和", "宪制共和国", "联邦共和国", "民主共和国", "人民共和国", "共和联盟"],
    federal: ["联邦", "联邦共和国", "联合共和国", "邦联"],
    confederal: ["邦联", "联邦", "联合邦", "共和邦联"],
    protected: ["保护国", "自治领", "托管地", "海外领地"],
    theocratic: ["神权国", "教权国", "宗教共和国"],
    free: ["自由市", "自治市", "自由邦"],
    other: ["国", "共和国", "联邦"]
  }
};
const EMERGENCY_NAME_CHARACTERS = [
  "安",
  "平",
  "新",
  "华",
  "远",
  "宁",
  "云",
  "青",
  "白",
  "霜",
  "明",
  "清",
  "和",
  "永",
  "元",
  "兴",
  "盛",
  "德",
  "泽",
  "林",
  "山",
  "川",
  "城",
  "海",
  "星",
  "月",
  "日",
  "光",
  "金",
  "石",
  "木",
  "水",
  "火",
  "土"
] as const;
const DIGRAPH_VOWELS: Readonly<Record<string, readonly [string, string, string, string, string, string]>> = {
  ch: ["查", "切", "奇", "乔", "楚", "奇"],
  ph: ["法", "费", "菲", "福", "弗", "菲"],
  sh: ["沙", "谢", "希", "肖", "舒", "希"],
  th: ["萨", "塞", "西", "索", "苏", "西"],
  wh: ["瓦", "韦", "维", "沃", "乌", "维"]
};
const CHINESE_DIGITS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"] as const;
const ORDINAL_WORDS: Readonly<Record<string, number>> = {
  first: 1,
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
  eleventh: 11,
  twelfth: 12
};

function normalizeSuggestionKey(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .normalize("NFKC")
    .replace(/[‘’]/gu, "'")
    .replace(/[‐‑‒–—―]/gu, "-")
    .toLowerCase()
    .trim()
    .replace(/\s+/gu, " ");
}

function normalizeCollisionText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ");
}

function collapseAdjacentRepeatedHan(value: string): string {
  const characters: string[] = [];
  for (const character of value) {
    if (characters.at(-1) === character && HAN_CHARACTERS.test(character)) continue;
    characters.push(character);
  }
  return characters.join("");
}

function hasAdjacentRepeatedHan(value: string): boolean {
  return /(.)\1/u.test(value);
}

function combineNameParts(left: string, right: string | undefined): string {
  if (!right) return left;
  if (!left) return right;
  if (left.endsWith(right)) return left;
  let suffix = right;
  while (suffix && left.endsWith(suffix[0])) suffix = suffix.slice(1);
  return collapseAdjacentRepeatedHan(`${left}${suffix}`);
}

function normalizeEntityKey(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ");
}

function normalizePhoneticWord(value: string): string {
  return normalizeSuggestionKey(value).normalize("NFKD").replace(/\p{M}/gu, "").replace(LETTERS_ONLY, "");
}

function addLayer(layers: ChineseNameRuleLayer[], layer: ChineseNameRuleLayer): void {
  if (!layers.includes(layer)) layers.push(layer);
}

function cleanText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  return text || undefined;
}

function compareText(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function addDictionaryEntries(target: Map<string, string>, values: Readonly<Record<string, string>> | undefined): void {
  if (!values) return;
  for (const [source, text] of Object.entries(values)) {
    const key = normalizeSuggestionKey(source);
    const translation = cleanText(text);
    if (key && translation) target.set(key, translation);
  }
}

function createRuntimeDictionary(
  extension: ChineseNameDictionaryExtension | undefined,
  style: ChineseNameStyle
): RuntimeDictionary {
  const names = new Map(Object.entries(COMPLETE_NAME_DICTIONARY));
  const words = new Map(Object.entries(WORD_TRANSLATIONS));
  const typePhrases = new Map(Object.entries(TYPE_PHRASE_TRANSLATIONS));
  addDictionaryEntries(words, style.words);
  addDictionaryEntries(typePhrases, style.typePhrases);
  addDictionaryEntries(names, extension?.names);
  addDictionaryEntries(words, extension?.words);
  addDictionaryEntries(typePhrases, extension?.typePhrases);

  return {
    names,
    words,
    wordKeys: [...words.keys()].sort((a, b) => b.length - a.length),
    typePhrases,
    typePhraseKeys: [...typePhrases.keys()].sort((a, b) => b.length - a.length)
  };
}

function suggestionStyle(value: ChineseNameSuggestionOptions["style"]): ChineseNameStyle {
  return value && typeof value === "object" ? value : resolveChineseNameStyle(value);
}

function createOverrideMap(overrides: ChineseNameOverrides | undefined): ReadonlyMap<string, string> {
  const normalized = new Map<string, string>();
  if (!overrides) return normalized;

  if (typeof (overrides as ReadonlyMap<string, string>).get === "function") {
    for (const [source, text] of overrides as ReadonlyMap<string, string>) {
      const key = normalizeSuggestionKey(source);
      const translation = cleanText(text);
      if (key && translation) normalized.set(key, translation);
    }
    return normalized;
  }

  for (const [source, text] of Object.entries(overrides)) {
    const key = normalizeSuggestionKey(source);
    const translation = cleanText(text);
    if (key && translation) normalized.set(key, translation);
  }
  return normalized;
}

function getManualOverride(run: SuggestionRun, value: string): string | undefined {
  const key = normalizeSuggestionKey(value);
  const text = key ? run.overrides.get(key) : undefined;
  if (text) addLayer(run.layers, "manual-override");
  return text;
}

function buildDisplayName(
  source: ChineseNameSource,
  dictionary: RuntimeDictionary,
  entityType?: ChineseNameEntityType
): string {
  const name = cleanText(source.name);
  if (!name) throw new Error("A Chinese name suggestion needs a non-empty source name");

  const fullName = cleanText(source.fullName);
  if (fullName) return fullName;

  const typePhrase = sourceTypePhrase(source, entityType, dictionary);
  if (!typePhrase) return name;
  const type = typePhrase[0];
  const nameKey = normalizeSuggestionKey(name);
  const typeKey = normalizeSuggestionKey(type);
  return nameKey.endsWith(typeKey) ? name : `${name} ${type}`;
}

function normalizeSource(source: string | ChineseNameSource): ChineseNameSource {
  if (typeof source === "string") return { name: source };
  return source;
}

function manualNameRule(source: ChineseNameSource, run: SuggestionRun): ManualNameRule | undefined {
  return (
    getManualNameRule(run.style.id, run.entityType, source.name) ??
    getManualNameRule(run.style.id, run.entityType, source.fullName ?? "")
  );
}

function entitySemanticName(
  source: ChineseNameSource,
  run: SuggestionRun
): string | undefined {
  const entityType = run.entityType;
  const dictionary: Readonly<Record<string, string>> | undefined =
    entityType === "good"
      ? GOOD_TRANSLATIONS
      : entityType === "biome"
        ? BIOME_TRANSLATIONS
        : entityType === "marker"
          ? MARKER_TRANSLATIONS
          : entityType === "route"
            ? ROUTE_TRANSLATIONS
            : entityType === "culture"
              ? CULTURE_TRANSLATIONS
          : undefined;
  if (!dictionary && entityType !== "marker") return undefined;
  for (const value of [source.name, source.fullName]) {
    const key = normalizeSuggestionKey(value);
    const translation = key ? dictionary?.[key] : undefined;
    if (translation) return translation;
    if (entityType === "marker" && key) {
      const described = /^(.+?)\s+-\s+(.+)$/u.exec(key);
      const descriptor = described ? MARKER_DESCRIPTOR_TRANSLATIONS[described[2] as keyof typeof MARKER_DESCRIPTOR_TRANSLATIONS] : undefined;
      if (described && descriptor) {
        const limit = properNameLimit(
          Math.max(
            1,
            getChineseNameLengthBudget("marker").hardMax - countChineseNameCharacters(descriptor)
          ),
          run
        );
        const proper = described[1].includes(" ")
          ? compactProperPhrase(described[1], limit, run)
          : transliterateWordCompact(described[1], limit, run);
        if (proper) return combineNameParts(proper, descriptor);
      }
      const house = /^house of\s+(.+)$/u.exec(key);
      if (house) {
        const limit = properNameLimit(
          Math.max(1, getChineseNameLengthBudget("marker").hardMax - countChineseNameCharacters("家族")),
          run
        );
        const family = house[1].includes(" ")
          ? compactProperPhrase(house[1], limit, run)
          : transliterateWordCompact(house[1], limit, run);
        if (family) return combineNameParts(family, "家族");
      }
    }
  }
  return undefined;
}

function isGenericSourceType(value: string | undefined, entityType: ChineseNameEntityType | undefined): boolean {
  if (!value || !entityType) return false;
  const key = normalizeSuggestionKey(value);
  return GENERIC_SOURCE_TYPES.has(entityType) && (key === entityType || key === `${entityType}s`);
}

function stripEntityTypeWords(value: string, entityType: ChineseNameEntityType | undefined): string {
  if (!entityType) return value;
  const words = ENTITY_TYPE_WORDS[entityType];
  if (!words?.length) return value;
  const pattern = new RegExp(`(?:^|\\s)(?:${words.map(word => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\s*$`, "iu");
  return value.replace(pattern, "").trim() || value;
}

function prepareSourceForNaming(source: ChineseNameSource, entityType?: ChineseNameEntityType): ChineseNameSource {
  if (!entityType) return source;
  const name = stripEntityTypeWords(source.name, entityType);
  if (entityType !== "regiment") return name === source.name ? source : { ...source, name };

  const ordinal =
    "(?:\\d+(?:st|nd|rd|th)|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|eleventh|twelfth)";
  const extract = (value: string) => {
    const stripped = stripEntityTypeWords(value, "regiment");
    const bracketed = new RegExp(`^(?:${ordinal})\\s*\\((.+)\\)$`, "iu").exec(stripped);
    if (bracketed) return bracketed[1].trim();
    return stripped.replace(new RegExp(`^(?:${ordinal})\\s+`, "iu"), "").trim() || stripped;
  };
  const regimentName = extract(name);
  const fullName = cleanText(source.fullName);
  const regimentFullName = fullName ? extract(fullName) : undefined;
  if (regimentName === source.name && regimentFullName === source.fullName) return source;
  return { ...source, name: regimentName || source.name, fullName: regimentFullName || source.fullName };
}

function lookupWord(dictionary: RuntimeDictionary, word: string, useCompleteDictionary = true): string | undefined {
  const key = normalizeSuggestionKey(word);
  if (!key) return undefined;

  const candidates = [key];
  if (key.endsWith("'s")) candidates.push(key.slice(0, -2));
  if (key.endsWith("ies")) candidates.push(`${key.slice(0, -3)}y`);
  if (key.endsWith("es")) candidates.push(key.slice(0, -2));
  if (key.endsWith("s")) candidates.push(key.slice(0, -1));

  for (const candidate of candidates) {
    const translation = dictionary.words.get(candidate);
    if (translation) return translation;
    const complete = useCompleteDictionary ? dictionary.names.get(candidate) : undefined;
    if (complete) return complete;
  }
  return undefined;
}

function translateOrdinal(word: string): string | undefined {
  const key = normalizeSuggestionKey(word);
  const numeric = /^(\d+)(?:st|nd|rd|th)$/u.exec(key);
  const value = numeric ? Number(numeric[1]) : ORDINAL_WORDS[key];
  if (!Number.isInteger(value) || value < 1 || value > 99) return undefined;
  if (value < 10) return `第${CHINESE_DIGITS[value]}`;
  const tens = Math.floor(value / 10);
  const ones = value % 10;
  return `第${CHINESE_DIGITS[tens]}十${ones ? CHINESE_DIGITS[ones] : ""}`;
}

function lookupTypePhrase(dictionary: RuntimeDictionary, value: string): [string, string] | undefined {
  const key = normalizeSuggestionKey(value);
  if (!key) return undefined;

  const direct = dictionary.typePhrases.get(key);
  if (direct) return [key, direct];
  if (key.endsWith("s")) {
    const singular = key.slice(0, -1);
    const translation = dictionary.typePhrases.get(singular);
    if (translation) return [singular, translation];
  }
  return undefined;
}

function sourceTypePhrase(
  source: ChineseNameSource,
  entityType: ChineseNameEntityType | undefined,
  dictionary: RuntimeDictionary
): [string, string] | undefined {
  const type = cleanText(source.type);
  if (!type || isGenericSourceType(type, entityType)) return undefined;
  return lookupTypePhrase(dictionary, type);
}

interface TypePhraseMatch {
  key: string;
  properName: string;
  translation: string;
}

function parseTypePhrase(displayName: string, dictionary: RuntimeDictionary): TypePhraseMatch | undefined {
  const key = normalizeSuggestionKey(displayName);
  const ofMatch = /^(.+?) of (.+)$/u.exec(key);
  if (ofMatch) {
    const left = lookupTypePhrase(dictionary, ofMatch[1]);
    if (left) return { key: left[0], properName: ofMatch[2], translation: left[1] };

    const right = lookupTypePhrase(dictionary, ofMatch[2]);
    if (right) return { key: right[0], properName: ofMatch[1], translation: right[1] };
  }

  for (const phrase of dictionary.typePhraseKeys) {
    if (key.startsWith(`${phrase} `)) {
      return {
        key: phrase,
        properName: key.slice(phrase.length + 1),
        translation: dictionary.typePhrases.get(phrase)!
      };
    }
    if (key.endsWith(` ${phrase}`)) {
      return {
        key: phrase,
        properName: key.slice(0, -(phrase.length + 1)),
        translation: dictionary.typePhrases.get(phrase)!
      };
    }
  }
  return undefined;
}

function hasTypeEnding(name: string, typeKey: string): boolean {
  const endings = (TYPE_DEDUPLICATION_ENDINGS as Readonly<Record<string, readonly string[]>>)[typeKey];
  return Boolean(endings?.some(ending => name.endsWith(ending)));
}

function appendTypeName(properName: string, match: TypePhraseMatch): string {
  if (!properName) return match.translation;
  if (hasTypeEnding(properName, match.key)) return properName;
  return combineNameParts(properName, match.translation);
}

function isVowel(character: string | undefined): boolean {
  return Boolean(character && VOWEL_CHARACTERS.has(character));
}

function longestVowelAt(word: string, position: number): string | undefined {
  return SORTED_VOWEL_KEYS.find(candidate => word.startsWith(candidate, position));
}

function splitIntervocalicCluster(cluster: string): [coda: string, nextOnset: string] {
  if (!cluster) return ["", ""];
  for (let length = Math.min(cluster.length, 3); length >= 1; length--) {
    const candidate = cluster.slice(-length);
    if (VALID_ONSETS.has(candidate)) return [cluster.slice(0, -length), candidate];
  }
  return [cluster.slice(0, -1), cluster.slice(-1)];
}

function splitSyllables(word: string): Syllable[] {
  const syllables: Syllable[] = [];
  let position = 0;

  while (position < word.length) {
    let nucleusStart = position;
    while (nucleusStart < word.length && !isVowel(word[nucleusStart])) nucleusStart++;

    if (nucleusStart === word.length) {
      syllables.push({ source: word.slice(position), onset: word.slice(position), nucleus: "", coda: "" });
      break;
    }

    const onset = word.slice(position, nucleusStart);
    const nucleus = longestVowelAt(word, nucleusStart);
    if (!nucleus) {
      syllables.push({ source: word.slice(position), onset, nucleus: "", coda: "" });
      break;
    }

    const afterNucleus = nucleusStart + nucleus.length;
    let nextVowel = afterNucleus;
    while (nextVowel < word.length && !isVowel(word[nextVowel])) nextVowel++;

    if (nextVowel === word.length) {
      const coda = word.slice(afterNucleus);
      syllables.push({ source: `${onset}${nucleus}${coda}`, onset, nucleus, coda });
      break;
    }

    const [coda, nextOnset] = splitIntervocalicCluster(word.slice(afterNucleus, nextVowel));
    syllables.push({ source: `${onset}${nucleus}${coda}`, onset, nucleus, coda });
    position = nextVowel - nextOnset.length;
  }

  return syllables;
}

function fallbackCharacters(value: string, run: SuggestionRun): string {
  addLayer(run.layers, "character-fallback");
  return [...value]
    .map(character => {
      const key = normalizePhoneticWord(character);
      return (SINGLE_CHARACTER_FALLBACK as Readonly<Record<string, string>>)[key] ?? "克";
    })
    .join("");
}

function vowelHeadIndex(nucleus: string): number {
  const head = nucleus[0] ?? "";
  return ["a", "e", "i", "o", "u", "y"].indexOf(head);
}

function translateClusterVowel(onset: string, nucleus: string): string | undefined {
  const digraph = DIGRAPH_VOWELS[onset];
  if (digraph) {
    const index = vowelHeadIndex(nucleus);
    if (index >= 0) return digraph[index];
  }

  const cluster = (CONSONANT_CLUSTER_TRANSLATIONS as Readonly<Record<string, string>>)[onset];
  if (!cluster) return undefined;

  const head = nucleus[0];
  if (onset.endsWith("r") || onset.endsWith("l")) {
    const tails: Readonly<Record<string, string>> = { a: "拉", e: "雷", i: "里", o: "罗", u: "鲁", y: "里" };
    return `${cluster}${tails[head] ?? ""}`;
  }

  if (onset.length === 2 && onset.startsWith("s")) {
    const second = onset[1];
    const secondSyllable = SIMPLE_ONSET_VOWEL_SYLLABLES[`${second}${head}`];
    if (secondSyllable) return `${cluster}${secondSyllable}`;
  }

  return `${cluster}${(VOWEL_COMBINATIONS as Readonly<Record<string, string>>)[nucleus] ?? ""}`;
}

function translateCoda(coda: string, run: SuggestionRun): string {
  if (!coda) return "";
  const direct = (CONSONANT_CODA_TRANSLATIONS as Readonly<Record<string, string>>)[coda];
  if (direct) return direct;
  return fallbackCharacters(coda, run);
}

function translateSyllable(syllable: Syllable, run: SuggestionRun): string {
  const override = (PHONETIC_SYLLABLE_OVERRIDES as Readonly<Record<string, string>>)[syllable.source];
  if (override) {
    if (syllable.onset) addLayer(run.layers, "consonant-clusters");
    if (syllable.nucleus) addLayer(run.layers, "vowel-combinations");
    return override;
  }

  if (!syllable.nucleus) return fallbackCharacters(syllable.source, run);

  if (syllable.onset) addLayer(run.layers, "consonant-clusters");
  if ((VOWEL_COMBINATIONS as Readonly<Record<string, string>>)[syllable.nucleus]) {
    addLayer(run.layers, "vowel-combinations");
  }

  let base: string;
  if (!syllable.onset) {
    base =
      (VOWEL_COMBINATIONS as Readonly<Record<string, string>>)[syllable.nucleus] ??
      fallbackCharacters(syllable.nucleus, run);
  } else {
    const simple = SIMPLE_ONSET_VOWEL_SYLLABLES[`${syllable.onset}${syllable.nucleus}`];
    if (simple) {
      base = simple;
    } else if (SIMPLE_VOWEL_HEADS.has(syllable.nucleus)) {
      const simpleHead = syllable.nucleus === "y" ? "i" : syllable.nucleus;
      const simpleOnset = SIMPLE_ONSET_VOWEL_SYLLABLES[`${syllable.onset}${simpleHead}`];
      const cluster = translateClusterVowel(syllable.onset, syllable.nucleus);
      const onsetTranslation =
        cluster ?? (SIMPLE_ONSET_TRANSLATIONS as Readonly<Record<string, string>>)[syllable.onset];
      if (simpleOnset) {
        base = simpleOnset;
      } else if (onsetTranslation) {
        const vowel = (VOWEL_COMBINATIONS as Readonly<Record<string, string>>)[syllable.nucleus];
        base = `${onsetTranslation}${vowel ?? ""}`;
      } else {
        base = `${fallbackCharacters(syllable.onset, run)}${
          (VOWEL_COMBINATIONS as Readonly<Record<string, string>>)[syllable.nucleus]
        }`;
      }
    } else {
      const simpleHead = syllable.nucleus[0] === "y" ? "i" : syllable.nucleus[0];
      const first = SIMPLE_ONSET_VOWEL_SYLLABLES[`${syllable.onset}${simpleHead}`];
      const cluster = translateClusterVowel(syllable.onset, syllable.nucleus);
      const onsetTranslation =
        cluster ?? (SIMPLE_ONSET_TRANSLATIONS as Readonly<Record<string, string>>)[syllable.onset];
      const vowel = (VOWEL_COMBINATIONS as Readonly<Record<string, string>>)[syllable.nucleus];
      base = first ?? `${onsetTranslation ?? fallbackCharacters(syllable.onset, run)}${vowel ?? ""}`;
    }
  }

  return `${base}${translateCoda(syllable.coda, run)}`;
}

function transliterateWord(word: string, run: SuggestionRun): string {
  const phonetic = normalizePhoneticWord(word);
  if (!phonetic) return fallbackCharacters(word, run);

  const syllables = splitSyllables(phonetic);
  if (!syllables.length) return fallbackCharacters(phonetic, run);
  return syllables.map(syllable => translateSyllable(syllable, run)).join("");
}

function buildFirstClusterRecombinationStem(
  stem: string,
  sourceName: string,
  run: SuggestionRun
): string | undefined {
  if (!sourceName || HAN_CHARACTERS.test(sourceName)) return undefined;
  const phonetic = normalizePhoneticWord(sourceName);
  const syllables = splitSyllables(phonetic);
  if (syllables.length < 2) return undefined;

  const first = syllables[0];
  const second = syllables[1];
  if (!first.onset || !second.onset || first.onset === second.onset) return undefined;

  const recombined = [
    { ...first, onset: second.onset },
    { ...second, onset: first.onset },
    ...syllables.slice(2)
  ];
  const text = recombined.map(syllable => translateSyllable(syllable, run)).join("");
  const original = [...stem];
  const candidate = [...text];
  if (
    !text ||
    text === stem ||
    hasAdjacentRepeatedHan(text) ||
    !candidate.every(character => HAN_CHARACTERS.test(character)) ||
    !candidate.some((character, index) => character === original[index])
  ) {
    return undefined;
  }
  return text;
}

export function buildFirstClusterRecombinationVariants(
  stem: string,
  sourceName: string,
  options: ChineseNameSuggestionOptions
): string[] {
  const style = suggestionStyle(options.style);
  const run: SuggestionRun = {
    dictionary: createRuntimeDictionary(options.dictionary, style),
    overrides: createOverrideMap(options.overrides),
    layers: [],
    style,
    entityType: options.entityType
  };
  const text = buildFirstClusterRecombinationStem(stem, sourceName, run);
  return text ? [text] : [];
}

function translateCompoundRoots(word: string, run: SuggestionRun): string | undefined {
  const key = normalizeSuggestionKey(word);
  if (key.length < 5) return undefined;

  const parts: string[] = [];
  let position = 0;
  while (position < key.length) {
    const remaining = key.slice(position);
    const match = run.dictionary.wordKeys.find(candidate => candidate.length >= 3 && remaining.startsWith(candidate));
    if (!match) break;
    parts.push(run.dictionary.words.get(match)!);
    position += match.length;
  }

  if (!parts.length) return undefined;
  return `${parts.join("")}${position < key.length ? transliterateWord(key.slice(position), run) : ""}`;
}

function translateProperPhrase(phrase: string, run: SuggestionRun): string {
  const cleaned = cleanText(phrase);
  if (!cleaned) return "";
  if (HAN_CHARACTERS.test(cleaned)) return cleaned;

  const manual = getManualOverride(run, cleaned);
  if (manual) return manual;

  const normalized = normalizeSuggestionKey(cleaned);
  const complete = run.dictionary.names.get(normalized);
  if (complete) {
    addLayer(run.layers, "complete-dictionary");
    return complete;
  }

  const standaloneType = run.dictionary.typePhrases.get(normalized);
  if (standaloneType) {
    addLayer(run.layers, "type-phrase");
    return standaloneType;
  }

  const words = normalized.split(/[\s-]+/u).filter(Boolean);
  const translated = words.flatMap(word => {
    if (DROPPED_PROPER_NAME_WORDS.has(word)) return [];

    const manualWord = getManualOverride(run, word);
    if (manualWord) return [manualWord];

    const ordinal = translateOrdinal(word);
    if (ordinal) {
      addLayer(run.layers, "roots");
      return [ordinal];
    }

    const semantic = lookupWord(run.dictionary, word);
    if (semantic) {
      addLayer(run.layers, "roots");
      return [semantic];
    }

    const compound = translateCompoundRoots(word, run);
    if (compound) {
      addLayer(run.layers, "roots");
      return [compound];
    }
    return [transliterateWord(word, run)];
  });

  return translated.join("");
}

const ANALYZED_MODIFIER_ENTITY_TYPES = new Set<ChineseNameEntityType>([
  "province",
  "burg",
  "river",
  "route",
  "zone",
  "feature",
  "market"
]);

function translateAnalyzedHead(head: string, maxCharacters: number, run: SuggestionRun): string {
  const parts: string[] = [];
  for (const word of head.split(/\s+/u).filter(Boolean)) {
    const remaining = Math.max(1, maxCharacters - countChineseNameCharacters(parts.join("")));
    let piece: string | undefined;
    if (!SOURCE_STRUCTURAL_WORDS.has(word)) {
      const manual = getManualOverride(run, word);
      const semantic = manual ?? lookupWord(run.dictionary, word);
      piece = semantic ?? translateCompoundRoots(word, run);
    }
    piece ??= transliterateWordCompact(word, remaining, run);
    if (!piece) continue;
    const candidate = parts.join("") + piece;
    if (countChineseNameCharacters(candidate) > maxCharacters) break;
    parts.push(piece);
  }
  return parts.join("");
}

function buildAnalyzedModifierName(
  source: ChineseNameSource,
  displayName: string,
  run: SuggestionRun
): string | undefined {
  if (!run.entityType || !ANALYZED_MODIFIER_ENTITY_TYPES.has(run.entityType)) return undefined;
  const analyzed = analyzeSourceName(displayName, run.entityType);
  if (!analyzed.modifiers.length || !analyzed.head) return undefined;

  const suffix = preferredSuffix(source, run);
  const suffixCharacters = countChineseNameCharacters(suffix ?? "");
  const budget = getChineseNameLengthBudget(run.entityType).softMax;
  const headLimit = properNameLimit(Math.max(1, budget - suffixCharacters), run);
  const head = translateAnalyzedHead(analyzed.head, headLimit, run);
  if (!head) return undefined;
  const text = appendNativeSuffix(`${analyzed.modifierTranslations.join("")}${head}`, suffix);
  return isAllowedCandidate(text, run) ? text : undefined;
}

function stableIndex(value: string, length: number): number {
  let hash = 0;
  for (const character of value) hash = (hash * 31 + character.codePointAt(0)!) >>> 0;
  return length ? hash % length : 0;
}

function stableSuffixIndex(value: string, length: number): number {
  let hash = 2166136261;
  for (const character of value) {
    hash ^= character.codePointAt(0)!;
    hash = Math.imul(hash, 16777619);
  }
  return length ? (hash >>> 0) % length : 0;
}

function preferredSuffixes(run: SuggestionRun): readonly string[] {
  if (!run.entityType) return [];
  return run.style.suffixes[run.entityType] ?? [];
}

function hasPreferredEnding(text: string, run: SuggestionRun): boolean {
  return preferredSuffixes(run).some(suffix => text.endsWith(suffix));
}

function semanticSuffixOptions(source: ChineseNameSource, run: SuggestionRun): readonly string[] {
  const suffixes = preferredSuffixes(run);
  if (run.entityType === "regiment") {
    const isFleet = /\b(?:fleet|naval|ship)\b/u.test(sourceRoleText(source));
    const compatible = suffixes.filter(suffix =>
      isFleet ? /舰|舟|船|水师/u.test(suffix) : !/舰|舟|船|水师/u.test(suffix)
    );
    return compatible.length ? compatible : suffixes;
  }
  if (run.entityType !== "route") return suffixes;
  const roles = new Set(semanticRoles(source, run.entityType));
  const preferredByRole = [
    ...(roles.has("lane") ? [["巷", "道", "路", "径"]] : []),
    ...(roles.has("route") || roles.has("path") || roles.has("way")
      ? [["步道", "小径", "径", "驿路", "商路", "公路", "大道", "路", "道"]]
      : []),
    ...(roles.has("rail") ? [["铁路"]] : []),
    ...(roles.has("highway") ? [["高速公路", "高速路", "公路", "大道"]] : [])
  ].flat();
  const compatible = preferredByRole.filter(candidate => suffixes.includes(candidate));
  return compatible.length ? compatible : suffixes;
}

function preferredSuffix(source: ChineseNameSource, run: SuggestionRun): string | undefined {
  if (run.entityType === "regiment") {
    return regimentUnitTitle(
      run.style.id,
      sourceRoleText(source),
      `${source.fullName ?? ""}|${source.name}`
    );
  }
  const suffixes = semanticSuffixOptions(source, run);
  if (!suffixes.length) return undefined;
  const key = `${source.fullName ?? ""}|${source.name}|${run.entityType}`;
  return suffixes[stableSuffixIndex(key, suffixes.length)];
}

function sourceRoleText(source: ChineseNameSource): string {
  return normalizeSuggestionKey(`${source.name} ${source.fullName ?? ""} ${source.type ?? ""}`);
}

function semanticRoles(source: ChineseNameSource, entityType: ChineseNameEntityType): string[] {
  const roles: string[] = [];
  const add = (role: string | undefined) => {
    const normalized = normalizeSuggestionKey(role);
    if (normalized && !roles.includes(normalized)) roles.push(normalized);
  };
  const text = sourceRoleText(source);
  const contextRole = cleanText(source.context?.role);
  const sourceType = cleanText(source.context?.sourceType) ?? cleanText(source.type);

  add(sourceType);

  if (entityType === "burg") {
    if (/\b(?:port|harbou?r|haven|dock|wharf)\b/u.test(text)) add("port");
    if (/\b(?:gate|pass)\b/u.test(text)) add("gate");
    if (/\b(?:station|terminus)\b/u.test(text)) add("station");
    if (/\bford\b/u.test(text)) add("ford");
    if (/\bbridge\b/u.test(text)) add("bridge");
    if (/\bcapital\b/u.test(text)) add("capital");
  } else if (entityType === "route") {
    if (/\b(?:highway|motorway|expressway|freeway)\b/u.test(text)) add("highway");
    if (/\b(?:railway|rail)\b/u.test(text)) add("rail");
    if (/\broad\b/u.test(text)) add("road");
    if (/\bway\b/u.test(text)) add("way");
    if (/\bpath\b/u.test(text)) add("path");
    if (/\b(?:route|trail)\b/u.test(text)) add("route");
    if (/\blane\b/u.test(text)) add("lane");
  } else if (entityType === "river") {
    if (/\b(?:brook|stream|creek)\b/u.test(text)) add("stream");
    if (/\briver\b/u.test(text)) add("river");
  } else if (entityType === "religion") {
    if (/\b(?:spirits|gods|deities)\b/u.test(text)) add("deity");
    if (/\bdruids?\b/u.test(text)) add("druid");
    if (/\b(?:beliefs|totems|forefathers)\b/u.test(text)) add("folk");
    if (/\bpantheon\b/u.test(text)) add("pantheon");
  } else if (entityType === "regiment") {
    if (/\bfleet\b/u.test(text)) add("fleet");
    else add("regiment");
  }

  add(contextRole);
  return roles;
}

function stateFormFamily(typeKey: string | undefined, source: ChineseNameSource): StateFormFamily | undefined {
  if (typeKey && STATE_FORM_FAMILIES[typeKey]) return STATE_FORM_FAMILIES[typeKey];
  const text = sourceRoleText(source);
  for (const [form, family] of STATE_FORM_KEYS) {
    if (text.includes(form)) return family;
  }
  if (/\b(?:university|hospital|parliament|museum|company|guild|cult)\b/u.test(text)) return undefined;
  return typeKey ? undefined : "other";
}

function stateTitleCandidates(
  source: ChineseNameSource,
  run: SuggestionRun,
  typeMatch?: TypePhraseMatch
): readonly string[] {
  if (run.entityType !== "state") return [];
  const family = stateFormFamily(typeMatch?.key, source);
  if (!family) return [];
  const titles = [...(typeMatch?.translation ? [typeMatch.translation] : []), ...(STATE_TITLES[run.style.register][family] ?? [])];
  const unique = [...new Set(titles.filter(Boolean))];
  if (!unique.length) return [];
  const key = `${source.fullName ?? ""}|${source.name}|state-title|${run.style.id}`;
  const start = stableIndex(key, unique.length);
  return [...unique.slice(start), ...unique.slice(0, start)];
}

function applyStateTitle(stem: string, title: string, run: SuggestionRun): string {
  if (title === "大") {
    const dynasticStem =
      run.style.tradition === "chinese"
        ? ([...stem].filter(character => HAN_CHARACTERS.test(character)).at(-1) ?? stem)
        : stem;
    return `大${dynasticStem}`;
  }
  return appendNativeSuffix(stem, title);
}

function nativeSuffixCandidates(
  source: ChineseNameSource,
  run: SuggestionRun,
  typeMatch?: TypePhraseMatch
): readonly string[] {
  if (!run.entityType) return [];
  const candidates: string[] = [];
  const add = (suffix: string | undefined) => {
    const value = cleanText(suffix);
    if (value && !candidates.includes(value)) candidates.push(value);
  };

  if (run.entityType === "state") {
    for (const title of stateTitleCandidates(source, run, typeMatch)) add(title);
    if (candidates.length) return candidates;
  }

  if (typeMatch?.translation) {
    add(typeMatch.translation);
    return candidates;
  }

  const rules = run.style.nativeSuffixRules?.[run.entityType];
  if (rules) {
    const roles = semanticRoles(source, run.entityType);
    for (const role of roles) {
      for (const suffix of rules[role] ?? []) add(suffix);
    }
    const hasSpecificRole = roles.some(role => SPECIFIC_NAME_ROLES.has(role));
    if (!hasSpecificRole || !candidates.length) {
      for (const suffix of rules.default ?? []) add(suffix);
    }
  }

  if (candidates.length) return candidates;
  for (const suffix of preferredSuffixes(run)) add(suffix);
  return candidates;
}

const ROLE_ENDINGS: Readonly<Partial<Record<ChineseNameEntityType, readonly string[]>>> = {
  state: [
    "联合王国",
    "二元君主国",
    "君主立宪国",
    "宪制共和国",
    "联邦共和国",
    "民主共和国",
    "人民共和国",
    "共和联盟",
    "联合共和国",
    "共和邦联",
    "自由城",
    "自由邦",
    "自治市",
    "自治领",
    "保护国",
    "托管地",
    "海外领地",
    "神权国",
    "教权国",
    "君主国",
    "联邦帝国",
    "共和国",
    "共和",
    "联邦",
    "邦联",
    "盟邦",
    "联合邦",
    "同盟",
    "皇朝",
    "王朝",
    "汗国",
    "教国",
    "属国",
    "公国",
    "侯国",
    "君国",
    "君合国",
    "王邦",
    "帝国",
    "王国",
    "朝",
    "国",
    "邦",
    "盟"
  ],
  province: ["省", "州", "郡", "府", "县", "区", "领"],
  burg: ["城", "镇", "堡", "村", "港", "寨", "关", "驿", "市"],
  river: ["河", "江", "溪", "川", "渠"],
  route: ["道", "路", "街", "桥", "关", "线"],
  feature: ["山", "湖", "谷", "林", "峰", "原", "湾", "岛", "海", "洋", "丘", "岭", "崖", "漠"],
  marker: ["山", "湖", "谷", "林", "峰", "港", "城", "关", "站", "台", "亭"],
  zone: ["区", "带", "省", "州", "郡", "边", "地", "境"],
  journey: ["行记", "远行", "之旅", "远征", "航路", "航线", "之行"],
  market: ["市", "集", "港市"],
  religion: ["教会", "教团", "教派", "教", "宗"],
  regiment: ["团", "军", "营", "卫队", "舰队"]
};

function hasRoleEnding(text: string, entityType: ChineseNameEntityType): boolean {
  return Boolean(ROLE_ENDINGS[entityType]?.some(ending => text.endsWith(ending)));
}

const STATE_TITLE_KEYS = [...new Set(ROLE_ENDINGS.state ?? [])].sort(
  (left, right) => countChineseNameCharacters(right) - countChineseNameCharacters(left)
);

const ENTITY_ENDINGS_CACHE = new WeakMap<
  ChineseNameStyle,
  Map<ChineseNameEntityType, readonly string[]>
>();
const CONSERVATIVE_STEM_ENDING_EXCLUSIONS = new Set(["塞"]);

function entityEndings(entityType: ChineseNameEntityType, style: ChineseNameStyle): readonly string[] {
  const cachedByType = ENTITY_ENDINGS_CACHE.get(style);
  const cached = cachedByType?.get(entityType);
  if (cached) return cached;

  const endings = new Set<string>();
  for (const ending of ROLE_ENDINGS[entityType] ?? []) endings.add(ending);
  for (const ending of style.suffixes[entityType] ?? []) endings.add(ending);
  for (const rules of Object.values(style.nativeSuffixRules?.[entityType] ?? {})) {
    for (const ending of rules ?? []) endings.add(ending);
  }
  for (const ending of ENTITY_ENDING_OVERRIDES[entityType] ?? []) endings.add(ending);
  if (entityType === "regiment") {
    for (const ending of REGIMENT_UNIT_TITLE_ENDINGS) endings.add(ending);
  }
  for (const ending of Object.values(style.typePhrases)) endings.add(ending);
  for (const ending of Object.values(TYPE_PHRASE_TRANSLATIONS)) endings.add(ending);
  if (entityType === "culture") {
    for (const ending of style.cultureEndings ?? []) endings.add(ending);
  }
  if (entityType === "state") {
    for (const titles of Object.values(STATE_TITLES[style.register])) {
      for (const title of titles ?? []) endings.add(title);
    }
  }
  const sorted = [...endings]
    .filter(Boolean)
    .sort((left, right) => countChineseNameCharacters(right) - countChineseNameCharacters(left));
  const byType = cachedByType ?? new Map<ChineseNameEntityType, readonly string[]>();
  ENTITY_ENDINGS_CACHE.set(style, byType);
  byType.set(entityType, sorted);
  return sorted;
}

function entityEndingFor(
  text: string,
  entityType: ChineseNameEntityType,
  style: ChineseNameStyle
): string | undefined {
  const normalized = normalizeCollisionText(text);
  return entityEndings(entityType, style).find(ending => normalized.endsWith(ending));
}

function collisionEntityEndingFor(
  text: string,
  entityType: ChineseNameEntityType,
  style: ChineseNameStyle
): string | undefined {
  const ending = entityEndingFor(text, entityType, style);
  return ending && !CONSERVATIVE_STEM_ENDING_EXCLUSIONS.has(ending) ? ending : undefined;
}

function stateTitleKey(text: string): string {
  const normalized = normalizeCollisionText(text);
  const title = STATE_TITLE_KEYS.find(candidate => normalized.endsWith(candidate));
  if (title) return title;
  return normalized.startsWith("大") ? "大" : normalized;
}

function hybridPrefixAllowed(run: SuggestionRun): boolean {
  if (!run.style.hybrid || !run.entityType || !ROLE_ENDINGS[run.entityType]) return false;
  return !run.style.hybridPrefixEntities || run.style.hybridPrefixEntities.includes(run.entityType);
}

function mixedPrefix(source: ChineseNameSource, run: SuggestionRun): string {
  if (!hybridPrefixAllowed(run)) return "";
  return HYBRID_PREFIXES[stableIndex(`${source.fullName ?? ""}|${source.name}`, HYBRID_PREFIXES.length)];
}

function appendPreferredSuffix(text: string, source: ChineseNameSource, run: SuggestionRun): string {
  if (!text || hasPreferredEnding(text, run)) return text;
  const suffix = preferredSuffix(source, run);
  return combineNameParts(text, suffix);
}

function decorateStyledProperName(text: string, source: ChineseNameSource, run: SuggestionRun): string {
  if (!text || !run.entityType || !ROLE_ENDINGS[run.entityType]) return text;

  const budget = getChineseNameLengthBudget(run.entityType);
  let decorated = text;
  if (hybridPrefixAllowed(run)) {
    const prefix = mixedPrefix(source, run);
    const prefixed = combineNameParts(prefix, text);
    if (countChineseNameCharacters(prefixed) <= budget.softMax) {
      addLayer(run.layers, "roots");
      decorated = prefixed;
    }
  }

  if (hasRoleEnding(decorated, run.entityType)) return decorated;
  const suffix = preferredSuffix(source, run);
  const candidate = combineNameParts(decorated, suffix);
  if (suffix && countChineseNameCharacters(candidate) <= budget.softMax) {
    addLayer(run.layers, "type-phrase");
    return candidate;
  }
  return decorated;
}

function transliterateWordCompact(word: string, maxCharacters: number, run: SuggestionRun): string {
  const phonetic = normalizePhoneticWord(word);
  if (!phonetic) return fallbackCharacters(word, run);

  const syllables = splitSyllables(phonetic);
  if (!syllables.length) return fallbackCharacters(phonetic, run);

  const targetCharacters =
    run.style.properNameMode === "semantic-first"
      ? Math.max(1, Math.ceil(maxCharacters / 2))
      : Math.max(1, maxCharacters);
  const minimumCharacters = run.style.maxProperNameCharacters ? Math.min(2, targetCharacters) : 1;
  let result = "";
  for (const syllable of syllables) {
    const piece = translateSyllable(syllable, run);
    if (
      !result &&
      run.style.properNameMode === "semantic-first" &&
      countChineseNameCharacters(piece) > targetCharacters
    ) {
      addLayer(run.layers, "length-compression");
      return fallbackCharacters(phonetic.slice(0, minimumCharacters), run);
    }
    const candidate = `${result}${piece}`;
    if (result && countChineseNameCharacters(candidate) > targetCharacters) {
      const resultCharacters = countChineseNameCharacters(result);
      if (
        (run.style.maxProperNameCharacters && resultCharacters < targetCharacters) ||
        resultCharacters < minimumCharacters
      ) {
        const shortened = translateSyllable({ ...syllable, coda: "" }, run);
        if (countChineseNameCharacters(`${result}${shortened}`) <= targetCharacters) result += shortened;
      }
      if (countChineseNameCharacters(result) < minimumCharacters) {
        const fallback = fallbackCharacters(syllable.onset[0] ?? syllable.nucleus[0] ?? syllable.source[0] ?? "", run);
        if (countChineseNameCharacters(`${result}${fallback}`) <= targetCharacters) result += fallback;
      }
      addLayer(run.layers, "length-compression");
      break;
    }
    result = candidate;
  }
  return result || transliterateWord(phonetic, run);
}

/** Compress by complete semantic roots or complete syllables. No Han substring is ever sliced. */
function compactProperPhrase(
  phrase: string,
  maxCharacters: number,
  run: SuggestionRun,
  useCompleteDictionary = true
): string {
  const cleaned = cleanText(phrase);
  if (!cleaned) return "";
  if (HAN_CHARACTERS.test(cleaned)) return cleaned;

  const manual = getManualOverride(run, cleaned);
  if (manual) return manual;

  const normalized = normalizeSuggestionKey(cleaned);
  const complete = useCompleteDictionary ? run.dictionary.names.get(normalized) : undefined;
  if (complete) {
    addLayer(run.layers, "complete-dictionary");
    return complete;
  }

  const words = normalized.split(/[\s-]+/u).filter(Boolean);
  const parts: string[] = [];
  for (const word of words) {
    if (DROPPED_PROPER_NAME_WORDS.has(word)) continue;

    const manualWord = getManualOverride(run, word);
    const ordinal = translateOrdinal(word);
    const semantic = manualWord ?? ordinal ?? lookupWord(run.dictionary, word, useCompleteDictionary);
    let piece = semantic;
    if (piece) {
      addLayer(run.layers, "roots");
    } else {
      piece = translateCompoundRoots(word, run);
      if (piece) {
        addLayer(run.layers, "roots");
      } else {
        const remaining = Math.max(1, maxCharacters - countChineseNameCharacters(parts.join("")));
        piece = transliterateWordCompact(word, remaining, run);
      }
    }
    if (!piece) continue;

    const candidate = parts.join("") + piece;
    if (parts.length && countChineseNameCharacters(candidate) > maxCharacters) {
      addLayer(run.layers, "length-compression");
      break;
    }
    parts.push(piece);
  }

  return collapseAdjacentRepeatedHan(parts.join("") || transliterateWordCompact(normalized, maxCharacters, run));
}

function properNameLimit(targetCharacters: number, run: SuggestionRun): number {
  const styleLimit = run.entityType ? run.style.maxProperNameCharacters?.[run.entityType] : undefined;
  const normalizedLimit =
    typeof styleLimit === "number" && Number.isFinite(styleLimit)
      ? Math.max(1, Math.floor(styleLimit))
      : targetCharacters;
  return Math.max(1, Math.min(targetCharacters, normalizedLimit));
}

function countProperNameCharacters(
  text: string,
  source: ChineseNameSource,
  displayName: string,
  run: SuggestionRun
): number {
  if (!run.entityType) return countChineseNameCharacters(text);
  const typeMatch = parseTypePhrase(displayName, run.dictionary);
  if (typeMatch?.translation && text.endsWith(typeMatch.translation)) {
    return Math.max(0, countChineseNameCharacters(text) - countChineseNameCharacters(typeMatch.translation));
  }
  const translatedType = sourceTypePhrase(source, run.entityType, run.dictionary)?.[1];
  if (translatedType && text.endsWith(translatedType)) {
    return Math.max(0, countChineseNameCharacters(text) - countChineseNameCharacters(translatedType));
  }
  const roleEnding = [...(ROLE_ENDINGS[run.entityType] ?? [])]
    .filter(ending => text.endsWith(ending))
    .sort((left, right) => countChineseNameCharacters(right) - countChineseNameCharacters(left))[0];
  return Math.max(0, countChineseNameCharacters(text) - countChineseNameCharacters(roleEnding ?? ""));
}

function hasDisallowedTerm(text: string, run: SuggestionRun): boolean {
  const normalized = normalizeCollisionText(text);
  return Boolean(
    run.style.disallowedTerms?.some(term => {
      const normalizedTerm = normalizeCollisionText(term);
      return normalizedTerm && normalized.includes(normalizedTerm);
    })
  );
}

function generatedProperStem(text: string, run: SuggestionRun): string {
  if (!run.entityType) return normalizeCollisionText(text);
  let value = normalizeCollisionText(text);
  if (run.entityType === "regiment") value = value.replace(/^第[零一二三四五六七八九十百\d]+/u, "");
  if (run.entityType === "state" && value.startsWith("大") && value.length > 1) value = value.slice(1);
  const suffix = entityEndingFor(value, run.entityType, run.style);
  return (suffix ? value.slice(0, -suffix.length) : value).trim();
}

function hasUsableProperStem(text: string, run: SuggestionRun): boolean {
  const stem = generatedProperStem(text, run);
  return Boolean(stem && !GENERIC_PROPER_STEMS.has(stem));
}

function hasRequiredEntityEnding(text: string, run: SuggestionRun): boolean {
  if (!run.entityType || !preferredSuffixes(run).length) return true;
  if (run.entityType === "state" && /^大[\p{Script=Han}]$/u.test(text)) return true;
  return Boolean(entityEndingFor(text, run.entityType, run.style));
}

function isAllowedCandidate(text: string, run: SuggestionRun): boolean {
  if (!run.entityType || !cleanText(text)) return false;
  const assessment = assessChineseNameLength(text, run.entityType);
  return (
    assessment.charCount > 0 &&
    !assessment.belowSoft &&
    !assessment.overHard &&
    !hasAdjacentRepeatedHan(text) &&
    hasUsableProperStem(text, run) &&
    !hasDisallowedTerm(text, run) &&
    !/·/u.test(text) &&
    !/\d+$/u.test(text)
  );
}

function addUniqueCandidate(candidates: string[], text: string): void {
  const value = collapseAdjacentRepeatedHan(normalizeCollisionText(text));
  const normalized = normalizeCollisionText(value);
  if (!normalized || candidates.some(candidate => normalizeCollisionText(candidate) === normalized)) return;
  candidates.push(value);
}

interface TextStemParts {
  prefix: string;
  stem: string;
  suffix: string;
}

function splitTextStem(text: string, run: SuggestionRun): TextStemParts | undefined {
  if (!run.entityType) return undefined;
  let rest = normalizeCollisionText(text);
  let prefix = "";

  if (run.entityType === "regiment") {
    const ordinal = /^(第[零一二三四五六七八九十百]+)(.*)$/u.exec(rest);
    if (ordinal) {
      prefix = ordinal[1];
      rest = ordinal[2];
    }
  }

  if (run.entityType === "state" && rest.startsWith("大") && rest.length > 1) {
    prefix += "大";
    rest = rest.slice(1);
  }

  const suffix = entityEndingFor(rest, run.entityType, run.style) ?? "";
  const stem = suffix ? rest.slice(0, -suffix.length) : rest;
  if (!stem) return undefined;
  return { prefix, stem, suffix };
}

function buildCollisionVariants(
  candidates: LocalizedName[],
  run: SuggestionRun,
  seed: string,
  characterUse?: ReadonlyMap<string, number>
): LocalizedName[] {
  if (!run.entityType || !COLLISION_VARIANT_ENTITY_TYPES.has(run.entityType)) {
    return [];
  }

  const variants: LocalizedName[] = [];
  const seen = new Set(candidates.map(candidate => normalizeCollisionText(candidate.text)));
  const baseStep = Math.max(1, Math.ceil(candidates.length / 8));
  const bases = candidates.filter((_, index) => index % baseStep === 0).slice(0, 8);
  const hardMax = getChineseNameLengthBudget(run.entityType).hardMax;
  const maximumVariants = 1024;
  const addText = (base: LocalizedName, text: string) => {
    const normalized = normalizeCollisionText(text);
    if (!normalized || seen.has(normalized) || !isAllowedCandidate(text, run)) return;
    seen.add(normalized);
    variants.push({ ...base, text });
  };
  const addPrefix = (base: LocalizedName, prefix: string) => {
    const parts = splitTextStem(base.text, run);
    if (!parts) return;
    const fixed = combineNameParts(parts.prefix, prefix);
    const fixedLength = countChineseNameCharacters(fixed) + countChineseNameCharacters(parts.suffix);
    const availableStem = Math.max(0, hardMax - fixedLength);
    if (!availableStem) return;
    const stem = [...parts.stem].slice(0, availableStem).join("");
    const text = `${fixed}${stem}${parts.suffix}`;
    addText(base, text);
  };

  const protectedByLibrary = bases.some(base => {
    const rule = manualNameRule({ name: base.sourceName ?? "", fullName: base.sourceFullName }, run);
    return Boolean(rule && !rule.reviewed);
  });
  if (protectedByLibrary) return [];

  for (const base of bases) {
    if (variants.length >= maximumVariants) break;
    const parts = splitTextStem(base.text, run);
    if (!parts) continue;
    const stemVariants = buildSyllableVariants(parts.stem, {
      styleId: run.style.id,
      entityType: run.entityType,
      sourceName: base.sourceName ?? "",
      entityKey: seed,
      characterUse,
      limit: maximumVariants
    });
    for (const stem of stemVariants) {
      if (variants.length >= maximumVariants) break;
      addText(base, `${parts.prefix}${stem}${parts.suffix}`);
    }
  }

  for (const base of bases) {
    if (variants.length >= maximumVariants) break;
    const parts = splitTextStem(base.text, run);
    if (!parts) continue;
    const moveVariants = buildPartialSyllableMoveVariants(parts.stem, {
      styleId: run.style.id,
      entityType: run.entityType,
      sourceName: base.sourceName ?? "",
      entityKey: seed,
      characterUse,
      limit: maximumVariants
    });
    for (const stem of moveVariants) {
      if (variants.length >= maximumVariants) break;
      addText(base, `${parts.prefix}${stem}${parts.suffix}`);
    }
  }

  for (const base of bases) {
    if (variants.length >= maximumVariants) break;
    const parts = splitTextStem(base.text, run);
    if (!parts) continue;
    const recombined = buildFirstClusterRecombinationStem(parts.stem, base.sourceName ?? "", run);
    if (recombined) addText(base, `${parts.prefix}${recombined}${parts.suffix}`);
  }

  for (const prefix of COLLISION_VARIANT_PREFIXES) {
    if (variants.length >= maximumVariants) break;
    for (const base of bases) {
      if (variants.length >= maximumVariants) break;
      if (!base.text.startsWith(prefix)) addPrefix(base, prefix);
    }
  }

  const paired = COLLISION_VARIANT_PREFIXES.slice(0, 20);
  for (const first of paired) {
    if (variants.length >= maximumVariants) break;
    for (const second of paired) {
      if (variants.length >= maximumVariants) break;
      if (first === second) continue;
      for (const base of bases) {
        if (variants.length >= maximumVariants) break;
        if (!base.text.startsWith(`${first}${second}`)) addPrefix(base, `${first}${second}`);
      }
    }
  }
  return variants;
}

function appendNativeSuffix(stem: string, suffix: string | undefined): string {
  if (!suffix || stem.endsWith(suffix)) return stem;
  return combineNameParts(stem, suffix);
}

function buildCultureCandidates(source: ChineseNameSource, run: SuggestionRun): string[] {
  if (run.entityType !== "culture") return [];
  const candidates: string[] = [];
  const key = `${source.fullName ?? ""}|${source.name}|culture|${run.style.id}`;

  if (run.style.namingSystem === "chinese-native") {
    const stems = run.style.cultureStems ?? run.style.placeStems ?? [];
    const endings = run.style.cultureEndings ?? ["人"];
    if (!stems.length || !endings.length) return [];
    const stemStart = stableIndex(key, stems.length);
    const endingStart = stableIndex(`${key}|ending`, endings.length);
    for (let offset = 0; offset < Math.min(stems.length * endings.length, 64); offset++) {
      const stem = stems[(stemStart + offset) % stems.length];
      const ending = endings[(endingStart + offset) % endings.length];
      addUniqueCandidate(candidates, `${stem}${ending}`);
    }
    return candidates;
  }

  const phonetic = HAN_CHARACTERS.test(source.name)
    ? normalizeCollisionText(source.name)
    : transliterateWord(source.name, run);
  addUniqueCandidate(candidates, phonetic);
  for (const ending of run.style.cultureEndings ?? []) addUniqueCandidate(candidates, `${phonetic}${ending}`);
  return candidates;
}

function regimentOrdinal(source: ChineseNameSource): string | undefined {
  const text = normalizeSuggestionKey(`${source.name} ${source.fullName ?? ""}`);
  const numeric = /\b(\d+)(?:st|nd|rd|th)\b/u.exec(text)?.[1];
  if (numeric) return translateOrdinal(`${numeric}th`);
  const word = text.split(" ").find(part => ORDINAL_WORDS[part]);
  return word ? translateOrdinal(word) : undefined;
}

function buildChineseNativeCandidates(source: ChineseNameSource, displayName: string, run: SuggestionRun): string[] {
  if (run.style.namingSystem !== "chinese-native" || !run.entityType) return [];
  if (!CHINESE_NATIVE_ENTITY_TYPES.has(run.entityType) || run.entityType === "culture") return [];

  const stems = run.style.nativeStems?.[run.entityType] ?? run.style.placeStems ?? [];
  if (!stems.length) return [];
  const key = `${source.fullName ?? ""}|${source.name}|${run.entityType}|${run.style.id}`;
  const candidates: string[] = [];
  const typeMatch = parseTypePhrase(displayName, run.dictionary);
  const suffixes = nativeSuffixCandidates(source, run, typeMatch);
  if (!suffixes.length) return [];
  const stemStart = stableIndex(key, stems.length);
  const suffixStart = run.entityType === "state" ? 0 : stableIndex(`${key}|suffix`, suffixes.length);
  const ordinal = run.entityType === "regiment" ? regimentOrdinal(source) : undefined;

  for (let offset = 0; offset < Math.min(stems.length, 160); offset++) {
    const stem = stems[(stemStart + offset) % stems.length];
    const suffix = suffixes[(suffixStart + offset) % suffixes.length];
    const base = run.entityType === "state" ? applyStateTitle(stem, suffix, run) : appendNativeSuffix(stem, suffix);
    addUniqueCandidate(candidates, ordinal ? `${ordinal}${base}` : base);
  }
  return candidates;
}

/** Native stem used by collision checks; undefined for source-phonetic styles. */
export function getChineseNameStem(
  text: string,
  entityType: ChineseNameEntityType,
  styleValue: ChineseNameStyle | ChineseNameStyleId | string
): string | undefined {
  const style = suggestionStyle(styleValue);
  if (style.namingSystem !== "chinese-native") return undefined;

  const normalized = normalizeCollisionText(text);
  const suffix = collisionEntityEndingFor(normalized, entityType, style);
  if (!suffix) return normalized || undefined;
  const stem = normalized.slice(0, -suffix.length).trim();
  const unprefixed = entityType === "state" && stem.startsWith("大") ? stem.slice(1) : stem;
  return unprefixed || stem || normalized || undefined;
}

function emergencyCandidate(run: SuggestionRun): string {
  const suffix = run.entityType && run.entityType !== "good" ? preferredSuffixes(run)[0] : undefined;
  for (const character of EMERGENCY_NAME_CHARACTERS) {
    const candidate = combineNameParts(character, suffix);
    if (isAllowedCandidate(candidate, run)) return candidate;
  }
  const minimum = run.entityType ? getChineseNameLengthBudget(run.entityType).softMin : 1;
  for (let length = Math.max(1, minimum); length <= Math.max(1, minimum) + 2; length++) {
    const candidate = EMERGENCY_NAME_CHARACTERS.slice(0, length).join("");
    if (isAllowedCandidate(candidate, run)) return candidate;
  }
  return "安";
}

function buildStyledCandidates(source: ChineseNameSource, displayName: string, run: SuggestionRun): string[] {
  if (!run.entityType) return [];
  const budget = getChineseNameLengthBudget(run.entityType);
  const softTarget = budget.softMax;
  const hardTarget = budget.hardMax;
  const candidates: string[] = [];
  const typeMatch = parseTypePhrase(displayName, run.dictionary);
  const translatedType = sourceTypePhrase(source, run.entityType, run.dictionary)?.[1];

  if (typeMatch) {
    const stateTitles = stateTitleCandidates(source, run, typeMatch);
    for (const target of [softTarget, hardTarget]) {
      if (stateTitles.length) {
        for (const title of stateTitles) {
          const properBudget = properNameLimit(
            Math.max(1, target - countChineseNameCharacters(title)),
            run
          );
          const proper = compactProperPhrase(typeMatch.properName, properBudget, run);
          if (proper) addUniqueCandidate(candidates, applyStateTitle(proper, title, run));
        }
      } else {
        const properBudget = properNameLimit(
          Math.max(1, target - countChineseNameCharacters(typeMatch.translation)),
          run
        );
        const proper = compactProperPhrase(typeMatch.properName, properBudget, run);
        addUniqueCandidate(candidates, appendTypeName(proper, typeMatch));
      }
    }
  } else if (translatedType) {
    for (const target of [softTarget, hardTarget]) {
      const properBudget = properNameLimit(Math.max(1, target - countChineseNameCharacters(translatedType)), run);
      const proper = compactProperPhrase(source.name, properBudget, run);
      addUniqueCandidate(candidates, proper ? combineNameParts(proper, translatedType) : translatedType);
    }
  } else {
    const stateTitles = stateTitleCandidates(source, run);
    const suffix = preferredSuffix(source, run);
    const suffixLength = countChineseNameCharacters(suffix ?? "");
    for (const target of [softTarget, hardTarget]) {
      if (stateTitles.length) {
        for (const title of stateTitles) {
          const proper = compactProperPhrase(
            source.name,
            properNameLimit(Math.max(1, target - countChineseNameCharacters(title)), run),
            run
          );
          if (proper) addUniqueCandidate(candidates, applyStateTitle(proper, title, run));
        }
      } else {
        const proper = compactProperPhrase(
          source.name,
          properNameLimit(Math.max(1, target - suffixLength), run),
          run
        );
        addUniqueCandidate(candidates, appendPreferredSuffix(proper, source, run));
      }
    }
    if (hybridPrefixAllowed(run)) {
      const prefix = mixedPrefix(source, run);
      const proper = compactProperPhrase(
        source.name,
        properNameLimit(Math.max(1, softTarget - suffixLength - countChineseNameCharacters(prefix)), run),
        run
      );
      const withSuffix = appendPreferredSuffix(proper, source, run);
      if (countChineseNameCharacters(`${prefix}${withSuffix}`) <= softTarget) {
        addUniqueCandidate(candidates, combineNameParts(prefix, withSuffix));
      }
    }
  }

  return candidates;
}

function buildAlternativeCandidates(source: ChineseNameSource, displayName: string, run: SuggestionRun): string[] {
  if (!run.entityType) return [];
  const cultureCandidates = buildCultureCandidates(source, run);
  if (cultureCandidates.length) return cultureCandidates;
  const nativeCandidates = buildChineseNativeCandidates(source, displayName, run);
  if (nativeCandidates.length) return nativeCandidates;
  const entityType = run.entityType;
  const budget = getChineseNameLengthBudget(run.entityType);
  const candidates: string[] = [];
  const typeMatch = parseTypePhrase(displayName, run.dictionary);
  const translatedType = sourceTypePhrase(source, run.entityType, run.dictionary)?.[1];

  if (typeMatch) {
    for (const target of [budget.softMax, budget.hardMax]) {
      const properBudget = properNameLimit(
        Math.max(1, target - countChineseNameCharacters(typeMatch.translation)),
        run
      );
      const proper = compactProperPhrase(typeMatch.properName, properBudget, run);
      addUniqueCandidate(candidates, appendTypeName(proper, typeMatch));
    }
    return candidates;
  }

  if (translatedType) {
    for (const target of [budget.softMax, budget.hardMax]) {
      const properBudget = properNameLimit(Math.max(1, target - countChineseNameCharacters(translatedType)), run);
      const proper = compactProperPhrase(source.name, properBudget, run);
      addUniqueCandidate(candidates, proper ? combineNameParts(proper, translatedType) : translatedType);
    }
    return candidates;
  }

  const suffixes = semanticSuffixOptions(source, run);
  const addProperCandidates = (proper: string) => {
    if (!proper) return;
    addUniqueCandidate(candidates, appendPreferredSuffix(proper, source, run));
    addUniqueCandidate(candidates, proper);
    if (!hasRoleEnding(proper, entityType)) {
      for (const suffix of suffixes) addUniqueCandidate(candidates, combineNameParts(proper, suffix));
    }
    if (hybridPrefixAllowed(run)) {
      const withSuffix = appendPreferredSuffix(proper, source, run);
      for (const prefix of HYBRID_PREFIXES) addUniqueCandidate(candidates, combineNameParts(prefix, withSuffix));
    }
  };

  for (const target of [budget.softMax, budget.hardMax]) {
    const maxCharacters = properNameLimit(target, run);
    const proper = compactProperPhrase(source.name, maxCharacters, run);
    addProperCandidates(proper);
    const rebuilt = compactProperPhrase(source.name, maxCharacters, run, false);
    if (normalizeCollisionText(rebuilt) !== normalizeCollisionText(proper)) {
      addProperCandidates(rebuilt);
    }
  }

  return candidates;
}

function chooseBudgetedText(source: ChineseNameSource, displayName: string, baseText: string, run: SuggestionRun) {
  if (!run.entityType) return { text: baseText, length: undefined };
  const entityType = run.entityType;
  const typeMatch = parseTypePhrase(displayName, run.dictionary);
  const preferredStateTitle =
    run.entityType === "state" ? stateTitleCandidates(source, run, typeMatch)[0] : undefined;
  const original = assessChineseNameLength(baseText, entityType);
  const properLimit = run.style.maxProperNameCharacters?.[entityType];
  const exceedsProperLimit =
    typeof properLimit === "number" &&
    countProperNameCharacters(baseText, source, displayName, run) > Math.max(1, Math.floor(properLimit));
  const needsGenerated =
    original.overSoft ||
    original.overHard ||
    hasAdjacentRepeatedHan(baseText) ||
    !hasUsableProperStem(baseText, run) ||
    !hasRequiredEntityEnding(baseText, run) ||
    hasDisallowedTerm(baseText, run) ||
    exceedsProperLimit;
  if (!needsGenerated) {
    if (!original.overSoft) return { text: baseText, length: original };
    const candidates = [baseText, ...buildStyledCandidates(source, displayName, run)]
      .map(text => ({ text, assessment: assessChineseNameLength(text, entityType) }))
      .filter(candidate => candidate.assessment.charCount > 0);
    candidates.sort((left, right) => {
      if (left.assessment.overHard !== right.assessment.overHard) return left.assessment.overHard ? 1 : -1;
      if (left.assessment.overSoft !== right.assessment.overSoft) return left.assessment.overSoft ? 1 : -1;
      const leftTarget = Math.abs(left.assessment.charCount - (original.softMin + original.softMax) / 2);
      const rightTarget = Math.abs(right.assessment.charCount - (original.softMin + original.softMax) / 2);
      if (leftTarget !== rightTarget) return leftTarget - rightTarget;
      return left.assessment.charCount - right.assessment.charCount;
    });
    const chosen = candidates[0];
    if (chosen.text !== baseText) addLayer(run.layers, "length-compression");
    return { text: chosen.text, length: chosen.assessment };
  }

  const textCandidates = [
    baseText,
    ...buildAlternativeCandidates(source, displayName, run),
    ...buildStyledCandidates(source, displayName, run)
  ];
  const candidates = textCandidates
    .map(text => ({
      text,
      assessment: assessChineseNameLength(text, entityType),
      missingEnding: !hasRequiredEntityEnding(text, run),
      preferredEnding:
        run.entityType === "state" && preferredStateTitle
          ? text.endsWith(preferredStateTitle)
          : Boolean(preferredSuffix(source, run) && text.endsWith(preferredSuffix(source, run)!))
    }))
    .filter(candidate => isAllowedCandidate(candidate.text, run));
  candidates.sort((left, right) => {
    if (left.preferredEnding !== right.preferredEnding) return left.preferredEnding ? -1 : 1;
    if (left.missingEnding !== right.missingEnding) return left.missingEnding ? 1 : -1;
    if (left.assessment.overSoft !== right.assessment.overSoft) return left.assessment.overSoft ? 1 : -1;
    if (left.assessment.overHard !== right.assessment.overHard) return left.assessment.overHard ? 1 : -1;
    return left.assessment.charCount - right.assessment.charCount;
  });
  if (!candidates.length) {
    const text = emergencyCandidate(run);
    return { text, length: assessChineseNameLength(text, entityType) };
  }

  const chosen =
    candidates.find(candidate => normalizeCollisionText(candidate.text) !== normalizeCollisionText(baseText)) ??
    candidates[0];
  if (chosen.text !== baseText) addLayer(run.layers, "length-compression");
  return { text: chosen.text, length: chosen.assessment };
}

function buildSuggestion(source: ChineseNameSource, run: SuggestionRun): LocalizedName {
  const name = cleanText(source.name);
  if (!name) throw new Error("A Chinese name suggestion needs a non-empty source name");

  const fullName = cleanText(source.fullName);
  const namingSource = prepareSourceForNaming(source, run.entityType);
  const displayName = buildDisplayName(namingSource, run.dictionary, run.entityType);
  const originalDisplayName = buildDisplayName(source, run.dictionary, run.entityType);
  const typeMatch = parseTypePhrase(displayName, run.dictionary);
  const manual = getManualOverride(run, displayName) ?? getManualOverride(run, originalDisplayName);
  const libraryRule = manualNameRule(source, run) ?? manualNameRule(namingSource, run);
  const semanticEntityName = entitySemanticName(source, run) ?? entitySemanticName(namingSource, run);
  const cultureText = buildCultureCandidates(namingSource, run)[0];
  const nativeText = buildChineseNativeCandidates(namingSource, displayName, run)[0];
  const stateTitles = stateTitleCandidates(namingSource, run, typeMatch);
  let text = manual;
  let analyzedModifierText: string | undefined;

  if (!text && libraryRule?.preferred) {
    addLayer(run.layers, "manual-override");
    text = libraryRule.preferred;
  }

  if (!text && semanticEntityName) {
    addLayer(run.layers, "complete-dictionary");
    text = semanticEntityName;
  }

  if (!text) {
    const analyzedModifierName = buildAnalyzedModifierName(namingSource, displayName, run);
    if (analyzedModifierName) {
      addLayer(run.layers, "roots");
      text = analyzedModifierName;
      analyzedModifierText = analyzedModifierName;
    }
  }

  if (!text && cultureText) {
    addLayer(run.layers, "roots");
    text = cultureText;
  }

  if (!text && nativeText) {
    addLayer(run.layers, "roots");
    text = nativeText;
  }

  if (!text) {
    if (HAN_CHARACTERS.test(displayName)) {
      text = displayName;
    } else {
      const complete = run.dictionary.names.get(normalizeSuggestionKey(displayName));
      if (stateTitles.length) {
        addLayer(run.layers, typeMatch ? "type-phrase" : "roots");
        const proper = translateProperPhrase(typeMatch?.properName ?? namingSource.name, run);
        text = applyStateTitle(proper, stateTitles[0], run);
      } else if (complete) {
        addLayer(run.layers, "complete-dictionary");
        text = complete;
      } else if (typeMatch) {
        addLayer(run.layers, "type-phrase");
        text = appendTypeName(translateProperPhrase(typeMatch.properName, run), typeMatch);
      } else {
        text =
          run.style.properNameMode === "semantic-first"
            ? compactProperPhrase(
                displayName,
                properNameLimit(getChineseNameLengthBudget(run.entityType!).softMax, run),
                run
              )
            : translateProperPhrase(displayName, run);
        if (!run.dictionary.typePhrases.has(normalizeSuggestionKey(displayName))) {
          text = decorateStyledProperName(text, namingSource, run);
        }
      }
    }
  }

  const ordinal = !manual && run.entityType === "regiment" ? regimentOrdinal(source) : undefined;

  const fixedNativeBase = cultureText ?? nativeText;
  const fixedNativeText =
    manual || libraryRule?.preferred || semanticEntityName || !fixedNativeBase
      ? undefined
      : ordinal
        ? combineNameParts(ordinal, fixedNativeBase)
        : fixedNativeBase;
  const fitted = fixedNativeText
    ? { text: fixedNativeText, length: assessChineseNameLength(fixedNativeText, run.entityType!) }
    : manual || libraryRule?.preferred || semanticEntityName || analyzedModifierText
      ? { text, length: run.entityType ? assessChineseNameLength(text, run.entityType) : undefined }
      : chooseBudgetedText(namingSource, displayName, text, run);
  const finalText =
    ordinal && !new RegExp(`^${ordinal}`).test(fitted.text) ? combineNameParts(ordinal, fitted.text) : fitted.text;
  return createLocalizedName({
    text: collapseAdjacentRepeatedHan(finalText),
    sourceName: name,
    sourceFullName: fullName,
    source: "transliteration",
    status: "preview",
    styleId: run.style.id
  });
}

/** Return one T04 preview record. The input object and map are never modified. */
export function suggestChineseName(
  source: string | ChineseNameSource,
  options: ChineseNameSuggestionOptions = {}
): LocalizedName {
  return suggestChineseNameWithTrace(source, options).localizedName;
}

/** Same deterministic suggestion with non-persisted rule-layer diagnostics. */
export function suggestChineseNameWithTrace(
  source: string | ChineseNameSource,
  options: ChineseNameSuggestionOptions = {}
): ChineseNameSuggestion {
  const style = suggestionStyle(options.style);
  const run: SuggestionRun = {
    dictionary: createRuntimeDictionary(options.dictionary, style),
    overrides: createOverrideMap(options.overrides),
    layers: [],
    style,
    entityType: options.entityType
  };
  const localizedName = buildSuggestion(normalizeSource(source), run);
  return {
    localizedName,
    layers: run.layers,
    length: options.entityType ? assessChineseNameLength(localizedName.text, options.entityType) : undefined
  };
}

export function suggestChineseNames(
  sources: readonly (string | ChineseNameSource)[],
  options: ChineseNameSuggestionOptions = {}
): LocalizedName[] {
  const style = suggestionStyle(options.style);
  const dictionary = createRuntimeDictionary(options.dictionary, style);
  const overrides = createOverrideMap(options.overrides);
  return sources.map(source =>
    buildSuggestion(normalizeSource(source), {
      dictionary,
      overrides,
      layers: [],
      style,
      entityType: options.entityType
    })
  );
}

interface NormalizedAllocationRequest {
  source: ChineseNameSource;
  entityType: ChineseNameEntityType;
  entityKey: string;
  sourceIdentity: string;
}

interface InternalAllocation extends ChineseNameAllocation {
  sourceIdentity: string;
}

function allocationSourceIdentity(source: ChineseNameSource): string {
  return `${normalizeSuggestionKey(source.fullName)}\u0000${normalizeSuggestionKey(source.name)}`;
}

function conflictEntityId(entity: ChineseNameConflictEntity): string {
  return `${entity.entityType}\u0000${entity.entityKey}`;
}

function sortedConflictEntities(allocations: readonly InternalAllocation[]): ChineseNameConflictEntity[] {
  return allocations
    .map(allocation => ({ entityType: allocation.entityType, entityKey: allocation.entityKey }))
    .sort(
      (left, right) => compareText(left.entityType, right.entityType) || compareText(left.entityKey, right.entityKey)
    );
}

function appendConflict(
  conflicts: ChineseNameConflict[],
  kind: ChineseNameConflictKind,
  severity: ChineseNameConflictSeverity,
  text: string,
  allocations: readonly InternalAllocation[]
): void {
  conflicts.push({
    kind,
    severity,
    text,
    entities: sortedConflictEntities(allocations)
  });
}

function buildAllocationCandidates(
  request: NormalizedAllocationRequest,
  dictionary: RuntimeDictionary,
  overrides: ReadonlyMap<string, string>,
  style: ChineseNameStyle,
  varySuffixes = false
): LocalizedName[] {
  const run: SuggestionRun = {
    dictionary,
    overrides,
    layers: [],
    style,
    entityType: request.entityType
  };
  const namingSource = prepareSourceForNaming(request.source, request.entityType);
  const displayName = buildDisplayName(namingSource, dictionary, request.entityType);
  const base = buildSuggestion(request.source, run);
  const semanticEntityName = entitySemanticName(request.source, run) ?? entitySemanticName(namingSource, run);
  const manual = overrides.has(normalizeSuggestionKey(displayName));
  if ((request.entityType === "good" || request.entityType === "biome") && semanticEntityName) {
    return [base];
  }
  const libraryRule = manualNameRule(request.source, run) ?? manualNameRule(namingSource, run);
  if (!manual && libraryRule) {
    const texts = [base.text, ...(libraryRule.collisions ?? [])];
    return [...new Set(texts)].map(text => ({ ...base, text }));
  }
  if (request.entityType === "marker" && semanticEntityName && !manual) {
    const collisionSuffixes = base.text.startsWith("废墟") ? ["遗址"] : preferredSuffixes(run);
    const texts = [base.text, ...collisionSuffixes.map(suffix => combineNameParts(base.text, suffix))];
    const allowed = [...new Set(texts)].filter(text => isAllowedCandidate(text, run));
    return (allowed.length ? allowed : [base.text]).map(text => ({ ...base, text }));
  }
  if (manual && assessChineseNameLength(base.text, request.entityType).charCount >= getChineseNameLengthBudget(request.entityType).softMin) {
    return [base];
  }
  const texts: string[] = [];
  const analyzedModifierName = buildAnalyzedModifierName(namingSource, displayName, run);
  if (analyzedModifierName) addUniqueCandidate(texts, analyzedModifierName);
  addUniqueCandidate(texts, base.text);
  const cultureTexts = buildCultureCandidates(namingSource, run);
  const nativeTexts = buildChineseNativeCandidates(namingSource, displayName, run);
  if (cultureTexts.length || nativeTexts.length) {
    for (const text of [...cultureTexts, ...nativeTexts]) addUniqueCandidate(texts, text);
    const allowedNative = texts.filter(text => isAllowedCandidate(text, run));
    return (allowedNative.length ? allowedNative : [emergencyCandidate(run)]).map(text => ({ ...base, text }));
  }
  for (const text of buildAlternativeCandidates(namingSource, displayName, run)) addUniqueCandidate(texts, text);
  for (const text of buildStyledCandidates(namingSource, displayName, run)) addUniqueCandidate(texts, text);
  if (!texts.some(text => isAllowedCandidate(text, run))) texts.push(emergencyCandidate(run));

  const allowed = texts.filter(
    text =>
      isAllowedCandidate(text, run) &&
      (manual || !BUILT_IN_STYLE_IDS.has(style.id) || hasRequiredEntityEnding(text, run))
  );
  const ordered =
    varySuffixes && allowed.length > 1 && BUILT_IN_STYLE_IDS.has(style.id) && request.entityType !== "state"
      ? [
          ...allowed.slice(stableSuffixIndex(request.entityKey, allowed.length)),
          ...allowed.slice(0, stableSuffixIndex(request.entityKey, allowed.length))
        ]
      : allowed;
  const ordinal = request.entityType === "regiment" ? regimentOrdinal(request.source) : undefined;
  const withRegimentOrdinal = (text: string) =>
    ordinal && !new RegExp(`^${ordinal}`).test(text) ? combineNameParts(ordinal, text) : text;
  const finalized = (ordered.length ? ordered : [emergencyCandidate(run)])
    .map(text => withRegimentOrdinal(text))
    .filter(text => isAllowedCandidate(text, run));
  return (finalized.length ? finalized : [base.text]).map(text => ({ ...base, text }));
}

/**
 * Allocate deterministic, collision-aware suggestions for a map batch.
 * Allocation order depends only on entity type and entity key, never on input order.
 */
export function allocateChineseNames(
  requests: readonly ChineseNameAllocationRequest[],
  options: ChineseNameAllocationOptions = {}
): ChineseNameAllocationResult {
  const style = suggestionStyle(options.style);
  const dictionary = createRuntimeDictionary(options.dictionary, style);
  const overrides = createOverrideMap(options.overrides);
  const byIdentity = new Map<string, NormalizedAllocationRequest>();

  for (const request of requests) {
    const entityKey = normalizeEntityKey(request.entityKey);
    if (!entityKey) throw new Error("A Chinese name allocation needs a non-empty entity key");
    const source = normalizeSource(request.source);
    if (!cleanText(source.name)) throw new Error("A Chinese name suggestion needs a non-empty source name");
    const normalized: NormalizedAllocationRequest = {
      source,
      entityType: request.entityType,
      entityKey,
      sourceIdentity: allocationSourceIdentity(source)
    };
    const identity = `${normalized.entityType}\u0000${entityKey}`;
    const existing = byIdentity.get(identity);
    if (existing && existing.sourceIdentity !== normalized.sourceIdentity) {
      throw new Error(`Conflicting sources for entity key ${entityKey}`);
    }
    if (!existing) byIdentity.set(identity, normalized);
  }

  const normalizedRequests = [...byIdentity.values()].sort(
    (left, right) =>
      compareText(left.entityType, right.entityType) ||
      compareText(left.entityKey, right.entityKey) ||
      compareText(left.sourceIdentity, right.sourceIdentity)
  );
  const occupied = new Map<ChineseNameEntityType, Map<string, string>>();
  const occupiedStems = new Map<ChineseNameEntityType, Map<string, Set<string>>>();
  const occupiedAcrossTypes = new Set<string>();
  const stateTitleUse = new Map<string, number>();
  const entityEndingUse = new Map<ChineseNameEntityType, Map<string, number>>();
  const entityStemUse = new Map<ChineseNameEntityType, Map<string, number>>();
  const entityCharacterUse = new Map<ChineseNameEntityType, Map<string, number>>();
  const entityEndingByText = new Map<string, string | undefined>();
  const entityStemByText = new Map<string, string | undefined>();
  const endingForText = (text: string, entityType: ChineseNameEntityType) => {
    const normalized = normalizeCollisionText(text);
    const key = `${entityType}\u0000${normalized}`;
    if (entityEndingByText.has(key)) return entityEndingByText.get(key);
    const ending = collisionEntityEndingFor(normalized, entityType, style);
    entityEndingByText.set(key, ending);
    return ending;
  };
  const stemForText = (text: string, entityType: ChineseNameEntityType) => {
    let normalized = normalizeCollisionText(text);
    if (entityType === "regiment") normalized = normalized.replace(/^第[零一二三四五六七八九十百\d]+/u, "");
    if (entityType === "state" && normalized.startsWith("大") && normalized.length > 1) {
      normalized = normalized.slice(1);
    }
    const key = `${entityType}\u0000${normalized}`;
    if (entityStemByText.has(key)) return entityStemByText.get(key);
    const ending = endingForText(normalized, entityType);
    const stem = (ending ? normalized.slice(0, -ending.length) : normalized).trim() || undefined;
    entityStemByText.set(key, stem);
    return stem;
  };
  const incrementEndingUse = (entityType: ChineseNameEntityType, ending: string | undefined) => {
    if (!ending) return;
    const use = entityEndingUse.get(entityType) ?? new Map<string, number>();
    entityEndingUse.set(entityType, use);
    use.set(ending, (use.get(ending) ?? 0) + 1);
  };
  const incrementStemUse = (entityType: ChineseNameEntityType, stem: string | undefined) => {
    if (!stem) return;
    const use = entityStemUse.get(entityType) ?? new Map<string, number>();
    entityStemUse.set(entityType, use);
    use.set(stem, (use.get(stem) ?? 0) + 1);
  };
  const incrementCharacterUse = (entityType: ChineseNameEntityType, text: string) => {
    const use = entityCharacterUse.get(entityType) ?? new Map<string, number>();
    entityCharacterUse.set(entityType, use);
    for (const character of text) use.set(character, (use.get(character) ?? 0) + 1);
  };
  for (const reservation of options.reservations ?? []) {
    const text = normalizeCollisionText(reservation.text);
    if (!text) continue;
    occupiedAcrossTypes.add(text);
    const entityOccupied = occupied.get(reservation.entityType) ?? new Map<string, string>();
    occupied.set(reservation.entityType, entityOccupied);
    entityOccupied.set(text, normalizeEntityKey(reservation.entityKey));
    incrementEndingUse(reservation.entityType, endingForText(text, reservation.entityType));
    incrementStemUse(reservation.entityType, stemForText(text, reservation.entityType));
    incrementCharacterUse(reservation.entityType, text);
    const stem = stemForText(text, reservation.entityType);
    if (!stem) continue;
    const stemSources = occupiedStems.get(reservation.entityType) ?? new Map<string, Set<string>>();
    occupiedStems.set(reservation.entityType, stemSources);
    const sources = stemSources.get(stem) ?? new Set<string>();
    stemSources.set(stem, sources);
    sources.add(`reservation:${normalizeEntityKey(reservation.entityKey)}`);
  }
  const internalAllocations: InternalAllocation[] = [];

  for (const request of normalizedRequests) {
    const candidates = buildAllocationCandidates(
      request,
      dictionary,
      overrides,
      style,
      normalizedRequests.length > 1
    );
    const namingSource = prepareSourceForNaming(request.source, request.entityType);
    const manualOverride = overrides.has(
      normalizeSuggestionKey(buildDisplayName(namingSource, dictionary, request.entityType))
    );
    const run: SuggestionRun = {
      dictionary,
      overrides,
      layers: [],
      style,
      entityType: request.entityType
    };
    const fixedSemanticText = entitySemanticName(request.source, run) ?? entitySemanticName(namingSource, run);
    const entityOccupied = occupied.get(request.entityType) ?? new Map<string, string>();
    occupied.set(request.entityType, entityOccupied);
    const stemSources = occupiedStems.get(request.entityType) ?? new Map<string, Set<string>>();
    occupiedStems.set(request.entityType, stemSources);
    const isFree = (candidate: LocalizedName): boolean => {
      const text = normalizeCollisionText(candidate.text);
      if (entityOccupied.has(text)) return false;
      if (request.entityType === "state" && style.namingSystem !== "chinese-native") return true;
      const stem = stemForText(candidate.text, request.entityType);
      if (!stem) return true;
      return !stemSources.get(stem) || stemSources.get(stem)!.has(request.sourceIdentity);
    };
    const isFreeAndGlobal = (candidate: LocalizedName): boolean => {
      return isFree(candidate) && !occupiedAcrossTypes.has(normalizeCollisionText(candidate.text));
    };
    const candidateCost = (
      candidate: LocalizedName,
      index: number,
      requireGlobal: boolean
    ): number => {
      if (!isFree(candidate) || (requireGlobal && !isFreeAndGlobal(candidate))) return Infinity;

      const length = getChineseNameLengthBudget(request.entityType);
      const characterFrequency = [...candidate.text].reduce(
        (total, character) => total + (entityCharacterUse.get(request.entityType)?.get(character) ?? 0),
        0
      );
      const lengthPenalty = Math.max(0, countChineseNameCharacters(candidate.text) - length.softMax);

      if (request.entityType === "state") {
        return (stateTitleUse.get(stateTitleKey(candidate.text)) ?? 0) * 1_000_000_000_000 +
          index * 1_000_000 +
          lengthPenalty * 1_000 +
          characterFrequency;
      }

      const ending = endingForText(candidate.text, request.entityType);
      const endingUse = ending
        ? (entityEndingUse.get(request.entityType)?.get(ending) ?? 0)
        : candidate.text === fixedSemanticText
          ? 0
          : Number.MAX_SAFE_INTEGER;
      const stem = style.namingSystem === "chinese-native" ? undefined : stemForText(candidate.text, request.entityType);
      const stemUse = stem ? (entityStemUse.get(request.entityType)?.get(stem) ?? 0) : 0;

      return endingUse * 1_000_000_000_000_000 +
        stemUse * 1_000_000_000_000 +
        index * 1_000_000 +
        lengthPenalty * 1_000 +
        characterFrequency;
    };
    const chooseCandidate = (requireGlobal: boolean, from = 0, balanceEndings = true): number => {
      if (request.entityType !== "state") {
        const firstFree = candidates.findIndex(
          (candidate, index) => index >= from && isFree(candidate) && (!requireGlobal || isFreeAndGlobal(candidate))
        );
        if (firstFree < 0 || !balanceEndings || !BUILT_IN_STYLE_IDS.has(style.id)) return firstFree;
        let best = -1;
        let bestCost = Infinity;
        for (let index = firstFree; index < candidates.length; index++) {
          const cost = candidateCost(candidates[index], index, requireGlobal);
          if (cost < bestCost) {
            best = index;
            bestCost = cost;
          }
        }
        return best < 0 ? firstFree : best;
      }
      let best = -1;
      let bestCost = Infinity;
      for (let index = from; index < candidates.length; index++) {
        const cost = candidateCost(candidates[index], index, requireGlobal);
        if (cost < bestCost) {
          best = index;
          bestCost = cost;
        }
      }
      return best;
    };
    let selectedCandidateIndex: number;
    if (manualOverride) {
      selectedCandidateIndex = chooseCandidate(false, 0, false);
    } else {
      selectedCandidateIndex = chooseCandidate(true);
      if (selectedCandidateIndex < 0) {
        const firstVariant = candidates.length;
        candidates.push(
          ...buildCollisionVariants(
            candidates,
            run,
            request.entityKey,
            entityCharacterUse.get(request.entityType)
          )
        );
        selectedCandidateIndex = chooseCandidate(true, firstVariant);
      }
      if (selectedCandidateIndex < 0) selectedCandidateIndex = chooseCandidate(false);
    }
    const selectedIndex = Math.max(selectedCandidateIndex, 0);
    const selected = candidates[selectedIndex];
    const selectedText = normalizeCollisionText(selected.text);
    entityOccupied.set(selectedText, request.entityKey);
    occupiedAcrossTypes.add(selectedText);
    incrementEndingUse(request.entityType, endingForText(selected.text, request.entityType));
    incrementStemUse(request.entityType, stemForText(selected.text, request.entityType));
    incrementCharacterUse(request.entityType, selected.text);
    if (request.entityType === "state") {
      const title = stateTitleKey(selected.text);
      stateTitleUse.set(title, (stateTitleUse.get(title) ?? 0) + 1);
    }
    const selectedStem = stemForText(selected.text, request.entityType);
    if (selectedStem) {
      const sources = stemSources.get(selectedStem) ?? new Set<string>();
      stemSources.set(selectedStem, sources);
      sources.add(request.sourceIdentity);
    }
    internalAllocations.push({
      entityType: request.entityType,
      entityKey: request.entityKey,
      sourceIdentity: request.sourceIdentity,
      localizedName: selected,
      candidates,
      selectedCandidateIndex: selectedIndex,
      unresolvedHardConflict: false,
      softConflict: false
    });
  }

  const conflicts: ChineseNameConflict[] = [];
  const textGroups = new Map<string, InternalAllocation[]>();
  const stemGroups = new Map<string, InternalAllocation[]>();
  const crossTypeGroups = new Map<string, InternalAllocation[]>();
  const sourceGroups = new Map<string, InternalAllocation[]>();

  for (const allocation of internalAllocations) {
    const text = normalizeCollisionText(allocation.localizedName.text);
    const textGroupKey = `${allocation.entityType}\u0000${text}`;
    textGroups.set(textGroupKey, [...(textGroups.get(textGroupKey) ?? []), allocation]);
    const stem = getChineseNameStem(allocation.localizedName.text, allocation.entityType, style);
    if (stem) {
      const stemGroupKey = `${allocation.entityType}\u0000${stem}`;
      stemGroups.set(stemGroupKey, [...(stemGroups.get(stemGroupKey) ?? []), allocation]);
    }
    crossTypeGroups.set(text, [...(crossTypeGroups.get(text) ?? []), allocation]);
    const stateScope =
      allocation.entityType === "regiment" ? /^regiment:(\d+)-/u.exec(allocation.entityKey)?.[1] ?? "" : "";
    const sourceGroupKey = `${allocation.entityType}\u0000${stateScope}\u0000${allocation.sourceIdentity}`;
    sourceGroups.set(sourceGroupKey, [...(sourceGroups.get(sourceGroupKey) ?? []), allocation]);
  }

  for (const [groupKey, allocations] of textGroups) {
    if (allocations.length < 2) continue;
    const text = groupKey.slice(groupKey.indexOf("\u0000") + 1);
    appendConflict(conflicts, "text-collision", "hard", text, allocations);
  }

  for (const [groupKey, allocations] of stemGroups) {
    if (allocations.length < 2) continue;
    const stem = groupKey.slice(groupKey.indexOf("\u0000") + 1);
    appendConflict(conflicts, "stem-collision", "hard", stem, allocations);
  }

  for (const [text, allocations] of crossTypeGroups) {
    if (new Set(allocations.map(allocation => allocation.entityType)).size < 2) continue;
    appendConflict(conflicts, "cross-type-name", "soft", text, allocations);
  }

  for (const [, allocations] of sourceGroups) {
    if (allocations.length < 2) continue;
    const source = allocations[0].localizedName;
    appendConflict(
      conflicts,
      "source-reuse",
      "soft",
      source.sourceFullName ?? source.sourceName ?? allocations[0].entityKey,
      allocations
    );
  }

  conflicts.sort(
    (left, right) =>
      (left.severity === right.severity ? 0 : left.severity === "hard" ? -1 : 1) ||
      compareText(left.kind, right.kind) ||
      compareText(left.text, right.text)
  );

  const hardEntityIds = new Set(
    conflicts
      .filter(conflict => conflict.severity === "hard")
      .flatMap(conflict => conflict.entities.map(conflictEntityId))
  );
  const softEntityIds = new Set(
    conflicts
      .filter(conflict => conflict.kind === "cross-type-name")
      .flatMap(conflict => conflict.entities.map(conflictEntityId))
  );
  const allocations = internalAllocations.map(({ sourceIdentity: _sourceIdentity, ...allocation }) => ({
    ...allocation,
    unresolvedHardConflict: hardEntityIds.has(conflictEntityId(allocation)),
    softConflict: softEntityIds.has(conflictEntityId(allocation))
  }));

  return { allocations, conflicts };
}

/** Detect different source names that collapse to the same Chinese suggestion. */
export function findLocalizedNameCollisions(
  names: readonly LocalizedName[],
  entityKeys?: readonly (string | undefined)[]
): ChineseNameCollision[] {
  const groups = new Map<string, Map<string, string>>();

  for (const [index, name] of names.entries()) {
    const text = normalizeCollisionText(name.text);
    if (!text) continue;
    const identity =
      normalizeEntityKey(entityKeys?.[index]) ||
      normalizeCollisionText(name.sourceFullName) ||
      normalizeCollisionText(name.sourceName) ||
      `local-name-${index}`;
    const sources = groups.get(text) ?? new Map<string, string>();
    sources.set(identity, cleanText(name.sourceFullName) ?? cleanText(name.sourceName) ?? identity);
    groups.set(text, sources);
  }

  return [...groups.entries()]
    .filter(([, sources]) => sources.size > 1)
    .map(([text, sources]) => ({
      text,
      sourceNames: [...new Set(sources.values())].sort(compareText)
    }))
    .sort((a, b) => compareText(a.text, b.text));
}

/** Explicit alias for callers that already work with the T04 model terminology. */
export const suggestLocalizedName = suggestChineseName;
