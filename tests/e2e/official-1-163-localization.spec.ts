import { expect, test } from "@playwright/test";
import { waitForMap } from "./wait-for-map";

declare const FMG: any;

test("official 1.163 editors and map tooltip use Chinese names and labels", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("fmg-options", JSON.stringify({ app: { language: "zh" } })));
  await page.goto("/?seed=official-1163-localization&width=1280&height=720");
  await waitForMap(page);

  const target = await page.evaluate(() => {
    FMG.options.map.localization.displayMode = "zh";
    const state = FMG.pack.states.find((item: any) => item.i > 0 && !item.removed);
    state.localizedNames = {
      zh: {
        text: "瓦洛里亚",
        sourceName: state.name,
        sourceFullName: state.fullName,
        source: "manual",
        status: "confirmed"
      }
    };
    const burg = FMG.pack.burgs.find((item: any) => item.i > 0 && !item.removed && item.cell >= 0);
    burg.localizedNames = {
      zh: {
        text: "鸦堡",
        sourceName: burg.name,
        source: "manual",
        status: "confirmed"
      }
    };
    FMG.options.map.biomes[1].localizedNames = {
      zh: {
        text: "热带沙漠",
        sourceName: FMG.options.map.biomes[1].name,
        source: "manual",
        status: "confirmed"
      }
    };
    FMG.Layers.show("states", "burgIcons");
    return { stateId: state.i, burgId: burg.i };
  });

  await page.evaluate(() => FMG.Controllers.ClimateEditor.open());
  await expect(page.locator("#climateEditor")).toBeVisible();
  await expect(page.locator("#climateEditor").locator("xpath=ancestor::*[contains(@class,'dialog-window')]")).toContainText(
    "气候编辑器"
  );

  await page.evaluate(() => FMG.Dialog.closeAll());
  await page.evaluate(() => FMG.Controllers.WorldEditor.open());
  await expect(page.locator("#worldEditor")).toBeVisible();
  await expect(page.locator("#worldEditor").locator("xpath=ancestor::*[contains(@class,'dialog-window')]")).toContainText(
    "世界编辑器"
  );

  await page.evaluate(() => FMG.Dialog.closeAll());
  await page.evaluate(() => FMG.Controllers.BiomesEditor.open());
  await expect(page.locator("#biomesEditor")).toBeVisible();
  await page.click("#biomesRulesOpen");
  await expect(page.locator("#biomeRulesEditorBody")).toContainText("热带沙漠");

  await page.evaluate(() => FMG.Dialog.closeAll());
  await page.evaluate(() => FMG.Controllers.StatesOverview.open());
  await expect(page.locator("#statesOverview")).toBeVisible();
  await expect(
    page.locator(`#statesBodySection .states[data-id="${target.stateId}"] [data-col="name"]`)
  ).toHaveValue("瓦洛里亚");

  await page.evaluate(id => FMG.Controllers.StateEditor.open(id), target.stateId);
  await expect(page.locator("#stateEditor")).toBeVisible();
  await expect(page.locator("#stateEditorFullTitle")).toContainText("瓦洛里亚");

  await page.evaluate(() => FMG.Dialog.closeAll());
  const burg = page.locator(`[data-layer="burgIcons"] [data-id="${target.burgId}"]`).last();
  await expect(burg).toBeVisible();
  await burg.hover({ force: true });
  await expect(page.locator("#statusLine")).toContainText("鸦堡");
});
