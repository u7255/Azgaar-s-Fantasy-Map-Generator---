// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { createLocalizedName, type LocalizedNames } from "./localized-names";
import {
  filterNameReviewRows,
  getNameReviewStats,
  listNameReviewRows,
  NameReviewStore,
  REVIEW_ENTITY_TYPES
} from "./name-review";

type ReviewRecord = {
  i: number;
  name?: string;
  fullName?: string;
  type?: string;
  label?: { text?: string };
  localizedNames?: LocalizedNames;
  [key: string]: unknown;
};

function localized(text: string, name: string, status: "confirmed" | "preview" | "stale" = "confirmed") {
  return createLocalizedName({
    text,
    sourceName: name,
    source: status === "preview" ? "transliteration" : "manual",
    status
  });
}

function records(): Record<string, ReviewRecord> {
  return {
    state: { i: 1, name: "Ardenia", fullName: "Kingdom of Ardenia" },
    province: { i: 1, name: "Ravenshire", fullName: "County of Ravenshire" },
    burg: { i: 1, name: "Ravenhold" },
    river: { i: 1, name: "Alder", type: "River" },
    route: { i: 0, name: "King's Road", points: [[0, 0, 0]] },
    feature: { i: 1, name: "Mirror Lake", type: "lake" },
    marker: { i: 1, name: "Mount Doom" },
    zone: { i: 1, name: "Plague" },
    journey: { i: 0, name: "Pilgrimage" },
    market: { i: 1, centerBurgId: 1, color: "#fff", goods: {} },
    regiment: { i: 0, name: "1st Cavalry" },
    addedLabel: { i: 1, label: { text: "Old Name" } },
    culture: { i: 1, name: "Aeloran", type: "Generic" },
    religion: { i: 1, name: "Sun Cult", type: "Cult" },
    biome: { i: 1, name: "Taiga", color: "#456" },
    good: { i: 1, name: "Salt" }
  };
}

beforeEach(() => {
  const entity = records();
  globalThis.pack = {
    states: [{ i: 0 }, { ...entity.state, military: [entity.regiment] }],
    provinces: [{ i: 0 }, entity.province],
    burgs: [0, entity.burg],
    rivers: [0, entity.river],
    routes: [entity.route],
    features: [0, entity.feature],
    markers: [entity.marker],
    zones: [0, entity.zone],
    journeys: [entity.journey],
    markets: [entity.market],
    addedLabels: [entity.addedLabel],
    cells: { i: [0], p: [[0, 0]] },
    cultures: [{ i: 0 }, entity.culture],
    religions: [{ i: 0 }, entity.religion]
  } as unknown as typeof pack;
  options.map.biomes = [entity.biome] as never;
  options.map.goods = [entity.good] as never;
  options.map.lore = {
    name: "Valcaia",
    description: "",
    calendar: { year: 1, month: 7, day: 15, era: "Era", eraShort: "E" }
  };
  options.map.seed = "633769215";
  options.map.localization.displayMode = "zh";
  options.map.localization.nameStyle = "western-medieval";
});

describe("T06 review model", () => {
  it("covers every named entity type and reports overview counts", () => {
    const rows = listNameReviewRows();
    expect(rows.map(row => row.type)).toEqual([...REVIEW_ENTITY_TYPES, "lore"]);
    expect(getNameReviewStats(rows)).toEqual({
      total: 17,
      confirmed: 0,
      preview: 0,
      stale: 0,
      conflict: 0,
      missing: 17,
      overlong: 0
    });
  });

  it("generates missing suggestions only into zhPreview", () => {
    const sourceBefore = JSON.stringify({
      state: [pack.states[1].name, pack.states[1].fullName, pack.states[1].label?.text],
      burg: pack.burgs[1].name,
      river: [pack.rivers[1].name, pack.rivers[1].type],
      addedLabel: pack.addedLabels[0].label.text
    });
    const orderBefore = listNameReviewRows().map(row => row.key);
    const store = new NameReviewStore();
    const result = store.generateMissing();

    expect(result.changed).toBe(17);
    const rows = store.rows();
    expect(rows.every(row => row.candidateSlot === "zhPreview")).toBe(true);
    expect(rows.every(row => row.candidateStatus === "preview")).toBe(true);
    expect(rows.every(row => row.hasLocalizedName && row.currentText !== row.originalText)).toBe(true);
    expect(rows.map(row => row.key)).toEqual(orderBefore);
    expect(options.map.seed).toBe("633769215");
    expect(
      JSON.stringify({
        state: [pack.states[1].name, pack.states[1].fullName, pack.states[1].label?.text],
        burg: pack.burgs[1].name,
        river: [pack.rivers[1].name, pack.rivers[1].type],
        addedLabel: pack.addedLabels[0].label.text
      })
    ).toBe(sourceBefore);
    expect(JSON.stringify(pack.states[1])).not.toContain('"zh":');
  });

  it("reserves confirmed names while generating missing previews", () => {
    pack.burgs = [
      0,
      {
        i: 1,
        name: "Frostmere",
        localizedNames: { zh: localized("霜湖堡", "Frostmere") }
      },
      { i: 2, name: "Frostmere" }
    ] as never;

    const store = new NameReviewStore();
    store.generateMissing();

    expect(pack.burgs[1].localizedNames?.zh?.text).toBe("霜湖堡");
    expect(pack.burgs[2].localizedNames?.zhPreview?.text).not.toBe("霜湖堡");
  });

  it("applies previews only after review and allows cross-type soft conflicts", () => {
    pack.states[1].localizedNames = { zhPreview: localized("共同名", "Ardenia", "preview") };
    pack.burgs[1].localizedNames = { zhPreview: localized("共同名", "Ravenhold", "preview") };
    pack.provinces[1].localizedNames = { zhPreview: localized("渡鸦郡", "Ravenshire", "preview") };

    const store = new NameReviewStore();
    const rows = store.rows();
    expect(rows.filter(row => row.isConflict).map(row => row.key)).toEqual(["state:1", "burg:1"]);
    expect(filterNameReviewRows(rows, "conflict")).toHaveLength(2);

    const result = store.applyPreviews(rows);
    expect(result.changed).toBe(3);
    expect(pack.provinces[1].localizedNames?.zh).toMatchObject({ text: "渡鸦郡", status: "confirmed" });
    expect(pack.provinces[1].localizedNames?.zhPreview).toBeUndefined();
    expect(pack.states[1].localizedNames?.zh).toMatchObject({ text: "共同名", status: "confirmed" });
    expect(pack.burgs[1].localizedNames?.zh).toMatchObject({ text: "共同名", status: "confirmed" });
  });

  it("keeps unresolved same-type conflicts out of batch apply", () => {
    pack.states[1].localizedNames = { zhPreview: localized("共同国名", "Ardenia", "preview") };
    pack.states.push({
      i: 2,
      name: "Otherland",
      fullName: "Kingdom of Otherland",
      localizedNames: { zhPreview: localized("共同国名", "Otherland", "preview") }
    } as never);

    const store = new NameReviewStore();
    const rows = store.rows();
    expect(store.applyPreviews(rows)).toMatchObject({ changed: 0 });
    expect(pack.states[1].localizedNames?.zh).toBeUndefined();
    expect(pack.states[2].localizedNames?.zh).toBeUndefined();
  });

  it("treats different native suffixes on the same state stem as a hard conflict", () => {
    options.map.localization.nameStyle = "chinese-modern";
    pack.states[1].localizedNames = { zhPreview: localized("新安国", "Ardenia", "preview") };
    pack.states.push({
      i: 2,
      name: "Otherland",
      fullName: "Republic of Otherland",
      localizedNames: { zhPreview: localized("新安共和国", "Otherland", "preview") }
    } as never);

    const store = new NameReviewStore();
    const rows = store.rows();
    expect(rows.filter(row => row.isConflict).map(row => row.key)).toEqual(["state:1", "state:2"]);
    expect(rows.filter(row => row.isConflict).every(row => row.conflictSeverity === "hard")).toBe(true);
    expect(store.applyPreviews(rows)).toMatchObject({ changed: 0 });
  });

  it("does not mark repeated source labels as a conflict when the Chinese names differ", () => {
    pack.states.push({
      i: 2,
      name: "Ardenia",
      fullName: "Kingdom of Ardenia",
      localizedNames: { zh: localized("另一国", "Ardenia") }
    } as never);
    pack.states[1].localizedNames = { zh: localized("阿登国", "Ardenia") };

    const rows = listNameReviewRows().filter(row => row.type === "state");
    expect(rows.every(row => !row.isConflict)).toBe(true);
  });

  it("rechecks the current map before applying a stale preview snapshot", () => {
    pack.states[1].localizedNames = { zhPreview: localized("共同国名", "Ardenia", "preview") };
    const store = new NameReviewStore();
    const staleRows = store.rows();

    pack.states.push({
      i: 2,
      name: "Otherland",
      fullName: "Kingdom of Otherland",
      localizedNames: { zhPreview: localized("共同国名", "Otherland", "preview") }
    } as never);

    expect(store.applyPreviews(staleRows)).toMatchObject({ changed: 0 });
    expect(pack.states[1].localizedNames?.zh).toBeUndefined();
  });

  it("uses the selected style for previews and never changes an existing confirmed name", () => {
    pack.states[1].localizedNames = { zh: localized("阿登尼亚", "Ardenia") };
    options.map.localization.nameStyle = "western-industrial";

    const store = new NameReviewStore();
    store.generateMissing();

    expect(pack.states[1].localizedNames?.zh?.text).toBe("阿登尼亚");
    expect(pack.burgs[1].localizedNames?.zhPreview?.styleId).toBe("western-industrial");

    options.map.localization.nameStyle = "chinese-classical";
    expect(store.rows().find(row => row.key === "state:1")?.currentText).toBe("阿登尼亚");
    expect(pack.states[1].localizedNames?.zh?.text).toBe("阿登尼亚");
  });

  it("regenerates only unconfirmed previews through explicit style replacement", () => {
    pack.states[1].localizedNames = { zh: localized("阿登尼亚", "Ardenia") };
    pack.burgs[1].localizedNames = {
      zhPreview: { ...localized("鸦堡", "Ravenhold", "preview"), styleId: "western-medieval" }
    };
    options.map.localization.nameStyle = "western-modern";

    const store = new NameReviewStore();
    const result = store.regenerateStylePreviews();

    expect(result.changed).toBe(1);
    expect(pack.states[1].localizedNames?.zh?.text).toBe("阿登尼亚");
    expect(pack.burgs[1].localizedNames?.zhPreview).toMatchObject({
      text: "鸦城",
      styleId: "western-modern",
      status: "preview"
    });
  });

  it("replaces active regeneratable previews, preserves protected and ineligible rows, and can undo", () => {
    const confirmedZh = localized("阿登尼亚", "Ardenia");
    const confirmedOverride = localized("异乡国", "Otherland");
    const hiddenPreview = { ...localized("隐藏旧预览", "Ardenia", "preview"), styleId: "western-medieval" };
    pack.states[1].localizedNames = { zh: confirmedZh, zhPreview: hiddenPreview };
    pack.states.push({
      i: 2,
      name: "Otherland",
      fullName: "Kingdom of Otherland",
      localizedNames: { zhOverride: confirmedOverride }
    } as never);
    pack.provinces[1].localizedNames = {
      zhPreview: { ...localized("旧渡鸦郡", "Ravenshire", "preview"), styleId: "western-medieval" }
    };
    pack.burgs[1].localizedNames = {
      zhPreview: { ...localized("旧鸦堡", "Ravenhold", "preview"), styleId: "western-medieval" }
    };
    pack.rivers[1].localizedNames = {
      zhPreview: { ...localized("旧河", "Alder", "preview"), styleId: "western-medieval" }
    };
    pack.markers[0].name = "";
    const ineligiblePreview = {
      ...createLocalizedName({ text: "无名标记", source: "transliteration", status: "preview" }),
      styleId: "western-medieval"
    };
    pack.markers[0].localizedNames = { zhPreview: ineligiblePreview };
    const stalePreview = { ...localized("旧湖", "Wrong Lake", "preview"), styleId: "western-medieval" };
    pack.features[1].localizedNames = { zhPreview: stalePreview };

    const before = JSON.stringify(pack, (key, value) => (key === "localizedNames" ? undefined : value));
    const beforeLocalized = structuredClone({
      state: pack.states[1].localizedNames,
      otherState: pack.states[2].localizedNames,
      province: pack.provinces[1].localizedNames,
      burg: pack.burgs[1].localizedNames,
      river: pack.rivers[1].localizedNames,
      marker: pack.markers[0].localizedNames,
      feature: pack.features[1].localizedNames
    });
    options.map.localization.nameStyle = "western-modern";

    const store = new NameReviewStore();
    const result = store.regenerateStylePreviews();

    expect(result.changed).toBe(3);
    expect(pack.provinces[1].localizedNames?.zhPreview?.styleId).toBe("western-modern");
    expect(pack.burgs[1].localizedNames?.zhPreview?.styleId).toBe("western-modern");
    expect(pack.rivers[1].localizedNames?.zhPreview?.styleId).toBe("western-modern");
    expect(pack.states[1].localizedNames).toEqual({ zh: confirmedZh, zhPreview: hiddenPreview });
    expect(pack.states[2].localizedNames).toEqual({ zhOverride: confirmedOverride });
    expect(pack.markers[0].localizedNames?.zhPreview).toEqual(ineligiblePreview);
    expect(pack.features[1].localizedNames?.zhPreview).toEqual(stalePreview);
    expect(JSON.stringify(pack, (key, value) => (key === "localizedNames" ? undefined : value))).toBe(before);
    expect(options.map.seed).toBe("633769215");

    expect(store.undo()).toBe(3);
    expect(
      structuredClone({
        state: pack.states[1].localizedNames,
        otherState: pack.states[2].localizedNames,
        province: pack.provinces[1].localizedNames,
        burg: pack.burgs[1].localizedNames,
        river: pack.rivers[1].localizedNames,
        marker: pack.markers[0].localizedNames,
        feature: pack.features[1].localizedNames
      })
    ).toEqual(beforeLocalized);
  });

  it("replaces conflicted previews and stays deterministic when run again", () => {
    pack.states[1].localizedNames = {
      zhPreview: { ...localized("共同国名", "Ardenia", "preview"), styleId: "chinese-classical" }
    };
    pack.states.push({
      i: 2,
      name: "Otherland",
      localizedNames: {
        zhPreview: { ...localized("共同国名", "Otherland", "preview"), styleId: "chinese-classical" }
      }
    } as never);
    options.map.localization.nameStyle = "western-modern";

    const store = new NameReviewStore();
    expect(
      store
        .rows()
        .filter(row => row.isConflict)
        .map(row => row.key)
    ).toEqual(["state:1", "state:2"]);

    expect(store.regenerateStylePreviews()).toMatchObject({ changed: 2 });
    expect(pack.states.slice(1).every(state => state.localizedNames?.zhPreview?.styleId === "western-modern")).toBe(
      true
    );
    const afterFirstRun = JSON.stringify(pack.states.slice(1).map(state => state.localizedNames));

    expect(store.regenerateStylePreviews(store.rows())).toMatchObject({ changed: 2 });
    expect(JSON.stringify(pack.states.slice(1).map(state => state.localizedNames))).toBe(afterFirstRun);
  });

  it("uses native Chinese ethnonyms for culture previews", () => {
    options.map.localization.nameStyle = "chinese-classical";
    const store = new NameReviewStore();
    store.generateMissing();

    expect(pack.cultures[1].localizedNames?.zhPreview?.text).toMatch(/[人民族部]$/u);
    expect(pack.cultures[1].localizedNames?.zhPreview?.text).not.toMatch(/[川省市]$/u);
  });

  it("skips hard-limit previews in a batch unless the user explicitly forces them", () => {
    pack.states[1].localizedNames = {
      zhPreview: localized("这是一个超过八个汉字的国家名称", "Ardenia", "preview")
    };
    const store = new NameReviewStore();
    const rows = store.rows();
    const row = rows.find(candidate => candidate.key === "state:1")!;

    expect(row.length.overHard).toBe(true);
    expect(row.isOverlong).toBe(true);
    expect(filterNameReviewRows(rows, "long").map(candidate => candidate.key)).toContain("state:1");
    expect(store.applyPreviews(rows)).toMatchObject({ changed: 0, skippedLong: 1 });
    expect(pack.states[1].localizedNames?.zh).toBeUndefined();

    expect(store.applyPreviews(store.rows(), { forceLongNames: true })).toMatchObject({
      changed: 1,
      skippedLong: 0
    });
    expect(pack.states[1].localizedNames?.zh?.text).toBe("这是一个超过八个汉字的国家名称");
  });

  it("regenerates long names into previews and can undo the batch", () => {
    pack.rivers[1].localizedNames = {
      zhPreview: localized("这是一个非常非常长的河流名称", "Alder", "preview")
    };
    const store = new NameReviewStore();
    const before = pack.rivers[1].localizedNames?.zhPreview?.text;

    expect(store.regenerateLong()).toMatchObject({ changed: 1 });
    const regenerated = pack.rivers[1].localizedNames?.zhPreview;
    expect(regenerated?.text).not.toBe(before);
    expect(regenerated?.styleId).toBe("western-medieval");
    expect(store.rows().find(row => row.key === "river:1")?.length.overHard).toBe(false);

    expect(store.undo()).toBe(1);
    expect(pack.rivers[1].localizedNames?.zhPreview?.text).toBe(before);
  });

  it("keeps a stale row manually processable and filters it without confirming it", () => {
    pack.states[1].localizedNames = {
      zhPreview: localized("旧译名", "Ardenia", "preview"),
      zh: { ...localized("旧名", "Old Ardenia"), status: "stale" }
    };
    const store = new NameReviewStore();
    const row = store.rows().find(candidate => candidate.key === "state:1")!;

    expect(row.isStale).toBe(true);
    expect(filterNameReviewRows(store.rows(), "stale").map(candidate => candidate.key)).toContain("state:1");
    expect(row.candidate?.slot).toBe("zhPreview");
    expect(store.regenerate(row)).toBe(true);
    expect(pack.states[1].localizedNames?.zhPreview?.status).toBe("preview");
    expect(pack.states[1].localizedNames?.zh?.status).toBe("stale");
  });

  it("edits into zhOverride and clears only Chinese slots, preserving unknown extension fields", () => {
    const state = pack.states[1];
    state.localizedNames = {
      future: { keep: true },
      zh: localized("阿登尼亚", "Ardenia"),
      zhPreview: localized("阿登", "Ardenia", "preview")
    } as LocalizedNames;
    const store = new NameReviewStore();
    let row = store.rows().find(candidate => candidate.key === "state:1")!;

    expect(store.edit(row, "阿登王国")).toBe(true);
    row = store.rows().find(candidate => candidate.key === "state:1")!;
    expect(row.candidate).toMatchObject({ slot: "zhOverride", status: "confirmed" });
    expect(state.localizedNames?.zhOverride).toMatchObject({ text: "阿登王国", source: "user" });
    expect((state.localizedNames as unknown as Record<string, unknown>).future).toEqual({ keep: true });

    expect(store.clear(row)).toBe(true);
    expect(state.localizedNames).toEqual({ future: { keep: true } } as unknown as LocalizedNames);
  });

  it("accepts a preview into the confirmed zh slot", () => {
    pack.provinces[1].localizedNames = {
      zhPreview: localized("渡鸦郡", "Ravenshire", "preview")
    };
    const store = new NameReviewStore();
    const row = store.rows().find(candidate => candidate.key === "province:1")!;

    expect(store.accept(row)).toBe(true);
    expect(pack.provinces[1].localizedNames?.zh).toMatchObject({ text: "渡鸦郡", status: "confirmed" });
    expect(pack.provinces[1].localizedNames?.zhPreview).toBeUndefined();
    expect(store.rows().find(candidate => candidate.key === "province:1")?.candidate).toMatchObject({
      slot: "zh",
      status: "confirmed"
    });
  });

  it("rejects an unresolved same-type hard conflict before accepting", () => {
    pack.states[1].localizedNames = {
      zhPreview: localized("共同国名", "Ardenia", "preview")
    };
    pack.states.push({
      i: 2,
      name: "Otherland",
      fullName: "Kingdom of Otherland",
      localizedNames: {
        zhPreview: localized("共同国名", "Otherland", "preview")
      }
    } as never);

    const store = new NameReviewStore();
    const row = store.rows().find(candidate => candidate.key === "state:1")!;
    expect(row).toMatchObject({
      isConflict: true,
      conflictSeverity: "hard",
      conflictKeys: ["state:1", "state:2"]
    });
    expect(store.accept(row)).toBe(false);
    expect(pack.states[1].localizedNames?.zh).toBeUndefined();
  });

  it("allows a cross-type soft conflict but rechecks current map conflicts before accepting", () => {
    pack.states[1].localizedNames = {
      zhPreview: localized("共同名", "Ardenia", "preview")
    };
    pack.burgs[1].localizedNames = {
      zhPreview: localized("共同名", "Ravenhold", "preview")
    };

    const store = new NameReviewStore();
    let row = store.rows().find(candidate => candidate.key === "state:1")!;
    expect(row).toMatchObject({ isConflict: true, conflictSeverity: "soft" });
    expect(store.accept(row)).toBe(true);

    delete pack.states[1].localizedNames?.zh;
    pack.states[1].localizedNames = {
      zhPreview: localized("旧译名", "Ardenia", "preview")
    };
    row = store.rows().find(candidate => candidate.key === "state:1")!;
    pack.states.push({
      i: 2,
      name: "Otherland",
      fullName: "Kingdom of Otherland",
      localizedNames: {
        zhPreview: localized("旧译名", "Otherland", "preview")
      }
    } as never);

    expect(store.accept(row)).toBe(false);
    expect(pack.states[1].localizedNames?.zh).toBeUndefined();
  });

  it("reviews the map/Lore title without changing the source title", () => {
    const store = new NameReviewStore();
    const row = store.rows().find(candidate => candidate.key === "lore:0")!;
    expect(row.type).toBe("lore");
    expect(store.edit(row, "瓦尔卡亚")).toBe(true);
    expect(options.map.lore.name).toBe("Valcaia");
    expect(options.map.lore.localizedNames?.zhOverride?.text).toBe("瓦尔卡亚");

    const edited = store.rows().find(candidate => candidate.key === "lore:0")!;
    expect(store.clear(edited)).toBe(true);
    expect(options.map.lore.name).toBe("Valcaia");
    expect(options.map.lore.localizedNames).toBeUndefined();
  });

  it("undoes the most recent batch from a session snapshot and is empty after reload", () => {
    const store = new NameReviewStore();
    store.generateMissing();
    expect(store.undo()).toBe(17);
    expect(store.rows().every(row => !row.hasLocalizedName)).toBe(true);
    expect(store.canUndo()).toBe(false);

    pack.states[1].localizedNames = { future: { keep: true } } as unknown as LocalizedNames;
    store.generateMissing();
    expect(store.canUndo()).toBe(true);
    expect(new NameReviewStore().canUndo()).toBe(false);
    expect(store.undo()).toBe(17);
    expect(pack.states[1].localizedNames).toEqual({ future: { keep: true } } as unknown as LocalizedNames);
  });

  it("ignores malformed localizedNames instead of failing the review", () => {
    (pack.states[1] as unknown as ReviewRecord).localizedNames = "broken" as unknown as LocalizedNames;
    (pack.burgs[1] as unknown as ReviewRecord).localizedNames = [] as unknown as LocalizedNames;
    expect(listNameReviewRows()).toHaveLength(17);
  });
});
