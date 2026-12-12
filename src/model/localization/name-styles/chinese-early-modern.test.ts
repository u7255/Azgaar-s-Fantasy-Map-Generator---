import { describe, expect, it } from "vitest";
import { countChineseNameCharacters, getChineseNameLengthBudget } from "../name-length-budget";
import { CHINESE_EARLY_MODERN_STYLE } from "./chinese-early-modern";

const REQUIRED_CORE_ROOTS = {
  charter: "特许",
  company: "公司",
  parliament: "议会",
  senate: "参议院",
  academy: "学院",
  hospital: "医院",
  museum: "博物院",
  bank: "银行",
  merchant: "商人",
  trade: "贸易",
  railway: "铁路",
  station: "车站",
  telegraph: "电报"
} as const;

const OUT_OF_ERA_OR_MECHANICAL_TERMS = [
  "工业省",
  "工业边区",
  "工业",
  "工厂",
  "高速",
  "高速公路",
  "高铁",
  "地铁",
  "机场"
] as const;

describe("Chinese early-modern name style", () => {
  it("keeps known city names out of country stems while leaving them for minor places", () => {
    const realCities = [
      "江宁",
      "苏州",
      "杭州",
      "福州",
      "济南",
      "开封",
      "太原",
      "西安",
      "成都",
      "武昌",
      "长沙",
      "广州",
      "桂林",
      "云南",
      "贵阳",
      "安庆",
      "天津",
      "扬州",
      "宁波",
      "泉州"
    ];
    const stateStems = CHINESE_EARLY_MODERN_STYLE.nativeStems.state;
    const markerStems = CHINESE_EARLY_MODERN_STYLE.nativeStems.marker;

    expect(realCities.filter(city => stateStems.some(stem => stem === city))).toEqual([]);
    expect(realCities).toEqual(
      expect.arrayContaining(markerStems.filter(stem => realCities.some(city => city === stem)))
    );
  });

  it("covers early-modern institutions, commerce, culture and communication with semantic roots", () => {
    expect(Object.keys(CHINESE_EARLY_MODERN_STYLE.words).length).toBeGreaterThanOrEqual(80);
    expect(CHINESE_EARLY_MODERN_STYLE.words).toMatchObject(REQUIRED_CORE_ROOTS);

    for (const [source, translation] of Object.entries(CHINESE_EARLY_MODERN_STYLE.words)) {
      expect(translation, source).toMatch(/^[\p{Script=Han}]{1,5}$/u);
    }
  });

  it("uses natural transitional political forms without turning a high kingdom into a crownland", () => {
    const typePhrases = CHINESE_EARLY_MODERN_STYLE.typePhrases;

    expect(typePhrases["high kingdom"]).toBe("王国");
    expect(typePhrases["free city"]).toBe("自由市");
    expect(typePhrases["free city"]).not.toContain("港");
    expect(typePhrases).toMatchObject({
      county: "县",
      province: "省",
      march: "边省",
      republic: "共和国",
      theocracy: "教权国"
    });

    for (const translation of Object.values(typePhrases)) {
      expect(translation).not.toMatch(/王领|上国|神道国/u);
      expect(countChineseNameCharacters(translation)).toBeLessThanOrEqual(getChineseNameLengthBudget("state").hardMax);
    }
  });

  it("keeps settlement and route endings era-appropriate", () => {
    expect(CHINESE_EARLY_MODERN_STYLE.suffixes.burg).toEqual(["城", "镇", "埠"]);
    expect(CHINESE_EARLY_MODERN_STYLE.suffixes.burg).not.toContain("关");
    expect(CHINESE_EARLY_MODERN_STYLE.suffixes.route).toEqual(["官道", "驿路", "铁路"]);
    expect(CHINESE_EARLY_MODERN_STYLE.suffixes.market).toEqual(["市", "港", "集", "商埠"]);
    expect(CHINESE_EARLY_MODERN_STYLE.suffixes.regiment).toEqual(["军", "团", "营"]);

    for (const [entityType, suffixes] of Object.entries(CHINESE_EARLY_MODERN_STYLE.suffixes)) {
      if (entityType === "route") continue;
      expect(suffixes, entityType).not.toContain("铁路");
    }
  });

  it("balances proper names and blocks mechanical or later-industrial terminology", () => {
    expect(CHINESE_EARLY_MODERN_STYLE.properNameMode).toBe("balanced");
    expect(CHINESE_EARLY_MODERN_STYLE.disallowedTerms).toEqual(
      expect.arrayContaining([...OUT_OF_ERA_OR_MECHANICAL_TERMS])
    );

    for (const limit of Object.values(CHINESE_EARLY_MODERN_STYLE.maxProperNameCharacters)) {
      expect(limit).toBeGreaterThanOrEqual(2);
    }

    const values = [
      ...Object.values(CHINESE_EARLY_MODERN_STYLE.words),
      ...Object.values(CHINESE_EARLY_MODERN_STYLE.typePhrases),
      ...Object.values(CHINESE_EARLY_MODERN_STYLE.suffixes).flat()
    ].join("");
    for (const term of OUT_OF_ERA_OR_MECHANICAL_TERMS) {
      expect(values, term).not.toContain(term);
    }
  });
});
