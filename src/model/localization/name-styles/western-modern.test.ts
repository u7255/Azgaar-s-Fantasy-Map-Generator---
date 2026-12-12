import { describe, expect, it } from "vitest";
import { suggestChineseName } from "../transliteration-engine";
import { WESTERN_MODERN_STYLE } from "./western-modern";

const MODERN_ROOT_TERMS = [
  "city",
  "district",
  "county",
  "municipality",
  "avenue",
  "boulevard",
  "expressway",
  "station",
  "airport",
  "metro",
  "university",
  "hospital",
  "museum",
  "parliament"
] as const;

describe("western modern naming style", () => {
  it("covers modern administrative, transport and civic vocabulary", () => {
    expect(Object.keys(WESTERN_MODERN_STYLE.words).length).toBeGreaterThanOrEqual(50);
    for (const root of MODERN_ROOT_TERMS) {
      expect(WESTERN_MODERN_STYLE.words[root], root).toEqual(expect.any(String));
      expect(WESTERN_MODERN_STYLE.words[root], root).not.toHaveLength(0);
    }

    expect(WESTERN_MODERN_STYLE.words).toMatchObject({
      city: "市",
      district: "区",
      county: "县",
      municipality: "自治市",
      expressway: "高速公路",
      station: "站",
      airport: "机场",
      metro: "地铁",
      university: "大学",
      hospital: "医院",
      museum: "博物馆",
      parliament: "议会"
    });
  });

  it("uses clear modern political forms without conflating distinct systems", () => {
    expect(WESTERN_MODERN_STYLE.typePhrases).toMatchObject({
      county: "县",
      duchy: "公国",
      kingdom: "王国",
      empire: "帝国",
      march: "边疆区",
      "free city": "自由市",
      republic: "共和国",
      federation: "联邦",
      theocracy: "神权国"
    });
    expect(WESTERN_MODERN_STYLE.typePhrases["high kingdom"]).toBe("共主王国");
    expect(WESTERN_MODERN_STYLE.typePhrases["high kingdom"]).not.toBe("联合王国");
    expect(WESTERN_MODERN_STYLE.typePhrases.theocracy).not.toContain("宪政");
  });

  it("keeps marker suffixes away from civic and transport facility roles", () => {
    expect(WESTERN_MODERN_STYLE.suffixes.marker).not.toEqual(expect.arrayContaining(["市", "站"]));
    expect(WESTERN_MODERN_STYLE.suffixes.marker).toEqual(["广场", "公园", "中心", "塔", "港", "湾"]);
  });

  it("removes old fortress and county suffixes while keeping modern settlement and route forms", () => {
    expect(WESTERN_MODERN_STYLE.suffixes.burg).toEqual(["市", "城", "镇"]);
    expect(WESTERN_MODERN_STYLE.suffixes.burg).not.toEqual(expect.arrayContaining(["堡", "寨", "郡"]));
    expect(WESTERN_MODERN_STYLE.suffixes.route).toEqual(["大道", "公路", "步道"]);
    expect(WESTERN_MODERN_STYLE.suffixes.river).toEqual(["河", "江", "水道"]);
    expect(WESTERN_MODERN_STYLE.suffixes.religion).toEqual(["教会", "教团", "教派"]);
  });

  it("declares balanced proper-name limits and blocks obsolete administrative terms", () => {
    expect(WESTERN_MODERN_STYLE.properNameMode).toBe("balanced");
    expect(WESTERN_MODERN_STYLE.disallowedTerms).toEqual(
      expect.arrayContaining(["工业省", "工业边区", "堡", "寨", "郡", "铁道", "驿路"])
    );

    const properNameLimits = Object.values(WESTERN_MODERN_STYLE.maxProperNameCharacters);
    expect(properNameLimits.length).toBeGreaterThanOrEqual(10);
    expect(properNameLimits.every(limit => limit >= 2)).toBe(true);
  });

  it("has no obsolete settlement or county terms in its own naming data", () => {
    const moduleTerms = [
      ...Object.values(WESTERN_MODERN_STYLE.words),
      ...Object.values(WESTERN_MODERN_STYLE.typePhrases),
      ...Object.values(WESTERN_MODERN_STYLE.suffixes).flat()
    ];

    for (const term of ["堡", "寨", "郡", "驿路", "驿道", "官道"]) {
      expect(
        moduleTerms.some(value => value.includes(term)),
        term
      ).toBe(false);
    }
  });

  it("renders county and province as modern administrative units", () => {
    const options = { entityType: "province", style: WESTERN_MODERN_STYLE } as const;
    expect(suggestChineseName({ name: "Aymar", fullName: "County of Aymar" }, options).text).toMatch(/县$/u);
    expect(suggestChineseName({ name: "Orporland", fullName: "Province of Orporland" }, options).text).toMatch(/省$/u);
  });
});
