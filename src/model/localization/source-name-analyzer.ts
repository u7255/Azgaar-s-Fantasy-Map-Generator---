import type { ChineseNameEntityType } from "./name-length-budget";

export type SourceNameLanguage = "polish" | "lithuanian" | "finnish" | "english" | "unknown";

export interface SourceNameMorphology {
  language: SourceNameLanguage;
  derivationalSuffix?: string;
  stem: string;
}

export interface AnalyzedSourceName {
  normalized: string;
  language: SourceNameLanguage;
  modifiers: readonly string[];
  modifierTranslations: readonly string[];
  head: string;
  structuralWords: readonly string[];
  typeWords: readonly string[];
  morphology: SourceNameMorphology;
  rootFamilyKey: string;
}

export const POLISH_MODIFIER_TRANSLATIONS = {
  nowa: "新",
  nowy: "新",
  nowe: "新",
  stara: "旧",
  stary: "旧",
  stare: "旧",
  czarna: "黑",
  czarny: "黑",
  czarne: "黑",
  "biała": "白",
  "biały": "白",
  "białe": "白",
  wielka: "大",
  wielki: "大",
  wielkie: "大",
  "mała": "小",
  "mały": "小",
  "małe": "小"
} as const satisfies Readonly<Record<string, string>>;

export const SOURCE_STRUCTURAL_WORDS = new Set([
  "ziemia",
  "kraina",
  "włość",
  "włosc",
  "miasto",
  "gród",
  "grod",
  "land",
  "terra",
  "terre"
]);

const ROUTE_TYPE_WORDS = new Set([
  "route",
  "trail",
  "lane",
  "path",
  "way",
  "passage",
  "road",
  "track",
  "street",
  "highway"
]);

const POLISH_SUFFIXES = ["owice", "ów", "owo", "ice", "iec", "ska", "ski"] as const;
const LITHUANIAN_SUFFIXES = ["iškiai", "iškis", "iūnai", "ava", "ai"] as const;
const FINNISH_SUFFIXES = ["järvi", "mäki", "vaara", "nen", "lä", "la"] as const;

function normalizeSourceName(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’]/gu, "")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim()
    .replace(/\s+/gu, " ");
}

function matchLongestSuffix(
  value: string,
  suffixes: readonly string[],
  language: SourceNameLanguage
): { language: SourceNameLanguage; suffix: string } | undefined {
  const suffix = [...suffixes].sort((left, right) => right.length - left.length).find(candidate => value.endsWith(candidate));
  return suffix ? { language, suffix } : undefined;
}

function detectMorphology(tokens: readonly string[]): SourceNameMorphology {
  const last = tokens.at(-1) ?? "";
  const matches = [
    matchLongestSuffix(last, LITHUANIAN_SUFFIXES, "lithuanian"),
    matchLongestSuffix(last, FINNISH_SUFFIXES, "finnish"),
    matchLongestSuffix(last, POLISH_SUFFIXES, "polish")
  ].filter((match): match is { language: SourceNameLanguage; suffix: string } => Boolean(match));
  const match = matches.sort((left, right) => right.suffix.length - left.suffix.length)[0];
  if (!match) {
    return {
      language: "unknown",
      stem: tokens.join(" ")
    };
  }

  const stem = [...tokens.slice(0, -1), last.slice(0, -match.suffix.length)].filter(Boolean).join(" ");
  return {
    language: match.language,
    derivationalSuffix: match.suffix,
    stem: stem || last
  };
}

export function analyzeSourceName(
  source: string,
  entityType?: ChineseNameEntityType
): AnalyzedSourceName {
  const normalized = normalizeSourceName(source);
  const tokens = normalized.split(" ").filter(Boolean);
  const modifiers: string[] = [];
  const modifierTranslations: string[] = [];
  const headTokens: string[] = [];
  const structuralWords: string[] = [];
  const typeWords: string[] = [];

  for (const token of tokens) {
    const modifier = POLISH_MODIFIER_TRANSLATIONS[token as keyof typeof POLISH_MODIFIER_TRANSLATIONS];
    if (modifier) {
      modifiers.push(token);
      modifierTranslations.push(modifier);
      continue;
    }
    if (ROUTE_TYPE_WORDS.has(token) && (entityType === "route" || !entityType)) {
      typeWords.push(token);
      continue;
    }
    if (SOURCE_STRUCTURAL_WORDS.has(token)) {
      structuralWords.push(token);
      typeWords.push(token);
    }
    headTokens.push(token);
  }

  const detectionTokens = headTokens.length ? headTokens : tokens;
  const morphology = detectMorphology(detectionTokens);
  const language = modifiers.length ? "polish" : morphology.language;
  const rootFamilyKey = [
    language,
    modifiers.length ? modifiers.join("+") : "*",
    morphology.stem || normalized
  ].join(":");

  return {
    normalized,
    language,
    modifiers,
    modifierTranslations,
    head: headTokens.join(" "),
    structuralWords,
    typeWords,
    morphology: { ...morphology, language },
    rootFamilyKey
  };
}
