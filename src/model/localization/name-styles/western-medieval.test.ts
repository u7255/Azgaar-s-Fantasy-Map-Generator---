import { describe, expect, it } from "vitest";
import { type ChineseNameStyle, DEFAULT_CHINESE_NAME_STYLE_ID } from "../chinese-name-styles";
import { suggestChineseName } from "../transliteration-engine";
import { WESTERN_MEDIEVAL_STYLE } from "./western-medieval";

const STYLE: ChineseNameStyle = WESTERN_MEDIEVAL_STYLE;

const INDUSTRIAL_AND_MODERN_TERMS = [
  "工业省",
  "工业边区",
  "自由工业市",
  "工厂",
  "铁路",
  "公路",
  "高速",
  "地铁"
] as const;

describe("western medieval naming style", () => {
  it("remains the explicit default style", () => {
    expect(DEFAULT_CHINESE_NAME_STYLE_ID).toBe("western-medieval");
    expect(WESTERN_MEDIEVAL_STYLE.id).toBe(DEFAULT_CHINESE_NAME_STYLE_ID);
    expect(suggestChineseName("Frostmere").styleId).toBe("western-medieval");
  });

  it("keeps the default political corpus values unchanged", () => {
    expect(suggestChineseName("Kingdom of Aldoria").text).toBe("阿尔多里亚王国");
    expect(suggestChineseName("Theocracy of Aymar").text).toBe("艾马尔神权国");
    expect(suggestChineseName("Free City of Aymar").text).toBe("艾马尔自由市");
    expect(suggestChineseName("High Kingdom of Aldoria").text).toBe("阿尔多里亚至高王国");
    expect(suggestChineseName("Province of Aymar").text).toBe("艾马尔省");
    expect(suggestChineseName("March of Ardenia").text).toBe("阿登尼亚边区");
  });

  it("keeps restrained settlement and route suffixes", () => {
    expect(WESTERN_MEDIEVAL_STYLE.suffixes.burg).toEqual(["堡", "镇", "村", "港", "寨"]);
    expect(WESTERN_MEDIEVAL_STYLE.suffixes.route).toEqual(["道", "路", "径", "桥", "关"]);
    expect(WESTERN_MEDIEVAL_STYLE.suffixes.burg).not.toContain("厂");
    expect(WESTERN_MEDIEVAL_STYLE.suffixes.route).not.toContain("铁路");
  });

  it("does not opt into industrial or modern naming vocabulary", () => {
    expect(STYLE.properNameMode).toBe("balanced");
    expect(WESTERN_MEDIEVAL_STYLE.typePhrases).toEqual({
      cult: "教团",
      hospital: "医馆",
      market: "集市",
      museum: "藏馆",
      parliament: "议事厅",
      regiment: "军团",
      university: "学院"
    });
    expect(STYLE.disallowedTerms).toBeUndefined();
    expect(STYLE.maxProperNameCharacters).toBeUndefined();

    const namingTerms = [
      ...Object.values(WESTERN_MEDIEVAL_STYLE.words),
      ...Object.values(WESTERN_MEDIEVAL_STYLE.typePhrases),
      ...Object.values(WESTERN_MEDIEVAL_STYLE.suffixes).flat()
    ].join("");

    for (const term of INDUSTRIAL_AND_MODERN_TERMS) {
      expect(namingTerms, term).not.toContain(term);
    }
  });

  it("keeps common-name suggestions deterministic under the medieval style", () => {
    const first = suggestChineseName({ name: "Frostmere" }, { entityType: "burg", style: WESTERN_MEDIEVAL_STYLE });
    const second = suggestChineseName({ name: "Frostmere" }, { entityType: "burg", style: WESTERN_MEDIEVAL_STYLE });

    expect(first).toEqual(second);
    expect(first.styleId).toBe("western-medieval");
    expect(first.text).toMatch(/^[\p{Script=Han}]+$/u);
  });
});
