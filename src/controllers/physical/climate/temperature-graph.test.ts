// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createLocalizedName } from "@/model/localization/localized-names";
import { Options } from "@/model/options/options-model";
import { Climate } from "@/model/physical/climate/climate";
import { Koppen } from "@/model/physical/climate/koppen";
import { Dialog } from "@/ui/dialog/dialog";
import { LOCALIZATION_CHANGED_EVENT } from "@/ui/entity-name";
import { TemperatureGraph } from "./temperature-graph";

beforeEach(() => {
  document.body.innerHTML = '<svg id="map"><g id="viewbox"></g></svg><div id="dialogs"></div>';
  options = Options.getDefaultOptions();
  options.map.localization = { displayMode: "zh", mapFont: "song-ke", nameStyle: "western-medieval" };
  globalThis.grid = { cells: { temp: [10], prec: [50] } } as unknown as typeof grid;
  globalThis.pack = {
    burgs: [
      null,
      {
        i: 1,
        cell: 0,
        name: "Ravenhold",
        localizedNames: { zh: createLocalizedName({ text: "鸦堡", sourceName: "Ravenhold" }) }
      }
    ],
    cells: { g: [0] }
  } as unknown as typeof pack;
  vi.spyOn(Climate, "getMonths").mockReturnValue({
    temperature: Array(12).fill(10),
    precipitation: Array(12).fill(50)
  } as unknown as ReturnType<typeof Climate.getMonths>);
  vi.spyOn(Climate, "getDailyRanges").mockReturnValue(Array(12).fill(2));
  vi.spyOn(Koppen, "getClass").mockReturnValue("Cfa");
});

afterEach(() => {
  Dialog.destroy("temperatureGraph");
  vi.restoreAllMocks();
  Options.persist();
});

describe("TemperatureGraph localization", () => {
  it("shows the active Chinese burg name and refreshes when the display mode changes", () => {
    TemperatureGraph.open(1);
    const title = () => document.querySelector("#temperatureGraph")?.closest(".dialog-window")?.querySelector(".dialog-title");
    expect(title()?.textContent).toContain("鸦堡");

    options.map.localization.displayMode = "source";
    window.dispatchEvent(new Event(LOCALIZATION_CHANGED_EVENT));

    expect(document.querySelector("#temperatureGraph")?.closest(".dialog-window")?.querySelector(".dialog-title")?.textContent).toContain(
      "Ravenhold"
    );
  });
});
