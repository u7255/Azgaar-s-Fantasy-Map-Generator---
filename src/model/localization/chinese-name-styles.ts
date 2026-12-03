import type { ChineseNameEntityType } from "./name-length-budget";
import { CHINESE_CLASSICAL_STYLE } from "./name-styles/chinese-classical";
import { CHINESE_EARLY_MODERN_STYLE } from "./name-styles/chinese-early-modern";
import { CHINESE_MODERN_STYLE } from "./name-styles/chinese-modern";
import { MIXED_CHINESE_SLAVIC_STYLE } from "./name-styles/mixed-chinese-slavic";
import { WESTERN_EARLY_MODERN_STYLE } from "./name-styles/western-early-modern";
import { WESTERN_INDUSTRIAL_STYLE } from "./name-styles/western-industrial";
import { WESTERN_MEDIEVAL_STYLE } from "./name-styles/western-medieval";
import { WESTERN_MODERN_STYLE } from "./name-styles/western-modern";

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
export type ChineseNameProperNameMode = "semantic-first" | "balanced" | "phonetic-tolerant";
export type ChineseNameSystem = "source" | "chinese-native";
export type ChineseNameStyleCategory = "classic" | "other";
export type ChineseNativeSuffixRules = Readonly<Record<string, readonly string[]>>;

export interface ChineseNameStyle {
  id: ChineseNameStyleId;
  /** English catalog key; the interface translates it like every other control label. */
  label: string;
  category: ChineseNameStyleCategory;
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
  /**
   * Optional proper-name strategy. When omitted, consumers keep the existing
   * style behavior; future style modules can opt into a more explicit policy.
   */
  properNameMode?: ChineseNameProperNameMode;
  /** Optional per-entity proper-name cap that narrows the shared length budget. */
  maxProperNameCharacters?: Partial<Record<ChineseNameEntityType, number>>;
  /** Terms that must not appear in generated names for this style. */
  disallowedTerms?: readonly string[];
  /** Entity types eligible for a style-specific hybrid prefix. */
  hybridPrefixEntities?: readonly ChineseNameEntityType[];
  /** Native Chinese names replace source phonetic proper names instead of decorating them. */
  namingSystem?: ChineseNameSystem;
  /** Native two-character toponym stems used by Chinese naming systems. */
  placeStems?: readonly string[];
  /** Native stems that keep political, religious and military names apart from settlements. */
  nativeStems?: Partial<Record<ChineseNameEntityType, readonly string[]>>;
  /** Context-sensitive suffixes such as port, capital, county or fleet. */
  nativeSuffixRules?: Partial<Record<ChineseNameEntityType, ChineseNativeSuffixRules>>;
  /** Native ethnonym stems and endings used for culture names. */
  cultureStems?: readonly string[];
  cultureEndings?: readonly string[];
}

export const CHINESE_NAME_STYLES = [
  WESTERN_MEDIEVAL_STYLE,
  WESTERN_EARLY_MODERN_STYLE,
  WESTERN_INDUSTRIAL_STYLE,
  WESTERN_MODERN_STYLE,
  CHINESE_CLASSICAL_STYLE,
  CHINESE_EARLY_MODERN_STYLE,
  CHINESE_MODERN_STYLE,
  MIXED_CHINESE_SLAVIC_STYLE
] as const satisfies readonly ChineseNameStyle[];

export const DEFAULT_CHINESE_NAME_STYLE_ID: ChineseNameStyleId = "western-medieval";

export const CHINESE_NAME_STYLE_CATEGORIES = ["classic", "other"] as const;

export const CHINESE_NAME_STYLE_CATEGORY_LABELS: Readonly<Record<ChineseNameStyleCategory, string>> = {
  classic: "Classic styles",
  other: "Other naming styles"
};

const STYLE_BY_ID = new Map<string, ChineseNameStyle>(CHINESE_NAME_STYLES.map(style => [style.id, style]));

export function isChineseNameStyleId(value: unknown): value is ChineseNameStyleId {
  return typeof value === "string" && STYLE_BY_ID.has(value);
}

export function isChineseNameStyleCategory(value: unknown): value is ChineseNameStyleCategory {
  return value === "classic" || value === "other";
}

export function getChineseNameStylesByCategory(category: ChineseNameStyleCategory): readonly ChineseNameStyle[] {
  return CHINESE_NAME_STYLES.filter(style => style.category === category);
}

/** Unknown or missing values always fall back to the restrained medieval western style. */
export function resolveChineseNameStyle(value: unknown): ChineseNameStyle {
  return (
    (typeof value === "string" ? STYLE_BY_ID.get(value) : undefined) ?? STYLE_BY_ID.get(DEFAULT_CHINESE_NAME_STYLE_ID)!
  );
}
