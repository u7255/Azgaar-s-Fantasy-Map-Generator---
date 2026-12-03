import { describe, expect, it } from "vitest";
import { countChineseNameCharacters, getChineseNameLengthBudget } from "../name-length-budget";
import { CHINESE_CLASSICAL_STYLE } from "./chinese-classical";

const MODERN_TERMS = ["省", "市", "区", "站", "工业", "铁路", "高速", "公路", "地铁", "机场", "现代"] as const;
const REQUIRED_ROOT_GROUPS = {
  nature: ["mountain", "river", "forest", "marsh", "lake", "valley"],
  architecture: ["castle", "tower", "palace", "gate", "bridge", "hall"],
  politics: ["kingdom", "empire", "republic", "council", "parliament", "crown"],
  transport: ["road", "route", "railway", "station", "port", "canal"],
  religion: ["temple", "shrine", "church", "monastery", "priest", "faith"]
} as const;

describe("Chinese classical name style", () => {
  it("declares semantic-first proper-name limits and a classical exclusion set", () => {
    expect(CHINESE_CLASSICAL_STYLE.properNameMode).toBe("semantic-first");
    expect(CHINESE_CLASSICAL_STYLE.commonCharactersOnly).toBe(true);
    expect(CHINESE_CLASSICAL_STYLE.disallowedTerms).toEqual(expect.arrayContaining([...MODERN_TERMS]));
    expect(CHINESE_CLASSICAL_STYLE.maxProperNameCharacters).toMatchObject({
      state: 4,
      province: 3,
      burg: 3,
      river: 3,
      route: 3
    });

    for (const limit of Object.values(CHINESE_CLASSICAL_STYLE.maxProperNameCharacters)) {
      expect(limit).toBeGreaterThanOrEqual(2);
    }
  });

  it("covers common semantic groups with readable Chinese roots", () => {
    expect(Object.keys(CHINESE_CLASSICAL_STYLE.words).length).toBeGreaterThanOrEqual(80);

    for (const group of Object.values(REQUIRED_ROOT_GROUPS)) {
      for (const source of group) {
        expect(CHINESE_CLASSICAL_STYLE.words[source], source).toMatch(/^[\p{Script=Han}]{1,5}$/u);
      }
    }

    for (const translation of Object.values(CHINESE_CLASSICAL_STYLE.words)) {
      for (const term of MODERN_TERMS) {
        expect(translation, term).not.toContain(term);
      }
    }
  });

  it("uses natural classical political phrases within the existing state budget", () => {
    const typePhrases = CHINESE_CLASSICAL_STYLE.typePhrases;
    const highKingdom = typePhrases["high kingdom"];

    expect(highKingdom).toBe("王国");
    expect(countChineseNameCharacters(highKingdom)).toBeLessThanOrEqual(getChineseNameLengthBudget("state").softMax);
    expect(typePhrases.theocracy).toBe("教国");
    expect(typePhrases.county).toBe("郡");
    expect(typePhrases.province).toBe("州");
    expect(typePhrases.march).toBe("边郡");
    expect(typePhrases.republic).toBe("共和邦");

    for (const translation of Object.values(typePhrases)) {
      expect(translation).not.toMatch(/上国|神道国/u);
    }
  });

  it("keeps suffixes classical and free of modern administrative terms", () => {
    const suffixes = Object.values(CHINESE_CLASSICAL_STYLE.suffixes).flat();

    expect(suffixes).toEqual(expect.arrayContaining(["州", "郡", "府", "城", "镇", "关", "驿", "山", "川"]));
    for (const suffix of suffixes) {
      for (const term of MODERN_TERMS) {
        expect(suffix, term).not.toContain(term);
      }
    }
  });
});
