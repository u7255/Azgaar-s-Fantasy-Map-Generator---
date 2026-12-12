import { describe, expect, it } from "vitest";
import { CHINESE_NAME_STYLES, type ChineseNameStyleId } from "./chinese-name-styles";
import {
  assessChineseNameLength,
  type ChineseNameEntityType,
  countChineseNameCharacters
} from "./name-length-budget";
import { MANUAL_NAME_RULES } from "./manual-name-library";
import { allocateChineseNames, getChineseNameStem, suggestChineseName } from "./transliteration-engine";
import { regimentUnitTitles } from "./unit-title-library";

function name(
  style: ChineseNameStyleId,
  source: string | { name: string; fullName?: string; type?: string; context?: { role?: string } },
  entityType: ChineseNameEntityType
) {
  return suggestChineseName(source, { entityType, style }).text;
}

describe("eight-style output matrix", () => {
  it("keeps the western styles stable while the Chinese styles diverge by period", () => {
    expect(name("western-medieval", "Frostmere", "burg")).toMatch(/^霜湖[堡镇村港寨]$/u);
    expect(name("western-early-modern", "Frostmere", "burg")).toMatch(/^霜湖[城镇]$/u);
    expect(name("western-industrial", "Frostmere", "burg")).toMatch(/^霜池[城镇]$/u);
    expect(name("western-modern", "Frostmere", "burg")).toMatch(/^霜湖[市城]$/u);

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

  it("drops leading land words and translates bracketed regiment identities", () => {
    const state = name(
      "western-modern",
      { name: "Ziemia Steska", fullName: "Kingdom of Ziemia Steska" },
      "state"
    );
    const medievalState = name("western-medieval", "Ziemia Bilska", "state");
    const earlyModernState = name("western-early-modern", "Ziemia Steska", "state");
    const medievalRegiment = name(
      "western-medieval",
      "1st (Kraina Karska) Regiment",
      "regiment"
    );
    const province = name("western-early-modern", "Kraina Belska", "province");
    const regiment = name("western-modern", "1st (Konstancyn) Regiment", "regiment");

    expect(state).not.toContain("齐米");
    expect(state).toMatch(/(?:国|王国|公国|帝国|共和国|联邦)$/u);
    expect(medievalState).toContain("比尔斯卡");
    expect(medievalState).not.toContain("比尔斯卡阿");
    expect(earlyModernState).toContain("斯特斯卡");
    expect(earlyModernState).not.toContain("斯特埃");
    expect(medievalRegiment).toBe("第一喀尔斯克兵团");
    expect(medievalRegiment).toMatch(/^第一/u);
    expect(province).not.toContain("克拉艾");
    expect(regiment).toMatch(/^第一[\p{Script=Han}]{2,}/u);
    expect(regiment).toContain("康斯坦钦");
    expect(regiment).not.toMatch(/^第一[里鲁]团$/u);
  });

  it("keeps route and river vocabulary separated by era", () => {
    expect(name("western-early-modern", "Silberwolfsweg route", "route")).toMatch(/^西尔贝(?:大道|驿路)$/u);
    expect(name("western-industrial", "Silberwolfsweg route", "route")).toMatch(/^西尔贝(?:铁路|公路|大道)$/u);
    expect(name("western-modern", "Silberwolfsweg route", "route")).toMatch(/^西尔贝(?:大道|公路)$/u);
    expect(name("western-medieval", "Shadow lane", "route")).toMatch(/^阴影(?:道|路|径)$/u);
    expect(name("western-medieval", "Sadeerakkan trail", "route")).toMatch(/径$/u);
    expect(name("western-modern", "Eagle trail", "route")).toBe("老鹰公路");
    expect(name("chinese-classical", { name: "Lietersbach", type: "River" }, "river")).toMatch(/[河川溪]$/u);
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

    expect(name("western-medieval", "1st Soroughian Regiment", "regiment")).toMatch(
      /^第一索罗格(?:骑兵团|弓兵团|长枪团|骑士团|征召军|雇佣兵团)$/u
    );
    const westernModernRegiment = name("western-modern", "1st Soroughian Regiment", "regiment");
    expect(westernModernRegiment).toMatch(/^第一索罗/u);
    expect(regimentUnitTitles("western-modern").some(title => westernModernRegiment.endsWith(title))).toBe(true);
    expect(name("chinese-classical", "1st Soroughian Regiment", "regiment")).toMatch(/^第一.{2,4}[军营]$/u);
    expect(name("chinese-modern", "1st Soroughian Regiment", "regiment")).toMatch(/^第一.{2,4}(?:部队|团)$/u);
    expect(name("mixed-chinese-slavic", "1st Soroughian Regiment", "regiment")).toBe("第一索罗格旗队");
  });

  it("preserves regiment ordinals and keeps land regiments out of fleet suffixes", () => {
    const requests = [
      { source: "1st (Kraina Karska) Regiment", entityType: "regiment" as const, entityKey: "regiment:1-0" },
      { source: "2nd (Hosmaa) Regiment", entityType: "regiment" as const, entityKey: "regiment:2-0" },
      { source: "3rd (Rysiec) Regiment", entityType: "regiment" as const, entityKey: "regiment:3-0" }
    ];
    const names = new Map(
      allocateChineseNames(requests, { style: "western-modern" }).allocations.map(allocation => [
        allocation.entityKey,
        allocation.localizedName.text
      ])
    );

    expect(names.get("regiment:1-0")).toMatch(/^第一/u);
    expect(names.get("regiment:2-0")).toMatch(/^第二/u);
    expect(names.get("regiment:3-0")).toMatch(/^第三/u);
    expect([...names.values()].every(text => !text.includes("舰队"))).toBe(true);
  });

  it("uses natural marker concepts instead of terrain suffixes", () => {
    for (const style of CHINESE_NAME_STYLES) {
      expect(name(style.id, "Ruined City", "marker"), style.id).toBe("废墟城");
      expect(name(style.id, "Ruined Pyramid", "marker"), style.id).toBe(
        style.id === "western-early-modern" ? "破碎金字塔" : "废墟金字塔"
      );
      expect(name(style.id, "The Good Tavern", "marker"), style.id).toBe("好酒馆");
      expect(name(style.id, "Pirates", "marker"), style.id).toBe("海盗营地");
    }
    expect(name("western-modern", "House of Sędziwój", "marker")).toMatch(/家族$/u);
    const house = name("western-medieval", "House of Ruprecht", "marker");
    expect(house).toMatch(/家族$/u);
    expect(countChineseNameCharacters(house)).toBeLessThanOrEqual(8);
    const miningTown = name("western-modern", "Valkeatalo — gemstones mining town", "marker");
    expect(miningTown).toMatch(/宝石矿镇$/u);
    expect(countChineseNameCharacters(miningTown)).toBeLessThanOrEqual(8);
    expect(name("western-modern", "Norse", "culture")).toBe("诺斯");

    const repeated = allocateChineseNames(
      Array.from({ length: 6 }, (_, index) => ({
        source: "Dungeon",
        entityType: "marker" as const,
        entityKey: `marker:${index + 1}`
      })),
      { style: "western-modern" }
    ).allocations.map(allocation => allocation.localizedName.text);
    expect(repeated[0]).toBe("地牢");
    expect(repeated.every(text => text.startsWith("地牢"))).toBe(true);
    expect(new Set(repeated).size).toBe(repeated.length);
  });

  it("uses ruin-appropriate variants instead of forcing marker terrain suffixes", () => {
    const names = allocateChineseNames(
      [
        { source: "Ruined Pyramid", entityType: "marker" as const, entityKey: "marker:1" },
        { source: "Ruined Pyramid", entityType: "marker" as const, entityKey: "marker:2" }
      ],
      { style: "western-early-modern" }
    ).allocations.map(allocation => allocation.localizedName.text);

    expect(names).toEqual(["破碎金字塔", "遗落金字塔"]);
  });

  it("uses reviewed name-library suggestions for preferred names and collisions", () => {
    expect(name("western-early-modern", "3rd (Rysiec) Regiment", "regiment")).toBe("第三林猫兵团");
    expect(name("western-industrial", "Hot desert", "biome")).toBe("炎热沙漠");

    const mixedState = name("mixed-chinese-slavic", "Ziemia Steska", "state");
    const collisionName = allocateChineseNames(
      [{ source: "Ziemia Steska", entityType: "state", entityKey: "state:2" }],
      {
        style: "mixed-chinese-slavic",
        reservations: [{ entityType: "state", entityKey: "state:1", text: mixedState }]
      }
    ).allocations[0].localizedName.text;
    expect(collisionName).toBe("密匝卡邦");
  });

  it("resolves western stem collisions with deterministic syllable variants before prefixes", () => {
    const requests = [
      { source: "Przystań", entityType: "burg" as const, entityKey: "burg:1" },
      { source: "Przystanice", entityType: "burg" as const, entityKey: "burg:2" },
      { source: "Przystanowice", entityType: "burg" as const, entityKey: "burg:3" }
    ];
    const first = allocateChineseNames(requests, { style: "western-medieval" });
    const second = allocateChineseNames(requests, { style: "western-medieval" });
    const names = first.allocations.map(allocation => allocation.localizedName.text);

    expect(names).toEqual(["普尔泽伊堡", "普勒泽伊镇", "普尔泽耶港"]);
    expect(names.slice(1).every(text => !text.startsWith("东"))).toBe(true);
    expect(first.conflicts).toEqual([]);
    expect(second.allocations.map(allocation => allocation.localizedName.text)).toEqual(names);
  });

  it("keeps reviewed name-library rules unique and within hard length budgets", () => {
    const keys = MANUAL_NAME_RULES.map(
      rule => `${rule.styleId}\u0000${rule.entityType}\u0000${rule.source.normalize("NFKC").toLowerCase()}`
    );
    expect(new Set(keys).size).toBe(keys.length);

    for (const rule of MANUAL_NAME_RULES) {
      const names = [rule.preferred, ...(rule.collisions ?? [])].filter(Boolean) as string[];
      expect(names.length, `${rule.styleId}:${rule.entityType}:${rule.source}`).toBeGreaterThan(0);
      for (const text of names) {
        expect(text, `${rule.styleId}:${rule.entityType}:${rule.source}:${text}`).toMatch(/^\p{Script=Han}+$/u);
        expect(
          assessChineseNameLength(text, rule.entityType).overHard,
          `${rule.styleId}:${rule.entityType}:${rule.source}:${text}`
        ).toBe(false);
      }
    }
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

  it("uses stable semantic names for goods and biomes in every style", () => {
    const goods = {
      Wood: "木材",
      Grain: "谷物",
      Game: "野味",
      Wool: "羊毛",
      Artillery: "火炮",
      Jewelry: "珠宝",
      "Preserved food": "腌渍食品",
      "White sand": "白沙"
    } as const;
    const biomes = {
      Grassland: "草原",
      Savanna: "稀树草原",
      "Temperate deciduous forest": "温带落叶林",
      "Tropical rainforest": "热带雨林",
      Taiga: "针叶林",
      Tundra: "苔原",
      Wetland: "湿地",
      "Hot desert": "热沙漠"
    } as const;

    for (const style of CHINESE_NAME_STYLES) {
      for (const [source, expected] of Object.entries(goods)) {
        expect(name(style.id, source, "good"), `${style.id}:${source}`).toBe(expected);
      }
      for (const [source, expected] of Object.entries(biomes)) {
        expect(name(style.id, source, "biome"), `${style.id}:${source}`).toBe(
          style.id === "western-industrial" && source === "Hot desert" ? "炎热沙漠" : expected
        );
      }
      const allocated = allocateChineseNames(
        [
          ...Object.keys(goods).map((source, index) => ({
            source,
            entityType: "good" as const,
            entityKey: `good:${index + 1}`
          })),
          ...Object.keys(biomes).map((source, index) => ({
            source,
            entityType: "biome" as const,
            entityKey: `biome:${index + 1}`
          }))
        ],
        { style: style.id }
      );
      const allocatedText = Object.fromEntries(
        allocated.allocations.map(allocation => [
          allocation.localizedName.sourceName ?? allocation.entityKey,
          allocation.localizedName.text
        ])
      );
      for (const [source, expected] of [...Object.entries(goods), ...Object.entries(biomes)]) {
        expect(allocatedText[source], `${style.id}:allocated:${source}`).toBe(
          style.id === "western-industrial" && source === "Hot desert" ? "炎热沙漠" : expected
        );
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

  it("balances high-volume suffix groups below the 50 percent threshold", () => {
    const cases = [
      {
        style: "western-early-modern" as const,
        entityType: "religion" as const,
        count: 21,
        endings: ["教会", "教团", "教派"]
      },
      {
        style: "western-industrial" as const,
        entityType: "religion" as const,
        count: 21,
        endings: ["教会", "教团", "教派"]
      },
      {
        style: "western-modern" as const,
        entityType: "religion" as const,
        count: 21,
        endings: ["教会", "教团", "教派"]
      },
      {
        style: "western-modern" as const,
        entityType: "river" as const,
        count: 101,
        endings: ["水道", "河", "江"]
      },
      {
        style: "chinese-classical" as const,
        entityType: "market" as const,
        count: 127,
        endings: ["场", "坊", "集", "墟"]
      },
      {
        style: "chinese-early-modern" as const,
        entityType: "regiment" as const,
        count: 57,
        endings: ["军", "团", "营"]
      },
      {
        style: "chinese-modern" as const,
        entityType: "market" as const,
        count: 127,
        endings: ["商业区", "商贸区", "交易所", "市场", "市"]
      },
      {
        style: "chinese-modern" as const,
        entityType: "biome" as const,
        count: 12,
        endings: ["草原", "湿地", "林"]
      },
      {
        style: "western-industrial" as const,
        entityType: "zone" as const,
        count: 15,
        endings: ["地带", "区", "带"]
      },
      {
        style: "western-early-modern" as const,
        entityType: "zone" as const,
        count: 15,
        endings: ["地域", "区", "领"]
      },
      {
        style: "chinese-early-modern" as const,
        entityType: "zone" as const,
        count: 15,
        endings: ["地域", "区", "境"]
      },
      {
        style: "chinese-modern" as const,
        entityType: "zone" as const,
        count: 15,
        endings: ["片区", "区", "带"]
      },
      {
        style: "mixed-chinese-slavic" as const,
        entityType: "zone" as const,
        count: 15,
        endings: ["地带", "境", "地"]
      }
    ];

    for (const testCase of cases) {
      const requests = Array.from({ length: testCase.count }, (_, index) => ({
        source: { name: `Nominal${testCase.entityType}${index}` },
        entityType: testCase.entityType,
        entityKey: `${testCase.entityType}:${index + 1}`
      }));
      const result = allocateChineseNames(requests, { style: testCase.style });
      const counts = new Map(testCase.endings.map(ending => [ending, 0]));
      const unmatched = [];

      for (const allocation of result.allocations) {
        const text = allocation.localizedName.text;
        const ending = testCase.endings.find(value => text.endsWith(value));
        if (!ending) unmatched.push(text);
        else counts.set(ending, (counts.get(ending) ?? 0) + 1);
      }

      const label = `${testCase.style}:${testCase.entityType}`;
      expect(unmatched, label).toEqual([]);
      expect([...counts.values()].filter(count => count > 0).length, label).toBeGreaterThanOrEqual(3);
      expect(Math.max(...counts.values()) / testCase.count, label).toBeLessThanOrEqual(0.5);
      expect(
        result.conflicts.filter(conflict => conflict.severity === "hard"),
        label
      ).toEqual([]);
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
