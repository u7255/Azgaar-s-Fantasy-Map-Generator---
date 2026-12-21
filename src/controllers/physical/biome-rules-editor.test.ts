// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getDefaultBiomes } from "@/data/biomes";
import { createLocalizedName } from "@/model/localization/localized-names";
import { Options } from "@/model/options/options-model";
import { Dialog } from "@/ui/dialog/dialog";
import { LOCALIZATION_CHANGED_EVENT } from "@/ui/entity-name";
import { BiomeRules } from "./biome-rules-editor";

beforeEach(() => {
  document.body.innerHTML = '<svg id="map"><g id="viewbox"></g></svg><div id="dialogs"></div>';
  options = Options.getDefaultOptions();
  options.map.biomes = getDefaultBiomes();
  options.map.localization = { displayMode: "zh", mapFont: "song-ke", nameStyle: "western-medieval" };
  globalThis.pack = { cells: {} } as unknown as typeof pack;
  for (const index of [1, 4]) {
    const biome = options.map.biomes[index];
    biome.localizedNames = {
      zh: createLocalizedName({ text: index === 1 ? "热带沙漠" : "草原", sourceName: biome.name })
    };
  }
});

afterEach(() => {
  Dialog.destroy("biomeRulesEditor");
  Options.persist();
});

describe("BiomeRules localization", () => {
  it("uses the active Chinese biome names in rows, the fallback sentence, and refreshes on mode changes", () => {
    BiomeRules.open(() => {});

    const row = document.querySelector<HTMLElement>('#biomeRulesEditorBody .states[data-id="4"] [data-col="biome"]');
    const fallback = document.getElementById("biomeRulesEditorFallback");
    expect(row?.textContent).toContain("草原");
    expect(fallback?.textContent).toContain("热带沙漠");

    options.map.localization.displayMode = "source";
    window.dispatchEvent(new Event(LOCALIZATION_CHANGED_EVENT));

    const sourceRow = document.querySelector<HTMLElement>(
      '#biomeRulesEditorBody .states[data-id="4"] [data-col="biome"]'
    );
    expect(sourceRow?.textContent).toContain("Grassland");
    expect(document.getElementById("biomeRulesEditorFallback")?.textContent).toContain("Hot desert");
  });
});
