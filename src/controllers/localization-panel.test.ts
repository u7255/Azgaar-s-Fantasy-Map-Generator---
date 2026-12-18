// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  drawLabels: vi.fn(),
  save: vi.fn(),
  redraw3d: vi.fn(),
  is3dView: vi.fn(() => false),
  openGazetteer: vi.fn()
}));

vi.mock("@/renderers/labels/labels-renderer", () => ({ drawLabels: mocks.drawLabels }));
vi.mock("@/renderers/view-mode", () => ({ is3dView: mocks.is3dView }));
vi.mock("@/model/options/options-model", () => ({ Options: { save: mocks.save } }));
vi.mock("@/controllers", () => ({ Controllers: { View3d: { redraw: mocks.redraw3d } } }));
vi.mock("@/controllers/novel-gazetteer", () => ({ NovelGazetteer: { open: mocks.openGazetteer } }));

import { createLocalizedName } from "@/model/localization/localized-names";
import { nameReview } from "@/model/localization/name-review";
import { Dialog } from "@/ui/dialog/dialog";
import { LOCALIZATION_CHANGED_EVENT } from "@/ui/entity-name";
import { LocalizationPanel } from "./localization-panel";

beforeEach(() => {
  document.body.innerHTML = '<div id="dialogs"></div><svg id="viewbox"></svg>';
  document.documentElement.dataset.uiVariant = "refined";
  document.head.querySelector("#localizationPanelStyles")?.remove();
  globalThis.options = {
    map: {
      localization: { displayMode: "zh", mapFont: "song-ke", nameStyle: "western-medieval" }
    }
  } as typeof options;
  globalThis.pack = {
    states: [{ i: 0 }, { i: 1, name: "Ardenia", fullName: "Kingdom of Ardenia" }],
    provinces: [{ i: 0 }],
    burgs: [0],
    rivers: [0],
    routes: [],
    features: [0],
    markers: [],
    zones: [0],
    journeys: [],
    addedLabels: [],
    cells: { i: [0], p: [[0, 0]] },
    cultures: [],
    religions: [],
    biomes: [],
    markets: []
  } as unknown as typeof pack;
  options.map.goods = [];
  nameReview.discardPendingBatch();
  vi.clearAllMocks();
  mocks.is3dView.mockReturnValue(false);
});

afterEach(() => {
  Dialog.closeAll();
  nameReview.discardPendingBatch();
});

describe("deep localization panel", () => {
  it("renders the three display modes and redraws labels when mode or font changes", () => {
    LocalizationPanel.open();
    const panel = document.getElementById("localizationPanel")!;
    const mode = document.getElementById("localizationDisplayMode") as HTMLSelectElement;
    let font = document.getElementById("localizationMapFont") as HTMLSelectElement;

    expect(panel).not.toBeNull();
    expect(mode.options).toHaveLength(3);
    expect(font.options).toHaveLength(4);

    const refresh = vi.fn();
    window.addEventListener(LOCALIZATION_CHANGED_EVENT, refresh, { once: true });
    mode.value = "bilingual";
    mode.dispatchEvent(new Event("change", { bubbles: true }));
    expect(options.map.localization.displayMode).toBe("bilingual");
    expect(mocks.save).toHaveBeenCalled();
    expect(mocks.drawLabels).toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledOnce();

    font = document.getElementById("localizationMapFont") as HTMLSelectElement;
    font.value = "wen-kai";
    font.dispatchEvent(new Event("change", { bubbles: true }));
    expect(options.map.localization.mapFont).toBe("wen-kai");
    expect(mocks.drawLabels).toHaveBeenCalledTimes(2);
  });

  it("offers every naming style and does not rewrite confirmed names when the style changes", () => {
    pack.states[1].localizedNames = {
      zh: createLocalizedName({
        text: "阿登尼亚",
        sourceName: "Ardenia",
        sourceFullName: "Kingdom of Ardenia",
        source: "manual",
        status: "confirmed"
      })
    };
    LocalizationPanel.open();
    vi.clearAllMocks();

    const style = document.getElementById("localizationNameStyle") as HTMLSelectElement;
    expect(style.options).toHaveLength(8);
    expect(style.value).toBe("western-medieval");
    style.value = "western-industrial";
    style.dispatchEvent(new Event("change", { bubbles: true }));

    expect(options.map.localization.nameStyle).toBe("western-industrial");
    expect(pack.states[1].localizedNames?.zh?.text).toBe("阿登尼亚");
    expect(mocks.save).toHaveBeenCalled();
    expect(mocks.drawLabels).not.toHaveBeenCalled();
    expect((document.getElementById("localizationReplacePreviews") as HTMLButtonElement).disabled).toBe(true);
  });

  it("keeps existing previews and explains that a style change does not overwrite them", () => {
    pack.states[1].localizedNames = {
      zhPreview: createLocalizedName({
        text: "阿登尼亚",
        sourceName: "Ardenia",
        sourceFullName: "Kingdom of Ardenia",
        source: "transliteration",
        status: "preview"
      })
    };
    LocalizationPanel.open();

    expect(document.getElementById("localizationPreviewNote")?.textContent).toContain("Existing previews are kept");
    expect((document.getElementById("localizationReplacePreviews") as HTMLButtonElement).disabled).toBe(false);
    const style = document.getElementById("localizationNameStyle") as HTMLSelectElement;
    style.value = "western-industrial";
    style.dispatchEvent(new Event("change", { bubbles: true }));

    expect(pack.states[1].localizedNames?.zhPreview?.text).toBe("阿登尼亚");
    expect(document.getElementById("localizationPreviewNote")?.textContent).toContain("Existing previews are kept");
    expect((document.getElementById("localizationReplacePreviews") as HTMLButtonElement).disabled).toBe(false);
  });

  it.each(["refined", "classic"] as const)(
    "replaces all previews explicitly in the %s layout and can undo",
    variant => {
      document.documentElement.dataset.uiVariant = variant;
      const confirmed = createLocalizedName({
        text: "阿登尼亚",
        sourceName: "Ardenia",
        sourceFullName: "Kingdom of Ardenia",
        source: "manual",
        status: "confirmed"
      });
      const oldPreview = createLocalizedName({
        text: "旧异乡国",
        sourceName: "Otherland",
        source: "transliteration",
        status: "preview",
        styleId: "western-medieval"
      });
      pack.states[1].localizedNames = { zh: confirmed };
      pack.states.push({
        i: 2,
        name: "Otherland",
        fullName: "Kingdom of Otherland",
        localizedNames: { zhPreview: oldPreview }
      } as never);
      LocalizationPanel.open();

      const style = document.getElementById("localizationNameStyle") as HTMLSelectElement;
      style.value = "western-modern";
      style.dispatchEvent(new Event("change", { bubbles: true }));
      expect(pack.states[2].localizedNames?.zhPreview).toEqual(oldPreview);

      (document.getElementById("localizationReplacePreviews") as HTMLButtonElement).click();
      expect(pack.states[1].localizedNames?.zh).toEqual(confirmed);
      expect(pack.states[2].localizedNames?.zhPreview).toMatchObject({
        status: "preview",
        source: "transliteration",
        styleId: "western-modern"
      });
      expect(pack.states[2].localizedNames?.zhPreview?.text).not.toBe(oldPreview.text);
      expect(document.getElementById("localizationPanelStatus")?.textContent).toContain("Replaced 1 preview");
      expect(mocks.drawLabels).toHaveBeenCalledOnce();
      expect((document.getElementById("localizationUndo") as HTMLButtonElement).disabled).toBe(false);

      (document.getElementById("localizationUndo") as HTMLButtonElement).click();
      expect(pack.states[2].localizedNames?.zhPreview).toEqual(oldPreview);
      expect(mocks.drawLabels).toHaveBeenCalledTimes(2);
    }
  );

  it("reports when there are no current previews to replace", () => {
    pack.states[1].localizedNames = {
      zhPreview: createLocalizedName({
        text: "旧阿登国",
        sourceName: "Ardenia",
        source: "transliteration",
        status: "preview"
      })
    };
    LocalizationPanel.open();
    delete pack.states[1].localizedNames;

    (document.getElementById("localizationReplacePreviews") as HTMLButtonElement).click();
    expect(document.getElementById("localizationPanelStatus")?.textContent).toBe("No previews to replace");
    expect(mocks.drawLabels).not.toHaveBeenCalled();
    expect((document.getElementById("localizationReplacePreviews") as HTMLButtonElement).disabled).toBe(true);
  });

  it("groups current styles under classic and keeps other naming styles empty", () => {
    LocalizationPanel.open();
    const category = document.getElementById("localizationNameStyleCategory") as HTMLSelectElement;
    let style = document.getElementById("localizationNameStyle") as HTMLSelectElement;

    expect(category.options).toHaveLength(2);
    expect(category.value).toBe("classic");
    expect(style.options).toHaveLength(8);

    category.value = "other";
    category.dispatchEvent(new Event("change", { bubbles: true }));
    const refreshedCategory = document.getElementById("localizationNameStyleCategory") as HTMLSelectElement;
    style = document.getElementById("localizationNameStyle") as HTMLSelectElement;

    expect(refreshedCategory.value).toBe("other");
    expect(style.disabled).toBe(true);
    expect(style.options).toHaveLength(1);
    expect(style.options[0].value).toBe("");
    expect(options.map.localization.nameStyle).toBe("western-medieval");
  });

  it("generates missing names through the review store and offers batch undo", () => {
    LocalizationPanel.open();
    (document.getElementById("localizationGenerateMissing") as HTMLButtonElement).click();

    expect(pack.states[1].localizedNames?.zhPreview?.status).toBe("preview");
    expect(pack.states[1].localizedNames?.zh).toBeUndefined();
    expect((document.getElementById("localizationUndo") as HTMLButtonElement).disabled).toBe(false);

    (document.getElementById("localizationUndo") as HTMLButtonElement).click();
    expect(pack.states[1].localizedNames).toBeUndefined();
  });

  it("keeps statistics beside a selectable name list and review area", () => {
    LocalizationPanel.open();
    const panel = document.getElementById("localizationPanel")!;
    const summary = panel.querySelector(".localization-summary");
    const main = panel.querySelector(".localization-main");
    const row = panel.querySelector<HTMLElement>(".localization-row");

    expect(summary).not.toBeNull();
    expect(summary?.querySelector(".localization-stats")).not.toBeNull();
    expect(summary?.querySelector(".localization-actions")).not.toBeNull();
    expect(summary?.querySelector("#localizationGenerateMissing")).not.toBeNull();
    expect(summary?.querySelector("#localizationGazetteer")).not.toBeNull();
    expect(main?.querySelector(".localization-table-shell")).not.toBeNull();
    expect(main?.querySelector(".localization-review")).not.toBeNull();
    expect(row).not.toBeNull();
    expect(main?.querySelectorAll(".localization-review-actions button")).toHaveLength(4);

    row!.click();
    expect(main?.querySelector(".localization-review")?.getAttribute("data-key")).toBe(row!.dataset.key);
    expect(row!.getAttribute("aria-selected")).toBe("true");
  });

  it("renders the classic flat table with the current naming controls and safe row actions", () => {
    document.documentElement.dataset.uiVariant = "classic";
    LocalizationPanel.open();
    const panel = document.getElementById("localizationPanel")!;
    const row = panel.querySelector<HTMLElement>(".localization-row");

    expect(panel.classList.contains("layout-classic")).toBe(true);
    expect(panel.querySelector(".localization-summary")).toBeNull();
    expect(panel.querySelector(".localization-review")).toBeNull();
    expect(panel.querySelector(".localization-stats")).not.toBeNull();
    expect(panel.querySelector(".localization-actions")).not.toBeNull();
    expect(panel.querySelectorAll(".localization-row .localization-actions button")).toHaveLength(4);
    expect(document.getElementById("localizationNameStyleCategory")).not.toBeNull();
    expect(document.getElementById("localizationReplacePreviews")).not.toBeNull();
    expect((document.getElementById("localizationReplacePreviews") as HTMLButtonElement).disabled).toBe(true);
    expect(row).not.toBeNull();
  });

  it("switches an open panel between classic and refined shells", () => {
    LocalizationPanel.open();
    expect(document.getElementById("localizationPanel")?.classList.contains("layout-refined")).toBe(true);

    document.documentElement.dataset.uiVariant = "classic";
    window.dispatchEvent(new CustomEvent("ui:variant-changed", { detail: "classic" }));
    expect(document.getElementById("localizationPanel")?.classList.contains("layout-classic")).toBe(true);

    document.documentElement.dataset.uiVariant = "refined";
    window.dispatchEvent(new CustomEvent("ui:variant-changed", { detail: "refined" }));
    expect(document.getElementById("localizationPanel")?.classList.contains("layout-refined")).toBe(true);
  });

  it("redraws an active 3D view after a font change", () => {
    mocks.is3dView.mockReturnValue(true);
    LocalizationPanel.open();
    const font = document.getElementById("localizationMapFont") as HTMLSelectElement;
    font.value = "xing-shu";
    font.dispatchEvent(new Event("change", { bubbles: true }));

    expect(options.map.localization.mapFont).toBe("xing-shu");
    expect(mocks.drawLabels).toHaveBeenCalled();
    expect(mocks.redraw3d).toHaveBeenCalled();
  });

  it("skips an over-hard preview in a batch until force long names is selected", () => {
    pack.states[1].localizedNames = {
      zhPreview: createLocalizedName({
        text: "这是一个超过八个汉字的国家名称",
        sourceName: "Ardenia",
        sourceFullName: "Kingdom of Ardenia",
        source: "transliteration",
        status: "preview"
      })
    };
    LocalizationPanel.open();
    expect((document.getElementById("localizationForceLongNames") as HTMLInputElement).checked).toBe(false);

    (document.getElementById("localizationApplyPreviews") as HTMLButtonElement).click();
    expect(pack.states[1].localizedNames?.zh).toBeUndefined();
    expect(document.getElementById("localizationPanelStatus")?.textContent).toContain("hard limit");

    const force = document.getElementById("localizationForceLongNames") as HTMLInputElement;
    force.checked = true;
    force.dispatchEvent(new Event("change", { bubbles: true }));
    (document.getElementById("localizationApplyPreviews") as HTMLButtonElement).click();
    expect(pack.states[1].localizedNames?.zh?.text).toBe("这是一个超过八个汉字的国家名称");
  });

  it("keeps a corrupt extension from breaking the table", () => {
    (pack.states[1] as unknown as { localizedNames: unknown }).localizedNames = "broken";
    expect(() => LocalizationPanel.open()).not.toThrow();
    expect(document.getElementById("localizationPanel")?.textContent).toContain("Ardenia");
  });

  it("opens the novel gazetteer from its enabled panel entry", () => {
    LocalizationPanel.open();
    const entry = document.getElementById("localizationGazetteer") as HTMLButtonElement;

    expect(entry.disabled).toBe(false);
    entry.click();
    expect(mocks.openGazetteer).toHaveBeenCalledOnce();
  });
});
