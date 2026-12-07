import { expect, test } from "@playwright/test";
import { waitForMap } from "./wait-for-map";

test("fights a complete battle with localized titles and unit names", async ({ page }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.addInitScript(() => localStorage.setItem("fmg-options", JSON.stringify({ app: { language: "zh" } })));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?seed=battle-localization&width=1440&height=900");
  await waitForMap(page);

  await page.locator("#releaseNotes .dialog-titlebar-close").click({ timeout: 1000 }).catch(() => {});
  await page.evaluate(async () => {
    const localized = (text: string, source: string): any => ({
      text,
      sourceName: source,
      source: "manual",
      status: "confirmed"
    });
    const app = globalThis as unknown as { FMG: any };
    for (const state of pack.states) {
      if (state.i > 0 && !state.removed) state.localizedNames = { zh: localized(`国${state.i}`, state.name) };
    }
    for (const burg of pack.burgs) {
      if (burg?.i) burg.localizedNames = { zh: localized(`城${burg.i}`, burg.name || `Burg ${burg.i}`) };
    }
    for (const river of pack.rivers) {
      if (river?.i) river.localizedNames = { zh: localized(`河${river.i}`, river.name || `River ${river.i}`) };
    }
    for (const culture of pack.cultures) {
      if (culture?.i) {
        culture.localizedNames = { zh: localized(`族${culture.i}`, culture.name || `Culture ${culture.i}`) };
      }
    }

    const states = pack.states.filter(state => state.i > 0 && !state.removed && state.military?.length);
    if (states.length < 2) throw new Error("Need two states with regiments for the battle test");
    const attacker = states[0].military![0];
    const defender = states[1].military![0];
    attacker.localizedNames = { zh: localized("第一前锋团", attacker.name) };
    defender.localizedNames = { zh: localized("第一守备团", defender.name) };
    await app.FMG.Controllers.BattleScreen.open(attacker, defender);
  });
  await page.waitForSelector("#battleScreen", { timeout: 30_000 });

  await expect(page.locator("#battleNameFull")).toHaveValue(/之战$/u);
  await expect(page.locator("#battleScreen .battleStates").first()).toContainText("国");
  const unitLabels = await page
    .locator("#battleScreen .battleUnits > div > span:nth-child(2)")
    .allTextContents();
  expect(new Set(unitLabels)).toEqual(new Set(["征召兵", "步兵", "弓兵", "骑兵", "炮兵"]));

  await page.locator("#battleSpeed input").evaluate(element => {
    const input = element as HTMLInputElement;
    input.value = input.max;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.click("#battleRun");
  await page.waitForSelector("#battleSummary:not([hidden])", { timeout: 60_000 });

  const summary = await page.locator("#battleSummary").innerText();
  expect(summary).toContain("之战");
  expect(summary).toContain("征召兵");
  expect(summary).not.toContain("Levies");
  await expect(page.locator("#releaseNotes:visible")).toHaveCount(0);
  expect(errors).toEqual([]);

  await page.click("#battleApply");
  await expect(page.locator("#battleScreen")).toHaveCount(0);
});
