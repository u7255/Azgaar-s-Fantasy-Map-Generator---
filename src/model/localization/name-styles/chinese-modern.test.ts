import { describe, expect, it } from "vitest";
import type { ChineseNameEntityType } from "../name-length-budget";
import type { ChineseNameSource } from "../transliteration-engine";
import { suggestChineseName } from "../transliteration-engine";
import { CHINESE_MODERN_STYLE } from "./chinese-modern";

const MODERN_INSTITUTION_ROOTS = [
  "university",
  "hospital",
  "parliament",
  "museum",
  "government",
  "metro",
  "expressway",
  "airport",
  "county",
  "district",
  "station",
  "port"
] as const;

function suggest(source: string | ChineseNameSource, entityType: ChineseNameEntityType) {
  return suggestChineseName(source, { entityType, style: CHINESE_MODERN_STYLE }).text;
}

describe("Chinese modern naming style", () => {
  it("covers modern institutions and administrative vocabulary with semantic roots", () => {
    for (const root of MODERN_INSTITUTION_ROOTS) {
      expect(CHINESE_MODERN_STYLE.words[root], root).toEqual(expect.any(String));
      expect(CHINESE_MODERN_STYLE.words[root], root).not.toHaveLength(0);
    }

    expect(CHINESE_MODERN_STYLE.words).toMatchObject({
      university: "大学",
      hospital: "医院",
      parliament: "议会",
      museum: "博物馆",
      government: "政府",
      metro: "地铁",
      expressway: "高速",
      airport: "机场",
      county: "县",
      district: "区",
      station: "站",
      port: "港"
    });
  });

  it("uses modern political type translations without inventing a United Kingdom", () => {
    expect(CHINESE_MODERN_STYLE.typePhrases).toMatchObject({
      kingdom: "王国",
      duchy: "公国",
      empire: "帝国",
      federation: "联邦",
      county: "县",
      province: "省",
      march: "边区",
      "free city": "自由市",
      "high kingdom": "王国",
      theocracy: "神权国"
    });
    expect(CHINESE_MODERN_STYLE.typePhrases["high kingdom"]).not.toBe("联合王国");

    expect(suggest({ name: "Soroughia", fullName: "High Kingdom of Soroughia" }, "state")).toMatch(
      /联合王国$|二元君主国$|君主立宪国$|王国$|公国$|王朝$|国$|^大/u
    );
    expect(suggest({ name: "Aymar", fullName: "County of Aymar" }, "province")).toMatch(/县$/u);
    expect(suggest({ name: "Aymar", fullName: "Province of Aymar" }, "province")).toMatch(/省$/u);
  });

  it("keeps natural markers out of urban and transit endings", () => {
    expect(CHINESE_MODERN_STYLE.suffixes.marker).toEqual(["山", "湖", "湾", "峰"]);
    expect(CHINESE_MODERN_STYLE.suffixes.marker).not.toEqual(expect.arrayContaining(["市", "站"]));

    for (const name of ["Aymar Peak", "Aymar Lake", "Aymar Bay", "Aymar Mountain"] as const) {
      const suggestion = suggest(name, "marker");
      expect(suggestion).toMatch(/[山湖湾峰]$/u);
      expect(suggestion).not.toMatch(/[市站]/u);
    }
  });

  it("keeps settlements modern and free of historical administrative endings", () => {
    expect(CHINESE_MODERN_STYLE.suffixes.burg).toEqual(["市", "城", "镇"]);
    expect(CHINESE_MODERN_STYLE.suffixes.burg).not.toEqual(expect.arrayContaining(["堡", "寨"]));
    expect(CHINESE_MODERN_STYLE.suffixes.market).toEqual(["市", "市场", "商贸区", "交易所"]);
    expect(CHINESE_MODERN_STYLE.suffixes.regiment).toContain("旅");

    const suggestion = suggest("Kastellanburg", "burg");
    expect(suggestion).not.toMatch(/[堡寨郡]/u);
    expect(suggestion).toMatch(/[市城港镇街道]$/u);
  });

  it("declares a balanced proper-name policy and blocks anachronistic terms", () => {
    expect(CHINESE_MODERN_STYLE.properNameMode).toBe("balanced");
    expect(Object.values(CHINESE_MODERN_STYLE.maxProperNameCharacters ?? {}).every(value => value >= 2)).toBe(true);
    expect(CHINESE_MODERN_STYLE.disallowedTerms).toEqual(
      expect.arrayContaining(["工业省", "工业边区", "堡", "寨", "郡"])
    );
  });

  it("uses modern institution phrases in complete names", () => {
    expect(suggest({ name: "Aymar", fullName: "University of Aymar" }, "state")).toMatch(/大学$/u);
    expect(suggest({ name: "Aymar", fullName: "Hospital of Aymar" }, "state")).toMatch(/医院$/u);
    expect(suggest({ name: "Aymar", fullName: "Parliament of Aymar" }, "state")).toMatch(/议会$/u);
    expect(suggest({ name: "Aymar", fullName: "Museum of Aymar" }, "state")).toMatch(/博物馆$/u);
  });
});
