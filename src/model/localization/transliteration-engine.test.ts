import { describe, expect, it, vi } from "vitest";
import { CHINESE_NAME_STYLES, type ChineseNameStyle } from "./chinese-name-styles";
import { getLocalizedNameSourceHash, resolveLocalizedName } from "./localized-names";
import { getManualNameRule } from "./manual-name-library";
import { assessChineseNameLength, countChineseNameCharacters } from "./name-length-budget";
import {
  allocateChineseNames,
  buildFirstClusterRecombinationVariants,
  type ChineseNameSource,
  findLocalizedNameCollisions,
  suggestChineseName,
  suggestChineseNames,
  suggestChineseNameWithTrace
} from "./transliteration-engine";

function policyStyle(overrides: Partial<ChineseNameStyle>): ChineseNameStyle {
  const base = CHINESE_NAME_STYLES[0];
  return {
    ...base,
    ...overrides,
    words: { ...base.words, ...overrides.words },
    typePhrases: { ...base.typePhrases, ...overrides.typePhrases },
    suffixes: { ...base.suffixes, ...overrides.suffixes }
  };
}

describe("six rule layers", () => {
  it("uses the complete dictionary before type and phonetic rules", () => {
    expect(suggestChineseNameWithTrace("Ravenhold").layers).toEqual(["complete-dictionary"]);
    expect(suggestChineseName("Ravenhold").text).toBe("鸦堡");
  });

  it("uses type phrases before roots", () => {
    const suggestion = suggestChineseNameWithTrace("Sea of Storms");
    expect(suggestion.layers).toEqual(["type-phrase", "roots"]);
    expect(suggestion.localizedName.text).toBe("风暴海");
  });

  it("uses compound roots before phonetic syllable rules", () => {
    const suggestion = suggestChineseNameWithTrace("Blackwater");
    expect(suggestion.layers).toEqual(["roots"]);
    expect(suggestion.localizedName.text).toBe("黑水");
  });

  it("falls through consonant clusters, vowel groups and character fallback", () => {
    const phonetic = suggestChineseNameWithTrace("Zryx");
    expect(phonetic.layers).toContain("consonant-clusters");
    expect(phonetic.layers).toContain("vowel-combinations");
    expect(phonetic.localizedName.text).toMatch(/^[\p{Script=Han}]+$/u);

    const fallback = suggestChineseNameWithTrace("X");
    expect(fallback.layers).toEqual(["character-fallback"]);
    expect(fallback.localizedName.text).toBe("克斯");
  });

  it("keeps type parsing ahead of a proper-name dictionary hit", () => {
    expect(suggestChineseNameWithTrace("Kingdom of Aldoria").layers).toEqual(["type-phrase", "complete-dictionary"]);
  });
});

describe("required name classes", () => {
  it.each([
    ["Kingdom of Aldoria", "阿尔多里亚王国"],
    ["Sea of Storms", "风暴海"],
    ["Vel River", "维尔河"],
    ["Aymar Theocracy", "艾马尔神权国"],
    ["Republic of Ardenia", "阿登尼亚共和国"],
    ["Grand Duchy of Aldoria", "阿尔多里亚大公国"],
    ["County of Ravenshire", "渡鸦郡"],
    ["Mount Doom", "末日山"],
    ["Mirror Lake", "镜湖"],
    ["Bay of Whispers", "低语湾"],
    ["Isle of Mists", "雾岛"],
    ["The Azure Ocean", "蔚蓝洋"],
    ["Gulf of Tears", "泪湾"],
    ["River of Kings", "国王河"],
    ["Forest of Shadows", "影森林"],
    ["Blackwater", "黑水"],
    ["Silverwood", "银林"],
    ["Frostvale", "霜谷"],
    ["Stormwatch", "风暴望"],
    ["King's Road", "国王大道"],
    ["Cape of Good Hope", "好望角"]
  ])("turns %s into %s", (source, expected) => {
    expect(suggestChineseName(source).text).toBe(expected);
  });

  it("uses a separately stored feature type without inventing a full name", () => {
    const suggestion = suggestChineseName({ name: "Vel", type: "River" });
    expect(suggestion).toMatchObject({
      text: "维尔河",
      sourceName: "Vel",
      sourceFullName: undefined
    });
  });

  it("passes an already-Chinese name through without rewriting it", () => {
    expect(suggestChineseName("阿尔多里亚").text).toBe("阿尔多里亚");
  });

  it.each([
    ["Kingdom", "王国"],
    ["Ocean", "洋"],
    ["Mount", "山"],
    ["Island", "岛"],
    ["River", "河"],
    ["City-State", "城邦"]
  ])("handles the standalone type word %s", (source, expected) => {
    expect(suggestChineseName(source).text).toBe(expected);
  });
});

describe("semantic source modifiers", () => {
  it("distinguishes shared Polish modifiers instead of repeating their transliteration", () => {
    const names = ["Nowa Włość", "Nowa Kraina", "Nowa Ziemia"].map(
      name =>
        suggestChineseName(
          { name },
          {
            entityType: "province",
            style: "western-industrial"
          }
        ).text
    );

    expect(names).toEqual(["新沃斯克省", "新克拉艾省", "新齐米区"]);
    expect(new Set(names).size).toBe(3);
    expect(names.every(name => name.startsWith("新"))).toBe(true);
    expect(names.every(name => /^\p{Script=Han}{2,7}$/u.test(name))).toBe(true);
    expect(names.some(name => name.startsWith("诺阿"))).toBe(false);
  });

  it("keeps a reviewed manual name ahead of semantic modifier generation", () => {
    expect(
      suggestChineseName(
        { name: "Nowa Kraina" },
        {
          entityType: "province",
          style: "western-early-modern"
        }
      ).text
    ).toBe("诺瓦科瑞娜伯爵领");
  });

  it("generates analyzed modifier names deterministically", () => {
    const source = { name: "Czarna Woda" };
    const options = { entityType: "river" as const, style: "western-modern" };
    expect(suggestChineseName(source, options)).toEqual(suggestChineseName(source, options));
  });
});

describe("first cluster recombination", () => {
  it("recombines the first two onsets with an anchor and deterministic output", () => {
    const options = { entityType: "burg" as const, style: "western-medieval" };
    const first = buildFirstClusterRecombinationVariants("普尔泽伊", "Przystań", options);
    const second = buildFirstClusterRecombinationVariants("普尔泽伊", "Przystań", options);

    expect(first).toEqual(second);
    expect(first.length).toBeLessThanOrEqual(1);
    for (const text of first) {
      expect(text).toMatch(/^\p{Script=Han}+$/u);
      expect(text).not.toBe("普尔泽伊");
      expect([...text].some((character, index) => character === [..."普尔泽伊"][index])).toBe(true);
    }
  });
});

describe("preview-only T04 output", () => {
  it("returns a transliteration preview with the source identity attached", () => {
    const suggestion = suggestChineseName({
      name: "Aymar",
      fullName: "Aymar Theocracy"
    });

    expect(suggestion).toEqual({
      text: "艾马尔神权国",
      pinyin: undefined,
      aliases: undefined,
      source: "transliteration",
      status: "preview",
      sourceName: "Aymar",
      sourceFullName: "Aymar Theocracy",
      sourceHash: getLocalizedNameSourceHash("Aymar"),
      styleId: "western-medieval"
    });
    expect(
      resolveLocalizedName({
        localizedNames: { zhPreview: suggestion },
        name: "Aymar",
        fullName: "Aymar Theocracy"
      })
    ).toMatchObject({ text: "艾马尔神权国", tier: "preview" });
  });

  it("never mutates the source object, entity extension or map seed", () => {
    const source = Object.freeze({ name: "Aymar", fullName: "Kingdom of Aymar" });
    const seed = options.map.seed;

    suggestChineseName(source);

    expect(source).toEqual({ name: "Aymar", fullName: "Kingdom of Aymar" });
    expect(source).not.toHaveProperty("localizedNames");
    expect(options.map.seed).toBe(seed);
  });
});

describe("manual review overrides", () => {
  it("lets an override for the full display name win", () => {
    const suggestion = suggestChineseName(
      { name: "Aymar", fullName: "Kingdom of Aymar" },
      { overrides: { " kingdom   OF aymar ": "艾玛王庭" } }
    );
    expect(suggestion).toMatchObject({
      text: "艾玛王庭",
      source: "transliteration",
      status: "preview",
      sourceName: "Aymar",
      sourceFullName: "Kingdom of Aymar"
    });
  });

  it("applies a short-name override inside a generated type phrase", () => {
    expect(
      suggestChineseName({ name: "Aymar", fullName: "Kingdom of Aymar" }, { overrides: new Map([["Aymar", "艾玛尔"]]) })
        .text
    ).toBe("艾玛尔王国");
  });

  it("keeps manual override text as preview and does not confirm it", () => {
    expect(suggestChineseName("Aldoria", { overrides: { aldoria: "亚尔多" } }).status).toBe("preview");
  });
});

describe("T12-C styles and short-name budgets", () => {
  it("makes every style meaningfully affect ordinary names, geography and routes", () => {
    const burgs = CHINESE_NAME_STYLES.map(
      style => suggestChineseName({ name: "Frostmere" }, { entityType: "burg", style }).text
    );
    expect(new Set(burgs).size).toBeGreaterThanOrEqual(6);
    expect(burgs[0]).toMatch(/^霜湖[堡镇村港寨]$/u);
    expect(burgs[1]).toMatch(/[城镇]$/u);
    expect(burgs[2]).toContain("池");
    expect(burgs[3]).toMatch(/[市城]$/u);
    expect(burgs[4]).toMatch(/[城镇]$/u);
    expect(burgs[7]).toMatch(/^[临云青白]/u);

    const rivers = CHINESE_NAME_STYLES.map(
      style => suggestChineseName({ name: "Lietersbach", type: "River" }, { entityType: "river", style }).text
    );
    expect(new Set(rivers).size).toBeGreaterThanOrEqual(3);
    expect(rivers[0]).toMatch(/[河川溪]$/u);
    expect(rivers[1]).toMatch(/[河江溪]$/u);
    expect(rivers[2]).toMatch(/[河川溪]$/u);
    expect(rivers[4]).toMatch(/[川河溪]$/u);

    const routes = CHINESE_NAME_STYLES.map(
      style => suggestChineseName({ name: "Silberwolfsweg route" }, { entityType: "route", style }).text
    );
    expect(new Set(routes).size).toBeGreaterThanOrEqual(6);
    expect(routes[1]).toMatch(/(?:大道|驿路)$/u);
    expect(routes[2]).toMatch(/(?:铁路|大道)$/u);
    expect(routes[3]).toMatch(/(?:公路|大道)$/u);
    expect(routes[4]).toMatch(/[道路]$/u);
  });

  it("uses style-specific political type phrases for the same source title", () => {
    expect(
      suggestChineseName(
        { name: "Soroughia", fullName: "High Kingdom of Soroughia" },
        { entityType: "state", style: "western-early-modern" }
      ).text
    ).toMatch(/(?:共主王国|联合王国|二元君主国|君主立宪国|王朝|王国|公国|国)$/u);
    expect(
      suggestChineseName(
        { name: "Soroughia", fullName: "High Kingdom of Soroughia" },
        { entityType: "state", style: "chinese-classical" }
      ).text
    ).toMatch(/(?:国|邦|朝)$|^大/u);
    expect(
      suggestChineseName(
        { name: "Soroughia", fullName: "High Kingdom of Soroughia" },
        { entityType: "state", style: "western-modern" }
      ).text
    ).toMatch(/(?:共主(?:王)?国|联合王国|二元君主国|君主立宪国|王朝|王国|公国|国)$/u);
  });

  it.each([
    ["state", { name: "Soroughia", fullName: "Grand Duchy of Soroughia" }, 6],
    ["province", { name: "Orporland", fullName: "Orporland County" }, 6],
    ["burg", { name: "Gabingra" }, 4],
    ["river", { name: "Lietersbach", type: "River" }, 4],
    ["route", { name: "Ember route" }, 5]
  ] as const)("keeps an ordinary long %s name within its soft target", (entityType, source, softMax) => {
    const suggestion = suggestChineseNameWithTrace(source, { entityType });
    expect(suggestion.length?.charCount).toBeLessThanOrEqual(softMax);
    expect(suggestion.localizedName.text).toMatch(/^[\p{Script=Han}]+$/u);
    expect(suggestion.localizedName.styleId).toBe("western-medieval");
  });

  it("changes suggestions with style without using rare characters or truncating a word", () => {
    const medieval = suggestChineseName("Coalbrook", { entityType: "burg", style: "western-medieval" });
    const industrial = suggestChineseName("Coalbrook", { entityType: "burg", style: "western-industrial" });

    expect(industrial.text).not.toBe(medieval.text);
    expect(industrial.styleId).toBe("western-industrial");
    expect(industrial.text).toMatch(/^[\p{Script=Han}]+$/u);
  });

  it("supports the optional hybrid style without adding a separator by default", () => {
    const suggestion = suggestChineseNameWithTrace("Ravenvale", {
      entityType: "burg",
      style: "mixed-chinese-slavic"
    });
    expect(suggestion.localizedName.styleId).toBe("mixed-chinese-slavic");
    expect(suggestion.localizedName.text).not.toContain("·");
    expect(suggestion.length?.charCount).toBeLessThanOrEqual(6);
  });

  it("does not repeat a type suffix already present in the proper name", () => {
    expect(
      suggestChineseName(
        { name: "Ravenshire", fullName: "County of Ravenshire" },
        { entityType: "province", style: "western-medieval" }
      ).text
    ).not.toMatch(/郡郡$/u);
  });

  it("keeps non-name metadata such as culture type out of the Chinese suggestion", () => {
    const suggestion = suggestChineseName({ name: "Aeloran", type: "Generic" }, { entityType: "culture" });
    expect(suggestion.text).toMatch(/^[\p{Script=Han}]+$/u);
    expect(suggestion.text).not.toContain("Generic");
    expect(suggestion.text).not.toContain("格内里克");
  });

  it("keeps a broader long-name matrix out of the hard limit and mostly within soft targets", () => {
    const cases = [
      ["burg", "Kastellanburg"],
      ["burg", "Morgensternhafen"],
      ["burg", "Drachenfelderstadt"],
      ["burg", "Silberwolfsheim"],
      ["burg", "Rabensteinburg"],
      ["river", "Morgensternbach River"],
      ["river", "Silberwolfsbach River"],
      ["river", "Drachenfelderstrom River"],
      ["river", "Kastellenwasser River"],
      ["river", "Rabensteinbach River"],
      ["route", "Morgenstern Highway"],
      ["route", "Silberwolfsweg route"],
      ["route", "Drachenfelder Pass Road"],
      ["route", "Kastellenbrücke route"],
      ["route", "Rabensteinweg Road"]
    ] as const;

    const results = cases.map(([entityType, name]) => {
      const text = suggestChineseName(name, { entityType, style: "western-medieval" }).text;
      return {
        entityType,
        text,
        assessment: assessChineseNameLength(text, entityType)
      };
    });
    expect(results.every(result => /^[\p{Script=Han}]+$/u.test(result.text))).toBe(true);
    expect(results.every(result => !result.assessment.overHard)).toBe(true);
    expect(results.filter(result => !result.assessment.overSoft).length / results.length).toBeGreaterThanOrEqual(0.8);
  });
});

describe("determinism and offline behavior", () => {
  it("normalizes case, punctuation and whitespace to one stable source key", () => {
    const first = suggestChineseName("  kingdom   OF   aldoria ");
    const second = suggestChineseName("Kingdom of Aldoria");
    expect(first.text).toBe(second.text);
    expect(first.sourceHash).not.toBe(second.sourceHash);
  });

  it("returns the same value every time", () => {
    const first = suggestChineseName("Zephyria");
    const second = suggestChineseName("Zephyria");
    expect(second).toEqual(first);
  });

  it("does not use fetch or any network API", () => {
    const fetchSpy = vi.fn(() => {
      throw new Error("network access is forbidden");
    });
    vi.stubGlobal("fetch", fetchSpy);
    try {
      expect(suggestChineseName("Vel River").text).toBe("维尔河");
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("batch and collision checks", () => {
  it("suggests a batch without mutating inputs", () => {
    const sources: ChineseNameSource[] = [
      { name: "Vel", type: "River" },
      { name: "Aymar", fullName: "Kingdom of Aymar" }
    ];
    const snapshot = JSON.stringify(sources);
    expect(suggestChineseNames(sources).map(name => name.text)).toEqual(["维尔河", "艾马尔王国"]);
    expect(JSON.stringify(sources)).toBe(snapshot);
  });

  it("detects distinct sources that collapse to the same Chinese name", () => {
    const names = [
      suggestChineseName("Aldoria"),
      suggestChineseName("Ardenia", { overrides: { Ardenia: "阿尔多里亚" } }),
      suggestChineseName("Aymar")
    ];
    expect(findLocalizedNameCollisions(names)).toEqual([{ text: "阿尔多里亚", sourceNames: ["Aldoria", "Ardenia"] }]);
  });

  it("does not report duplicate suggestions from the same source as a collision", () => {
    const name = suggestChineseName("Aldoria");
    expect(findLocalizedNameCollisions([name, { ...name }])).toEqual([]);
  });

  it("accepts auditable dictionary extensions without editing defaults", () => {
    expect(
      suggestChineseName("Grimvale", {
        dictionary: {
          words: { grim: "阴森" }
        }
      }).text
    ).toBe("阴森谷");
    expect(suggestChineseName("Grimvale").text).not.toBe("阴森谷");
  });
});

describe("deterministic batch allocation", () => {
  it("deduplicates the same entity identity without reporting a collision", () => {
    const request = { source: "Ravenhold", entityType: "burg", entityKey: "burg:1" } as const;
    const result = allocateChineseNames([request, request]);

    expect(result.allocations).toHaveLength(1);
    expect(result.allocations[0]).toMatchObject({
      entityKey: "burg:1",
      selectedCandidateIndex: 0
    });
    expect(result.conflicts).toEqual([]);
  });

  it("uses a free suffix candidate for different identities that start with the same name", () => {
    const style = policyStyle({ suffixes: { burg: ["城", "镇", "关"] } });
    const result = allocateChineseNames(
      [
        { source: "Alpha", entityType: "burg", entityKey: "burg:2" },
        { source: "Beta", entityType: "burg", entityKey: "burg:1" }
      ],
      { style, overrides: { Alpha: "霜", Beta: "霜" } }
    );

    expect(result.allocations.map(allocation => allocation.entityKey)).toEqual(["burg:1", "burg:2"]);
    expect(new Set(result.allocations.map(allocation => allocation.localizedName.text)).size).toBe(2);
    expect(result.allocations.every(allocation => /^霜[城镇关]$/u.test(allocation.localizedName.text))).toBe(true);
    expect(result.allocations.every(allocation => allocation.candidates.length > 1)).toBe(true);
    expect(result.conflicts).toEqual([]);
  });

  it("keeps the best candidate and reports source reuse plus an unresolved hard collision", () => {
    const result = allocateChineseNames(
      [
        { source: "Twinhold", entityType: "burg", entityKey: "burg:1" },
        { source: "Twinhold", entityType: "burg", entityKey: "burg:2" }
      ],
      {
        style: policyStyle({ suffixes: { burg: [] } }),
        overrides: { Twinhold: "唯一名" }
      }
    );

    expect(new Set(result.allocations.map(allocation => allocation.localizedName.text)).size).toBe(1);
    expect(result.allocations.every(allocation => allocation.unresolvedHardConflict)).toBe(true);
    expect(result.conflicts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: "text-collision", severity: "hard" }),
        expect.objectContaining({ kind: "source-reuse", severity: "soft" })
      ])
    );
  });

  it("scopes regiment source reuse to the state that raised it", () => {
    const result = allocateChineseNames([
      { source: "1st Regiment", entityType: "regiment", entityKey: "regiment:1-0" },
      { source: "1st Regiment", entityType: "regiment", entityKey: "regiment:1-1" },
      { source: "1st Regiment", entityType: "regiment", entityKey: "regiment:2-0" }
    ]);
    const reused = result.conflicts.find(conflict => conflict.kind === "source-reuse");

    expect(reused?.entities.map(entity => entity.entityKey)).toEqual(["regiment:1-0", "regiment:1-1"]);
    expect(reused?.entities.some(entity => entity.entityKey === "regiment:2-0")).toBe(false);
  });

  it("reports cross-type reuse as a soft conflict rather than a hard assignment failure", () => {
    const result = allocateChineseNames(
      [
        { source: "Shared", entityType: "burg", entityKey: "burg:1" },
        { source: "Shared", entityType: "river", entityKey: "river:1" }
      ],
      { overrides: { Shared: "同名" } }
    );

    expect(new Set(result.allocations.map(allocation => allocation.localizedName.text)).size).toBe(1);
    expect(result.allocations.every(allocation => allocation.softConflict)).toBe(true);
    expect(result.allocations.every(allocation => !allocation.unresolvedHardConflict)).toBe(true);
    expect(result.conflicts).toEqual([
      expect.objectContaining({ kind: "cross-type-name", severity: "soft", text: "同名" })
    ]);
  });

  it("does not depend on request input order", () => {
    const style = policyStyle({ suffixes: { burg: ["城", "镇", "关"] } });
    const requests = [
      { source: "Alpha", entityType: "burg", entityKey: "burg:3" },
      { source: "Beta", entityType: "burg", entityKey: "burg:1" },
      { source: "Gamma", entityType: "burg", entityKey: "burg:2" }
    ] as const;
    const options = { style, overrides: { Alpha: "霜", Beta: "霜", Gamma: "霜" } };

    expect(allocateChineseNames(requests, options)).toEqual(allocateChineseNames([...requests].reverse(), options));
  });

  it("varies repeated random encounter markers instead of stacking direction prefixes", () => {
    const style = CHINESE_NAME_STYLES.find(candidate => candidate.id === "chinese-modern");
    if (!style) throw new Error("Missing chinese-modern style");
    const requests = Array.from({ length: 24 }, (_, index) => ({
      source: "Random encounter",
      entityType: "marker" as const,
      entityKey: `marker:random-${String(index + 1).padStart(2, "0")}`
    }));

    const result = allocateChineseNames(requests, { style });
    const texts = result.allocations.map(allocation => allocation.localizedName.text);
    const rule = getManualNameRule("chinese-modern", "marker", "Random encounter");
    const expectedTexts = [rule?.preferred, ...(rule?.collisions ?? [])];

    expect(new Set(texts).size).toBe(24);
    expect(texts).toEqual(expectedTexts);
    expect(texts.every(text => /^\p{Script=Han}{2,7}$/u.test(text))).toBe(true);
    expect(texts).toContain("偶遇地点");
    expect(texts.some(text => text.includes("随机遭遇地"))).toBe(false);
    expect(result.conflicts.filter(conflict => conflict.severity === "hard")).toEqual([]);
    expect(allocateChineseNames([...requests].reverse(), { style })).toEqual(result);
  });

  it("keeps related mixed-style province names on distinct stems", () => {
    const style = CHINESE_NAME_STYLES.find(candidate => candidate.id === "mixed-chinese-slavic");
    if (!style) throw new Error("Missing mixed-chinese-slavic style");
    const result = allocateChineseNames(
      [
        { source: "Aarnemaa", entityType: "province", entityKey: "province:1" },
        { source: "Alseikiškiai", entityType: "province", entityKey: "province:2" }
      ],
      { style }
    );

    expect(new Set(result.allocations.map(allocation => allocation.localizedName.text)).size).toBe(2);
    expect(
      new Set(
        result.allocations.map(allocation =>
          allocation.localizedName.text.replace(/(?:伯爵领|男爵领|领地|郡|省|领)$/u, "")
        )
      ).size
    ).toBe(2);
  });

  it("rejects conflicting sources for the same entity regardless of request order", () => {
    const first = { source: "Alpha", entityType: "burg", entityKey: "burg:1" } as const;
    const second = { source: "Beta", entityType: "burg", entityKey: "burg:1" } as const;

    expect(() => allocateChineseNames([first, second])).toThrow("Conflicting sources");
    expect(() => allocateChineseNames([second, first])).toThrow("Conflicting sources");
  });

  it("treats existing confirmed names as occupied during allocation", () => {
    const style = policyStyle({ suffixes: { burg: ["城", "镇", "关"] } });
    const result = allocateChineseNames([{ source: "Alpha", entityType: "burg", entityKey: "burg:2" }], {
      style,
      overrides: { Alpha: "霜" },
      reservations: [{ entityType: "burg", entityKey: "burg:1", text: "霜" }]
    });

    expect(result.allocations[0].localizedName.text).toMatch(/^霜[城镇关]$/u);
    expect(result.allocations[0].localizedName.text).not.toBe("霜");
    expect(result.conflicts).toEqual([]);
  });

  it("filters disallowed terms from single and batch results", () => {
    const style = policyStyle({ disallowedTerms: ["堡"] });
    const single = suggestChineseName("Ravenhold", { entityType: "burg", style });
    const batch = allocateChineseNames([{ source: "Ravenhold", entityType: "burg", entityKey: "burg:1" }], {
      style
    });

    expect(single.text).not.toContain("堡");
    expect(batch.allocations[0].localizedName.text).not.toContain("堡");
    expect(batch.allocations[0].candidates.every(candidate => !candidate.text.includes("堡"))).toBe(true);
  });

  it("narrows the proper-name component with maxProperNameCharacters", () => {
    const style = policyStyle({
      maxProperNameCharacters: { burg: 2 },
      suffixes: { burg: ["镇"] }
    });
    const suggestion = suggestChineseName("Kastellanburg", { entityType: "burg", style });

    expect(suggestion.text).toMatch(/镇$/u);
    expect(countChineseNameCharacters(suggestion.text)).toBeLessThanOrEqual(3);
  });

  it("limits hybrid prefixes to the configured entity types", () => {
    const mixed = CHINESE_NAME_STYLES[7];
    const style: ChineseNameStyle = {
      ...mixed,
      hybridPrefixEntities: ["burg"],
      words: { ...mixed.words, raven: "鸦", vale: "谷" },
      suffixes: { ...mixed.suffixes, burg: ["城"], river: ["河"] }
    };
    const burg = suggestChineseName("Ravenvale", { entityType: "burg", style });
    const river = suggestChineseName("Ravenvale", { entityType: "river", style });

    expect(burg.text).toMatch(/^[临云青白]/u);
    expect(river.text).not.toMatch(/^[临云青白]/u);
  });

  it("uses semantic-first mode to compress unknown roots more aggressively", () => {
    const balanced = suggestChineseName("Zryxanthorianthos", {
      entityType: "burg",
      style: policyStyle({ properNameMode: "balanced", suffixes: { burg: [] } })
    });
    const semantic = suggestChineseName("Zryxanthorianthos", {
      entityType: "burg",
      style: policyStyle({ properNameMode: "semantic-first", suffixes: { burg: [] } })
    });

    expect(countChineseNameCharacters(semantic.text)).toBeLessThan(countChineseNameCharacters(balanced.text));
  });

  it("falls back to the default style for an unknown style id", () => {
    const result = allocateChineseNames([{ source: "Frostmere", entityType: "burg", entityKey: "burg:1" }], {
      style: "unknown-style"
    });

    expect(result.allocations[0].localizedName).toEqual(
      suggestChineseName({ name: "Frostmere" }, { entityType: "burg", style: "western-medieval" })
    );
  });

  it("normalizes collision text and uses explicit entity keys instead of unknown", () => {
    const base = suggestChineseName("Aldoria");
    expect(
      findLocalizedNameCollisions(
        [
          { ...base, text: "共　同 名", sourceName: "A" },
          { ...base, text: "共 同 名", sourceName: "B" }
        ],
        ["state:1", "state:2"]
      )
    ).toEqual([{ text: "共 同 名", sourceNames: ["A", "B"] }]);

    const reusedSource = { ...base, text: "同源名", sourceName: "Reused" };
    expect(findLocalizedNameCollisions([reusedSource, { ...reusedSource }])).toEqual([]);
    expect(findLocalizedNameCollisions([reusedSource, { ...reusedSource }], ["state:1", "state:2"])).toEqual([
      { text: "同源名", sourceNames: ["Reused"] }
    ]);

    const unidentified = { ...base, text: "无源名", sourceName: undefined, sourceFullName: undefined };
    expect(findLocalizedNameCollisions([unidentified, { ...unidentified }])).toEqual([
      { text: "无源名", sourceNames: ["local-name-0", "local-name-1"] }
    ]);
  });
});

describe("invalid input", () => {
  it.each(["", "   ", { name: "" }, { name: " " }])("rejects an empty source name %o", source => {
    expect(() => suggestChineseName(source)).toThrow("non-empty source name");
  });
});
