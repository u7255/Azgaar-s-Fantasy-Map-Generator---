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
    for (const style of CHINESE_NAME_STYLES) {
      expect(name(style.id, source, "state"), style.id).toMatch(/(?:国|邦|朝)$|^大/u);
    }
  });

  it("varies state titles by political family and historical register", () => {
    const forms = [
      "Kingdom of Soroughia",
      "Grand Duchy of Soroughia",
      "Empire of Soroughia",
      "Republic of Soroughia",
      "Federation of Soroughia",
      "Confederation of Soroughia",
      "Protectorate of Soroughia",
      "Dual Monarchy of Soroughia"
    ];

    for (const style of CHINESE_NAME_STYLES) {
      const names = forms.map(fullName =>
        name(style.id, { name: "Soroughia", fullName }, "state")
      );
      const titleFamilies = names.map(title => {
        if (/王朝|皇朝|朝$/u.test(title)) return "dynastic";
        if (/共和/u.test(title)) return "republican";
        if (/联邦|邦联|盟邦|联合邦|同盟/u.test(title)) return "federal";
        if (/保护国|属国|自治领|托管地/u.test(title)) return "protected";
        if (/帝国|汗国/u.test(title)) return "imperial";
        if (/公国|侯国|君合国/u.test(title)) return "princely";
        if (/联合王国|二元君主国|君主立宪国|王国|王邦/u.test(title)) return "royal";
        return "plain";
      });
      expect(new Set(titleFamilies).size, style.id).toBeGreaterThanOrEqual(5);
    }
  });

  it("allows Chinese dynastic 大X titles without forcing two-character country names", () => {
    for (const style of CHINESE_NAME_STYLES.filter(style => style.tradition === "chinese")) {
      const names = Array.from({ length: 100 }, (_, index) =>
        name(
          style.id,
          { name: `Soroughia${index}`, fullName: `Kingdom of Soroughia${index}` },
          "state"
        )
      );
      expect(names.some(text => /^大[\p{Script=Han}]$/u.test(text)), style.id).toBe(true);
    }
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

  it("keeps thirty near-identical country names distinct in every style", () => {
    const requests = Array.from({ length: 30 }, (_, index) => ({
      source: {
        name: `Auditland${String.fromCharCode(65 + index)}`,
        fullName: `Kingdom of Auditland${String.fromCharCode(65 + index)}`
      },
      entityType: "state" as const,
      entityKey: `state:${index + 1}`
    }));

    for (const style of CHINESE_NAME_STYLES) {
      const result = allocateChineseNames(requests, { style });
      const names = result.allocations.map(allocation => allocation.localizedName.text);
      expect(new Set(names).size, style.id).toBe(requests.length);
      const titles = names.map(
        name =>
          [
            "联合王国",
            "二元君主国",
            "君主立宪国",
            "宪制共和国",
            "联邦共和国",
            "民主共和国",
            "人民共和国",
            "共和联盟",
            "联合共和国",
            "共和邦联",
            "联邦帝国",
            "自治领",
            "保护国",
            "共和国",
            "联邦",
            "邦联",
            "王朝",
            "皇朝",
            "汗国",
            "帝国",
            "王国",
            "公国",
            "侯国",
            "国",
            "邦"
          ].find(title => name.endsWith(title)) ?? "其他"
      );
      expect(new Set(titles).size, style.id).toBeGreaterThanOrEqual(4);
      const kingdomOrDuchy = titles.filter(title => title === "王国" || title === "公国").length;
      expect(kingdomOrDuchy / titles.length, style.id).toBeLessThan(0.5);
      expect(
        result.conflicts.filter(conflict => conflict.severity === "hard"),
        style.id
      ).toEqual([]);
    }
  });

  it("keeps over-capacity map categories distinct in every style", () => {
    const groups = [
      { entityType: "river" as const, count: 240 },
      { entityType: "marker" as const, count: 120 },
      { entityType: "regiment" as const, count: 130 },
      { entityType: "good" as const, count: 80 }
    ];

    for (const style of CHINESE_NAME_STYLES) {
      for (const { entityType, count } of groups) {
        const requests = Array.from({ length: count }, (_, index) => {
          const state = Math.floor(index / 4) + 1;
          const sub = index % 4;
          return {
            source: { name: `${entityType} audit ${index + 1}` },
            entityType,
            entityKey: entityType === "regiment" ? `regiment:${state}-${sub}` : `${entityType}:${index + 1}`
          };
        });
        const result = allocateChineseNames(requests, { style });
        const names = result.allocations.map(allocation => allocation.localizedName.text);
        expect(new Set(names).size, `${style.id}:${entityType}`).toBe(requests.length);
        expect(
          result.conflicts.filter(conflict => conflict.severity === "hard"),
          `${style.id}:${entityType}`
        ).toEqual([]);
      }
    }
  }, 30_000);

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
  }, 30_000);
});
