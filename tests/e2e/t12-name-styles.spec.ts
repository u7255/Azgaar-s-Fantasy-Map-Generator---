import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { waitForMap } from "./wait-for-map";

interface FMGTestApi {
  pack: { burgs: any[]; states: any[]; cultures: any[] };
  options: { map: { localization: { nameStyle: string } } };
  Services: { Save: { prepareMapData(): string } };
  Controllers: { BurgEditor: { open(id: number): unknown } };
  Dialog: { closeAll(): void };
}

declare const FMG: FMGTestApi;

async function saveCurrentMap(page: Page): Promise<string> {
  return page.evaluate(() => {
    const map = FMG.Services.Save.prepareMapData();
    if (!map) throw new Error("Save produced an empty map");
    return map;
  });
}

test.describe("T12-C naming styles and budgets", () => {
  test("keeps existing previews on style change and replaces them only through the explicit action", async ({ page }) => {
    await page.goto("/?seed=t12c-live-style-preview&width=1280&height=720");
    await waitForMap(page);

    const burgId = await page.evaluate(() => {
      const burg = FMG.pack.burgs.find(item => item.i > 0)!;
      burg.name = "Frostmere";
      return burg.i;
    });

    await page.click("#optionsTrigger");
    await page.click("#localizationTab");
    await page.locator("#localizationGenerateMissing").click();
    await page.waitForFunction(
      id => FMG.pack.burgs[id].localizedNames?.zhPreview?.styleId === "western-medieval",
      burgId
    );
    expect(await page.evaluate(id => FMG.pack.burgs[id].localizedNames?.zhPreview?.text, burgId)).toMatch(
      /^霜湖[堡镇村港寨]$/u
    );
    const replace = page.locator("#localizationReplacePreviews");
    await expect(replace).toBeEnabled();

    await page.locator("#localizationNameStyle").selectOption("western-modern");
    expect(await page.evaluate(id => FMG.pack.burgs[id].localizedNames?.zhPreview?.styleId, burgId)).toBe(
      "western-medieval"
    );
    expect(await page.evaluate(id => FMG.pack.burgs[id].localizedNames?.zhPreview?.text, burgId)).toMatch(
      /^霜湖[堡镇村港寨]$/u
    );

    await replace.click();
    await page.waitForFunction(id => FMG.pack.burgs[id].localizedNames?.zhPreview?.styleId === "western-modern", burgId);
    expect(await page.evaluate(id => FMG.pack.burgs[id].localizedNames?.zhPreview?.text, burgId)).toBe("霜湖市");
  });

  test("groups the current styles under classic and reserves the other category", async ({ page }) => {
    await page.goto("/?seed=t13-refinement&width=1161&height=875");
    await waitForMap(page);

    await page.click("#optionsTrigger");
    await page.click("#localizationTab");
    const category = page.locator("#localizationNameStyleCategory");
    const style = page.locator("#localizationNameStyle");

    await expect(category).toHaveValue("classic");
    await expect(category.locator("option")).toHaveCount(2);
    await expect(style.locator("option")).toHaveCount(8);

    const selectedBefore = await page.evaluate(() => FMG.options.map.localization.nameStyle);
    await category.selectOption("other");
    await expect(page.locator("#localizationNameStyleCategory")).toHaveValue("other");
    await expect(page.locator("#localizationNameStyle")).toBeDisabled();
    expect(await page.evaluate(() => FMG.options.map.localization.nameStyle)).toBe(selectedBefore);
  });

  test("shows native Chinese culture names in the burg editor", async ({ page }) => {
    await page.goto("/?seed=t12c-culture-style&width=1280&height=720");
    await waitForMap(page);

    await page.click("#optionsTrigger");
    await page.click("#localizationTab");
    await page.locator("#localizationNameStyle").selectOption("chinese-classical");
    await page.locator("#localizationGenerateMissing").click();
    await page.waitForFunction(() =>
      FMG.pack.cultures.some(culture => culture.i > 0 && culture.localizedNames?.zhPreview?.styleId === "chinese-classical")
    );

    const burg = await page.evaluate(() => {
      const target = FMG.pack.burgs.find(item => item.i > 0)!;
      return {
        id: target.i,
        culture: FMG.pack.cultures[target.culture!].localizedNames?.zhPreview?.text
      };
    });

    await page.evaluate(() => FMG.Dialog.closeAll());
    await page.evaluate(id => FMG.Controllers.BurgEditor.open(id), burg.id);
    const cultureSelect = page.locator("#burgCulture");
    await expect(cultureSelect).toBeVisible();
    await expect(cultureSelect.locator("option:checked")).toHaveText(burg.culture!);
    expect(burg.culture).toMatch(/[人民族部]$/u);
  });

  test("keeps modern state stems unique and applies port suffixes from burg context", async ({ page }) => {
    await page.goto("/?seed=t13-refinement&width=1161&height=875");
    await waitForMap(page);

    await page.click("#optionsTrigger");
    await page.click("#localizationTab");
    await page.locator("#localizationNameStyle").selectOption("chinese-modern");
    await page.locator("#localizationGenerateMissing").click();
    await page.waitForFunction(() =>
      FMG.pack.cultures.some(culture => culture.i > 0 && culture.localizedNames?.zhPreview?.styleId === "chinese-modern")
    );

    const audit = await page.evaluate(() => {
      const preview = (entity: any) => entity.localizedNames?.zhPreview?.text ?? "";
      const states = FMG.pack.states.filter(state => state.i > 0).map(state => preview(state));
      const portBurgs = FMG.pack.burgs
        .filter(burg => burg.i > 0 && burg.port && burg.localizedNames?.zhPreview?.styleId === "chinese-modern")
        .map(burg => preview(burg));
      const cultures = FMG.pack.cultures
        .filter(culture => culture.i > 0 && culture.localizedNames?.zhPreview?.styleId === "chinese-modern")
        .map(culture => preview(culture));
      const duplicateStateStems = states.filter((name, index) => states.findIndex(item => item.slice(0, 2) === name.slice(0, 2)) !== index);
      const cultureStems = cultures.map(name => name.replace(/[人民族部]$/u, ""));
      return {
        states,
        duplicateStateStems,
        duplicateCultureStems: cultureStems.filter(
          (stem, index) => cultureStems.findIndex(item => item === stem) !== index
        ),
        portBurgs,
        invalidPortNames: portBurgs.filter(name => !/(?:港区|港|埠|津)$/u.test(name))
      };
    });

    expect(audit.states.length).toBeGreaterThan(10);
    expect(audit.duplicateStateStems).toEqual([]);
    expect(audit.duplicateCultureStems).toEqual([]);
    expect(audit.portBurgs.length).toBeGreaterThan(0);
    expect(audit.invalidPortNames).toEqual([]);
  });

  test("keeps mixed-style culture names out of river and settlement suffix families", async ({ page }) => {
    await page.goto("/?seed=t13-refinement&width=1161&height=875");
    await waitForMap(page);

    await page.click("#optionsTrigger");
    await page.click("#localizationTab");
    await page.locator("#localizationNameStyle").selectOption("mixed-chinese-slavic");
    await page.locator("#localizationGenerateMissing").click();
    await page.waitForFunction(() =>
      FMG.pack.cultures.some(
        culture => culture.i > 0 && culture.localizedNames?.zhPreview?.styleId === "mixed-chinese-slavic"
      )
    );

    const cultures = await page.evaluate(() =>
      FMG.pack.cultures
        .filter(culture => culture.i > 0 && culture.localizedNames?.zhPreview?.styleId === "mixed-chinese-slavic")
        .map(culture => culture.localizedNames?.zhPreview?.text ?? "")
    );
    expect(cultures.length).toBeGreaterThan(0);
    expect(cultures.filter(name => /[河江川溪城镇港埠驿关]$/u.test(name))).toEqual([]);
  });

  test("disables accepting an unresolved same-type conflict", async ({ page }) => {
    await page.goto("/?seed=t12c-name-conflicts&width=1280&height=720");
    await waitForMap(page);

    const firstStateId = await page.evaluate(() => {
      const states = FMG.pack.states.filter(state => state.i > 0).slice(0, 2);
      for (const state of states) {
        state.localizedNames = {
          zhPreview: {
            text: "共同国名",
            source: "transliteration",
            status: "preview",
            sourceName: state.name,
            sourceFullName: state.fullName
          }
        };
      }
      return states[0].i;
    });

    await page.click("#optionsTrigger");
    await page.click("#localizationTab");
    await page.locator("#localizationFilter").selectOption("conflict");
    const review = page.locator(`#localizationPanel .localization-review[data-key="state:${firstStateId}"]`);
    await expect(review).toBeVisible();
    await expect(review.locator('[data-action="accept"]')).toBeDisabled();
  });

  test("changes future previews without rewriting confirmed names", async ({ page }) => {
    await page.goto("/?seed=t12c-name-styles&width=1280&height=720");
    await waitForMap(page);

    const stateId = await page.evaluate(() => {
      const state = FMG.pack.states.find(item => item.i > 0)!;
      state.localizedNames = {
        zh: {
          text: "阿登尼亚",
          source: "manual",
          status: "confirmed",
          sourceName: state.name,
          sourceFullName: state.fullName
        }
      };
      return state.i;
    });

    await page.click("#optionsTrigger");
    await page.click("#localizationTab");
    const style = page.locator("#localizationNameStyle");
    await expect(style).toHaveValue("western-medieval");
    await expect(style.locator("option")).toHaveCount(8);

    await style.selectOption("western-industrial");
    expect(await page.evaluate(id => FMG.pack.states[id].localizedNames?.zh?.text, stateId)).toBe("阿登尼亚");
    expect(await page.evaluate(() => FMG.options.map.localization.nameStyle)).toBe("western-industrial");

    await page.locator("#localizationGenerateMissing").click();
    const preview = await page.evaluate(id => {
      const state = FMG.pack.states[id];
      const burg = FMG.pack.burgs.find(item => item.i > 0 && item.localizedNames?.zhPreview);
      return {
        confirmed: state.localizedNames?.zh?.text,
        statePreview: state.localizedNames?.zhPreview ?? null,
        burgStyle: burg?.localizedNames?.zhPreview?.styleId
      };
    }, stateId);

    expect(preview.confirmed).toBe("阿登尼亚");
    expect(preview.statePreview).toBeNull();
    expect(preview.burgStyle).toBe("western-industrial");

    const mapText = await saveCurrentMap(page);
    await page.locator("#mapToLoad").setInputFiles({
      name: "T12C-name-style.map",
      mimeType: "application/octet-stream",
      buffer: Buffer.from(mapText, "utf8")
    });
    await page.waitForFunction(
      () =>
        FMG.options.map.localization.nameStyle === "western-industrial" &&
        FMG.pack.burgs.some(item => item.i > 0 && item.localizedNames?.zhPreview?.styleId === "western-industrial")
    );
  });

  test("warns on hard-limit previews, skips them by default, then allows an explicit force and clear", async ({
    page
  }) => {
    await page.goto("/?seed=t12c-name-budgets&width=1280&height=720");
    await waitForMap(page);

    const stateId = await page.evaluate(() => {
      const state = FMG.pack.states.find(item => item.i > 0)!;
      state.localizedNames = {
        zhPreview: {
          text: "这是一个超过八个汉字的国家名称",
          source: "transliteration",
          status: "preview",
          sourceName: state.name,
          sourceFullName: state.fullName
        }
      };
      return state.i;
    });

    await page.click("#optionsTrigger");
    await page.click("#localizationTab");
    await page.locator("#localizationFilter").selectOption("long");
    const row = page.locator(`#localizationPanel .localization-row[data-key="state:${stateId}"]`);
    await expect(row).toBeVisible();
    const review = page.locator(`#localizationPanel .localization-review[data-key="state:${stateId}"]`);
    await expect(review.locator(".localization-length.is-hard")).toBeVisible();
    await expect(review.locator(".localization-badge-long")).toBeVisible();

    await page.locator("#localizationApplyPreviews").click();
    await expect(page.locator("#localizationPanelStatus")).toContainText("hard limit");
    expect(await page.evaluate(id => FMG.pack.states[id].localizedNames?.zh, stateId)).toBeUndefined();

    await page.locator("#localizationForceLongNames").check();
    await page.locator("#localizationApplyPreviews").click();
    expect(await page.evaluate(id => FMG.pack.states[id].localizedNames?.zh?.text, stateId)).toBe(
      "这是一个超过八个汉字的国家名称"
    );

    await review.locator('[data-action="clear"]').click();
    expect(await page.evaluate(id => FMG.pack.states[id].localizedNames, stateId)).toBeUndefined();
  });
});
