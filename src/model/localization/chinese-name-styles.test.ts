import { describe, expect, it } from "vitest";
import {
  CHINESE_NAME_STYLE_IDS,
  CHINESE_NAME_STYLES,
  DEFAULT_CHINESE_NAME_STYLE_ID,
  isChineseNameStyleId,
  resolveChineseNameStyle
} from "./chinese-name-styles";

describe("T12-C naming style registry", () => {
  it("registers the complete stable style matrix", () => {
    expect(CHINESE_NAME_STYLES.map(style => style.id)).toEqual([...CHINESE_NAME_STYLE_IDS]);
    expect(new Set(CHINESE_NAME_STYLES.map(style => style.id)).size).toBe(CHINESE_NAME_STYLE_IDS.length);
    expect(new Set(CHINESE_NAME_STYLES.map(style => style.label)).size).toBe(CHINESE_NAME_STYLE_IDS.length);
  });

  it("uses restrained common-character western medieval names by default", () => {
    const style = resolveChineseNameStyle(undefined);
    expect(style.id).toBe(DEFAULT_CHINESE_NAME_STYLE_ID);
    expect(style).toMatchObject({
      tradition: "western",
      register: "medieval",
      commonCharactersOnly: true,
      hybrid: false
    });
  });

  it("ships substantive roots and type translations for every usable style", () => {
    for (const style of CHINESE_NAME_STYLES) {
      expect(Object.keys(style.words).length, style.id).toBeGreaterThanOrEqual(18);
    }
    expect(Object.keys(resolveChineseNameStyle("chinese-classical").typePhrases)).not.toHaveLength(0);
    expect(Object.keys(resolveChineseNameStyle("chinese-early-modern").typePhrases)).not.toHaveLength(0);
    expect(Object.keys(resolveChineseNameStyle("chinese-modern").typePhrases)).not.toHaveLength(0);
    expect(Object.keys(resolveChineseNameStyle("mixed-chinese-slavic").typePhrases)).not.toHaveLength(0);
  });

  it("keeps mixed style optional and resolves unknown values to the default", () => {
    expect(CHINESE_NAME_STYLES.filter(style => style.hybrid).map(style => style.id)).toEqual(["mixed-chinese-slavic"]);
    expect(resolveChineseNameStyle("future-style").id).toBe(DEFAULT_CHINESE_NAME_STYLE_ID);
    expect(isChineseNameStyleId("mixed-chinese-slavic")).toBe(true);
    expect(isChineseNameStyleId("future-style")).toBe(false);
  });
});
