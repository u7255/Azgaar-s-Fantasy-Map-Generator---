import { describe, expect, it } from "vitest";
import { suggestChineseNameWithTrace } from "../transliteration-engine";
import { WESTERN_INDUSTRIAL_STYLE } from "./western-industrial";

const MECHANICAL_INDUSTRIAL_TERMS = ["工业省", "工业边区", "自由工业市"] as const;

describe("western industrial naming style", () => {
  it("keeps industrial meaning in a substantive root vocabulary", () => {
    const requiredRoots = [
      "coal",
      "steam",
      "rail",
      "iron",
      "steel",
      "factory",
      "foundry",
      "mill",
      "mine",
      "works",
      "station",
      "tunnel",
      "engine",
      "dock"
    ] as const;

    for (const root of requiredRoots) {
      expect(WESTERN_INDUSTRIAL_STYLE.words[root], root).toEqual(expect.any(String));
      expect(WESTERN_INDUSTRIAL_STYLE.words[root], root).not.toHaveLength(0);
    }

    expect(WESTERN_INDUSTRIAL_STYLE.words).toMatchObject({
      bach: "溪",
      berg: "山",
      burg: "堡",
      dorf: "村",
      hafen: "港",
      stadt: "城",
      stein: "石",
      weg: "路"
    });
  });

  it("keeps ordinary political and geographic types free of mechanical industrialization", () => {
    expect(WESTERN_INDUSTRIAL_STYLE.typePhrases).toMatchObject({
      "free city": "自由市",
      "high kingdom": "共主王国",
      march: "边区",
      province: "省"
    });
    expect(WESTERN_INDUSTRIAL_STYLE.typePhrases["high kingdom"]).not.toBe("联合王国");

    const typeValues = Object.values(WESTERN_INDUSTRIAL_STYLE.typePhrases).join("");
    for (const term of MECHANICAL_INDUSTRIAL_TERMS) {
      expect(typeValues).not.toContain(term);
    }
  });

  it("does not turn settlements or markers into random industrial facilities", () => {
    expect(WESTERN_INDUSTRIAL_STYLE.suffixes.burg).not.toContain("厂");
    expect(WESTERN_INDUSTRIAL_STYLE.suffixes.marker).toEqual(expect.not.arrayContaining(["厂", "矿", "站"]));
    expect(WESTERN_INDUSTRIAL_STYLE.suffixes.route).toContain("铁路");
  });

  it("declares a balanced proper-name policy and rejects mechanical combinations", () => {
    expect(WESTERN_INDUSTRIAL_STYLE.properNameMode).toBe("balanced");
    expect(WESTERN_INDUSTRIAL_STYLE.disallowedTerms).toEqual(expect.arrayContaining([...MECHANICAL_INDUSTRIAL_TERMS]));
  });

  it("drives compound industrial names from semantic roots", () => {
    const suggestion = suggestChineseNameWithTrace("Coalbrook", {
      entityType: "burg",
      style: WESTERN_INDUSTRIAL_STYLE
    });

    expect(suggestion.localizedName.styleId).toBe("western-industrial");
    expect(suggestion.localizedName.text).toContain("煤");
    expect(suggestion.localizedName.text).toContain("溪");
    expect(suggestion.layers).toContain("roots");
  });
});
