import { describe, expect, it } from "vitest";
import { CHINESE_NAME_STYLES, type ChineseNameStyleId } from "./chinese-name-styles";
import { assessChineseNameLength, type ChineseNameEntityType } from "./name-length-budget";
import { allocateChineseNames, getChineseNameStem, suggestChineseName } from "./transliteration-engine";

function name(
  style: ChineseNameStyleId,
  source: string | { name: string; fullName?: string; type?: string; context?: { role?: string } },
  entityType: ChineseNameEntityType
) {
  return suggestChineseName(source, { entityType, style }).text;
}

describe("eight-style output matrix", () => {
  it("keeps the western styles stable while the Chinese styles diverge by period", () => {
    expect(name("western-medieval", "Frostmere", "burg")).toBe("霜湖堡");
    expect(name("western-early-modern", "Frostmere", "burg")).toBe("霜湖城");
    expect(name("western-industrial", "Frostmere", "burg")).toBe("霜池城");
    expect(name("western-modern", "Frostmere", "burg")).toBe("霜湖市");

    const classical = name("chinese-classical", "Frostmere", "burg");
    const earlyModern = name("chinese-early-modern", "Frostmere", "burg");
    const modern = name("chinese-modern", "Frostmere", "burg");
    expect(classical).toMatch(/[城镇]$/u);
    expect(earlyModern).toMatch(/[镇城乡]$/u);
    expect(modern).toMatch(/[镇街道]$/u);
    expect(new Set([classical, earlyModern, modern]).size).toBe(3);
  });

  it("maps the same polity title to the configured historical form without collapsing the stem", () => {
    const source = { name: "Soroughia", fullName: "High Kingdom of Soroughia" };
    expect(name("western-early-modern", source, "state")).toMatch(/共主王国$/u);
    expect(name("chinese-classical", source, "state")).toMatch(/王国$/u);
    expect(name("chinese-early-modern", source, "state")).toMatch(/王国$/u);
    expect(name("chinese-modern", source, "state")).toMatch(/王国$/u);
  });

  it("keeps institution types instead of turning them into settlement suffixes", () => {
    expect(name("western-medieval", "Aymar University", "burg")).toBe("艾马尔学院");
    expect(name("western-early-modern", "Aymar University", "burg")).toBe("艾马尔大学");
    expect(name("chinese-classical", "Aymar University", "burg")).toMatch(/书院$/u);
    expect(name("chinese-early-modern", "Aymar University", "burg")).toMatch(/大学$/u);
    expect(name("chinese-modern", "Aymar University", "burg")).toMatch(/大学$/u);
    expect(name("mixed-chinese-slavic", "Aymar University", "burg")).toBe("艾马尔书院");
  });

  it("keeps route and river vocabulary separated by era", () => {
    expect(name("western-early-modern", "Silberwolfsweg route", "route")).toBe("西尔贝驿路");
    expect(name("western-industrial", "Silberwolfsweg route", "route")).toBe("西尔贝铁路");
    expect(name("western-modern", "Silberwolfsweg route", "route")).toBe("西尔贝公路");
    expect(name("chinese-classical", { name: "Lietersbach", type: "River" }, "river")).toMatch(/川$/u);
    expect(name("chinese-early-modern", { name: "Lietersbach", type: "River" }, "river")).toMatch(/江$/u);
    expect(name("chinese-modern", { name: "Lietersbach", type: "River" }, "river")).toMatch(/[河江溪渠]$/u);
    expect(name("chinese-classical", "Silberwolfsweg route", "route")).toMatch(/道$/u);
    expect(name("chinese-early-modern", "Silberwolfsweg route", "route")).toMatch(/官道$/u);
    expect(name("chinese-modern", "Silberwolfsweg route", "route")).toMatch(/[公路线路]$/u);
  });

  it("keeps market, religion and regiment semantics separate from settlements", () => {
    expect(name("western-medieval", "Aymar Grand Market", "market")).toBe("艾马尔集市");
    expect(name("western-modern", "Aymar Grand Market", "market")).toBe("艾马尔商业区");
    expect(name("chinese-classical", "Aymar Grand Market", "market")).toMatch(/[集墟]$/u);
    expect(name("mixed-chinese-slavic", "Aymar Grand Market", "market")).toBe("艾马尔商埠");

    expect(name("western-medieval", "Cult of Aymar", "religion")).toBe("艾马尔教团");
    expect(name("western-early-modern", "Cult of Aymar", "religion")).toBe("艾马尔教派");
    expect(name("chinese-classical", "Cult of Aymar", "religion")).toMatch(/(?:教|教派|教团|庙|观|寺)$/u);
    expect(name("chinese-modern", "Cult of Aymar", "religion")).toMatch(/(?:教团|教会)$/u);

    expect(name("western-medieval", "1st Soroughian Regiment", "regiment")).toBe("第一索军团");
    expect(name("western-modern", "1st Soroughian Regiment", "regiment")).toBe("第一索部队");
    expect(name("chinese-classical", "1st Soroughian Regiment", "regiment")).toMatch(/^第一.{2,4}[军营]$/u);
    expect(name("chinese-modern", "1st Soroughian Regiment", "regiment")).toMatch(/^第一.{2,4}(?:部队|团)$/u);
    expect(name("mixed-chinese-slavic", "1st Soroughian Regiment", "regiment")).toBe("第一索旗队");
  });

  it("applies port, capital and inland suffixes from entity context", () => {
    const port = name("chinese-modern", { name: "Plain", context: { role: "port" } }, "burg");
    const capital = name("chinese-early-modern", { name: "Plain", context: { role: "capital" } }, "burg");
    const inland = name("chinese-classical", { name: "Plain", context: { role: "inland" } }, "burg");

    expect(port).toMatch(/港(?:区)?$/u);
    expect(capital).toMatch(/[城市]$/u);
    expect(inland).toMatch(/[城镇]$/u);
  });

  it("keeps culture names independent from rivers and settlements in every style", () => {
    for (const style of CHINESE_NAME_STYLES) {
      const culture = name(style.id, "Luari", "culture");
      expect(culture, style.id).toMatch(/^[\p{Script=Han}]+$/u);
      expect(culture, style.id).not.toMatch(/[河江川溪城镇港埠驿关]$/u);
      if ("namingSystem" in style && style.namingSystem === "chinese-native") {
        expect(culture, style.id).toMatch(/[人民族部]$/u);
      }
    }
  });

  it("keeps every result Han-only, within hard limits and free of duplicated role endings", () => {
    const samples = [
      { source: "Frostmere", entityType: "burg" as const },
      { source: { name: "Soroughia", fullName: "High Kingdom of Soroughia" }, entityType: "state" as const },
      { source: { name: "Orporland", fullName: "Province of Orporland" }, entityType: "province" as const },
      { source: { name: "Lietersbach", type: "River" }, entityType: "river" as const },
      { source: "Silberwolfsweg route", entityType: "route" as const }
    ];

    for (const style of CHINESE_NAME_STYLES) {
      for (const sample of samples) {
        const text = name(style.id, sample.source, sample.entityType);
        expect(text, `${style.id}:${JSON.stringify(sample.source)}`).toMatch(/^[\p{Script=Han}]+$/u);
        expect(assessChineseNameLength(text, sample.entityType).overHard, `${style.id}:${text}`).toBe(false);
        for (const ending of ["省省", "市市", "区区", "站站", "河河", "川川", "道道", "路路", "港港", "镇镇", "堡堡"]) {
          expect(text, `${style.id}:${text}`).not.toContain(ending);
        }
      }
    }
  });

  it("allocates unique native stems for a burg-scale batch", () => {
    const requests = Array.from({ length: 480 }, (_, index) => ({
      source: { name: `Auditburg${index}` },
      entityType: "burg" as const,
      entityKey: `burg:${index + 1}`
    }));

    for (const style of CHINESE_NAME_STYLES.filter(
      style => "namingSystem" in style && style.namingSystem === "chinese-native"
    )) {
      const result = allocateChineseNames(requests, { style });
      const stems = result.allocations.map(allocation =>
        getChineseNameStem(allocation.localizedName.text, "burg", style)
      );
      expect(stems.every(Boolean), style.id).toBe(true);
      expect(new Set(stems).size, style.id).toBe(requests.length);
      expect(
        result.conflicts.filter(conflict => conflict.kind === "stem-collision"),
        style.id
      ).toEqual([]);
    }
  });

  it("keeps stems unique across every named type at the audit seed scale", () => {
    const counts = {
      state: 18,
      province: 127,
      burg: 467,
      river: 195,
      route: 404,
      market: 17,
      religion: 24,
      regiment: 42,
      culture: 13
    } as const;

    for (const style of CHINESE_NAME_STYLES.filter(
      style => "namingSystem" in style && style.namingSystem === "chinese-native"
    )) {
      for (const [entityType, count] of Object.entries(counts) as [ChineseNameEntityType, number][]) {
        const requests = Array.from({ length: count }, (_, index) => ({
          source: { name: `${entityType}Audit${index}` },
          entityType,
          entityKey: `${entityType}:${index + 1}`
        }));
        const result = allocateChineseNames(requests, { style });
        const stems = result.allocations.map(allocation =>
          getChineseNameStem(allocation.localizedName.text, entityType, style)
        );
        expect(stems.every(Boolean), `${style.id}:${entityType}`).toBe(true);
        expect(new Set(stems).size, `${style.id}:${entityType}`).toBe(count);
      }
    }
  });
});
