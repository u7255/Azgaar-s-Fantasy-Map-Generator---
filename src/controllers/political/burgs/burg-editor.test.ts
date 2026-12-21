// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";

vi.mock("@/renderers/layers", async () => ({
  Layers: { ...(await import("@/renderers/layers.testing")).layerLookup, show: vi.fn() }
}));
vi.mock("@/ui/map/viewbox-events", () => ({ applyDefaultViewboxEvents: vi.fn() }));
vi.mock("@/controllers", () => ({ Controllers: { NameEditor: { openPlace: vi.fn() } } }));
vi.mock("@/renderers/draw-emblems", () => ({ removeEmblem: vi.fn() }));
vi.mock("@/renderers/emblems/renderer", () => ({ EmblemRenderer: { trigger: vi.fn() } }));
vi.mock("@/ui/dialog/dialog-helpers", async importActual => {
  const { noteButton, nameEditButton } = await importActual<typeof import("@/ui/dialog/dialog-helpers")>();
  return { noteButton, nameEditButton };
});

import { Controllers } from "@/controllers";
import { Production } from "@/model/economy/production-generator";
import { Climate } from "@/model/physical/climate/climate";
import { Koppen } from "@/model/physical/climate/koppen";
import { Burgs } from "@/model/political/burgs-generator";
import { Dialog } from "@/ui/dialog/dialog";
import { BurgEditor } from "./burg-editor";

const preview = "https://watabou.github.io/city-generator/?seed=1&size=55&preview=1";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

it("does not reparent a loaded preview when opening or closing the dialog", () => {
  document.body.innerHTML = '<div id="dialogs"></div><svg id="labels"></svg><svg id="burgIcons"></svg>';
  options.app.mode = null;
  vi.stubGlobal("grid", { cells: { temp: [20] } });
  vi.stubGlobal("pack", {
    burgs: [null, { i: 1, cell: 0, state: 0, name: "Polmabas", group: "city", population: 10 }],
    cells: { province: [0], g: [0], h: [30] },
    states: [{ i: 0, name: "Neutrals" }],
    cultures: []
  });
  Object.assign(Burgs, { getPreview: () => ({ link: preview, preview }) });
  Object.assign(Production, { getBurgProduction: () => ({}) });
  vi.spyOn(Koppen, "getClass").mockReturnValue("Csa");
  vi.spyOn(Climate, "getDay").mockReturnValue({ temp: Float32Array.of(20), prec: Float32Array.of(50) });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

  const reparentedPreviews: string[] = [];
  const append = HTMLElement.prototype.append;
  vi.spyOn(HTMLElement.prototype, "append").mockImplementation(function (this: HTMLElement, ...nodes) {
    for (const node of nodes) {
      if (node instanceof HTMLElement && node.id === "burgEditor")
        reparentedPreviews.push(...Array.from(node.querySelectorAll("iframe"), frame => frame.src));
    }
    return append.apply(this, nodes);
  });

  BurgEditor.open(1);

  expect(reparentedPreviews).toEqual([]);
  expect(Dialog.isOpen("burgEditor")).toBe(true);
  expect(document.querySelector("#burgName")!.textContent).toBe("Polmabas");
  const frames = document.querySelectorAll<HTMLIFrameElement>(".dialog-window #burgPreviewObject iframe");
  expect(frames).toHaveLength(1);
  expect(frames[0].src).toBe(preview);

  Dialog.close("burgEditor");

  expect(reparentedPreviews).toEqual([]);
  expect(document.getElementById("burgEditor")).toBeNull();
});

it("opens the unified NameEditor to edit the Chinese display name", () => {
  document.body.innerHTML = '<div id="dialogs"></div><svg id="labels"></svg><svg id="burgIcons"></svg>';
  options.app.mode = null;
  vi.stubGlobal("grid", { cells: { temp: [20] } });
  vi.stubGlobal("pack", {
    burgs: [null, { i: 1, cell: 0, state: 0, name: "Polmabas", group: "city", population: 10 }],
    cells: { province: [0], g: [0], h: [30] },
    states: [{ i: 0, name: "Neutrals" }],
    cultures: []
  });
  Object.assign(Burgs, { getPreview: () => ({ link: preview, preview }) });
  Object.assign(Production, { getBurgProduction: () => ({}) });
  vi.spyOn(Koppen, "getClass").mockReturnValue("Csa");
  vi.spyOn(Climate, "getDay").mockReturnValue({ temp: Float32Array.of(20), prec: Float32Array.of(50) });
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

  BurgEditor.open(1);
  expect(document.querySelector("#burgChineseName")).toBeNull();
  document.querySelector<HTMLElement>("#burgNameEdit")!.click();

  expect(Controllers.NameEditor.openPlace).toHaveBeenCalledWith(
    "burg",
    1,
    expect.objectContaining({ owner: "burgEditor" })
  );
});
