import { describe, expect, it } from "vitest";
import { suggestChineseName } from "../transliteration-engine";
import { WESTERN_EARLY_MODERN_STYLE } from "./western-early-modern";

describe("western early modern name style", () => {
  it("has a substantive early-modern semantic vocabulary", () => {
    expect(Object.keys(WESTERN_EARLY_MODERN_STYLE.words).length).toBeGreaterThanOrEqual(80);
    expect(WESTERN_EARLY_MODERN_STYLE.words).toMatchObject({
      charter: "特许",
      company: "商会",
      parliament: "议会",
      senate: "参议院",
      guild: "行会",
      merchant: "商人",
      customs: "海关",
      colony: "殖民",
      treaty: "条约",
      university: "大学",
      exchange: "交易所"
    });
  });

  it("distinguishes a river bank from financial banking", () => {
    expect(WESTERN_EARLY_MODERN_STYLE.words.bank).toBe("岸");
    expect(WESTERN_EARLY_MODERN_STYLE.words.banking).toBe("银行");
  });

  it("uses early-modern political forms with restrained geographic meanings", () => {
    expect(WESTERN_EARLY_MODERN_STYLE.typePhrases).toMatchObject({
      kingdom: "王国",
      duchy: "公国",
      empire: "帝国",
      county: "郡",
      march: "边区",
      "free city": "自由市",
      republic: "共和国",
      federation: "联邦",
      colony: "殖民地",
      dominion: "自治领",
      "chartered company": "特许公司",
      parliament: "议会",
      senate: "参议院",
      university: "大学"
    });
    expect(WESTERN_EARLY_MODERN_STYLE.typePhrases["free city"]).not.toContain("港");
    expect(WESTERN_EARLY_MODERN_STYLE.typePhrases.port).toBe("港");
    expect(WESTERN_EARLY_MODERN_STYLE.typePhrases["high kingdom"]).toBe("共主王国");
  });

  it("declares the balancing policy and blocks later industrial terms", () => {
    expect(WESTERN_EARLY_MODERN_STYLE.properNameMode).toBe("balanced");
    expect(WESTERN_EARLY_MODERN_STYLE.disallowedTerms).toEqual(
      expect.arrayContaining(["工业省", "工业边区", "铁路", "高速", "公路", "地铁"])
    );
  });

  it("keeps industrial and modern transport vocabulary out of style data", () => {
    const flatSuffixes = Object.values(WESTERN_EARLY_MODERN_STYLE.suffixes).flat();
    const moduleTerms = [
      ...Object.values(WESTERN_EARLY_MODERN_STYLE.words),
      ...Object.values(WESTERN_EARLY_MODERN_STYLE.typePhrases),
      ...flatSuffixes
    ];
    for (const term of ["工业", "工厂", "铁路", "高速", "公路", "地铁", "车站"]) {
      expect(
        moduleTerms.some(value => value.includes(term)),
        term
      ).toBe(false);
    }

    expect(WESTERN_EARLY_MODERN_STYLE.suffixes.province).toEqual(["省", "领", "边区"]);
    expect(WESTERN_EARLY_MODERN_STYLE.suffixes.route).toContain("驿路");
    expect(WESTERN_EARLY_MODERN_STYLE.suffixes.burg).toContain("港市");
  });

  it("uses the style vocabulary in generated political and commercial names", () => {
    const options = { entityType: "state", style: WESTERN_EARLY_MODERN_STYLE } as const;
    expect(
      suggestChineseName(
        { name: "Aymar", fullName: "Free City of Aymar" },
        { entityType: "state", style: WESTERN_EARLY_MODERN_STYLE }
      ).text
    ).toMatch(/自由市$/u);
    expect(suggestChineseName({ name: "Aymar", fullName: "Parliament of Aymar" }, options).text).toContain("议会");
    expect(suggestChineseName({ name: "Aymar", fullName: "University of Aymar" }, options).text).toContain("大学");
    expect(suggestChineseName({ name: "Royal Charter Company" }, options).text).toContain("特许");
    expect(suggestChineseName({ name: "Royal Exchange" }, options).text).toContain("交易所");
  });
});
