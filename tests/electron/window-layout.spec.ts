import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test, type ElectronApplication, type Page } from "@playwright/test";
import { _electron as electron } from "playwright";

type Variant = "classic" | "refined";

const EVIDENCE = path.join(process.cwd(), ".cache", "fmg-1.163-electron");

async function launch(userData: string, switches: string[] = []): Promise<ElectronApplication> {
  return electron.launch({
    args: [...switches, "."],
    env: { ...process.env, FMG_USER_DATA_DIR: userData }
  });
}

async function stop(app: ElectronApplication): Promise<void> {
  await app.evaluate(({ app }) => app.exit(0)).catch(() => undefined);
  await app.close().catch(() => undefined);
}

async function waitForMap(page: Page): Promise<void> {
  await page.waitForFunction(() => ((window as any).FMG?.mapHistory?.length ?? 0) > 0, undefined, {
    timeout: 60_000
  });
  await page.waitForFunction(
    () => {
      const loading = document.getElementById("loading");
      return Boolean(
        loading && loading.hidden && getComputedStyle(loading).display === "none" && getComputedStyle(loading).opacity === "0"
      );
    },
    undefined,
    { timeout: 10_000 }
  );
}

async function fitWindow(app: ElectronApplication, width = 1161, height = 875): Promise<void> {
  await app.evaluate(
    ({ BrowserWindow, screen }, requested) => {
      const window = BrowserWindow.getAllWindows()[0]!;
      const workArea = screen.getDisplayMatching(window.getBounds()).workArea;
      window.setBounds({
        x: workArea.x,
        y: workArea.y,
        width: Math.min(requested.width, workArea.width),
        height: Math.min(requested.height, workArea.height)
      });
    },
    { width, height }
  );
  await new Promise(resolve => setTimeout(resolve, 300));
}

async function selectVariant(page: Page, variant: Variant): Promise<void> {
  await page.click("#optionsTab");
  await page.selectOption("#interfaceVariant", variant);
  await expect(page.locator("html")).toHaveAttribute("data-ui-variant", variant);
}

async function readLayout(page: Page) {
  return page.evaluate(() => {
    const menu = document.getElementById("options")!.getBoundingClientRect();
    const trigger = document.getElementById("optionsTrigger")!.getBoundingClientRect();
    const map = document.getElementById("map")!.getBoundingClientRect();
    return {
      dpr: window.devicePixelRatio,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: document.documentElement.scrollWidth,
      menu: { left: menu.left, right: menu.right, width: menu.width, height: menu.height },
      trigger: { left: trigger.left, right: trigger.right, width: trigger.width, height: trigger.height },
      map: { width: map.width, height: map.height }
    };
  });
}

function expectLayoutInsideWindow(layout: Awaited<ReturnType<typeof readLayout>>): void {
  expect(layout.menu.left).toBeGreaterThanOrEqual(0);
  expect(layout.menu.right).toBeLessThanOrEqual(layout.innerWidth + 1);
  expect(layout.menu.height).toBeGreaterThan(0);
  expect(layout.trigger.left).toBeGreaterThanOrEqual(0);
  expect(layout.trigger.right).toBeLessThanOrEqual(layout.innerWidth + 1);
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.innerWidth + 1);
  expect(layout.map.width).toBeGreaterThan(0);
  expect(layout.map.height).toBeGreaterThan(0);
}

test("renders classic and refined shells without changing map data", async () => {
  test.setTimeout(60_000);
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), "fmg-window-variants-"));
  const app = await launch(userData);
  try {
    const page = await app.firstWindow();
    await waitForMap(page);
    await fitWindow(app);
    fs.mkdirSync(EVIDENCE, { recursive: true });

    const before = await page.evaluate(() => ({
      seed: (window as any).FMG.options.map.seed,
      states: (window as any).FMG.pack.states.map((state: { name: string }) => state.name),
      cells: (window as any).FMG.pack.cells.i.length
    }));

    await page.click("#optionsTrigger");

    await selectVariant(page, "classic");
    await page.click("#layersTab");
    const classic = await readLayout(page);
    expectLayoutInsideWindow(classic);
    expect(
      await page.evaluate(() => getComputedStyle(document.getElementById("mapLayers")!).gridTemplateColumns.split(" ").length)
    ).toBe(3);
    await page.click("#aboutTab");
    await expect(page.locator("#aboutContent .editionCard")).toHaveCount(0);
    await page.screenshot({ path: path.join(EVIDENCE, "classic-window.png") });

    await selectVariant(page, "refined");
    await page.click("#layersTab");
    const refined = await readLayout(page);
    expectLayoutInsideWindow(refined);
    expect(
      await page.evaluate(() => getComputedStyle(document.getElementById("mapLayers")!).gridTemplateColumns.split(" ").length)
    ).toBe(4);
    await page.click("#aboutTab");
    await expect(page.locator("#aboutContent .editionCard")).toHaveCount(1);
    await page.screenshot({ path: path.join(EVIDENCE, "refined-window.png") });

    const after = await page.evaluate(() => ({
      seed: (window as any).FMG.options.map.seed,
      states: (window as any).FMG.pack.states.map((state: { name: string }) => state.name),
      cells: (window as any).FMG.pack.cells.i.length
    }));
    expect(after).toEqual(before);
  } finally {
    await stop(app);
  }
});

for (const scale of [1.25, 1.5] as const) {
  const percent = Math.round(scale * 100);

  test(`keeps both interface variants inside a real window at ${percent}% DPI`, async () => {
    test.setTimeout(60_000);
    const userData = fs.mkdtempSync(path.join(os.tmpdir(), `fmg-window-dpi-${percent}-`));
    const app = await launch(userData, [`--force-device-scale-factor=${scale}`]);
    try {
      const page = await app.firstWindow();
      await waitForMap(page);
      await fitWindow(app);
      await page.click("#optionsTrigger");
      fs.mkdirSync(EVIDENCE, { recursive: true });

      for (const variant of ["classic", "refined"] as const) {
        await selectVariant(page, variant);
        await page.click("#layersTab");
        const layout = await readLayout(page);
        expect(layout.dpr).toBeCloseTo(scale, 2);
        expectLayoutInsideWindow(layout);
        await page.screenshot({ path: path.join(EVIDENCE, `${variant}-dpi-${percent}.png`) });
      }
    } finally {
      await stop(app);
    }
  });
}
