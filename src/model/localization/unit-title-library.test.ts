import { describe, expect, it } from "vitest";
import { CHINESE_NAME_STYLES } from "./chinese-name-styles";
import {
  REGIMENT_UNIT_TITLE_ENDINGS,
  regimentFleetTitles,
  regimentRoleFor,
  regimentUnitTitle,
  regimentUnitTitles
} from "./unit-title-library";

describe("regiment unit title library", () => {
  it("provides non-fleet titles for every style", () => {
    for (const style of CHINESE_NAME_STYLES) {
      const titles = regimentUnitTitles(style.id);
      expect(titles.length).toBeGreaterThan(0);
      expect(titles.every(title => !/舰|舟|船|水师/u.test(title))).toBe(true);
    }
  });

  it("keeps fleet semantics isolated", () => {
    for (const style of CHINESE_NAME_STYLES) {
      const source = "1st Fleet";
      const title = regimentUnitTitle(style.id, source);
      expect(regimentRoleFor(source)).toBe("fleet");
      expect(regimentFleetTitles(style.id)).toContain(title);
      expect(title).toMatch(/舰|水师/u);
    }
  });

  it.each([
    ["2nd Cavalry Regiment", /骑|马/u],
    ["3rd Artillery Regiment", /炮/u],
    ["4th Guard Regiment", /卫/u],
    ["5th Infantry Regiment", /步|枪/u]
  ])("honours the explicit role in %s", (source, expected) => {
    expect(regimentUnitTitle("western-modern", source)).toMatch(expected);
  });

  it("returns deterministic titles and records every complete ending", () => {
    const first = regimentUnitTitle("western-industrial", "1st Soroughian Regiment");
    const second = regimentUnitTitle("western-industrial", "1st Soroughian Regiment");
    expect(first).toBe(second);
    expect(REGIMENT_UNIT_TITLE_ENDINGS).toContain(first);
    expect(REGIMENT_UNIT_TITLE_ENDINGS).toContain("水师");
  });
});
