import { afterEach, describe, expect, it } from "vitest";
import { Catalog } from "@/utils/i18n";
import { BattleRules } from "./battle-rules";

afterEach(() => Catalog.use("en", {}));

describe("battle names", () => {
  it("localizes every battle title around the place name", () => {
    Catalog.use("zh", {
      "Battle of {{place}}": "{{place}}之战",
      "Naval Battle of {{place}}": "{{place}}海战",
      "Siege of {{place}}": "{{place}}围城战",
      "{{place}} Ambush": "{{place}}伏击战",
      "{{place}} Landing": "{{place}}登陆战",
      "Bombardment of {{place}}": "{{place}}炮击战",
      "{{place}} Air Battle": "{{place}}空战"
    });

    expect(BattleRules.getName("field", "漫川")).toBe("漫川之战");
    expect(BattleRules.getName("naval", "漫川")).toBe("漫川海战");
    expect(BattleRules.getName("siege", "漫川")).toBe("漫川围城战");
    expect(BattleRules.getName("ambush", "漫川")).toBe("漫川伏击战");
    expect(BattleRules.getName("landing", "漫川")).toBe("漫川登陆战");
    expect(BattleRules.getName("bombardment", "漫川")).toBe("漫川炮击战");
    expect(BattleRules.getName("air", "漫川")).toBe("漫川空战");
  });
});
