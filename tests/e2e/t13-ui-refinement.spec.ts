import { expect, test } from "@playwright/test";
import { waitForMap } from "./wait-for-map";

test("keeps the Chinese edition first and raises only the menu content typography", async ({ page }) => {
  await page.goto("/?seed=t13-ui-refinement&width=1280&height=720");
  await waitForMap(page);
  await page.click("#optionsTrigger");
  await page.click("#styleTab");
  await page.locator("#styleForm .row").first().waitFor({ state: "attached" });

  const typography = await page.evaluate(() => {
    const font = (selector: string) =>
      Number.parseFloat(getComputedStyle(document.querySelector(selector)!).fontSize);
    return {
      tab: font("#layersTab"),
      layer: font("#mapLayers > button"),
      tools: font("#toolsContent button"),
      style: font("#styleForm"),
      options: font("#optionsContent"),
      optionsLabel: font("#optionsContent table td:nth-child(2)"),
      about: font("#aboutContent")
    };
  });

  expect(typography.tab).toBeLessThan(10);
  expect(typography.layer).toBeGreaterThanOrEqual(14.5);
  expect(typography.tools).toBeGreaterThanOrEqual(14.5);
  expect(typography.style).toBeGreaterThanOrEqual(12);
  expect(typography.options).toBeGreaterThanOrEqual(11.5);
  expect(typography.optionsLabel).toBeGreaterThanOrEqual(13);
  expect(typography.about).toBeGreaterThanOrEqual(12);

  await page.click("#toolsTab");
  const toolsMenu = await page.evaluate(() => {
    const menu = document.getElementById("options")!;
    const box = menu.getBoundingClientRect();
    return {
      bottom: box.bottom,
      viewportHeight: innerHeight,
      overflowY: getComputedStyle(menu).overflowY,
      scrollbarWidth: getComputedStyle(menu).scrollbarWidth
    };
  });
  expect(toolsMenu.bottom).toBeLessThanOrEqual(toolsMenu.viewportHeight - 9);
  expect(toolsMenu.overflowY).toBe("auto");
  expect(toolsMenu.scrollbarWidth).toBe("none");

  await page.click("#aboutTab");
  const aboutOrder = await page.evaluate(() =>
    [...document.querySelector("#aboutContent")!.children]
      .slice(0, 3)
      .map(element => element.className || element.tagName.toLowerCase())
  );
  expect(aboutOrder).toEqual(["editionCard", "maintainerNotice", "aboutActions"]);
});
