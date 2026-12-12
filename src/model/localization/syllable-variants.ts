import type { ChineseNameEntityType } from "./name-length-budget";

export interface SyllableVariantOptions {
  styleId: string;
  entityType: ChineseNameEntityType;
  sourceName: string;
  entityKey: string;
  characterUse?: ReadonlyMap<string, number>;
  limit?: number;
}

const SYLLABLE_VARIANTS: Readonly<Record<string, readonly string[]>> = {
  斯: ["塞", "希", "索"],
  特: ["泰", "提", "德"],
  兹: ["泽", "齐", "西"],
  阿: ["亚", "艾", "奥"],
  尔: ["勒", "瑞", "里"],
  伊: ["依", "耶", "维"],
  克: ["柯", "凯"],
  罗: ["洛"],
  德: ["忒", "戴"]
};

const HAN_CHARACTERS = /\p{Script=Han}/u;
const MAX_TWO_CHARACTER_VARIANTS = 8;
const MAX_PARTIAL_MOVE_VARIANTS = 24;

function hash(value: string): number {
  let result = 2166136261;
  for (const character of value) {
    result ^= character.codePointAt(0)!;
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function adjacentRepeat(value: string): boolean {
  return /(.)\1/u.test(value);
}

function frequencyOf(value: string, characterUse?: ReadonlyMap<string, number>): number {
  let total = 0;
  for (const character of value) total += characterUse?.get(character) ?? 0;
  return total;
}

function variantScore(
  value: string,
  replacements: number,
  seed: string,
  characterUse?: ReadonlyMap<string, number>
): number {
  return replacements * 10_000 + frequencyOf(value, characterUse) * 100 + (hash(`${seed}|${value}`) % 100);
}

function moveScore(
  value: string,
  moved: number,
  seed: string,
  characterUse?: ReadonlyMap<string, number>
): number {
  return moved * 20_000 + frequencyOf(value, characterUse) * 100 + (hash(`${seed}|move|${value}`) % 100);
}

function hasAnchor(original: readonly string[], candidate: readonly string[]): boolean {
  return candidate.some((character, index) => character === original[index]);
}

export function buildSyllableVariants(stem: string, options: SyllableVariantOptions): string[] {
  const characters = [...stem];
  if (characters.length < 2) return [];

  const positions = characters
    .map((character, index) => ({ character, index, variants: SYLLABLE_VARIANTS[character] ?? [] }))
    .filter(item => item.variants.length > 0);
  if (!positions.length) return [];

  const candidates = new Map<string, { text: string; replacements: number; score: number }>();
  const add = (mutated: string[], replacements: number) => {
    const text = mutated.join("");
    if (text === stem || adjacentRepeat(text) || ![...text].every(character => HAN_CHARACTERS.test(character))) return;
    if (candidates.has(text)) return;
    candidates.set(text, {
      text,
      replacements,
      score: variantScore(text, replacements, `${options.styleId}|${options.sourceName}|${options.entityKey}`, options.characterUse)
    });
  };

  for (const position of positions) {
    for (const replacement of position.variants) {
      const mutated = [...characters];
      mutated[position.index] = replacement;
      add(mutated, 1);
    }
  }

  let combined = 0;
  for (let left = 0; left < positions.length && combined < MAX_TWO_CHARACTER_VARIANTS; left++) {
    for (let right = left + 1; right < positions.length && combined < MAX_TWO_CHARACTER_VARIANTS; right++) {
      for (const leftReplacement of positions[left].variants) {
        for (const rightReplacement of positions[right].variants) {
          const mutated = [...characters];
          mutated[positions[left].index] = leftReplacement;
          mutated[positions[right].index] = rightReplacement;
          add(mutated, 2);
          combined++;
          if (combined >= MAX_TWO_CHARACTER_VARIANTS) break;
        }
        if (combined >= MAX_TWO_CHARACTER_VARIANTS) break;
      }
      if (combined >= MAX_TWO_CHARACTER_VARIANTS) break;
    }
  }

  return [...candidates.values()]
    .sort(
      (left, right) =>
        left.replacements - right.replacements ||
        left.score - right.score ||
        left.text.localeCompare(right.text)
    )
    .slice(0, options.limit ?? 24)
    .map(candidate => candidate.text);
}

export function buildPartialSyllableMoveVariants(
  stem: string,
  options: SyllableVariantOptions
): string[] {
  const characters = [...stem];
  if (characters.length < 3 || !characters.every(character => HAN_CHARACTERS.test(character))) return [];

  const seed = `${options.styleId}|${options.sourceName}|${options.entityKey}`;
  const candidates = new Map<string, { text: string; moved: number; score: number }>();
  const add = (mutated: string[], moved: number) => {
    const text = mutated.join("");
    if (
      text === stem ||
      adjacentRepeat(text) ||
      !hasAnchor(characters, mutated) ||
      candidates.has(text)
    ) {
      return;
    }
    candidates.set(text, {
      text,
      moved,
      score: moveScore(text, moved, seed, options.characterUse)
    });
  };

  for (let index = 0; index < characters.length - 1; index++) {
    const mutated = [...characters];
    [mutated[index], mutated[index + 1]] = [mutated[index + 1], mutated[index]];
    add(mutated, 2);
  }

  const tailAfterFirst = [characters[0], characters.at(-1)!, ...characters.slice(1, -1)];
  add(tailAfterFirst, 1);

  return [...candidates.values()]
    .sort(
      (left, right) =>
        left.moved - right.moved ||
        left.score - right.score ||
        left.text.localeCompare(right.text)
    )
    .slice(0, Math.min(options.limit ?? MAX_PARTIAL_MOVE_VARIANTS, MAX_PARTIAL_MOVE_VARIANTS))
    .map(candidate => candidate.text);
}
