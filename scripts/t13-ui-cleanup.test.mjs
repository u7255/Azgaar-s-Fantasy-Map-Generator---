import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root = path.resolve(import.meta.dirname, "..");
const optionStyles = fs.readFileSync(path.join(root, "src/app/chrome/options-panel.ts"), "utf8");
const aboutSource = fs.readFileSync(path.join(root, "src/app/chrome/tabs/about-tab.ts"), "utf8");
const localeRoot = path.join(root, "src/locales");

test("About removes the Ukraine entry and keeps a reserved maintainer block", () => {
  assert.doesNotMatch(aboutSource, /Support Ukraine|u24\.gov\.ua/);
  assert.match(aboutSource, /data-maintainer-slot/);
  assert.match(aboutSource, /images\/icons\/icon_x512\.png/);
  assert.match(aboutSource, /肆点叁拾/);
  assert.match(aboutSource, /1128535442/);
  assert.ok(aboutSource.indexOf('<section class="editionCard">') < aboutSource.indexOf('<div class="aboutActions">'));
});

test("locale catalogs no longer contain the removed Ukraine entry", () => {
  for (const file of fs.readdirSync(localeRoot).filter(file => file.endsWith(".json"))) {
    const locale = fs.readFileSync(path.join(localeRoot, file), "utf8");
    assert.doesNotMatch(locale, /"Support Ukraine"\s*:/, file);
  }
});

test("main menu layers and tools use larger four-column layouts", () => {
  assert.match(optionStyles, /#mapLayers\s*\{[^}]*grid-template-columns:\s*repeat\(4,/s);
  assert.match(optionStyles, /#toolsContent > \.grid\s*\{[^}]*grid-template-columns:\s*repeat\(4,/s);
  assert.match(optionStyles, /#options \.tab\s*\{[^}]*height:\s*2\.75em/s);
  assert.match(optionStyles, /button\.options\s*\{[^}]*font-size:\s*0\.88em/s);
  assert.match(optionStyles, /#mapLayers > button\s*\{[^}]*font-size:\s*1\.4em/s);
  assert.match(optionStyles, /#toolsContent button\s*\{[^}]*font-size:\s*1\.4em/s);
});
