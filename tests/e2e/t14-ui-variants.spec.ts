import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { waitForMap } from "./wait-for-map";

type Variant = "classic" | "refined";

const EVIDENCE = ".cache/t14-ui-variants";

async function storeVariant(page: Page, variant: Variant): Promise<void> {
  await page.addInitScript(value => {
    const stored = JSON.parse(localStorage.getItem("fmg-options") || "{}");
    stored.app ??= {};
    stored.app.ui ??= {};
    stored.app.ui.variant = value;
    localStorage.setItem("fmg-options", JSON.stringify(stored));
  }, variant);
}

async function openMenu(page: Page, tab: "options" | "layers" | "about"): Promise<void> {
  await page.click("#optionsTrigger");
  await page.click(tab === "options" ? "#optionsTab" : tab === "layers" ? "#layersTab" : "#aboutTab");
}

test("classic is applied before boot and keeps the compact menu, About, and flat localization table", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await storeVariant(page, "classic");
  await page.goto("/?seed=t14-classic&width=1280&height=720");
  await waitForMap(page);

  expect(await page.locator("html").getAttribute("data-ui-variant")).toBe("classic");
  await openMenu(page, "layers");
  const menu = await page.evaluate(() => ({
    root: document.documentElement.dataset.uiVariant,
    layerColumns: getComputedStyle(document.getElementById("mapLayers")!).gridTemplateColumns.split(" ").length,
    tabHeight: Number.parseFloat(getComputedStyle(document.querySelector("#options .tab")!).height),
    aboutHasEdition: Boolean(document.querySelector("#aboutContent .editionCard"))
  }));
  expect(menu).toMatchObject({ root: "classic", layerColumns: 3, aboutHasEdition: false });
  expect(menu.tabHeight).toBeLessThan(25);

  await page.click("#styleTab");
  await page.locator("#styleForm .row").first().waitFor({ state: "attached" });
  expect(
    await page.evaluate(() => Number.parseFloat(getComputedStyle(document.getElementById("styleForm")!).fontSize))
  ).toBeLessThan(12);
  mkdirSync(EVIDENCE, { recursive: true });
  await page.screenshot({ path: `${EVIDENCE}/classic-style-1280x720.png` });
  await page.click("#optionsTab");
  expect(
    await page.evaluate(() => Number.parseFloat(getComputedStyle(document.getElementById("optionsContent")!).fontSize))
  ).toBeLessThan(11.5);

  await page.click("#aboutTab");
  expect(await page.locator("#aboutContent > :first-child").getAttribute("class")).toBe("aboutActions");
  await page.screenshot({ path: `${EVIDENCE}/classic-about-1280x720.png` });

  await page.click("#localizationTab");
  await expect(page.locator("#localizationPanel")).toHaveClass(/layout-classic/);
  await expect(page.locator("#localizationPanel .localization-summary")).toHaveCount(0);
  await expect(page.locator("#localizationPanel .localization-review")).toHaveCount(0);
  await expect(page.locator("#localizationPanel .localization-row .localization-actions button").first()).toBeVisible();

  await page.screenshot({ path: `${EVIDENCE}/classic-deep-localization-1280x720.png` });
});

test("refined stays the default and keeps the sidebar, review area, and edition cards", async ({ page }) => {
  await page.setViewportSize({ width: 1161, height: 875 });
  await page.addInitScript(() => localStorage.setItem("fmg-options", JSON.stringify({ app: { language: "zh" } })));
  await page.goto("/?seed=t14-refined&width=1161&height=875");
  await waitForMap(page);

  expect(await page.locator("html").getAttribute("data-ui-variant")).toBe("refined");
  await openMenu(page, "layers");
  expect(
    await page.evaluate(() => getComputedStyle(document.getElementById("mapLayers")!).gridTemplateColumns.split(" ").length)
  ).toBe(4);
  await page.click("#optionsTab");
  await expect(page.locator("#interfaceVariant option:checked")).toHaveText("近视友好");
  await page.click("#layersTab");
  await page.click("#styleTab");
  await page.locator("#styleForm .row").first().waitFor({ state: "attached" });
  expect(
    await page.evaluate(() => Number.parseFloat(getComputedStyle(document.getElementById("styleForm")!).fontSize))
  ).toBeGreaterThanOrEqual(12);

  await page.click("#aboutTab");
  expect(await page.locator("#aboutContent .editionCard")).toHaveCount(1);
  mkdirSync(EVIDENCE, { recursive: true });
  await page.screenshot({ path: `${EVIDENCE}/refined-about-1161x875.png` });

  await page.click("#localizationTab");
  await expect(page.locator("#localizationPanel")).toHaveClass(/layout-refined/);
  await expect(page.locator("#localizationPanel .localization-summary")).toBeVisible();
  await expect(page.locator("#localizationPanel .localization-review")).toBeVisible();

  mkdirSync(EVIDENCE, { recursive: true });
  await page.screenshot({ path: `${EVIDENCE}/refined-deep-localization-1161x875.png` });
});

test("the selector applies immediately, survives reload, and leaves generated map data unchanged", async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 800 });
  await page.goto("/?seed=t14-switch&width=480&height=800");
  await waitForMap(page);
  const before = await page.evaluate(() => ({
    seed: options.map.seed,
    states: pack.states.map(state => state.name),
    cells: pack.cells.i.length
  }));

  await openMenu(page, "options");
  await page.selectOption("#interfaceVariant", "classic");
  await expect(page.locator("html")).toHaveAttribute("data-ui-variant", "classic");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("fmg-options")!).app.ui.variant)).toBe("classic");
  mkdirSync(EVIDENCE, { recursive: true });
  await page.screenshot({ path: `${EVIDENCE}/classic-interface-selector-480x800.png` });

  const after = await page.evaluate(() => ({
    seed: options.map.seed,
    states: pack.states.map(state => state.name),
    cells: pack.cells.i.length
  }));
  expect(after).toEqual(before);

  await page.reload();
  await waitForMap(page);
  await expect(page.locator("#loading")).toHaveCSS("opacity", "0", { timeout: 5000 });
  expect(await page.locator("html").getAttribute("data-ui-variant")).toBe("classic");
  await openMenu(page, "layers");
  expect(
    await page.evaluate(() => getComputedStyle(document.getElementById("mapLayers")!).gridTemplateColumns.split(" ").length)
  ).toBe(3);
  await expect(page.locator("#options")).toHaveCSS("overflow-y", "visible");
  const menuBox = await page.locator("#options").boundingBox();
  expect(menuBox!.x).toBeGreaterThanOrEqual(0);
  expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(480);

  mkdirSync(EVIDENCE, { recursive: true });
  await page.screenshot({ path: `${EVIDENCE}/classic-menu-480x800.png` });
});

test("the panel edge never turns the whole About text into a tooltip", async ({ page }) => {
  await page.goto("/?seed=t14-tooltip-empty&width=1280&height=720");
  await waitForMap(page);

  await page.click("#optionsTrigger");
  await page.click("#aboutTab");
  await page.locator("#aboutTab").hover();
  await expect(page.locator("#tooltip")).not.toBeEmpty();

  const panelEdge = await page.evaluate(() => {
    const panel = document.getElementById("options")!.getBoundingClientRect();
    const content = document.getElementById("aboutContent")!.getBoundingClientRect();
    const x = Math.round(panel.right - 1);
    const y = Math.round(content.top + 1);
    return { x, y, targetId: document.elementFromPoint(x, y)?.id };
  });
  expect(panelEdge.targetId).toBe("options");
  await page.waitForTimeout(75);
  await page.locator("#options").dispatchEvent("mousemove", {
    clientX: panelEdge.x,
    clientY: panelEdge.y
  });
  await expect(page.locator("#tooltip")).toHaveText("", { timeout: 2000 });
  const emptyTooltip = await page.locator("#tooltip").evaluate(element => {
    const style = getComputedStyle(element);
    return {
      text: element.textContent,
      opacity: style.opacity,
      backgroundImage: style.backgroundImage,
      height: element.getBoundingClientRect().height
    };
  });
  expect(emptyTooltip).toMatchObject({
    text: "",
    opacity: "0",
    backgroundImage: "none",
    height: 0
  });
});

test("both variants fit the desktop and narrow acceptance viewports", async ({ page }) => {
  await page.goto("/?seed=t14-viewport-matrix&width=1280&height=720");
  await waitForMap(page);
  await page.click("#optionsTrigger");
  mkdirSync(EVIDENCE, { recursive: true });

  for (const variant of ["classic", "refined"] as const) {
    await page.click("#optionsTab");
    await page.selectOption("#interfaceVariant", variant);
    await page.click("#layersTab");

    for (const [width, height] of [
      [480, 800],
      [1161, 875],
      [1280, 720]
    ]) {
      await page.setViewportSize({ width, height });
      const menu = await page.evaluate(() => {
        const box = document.getElementById("options")!.getBoundingClientRect();
        return {
          root: document.documentElement.dataset.uiVariant,
          left: box.left,
          right: box.right,
          viewportWidth: innerWidth,
          documentWidth: document.documentElement.scrollWidth
        };
      });
      expect(menu.root).toBe(variant);
      expect(menu.left).toBeGreaterThanOrEqual(0);
      expect(menu.right).toBeLessThanOrEqual(menu.viewportWidth + 1);
      expect(menu.documentWidth).toBeLessThanOrEqual(menu.viewportWidth + 1);
      await page.screenshot({ path: `${EVIDENCE}/${variant}-menu-${width}x${height}.png` });
    }
  }
});
