import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const URL =
  process.env.FMG_URL || "http://127.0.0.1:5173/Fantasy-Map-Generator/?seed=t16-live&width=1280&height=720";
const MAP = process.env.FMG_MAP || "D:/FMG_map/Toria 2026-12-06-23-08.map";
const OUTPUT = process.env.FMG_TIMING_OUTPUT || "";
const STYLES = [
  "western-medieval",
  "western-early-modern",
  "western-industrial",
  "western-modern",
  "chinese-classical",
  "chinese-early-modern",
  "chinese-modern",
  "mixed-chinese-slavic"
];

function writeJson(file, value) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

const browser = await chromium.launch({ headless: true, executablePath: CHROME });
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const page = await context.newPage();
await page.addInitScript(() => localStorage.setItem("version", "99.0.0"));
await page.goto(URL);
await page.waitForFunction(() => (globalThis.FMG?.mapHistory?.length ?? 0) > 0, { timeout: 120_000 });

const maps = await page.evaluate(() => globalThis.FMG.mapHistory.length);
await page.locator("#mapToLoad").setInputFiles(MAP);
await page.waitForFunction(seen => globalThis.FMG.mapHistory.length > seen, maps, { timeout: 180_000 });
await page.evaluate(() => globalThis.FMG.Controllers.LocalizationPanel.open());
await page.locator("#localizationNameStyle").selectOption("western-early-modern");
await page.waitForTimeout(2500);

const results = [];
for (const style of STYLES) {
  await page.locator("#localizationNameStyle").selectOption(style);
  await page.waitForTimeout(250);
  const timing = await page.evaluate(async styleId => {
    const { nameReview } = await import("/Fantasy-Map-Generator/model/localization/name-review.ts");
    const start = performance.now();
    await nameReview.regenerateStylePreviews();
    const durationMs = performance.now() - start;
    const { pack, options } = globalThis.FMG;
    const entities = [
      ...pack.states,
      ...pack.provinces,
      ...pack.burgs,
      ...pack.rivers,
      ...pack.routes,
      ...pack.features,
      ...pack.markers,
      ...pack.zones,
      ...pack.journeys,
      ...pack.markets,
      ...pack.cultures,
      ...pack.religions,
      ...pack.biomes,
      ...options.map.goods,
      ...pack.states.flatMap(state => state.military ?? [])
    ];
    return {
      style: styleId,
      durationMs,
      previewCount: entities.filter(entity => entity?.localizedNames?.zhPreview?.text).length
    };
  }, style);
  results.push(timing);
  await page.waitForTimeout(250);
}

await browser.close();

const report = {
  task: "T16-1 localization preview timing",
  date: "2026-12-12",
  url: URL,
  map: MAP,
  styles: results,
  totalMs: results.reduce((total, result) => total + result.durationMs, 0)
};

if (OUTPUT) writeJson(OUTPUT, report);
console.log(JSON.stringify({ output: OUTPUT || null, report }, null, 2));
