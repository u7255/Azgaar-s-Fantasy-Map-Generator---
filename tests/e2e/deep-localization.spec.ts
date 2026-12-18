import { expect, test } from "@playwright/test";
import fs from "node:fs";
import { waitForMap } from "./wait-for-map";

declare const FMG: any;

test.describe("deep localization", () => {
  test("opens from the shell tab and keeps the three display modes available", async ({ page }) => {
    await page.goto("/?seed=deep-localization-entry&width=1280&height=720");
    await waitForMap(page);
    await page.click("#optionsTrigger");
    await page.click("#localizationTab");

    await expect(page.locator("#localizationPanel")).toBeVisible();
    await expect(page.locator(".dialog-window.localization-dialog")).toBeVisible();
    await expect(page.locator("#localizationPanel .localization-summary")).toBeVisible();
    await expect(page.locator("#localizationPanel .localization-main")).toBeVisible();
    await expect(page.locator("#localizationPanel .localization-table-shell")).toBeVisible();
    await expect(page.locator("#localizationPanel .localization-review")).toBeVisible();
    await expect(page.locator("#localizationDisplayMode")).toHaveValue("zh");
    await expect(page.locator("#localizationDisplayMode option")).toHaveCount(3);
    await expect(page.locator("#localizationMapFont option")).toHaveCount(4);
    await expect(page.locator("#localizationApplyPreviews")).toBeVisible();

    const rows = page.locator("#localizationPanel .localization-row");
    await rows.first().click();
    const firstKey = await rows.first().getAttribute("data-key");
    expect(firstKey).toBeTruthy();
    await expect(page.locator("#localizationPanel .localization-row.is-selected")).toHaveCount(1);
    await expect(page.locator("#localizationPanel .localization-review")).toHaveAttribute("data-key", firstKey!);

    const layout = await page.evaluate(() => {
      const summary = document.querySelector<HTMLElement>("#localizationPanel .localization-summary")!;
      const actions = document.querySelector<HTMLElement>("#localizationPanel .localization-actions")!;
      const summaryButton = actions.querySelector<HTMLButtonElement>("button")!;
      const review = document.querySelector<HTMLElement>("#localizationPanel .localization-review")!;
      const reviewActions = document.querySelector<HTMLElement>("#localizationPanel .localization-review-actions")!;
      const table = document.querySelector<HTMLElement>("#localizationPanel .localization-table-shell")!;
      const toolbar = document.querySelector<HTMLElement>("#localizationPanel .localization-toolbar")!;
      const buttons = [...reviewActions.querySelectorAll<HTMLButtonElement>("button")];
      const reviewBox = review.getBoundingClientRect();
      const actionBox = reviewActions.getBoundingClientRect();
      const tops = new Set(buttons.map(button => Math.round(button.getBoundingClientRect().top)));
      const lefts = new Set(buttons.map(button => Math.round(button.getBoundingClientRect().left)));
      const font = (selector: string) =>
        Number.parseFloat(getComputedStyle(document.querySelector(selector)!).fontSize);
      return {
        actionsInSummary: summary.contains(actions),
        summaryActionHeight: summaryButton.getBoundingClientRect().height,
        toolbarPaddingBottom: getComputedStyle(toolbar).paddingBottom,
        reviewButtonCount: buttons.length,
        actionGridWidth: actionBox.width,
        actionGridHeight: actionBox.height,
        reviewTopGap: actionBox.top - reviewBox.top,
        reviewBottomGap: reviewBox.bottom - actionBox.bottom,
        actionRows: tops.size,
        actionColumns: lefts.size,
        tableScrollbarWidth: getComputedStyle(table).scrollbarWidth,
        kindFontSize: font("#localizationPanel .localization-kind-name"),
        valueFontSize: font("#localizationPanel .localization-value"),
        sourceFontSize: font("#localizationPanel .localization-source"),
        actionFontSize: font("#localizationGenerateMissing"),
        reviewValueFontSize: font("#localizationPanel .localization-review-values strong"),
        reviewHeadFontSize: font("#localizationPanel .localization-review-head strong")
      };
    });

    expect(layout.actionsInSummary).toBe(true);
    expect(layout.summaryActionHeight).toBeGreaterThanOrEqual(24);
    expect(layout.summaryActionHeight).toBeLessThanOrEqual(26);
    expect(layout.toolbarPaddingBottom).toBe("3px");
    expect(layout.reviewButtonCount).toBe(4);
    expect(layout.actionGridWidth).toBeGreaterThan(50);
    expect(Math.abs(layout.actionGridWidth - layout.actionGridHeight)).toBeLessThan(5);
    expect(Math.abs(layout.reviewTopGap - layout.reviewBottomGap)).toBeLessThan(3);
    expect(layout.actionRows).toBe(2);
    expect(layout.actionColumns).toBe(2);
    expect(layout.tableScrollbarWidth).toBe("none");
    expect(layout.kindFontSize).toBeGreaterThanOrEqual(15);
    expect(layout.valueFontSize).toBeGreaterThanOrEqual(14);
    expect(layout.sourceFontSize).toBeGreaterThanOrEqual(13);
    expect(layout.actionFontSize).toBeGreaterThanOrEqual(12);
    expect(layout.reviewValueFontSize).toBeGreaterThanOrEqual(13);
    expect(layout.reviewHeadFontSize).toBeGreaterThanOrEqual(15);
  });

  test("is operable at 480px with batch previews, undo and no horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 480, height: 800 });
    await page.goto("/?seed=deep-localization-480&width=480&height=800");
    await waitForMap(page);
    await page.click("#optionsTrigger");
    await page.click("#localizationTab");

    await page.locator("#localizationDisplayMode").selectOption("bilingual");
    expect(await page.evaluate(() => (window as any).options.map.localization.displayMode)).toBe("bilingual");
    expect(
      await page.evaluate(() => getComputedStyle(document.querySelector("#localizationDisplayMode")!).fontFamily)
    ).toContain("Helvetica");

    await page.locator("#localizationGenerateMissing").click();
    await expect(page.locator("#localizationPanelStatus")).toContainText("previews");
    await expect(page.locator("#localizationUndo")).toBeEnabled();
    await page.locator("#localizationUndo").click();

    const metrics = await page.evaluate(() => {
      const panel = document.getElementById("localizationPanel")!;
      const dialog = panel.closest<HTMLElement>(".dialog-window")!;
      const dialogBox = dialog.getBoundingClientRect();
      return {
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        panelClientWidth: panel.clientWidth,
        panelScrollWidth: panel.scrollWidth,
        dialogLeft: dialogBox.left,
        dialogRight: dialogBox.right,
        summaryVisible: Boolean(panel.querySelector(".localization-summary")),
        reviewVisible: Boolean(panel.querySelector(".localization-review")),
        tableOverflow: getComputedStyle(panel.querySelector(".localization-table-shell")!).overflow,
        rowOverflow: Array.from(panel.querySelectorAll<HTMLElement>(".localization-row")).some(
          row => row.scrollWidth > row.clientWidth + 1
        )
      };
    });

    expect(metrics.documentWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.dialogLeft).toBeGreaterThanOrEqual(-1);
    expect(metrics.dialogRight).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    expect(metrics.panelScrollWidth).toBeLessThanOrEqual(metrics.panelClientWidth + 1);
    expect(metrics.rowOverflow).toBe(false);
    expect(metrics.summaryVisible).toBe(true);
    expect(metrics.reviewVisible).toBe(true);
    expect(metrics.tableOverflow).toBe("auto");
    fs.mkdirSync(".cache/t06", { recursive: true });
    fs.writeFileSync(".cache/t06/narrow-viewport.json", JSON.stringify(metrics, null, 2));
  });

  test("opens the novel gazetteer from the deep localization panel", async ({ page }) => {
    await page.goto("/?seed=deep-localization-gazetteer&width=1280&height=720");
    await waitForMap(page);
    await page.click("#optionsTrigger");
    await page.click("#localizationTab");

    const entry = page.locator("#localizationGazetteer");
    await expect(entry).toBeVisible();
    await expect(entry).toBeEnabled();
    await entry.click();
    await expect(page.locator("#novelGazetteerDialog")).toBeVisible();
    await expect(page.locator("#novelGazetteerIncludePreview")).not.toBeChecked();
  });

  test("keeps previews on style change and replaces them only through the explicit action", async ({ page }) => {
    await page.goto("/?seed=deep-localization-replace-all&width=1280&height=720");
    await waitForMap(page);
    await page.click("#optionsTrigger");
    await page.click("#localizationTab");

    const replace = page.locator("#localizationReplacePreviews");
    const previewStyles = () =>
      page.evaluate(() => {
        const collections = [
          FMG.pack.states,
          FMG.pack.provinces,
          FMG.pack.burgs,
          FMG.pack.rivers,
          FMG.pack.cultures,
          FMG.pack.religions
        ];
        return collections
          .flatMap((entities: any[]) => entities)
          .filter((entity: any) => entity?.i > 0 && entity.localizedNames?.zhPreview?.status === "preview")
          .map((entity: any) => entity.localizedNames.zhPreview.styleId);
      });

    await expect(replace).toBeDisabled();
    await page.locator("#localizationGenerateMissing").click();
    await expect(replace).toBeEnabled();
    const originalStyles = await previewStyles();
    expect(originalStyles.length).toBeGreaterThan(0);
    expect(originalStyles.every(style => style === "western-medieval")).toBe(true);

    await page.locator("#localizationNameStyle").selectOption("western-modern");
    expect(await previewStyles()).toEqual(originalStyles);

    await replace.click();
    await expect(page.locator("#localizationPanelStatus")).toContainText("Replaced");
    expect(await previewStyles()).toEqual(originalStyles.map(() => "western-modern"));

    await page.locator("#localizationUndo").click();
    expect(await previewStyles()).toEqual(originalStyles);
  });
});
