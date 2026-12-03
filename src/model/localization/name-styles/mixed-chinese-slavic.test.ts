import { describe, expect, it } from "vitest";
import { countChineseNameCharacters } from "../name-length-budget";
import { MIXED_CHINESE_SLAVIC_STYLE } from "./mixed-chinese-slavic";

const MODERN_INDUSTRIAL_TERMS = [
  "省",
  "市",
  "区",
  "站",
  "工业",
  "工厂",
  "铁路",
  "高速",
  "公路",
  "地铁",
  "机场",
  "现代"
] as const;
const DUPLICATE_ENDINGS = [
  "郡郡",
  "领领",
  "城城",
  "镇镇",
  "港港",
  "堡堡",
  "河河",
  "川川",
  "山山",
  "道道",
  "路路",
  "桥桥"
] as const;
const REQUIRED_ROOT_GROUPS = {
  nature: ["mountain", "river", "forest", "marsh", "lake", "valley", "coast", "island"],
  settlement: ["castle", "town", "village", "bridge", "harbor", "market"],
  politics: ["king", "kingdom", "crown", "council", "duke", "empire"],
  religion: ["temple", "church", "monastery", "shrine", "faith", "priest"],
  slavic: ["grad", "gorod", "ovo", "ov", "ev", "sk", "berg", "burg"]
} as const;
const PREFIX_ENTITY_TYPES = ["burg", "river", "feature", "marker"] as const;
const PREFIX_EXCLUDED_ENTITY_TYPES = [
  "state",
  "province",
  "route",
  "zone",
  "journey",
  "market",
  "regiment",
  "culture",
  "religion",
  "biome",
  "good",
  "addedLabel",
  "lore"
] as const;

describe("mixed Chinese and Slavic name style", () => {
  it("limits automatic hybrid prefixes to settlements and landscape features", () => {
    expect(MIXED_CHINESE_SLAVIC_STYLE.hybrid).toBe(true);
    expect(MIXED_CHINESE_SLAVIC_STYLE.hybridPrefixEntities).toEqual([...PREFIX_ENTITY_TYPES]);

    for (const entityType of PREFIX_EXCLUDED_ENTITY_TYPES) {
      expect(MIXED_CHINESE_SLAVIC_STYLE.hybridPrefixEntities, entityType).not.toContain(entityType);
    }
  });

  it("declares a balanced proper-name policy and common-character exclusions", () => {
    expect(MIXED_CHINESE_SLAVIC_STYLE.properNameMode).toBe("balanced");
    expect(MIXED_CHINESE_SLAVIC_STYLE.commonCharactersOnly).toBe(true);
    expect(MIXED_CHINESE_SLAVIC_STYLE.disallowedTerms).toEqual(
      expect.arrayContaining([...MODERN_INDUSTRIAL_TERMS, ...DUPLICATE_ENDINGS])
    );
    expect(MIXED_CHINESE_SLAVIC_STYLE.maxProperNameCharacters).toMatchObject({
      state: 4,
      province: 3,
      burg: 3,
      river: 3,
      route: 3
    });

    for (const limit of Object.values(MIXED_CHINESE_SLAVIC_STYLE.maxProperNameCharacters)) {
      expect(limit).toBeGreaterThanOrEqual(2);
    }
  });

  it("uses natural mixed political phrases without forcing a united or port reading", () => {
    const typePhrases = MIXED_CHINESE_SLAVIC_STYLE.typePhrases;

    expect(typePhrases["high kingdom"]).toBe("共主国");
    expect(typePhrases["free city"]).toBe("自由城");
    expect(typePhrases.county).toBe("郡");
    expect(typePhrases.province).toBe("领");
    expect(typePhrases.route).toBe("商路");
    expect(typePhrases.river).toBe("川");
    expect(Object.values(typePhrases)).not.toContain("联合王国");

    for (const phrase of Object.values(typePhrases)) {
      expect(phrase).not.toMatch(/联合王国|港市/u);
      expect(countChineseNameCharacters(phrase)).toBeGreaterThan(0);
    }
  });

  it("covers mixed semantic groups and Slavic place-name components", () => {
    expect(Object.keys(MIXED_CHINESE_SLAVIC_STYLE.words).length).toBeGreaterThanOrEqual(100);

    for (const group of Object.values(REQUIRED_ROOT_GROUPS)) {
      for (const source of group) {
        expect(MIXED_CHINESE_SLAVIC_STYLE.words[source], source).toMatch(/^[\p{Script=Han}]{1,4}$/u);
      }
    }

    for (const translation of Object.values(MIXED_CHINESE_SLAVIC_STYLE.words)) {
      for (const term of MODERN_INDUSTRIAL_TERMS) {
        expect(translation, term).not.toContain(term);
      }
    }
  });

  it("keeps suffixes mixed and free of modern or duplicated administrative endings", () => {
    const suffixes = Object.values(MIXED_CHINESE_SLAVIC_STYLE.suffixes).flat();

    expect(suffixes).toEqual(expect.arrayContaining(["港", "堡", "城", "镇", "山", "川", "商路"]));
    for (const suffix of suffixes) {
      for (const term of MODERN_INDUSTRIAL_TERMS) {
        expect(suffix, term).not.toContain(term);
      }
    }
  });
});
