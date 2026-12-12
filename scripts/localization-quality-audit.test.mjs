import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  auditCollection,
  auditEntry,
  auditFixture,
  baselineEntries,
  FAILURE_CODES,
  knownSuffixFor,
  properStemFor,
  runAudit
} from "./localization-quality-audit.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const FIXTURES = path.join(ROOT, "tests", "fixtures", "localization");
const read = name => JSON.parse(readFileSync(path.join(FIXTURES, name), "utf8"));

const golden = read("quality-golden.zh.json");
const negative = read("quality-negative.zh.json");

test("the golden fixture covers every style and entity type", () => {
  assert.equal(golden.kind, "golden");
  assert.ok(golden.entries.length >= 640);
  assert.equal(new Set(golden.entries.map(entry => entry.style)).size, 8);
  assert.equal(new Set(golden.entries.map(entry => entry.entityType)).size, 16);
  for (const style of new Set(golden.entries.map(entry => entry.style))) {
    for (const entityType of new Set(golden.entries.map(entry => entry.entityType))) {
      assert.equal(
        golden.entries.filter(entry => entry.style === style && entry.entityType === entityType).length,
        5,
        `${style}:${entityType}`
      );
    }
  }
});

test("all golden entries satisfy the quality contract", () => {
  const report = auditFixture(golden, "golden");
  assert.equal(report.failed, 0);
  assert.equal(report.passing, report.total);
  assert.equal(report.hardFailureCount, 0);
});

test("the negative fixture exercises every failure family", () => {
  assert.equal(negative.kind, "negative");
  assert.ok(negative.entries.length >= 160);
  const expected = new Set(negative.entries.flatMap(entry => entry.expectedFailures));
  for (const code of [
    FAILURE_CODES.empty,
    FAILURE_CODES.nonHan,
    FAILURE_CODES.adjacentRepeat,
    FAILURE_CODES.missingProperStem,
    FAILURE_CODES.tooLong,
    FAILURE_CODES.duplicateName,
    FAILURE_CODES.duplicateStem,
    FAILURE_CODES.forbiddenSubstring,
    FAILURE_CODES.suffixOverconcentration
  ]) {
    assert.ok(expected.has(code), `negative fixture does not expect ${code}`);
  }
});

test("the audit catches every negative entry and every expected failure", () => {
  const report = auditFixture(negative, "negative");
  assert.equal(report.missed, 0);
  assert.equal(report.caught, report.total);
});

test("type suffix parsing prefers the longest known ending", () => {
  assert.equal(knownSuffixFor("东境直隶州", "province"), "直隶州");
  assert.equal(knownSuffixFor("新港工业镇", "burg"), "工业镇");
  assert.equal(knownSuffixFor("大陆快速路", "route"), "快速路");
  assert.equal(knownSuffixFor("南岸商业区", "market"), "商业区");
  assert.equal(knownSuffixFor("北港交易所", "market"), "交易所");
  assert.equal(knownSuffixFor("东江水道", "river"), "水道");
  assert.equal(knownSuffixFor("青河草原", "biome"), "草原");
  assert.equal(knownSuffixFor("安津", "burg"), "津");
  assert.equal(knownSuffixFor("东关港区", "burg"), "港区");
  assert.equal(knownSuffixFor("北原驰道", "route"), "驰道");
  assert.equal(knownSuffixFor("第一靖海水师", "regiment"), "水师");
  assert.equal(knownSuffixFor("第二霍斯兵团", "regiment"), "兵团");
  assert.equal(properStemFor("第12前锋炮兵团", "regiment"), "前锋");
  assert.equal(properStemFor("大霜", "state"), "霜");
});

test("an acceptable name passes while hard defects fail", () => {
  const good = auditEntry({
    id: "good",
    style: "western-medieval",
    entityType: "burg",
    source: "Ravenport",
    text: "鸦港堡"
  });
  assert.equal(good.pass, true);

  for (const text of ["草原", "湿地", "针叶林"]) {
    const biome = auditEntry({
      id: text,
      style: "western-medieval",
      entityType: "biome",
      source: text,
      text
    });
    assert.equal(biome.pass, true, text);
  }

  const repeat = auditEntry({
    id: "repeat",
    style: "western-medieval",
    entityType: "province",
    source: "Uusimaa",
    text: "乌乌西马阿省"
  });
  assert.ok(repeat.failures.some(failure => failure.code === FAILURE_CODES.adjacentRepeat));

  const generic = auditEntry({
    id: "generic",
    style: "western-medieval",
    entityType: "route",
    source: "Great route",
    text: "大道"
  });
  assert.ok(generic.failures.some(failure => failure.code === FAILURE_CODES.missingProperStem));

  const latin = auditEntry({
    id: "latin",
    style: "western-medieval",
    entityType: "burg",
    source: "Ravenport",
    text: "Ravenport"
  });
  assert.ok(latin.failures.some(failure => failure.code === FAILURE_CODES.nonHan));
});

test("duplicate names are scoped to one style and duplicate stems are detected", () => {
  const shared = { entityType: "burg", source: "Ravenport" };
  const collection = auditCollection([
    { ...shared, id: "one", style: "western-medieval", text: "鸦港堡" },
    { ...shared, id: "two", style: "western-medieval", text: "鸦港堡" },
    { ...shared, id: "three", style: "western-modern", text: "鸦港堡" }
  ]);
  const duplicateNames = collection.entries.filter(result =>
    result.failures.some(failure => failure.code === FAILURE_CODES.duplicateName)
  );
  assert.deepEqual(duplicateNames.map(result => result.id), ["two"]);

  const stems = auditCollection([
    { id: "one", style: "western-medieval", entityType: "burg", source: "A", text: "鸦港堡" },
    { id: "two", style: "western-medieval", entityType: "burg", source: "B", text: "鸦港镇" }
  ]);
  assert.ok(stems.entries[1].failures.some(failure => failure.code === FAILURE_CODES.duplicateStem));

  const naturalReuse = auditCollection([
    { id: "one", style: "western-medieval", entityType: "marker", source: "Dungeon", text: "杜恩格山" },
    { id: "two", style: "western-medieval", entityType: "marker", source: "Dungeon", text: "杜恩格湖" },
    { id: "three", style: "western-medieval", entityType: "marker", source: "Other", text: "杜恩格峰" }
  ]);
  assert.ok(
    naturalReuse.entries
      .slice(0, 2)
      .every(result => !result.failures.some(failure => failure.code === FAILURE_CODES.duplicateStem))
  );
  assert.ok(
    naturalReuse.entries[2].failures.some(failure => failure.code === FAILURE_CODES.duplicateStem)
  );
});

test("duplicate stems expose raw, natural-family and true-collision layers", () => {
  const sameSource = auditCollection([
    { id: "one", style: "western-medieval", entityType: "marker", source: "Dungeon", text: "杜恩格山" },
    { id: "two", style: "western-medieval", entityType: "marker", source: "Dungeon", text: "杜恩格湖" }
  ]);
  assert.deepEqual(sameSource.duplicateLayerSummary, {
    rawDuplicateStemGroups: 1,
    rawDuplicateStemEntries: 2,
    naturalRootFamilyGroups: 1,
    naturalRootFamilyEntries: 2,
    trueCollisionGroups: 0,
    trueCollisionEntries: 0,
    needsReviewGroups: 0
  });
  assert.equal(sameSource.entries[0].duplicateLayers.naturalRootFamily, true);

  const naturalFamily = auditCollection([
    { id: "three", style: "western-medieval", entityType: "burg", source: "Dobrowice", text: "多布堡" },
    { id: "four", style: "western-medieval", entityType: "burg", source: "Dobrów", text: "多布镇" }
  ]);
  assert.equal(naturalFamily.duplicateLayerSummary.naturalRootFamilyGroups, 1);
  assert.equal(naturalFamily.duplicateLayerSummary.trueCollisionGroups, 0);

  const collision = auditCollection([
    { id: "five", style: "western-medieval", entityType: "burg", source: "Alpha", text: "阿尔堡" },
    { id: "six", style: "western-medieval", entityType: "burg", source: "Beta", text: "阿尔镇" }
  ]);
  assert.equal(collision.duplicateLayerSummary.rawDuplicateStemGroups, 1);
  assert.equal(collision.duplicateLayerSummary.trueCollisionGroups, 1);
  assert.equal(collision.entries[1].duplicateLayers.trueCollision, true);
});

test("suffix concentration is reported above the 50 percent threshold", () => {
  const collection = auditCollection([
    { id: "one", style: "western-medieval", entityType: "route", source: "A", text: "王道" },
    { id: "two", style: "western-medieval", entityType: "route", source: "B", text: "盐大道" },
    { id: "three", style: "western-medieval", entityType: "route", source: "C", text: "星大道" },
    { id: "four", style: "western-medieval", entityType: "route", source: "D", text: "北大道" }
  ]);
  assert.deepEqual(collection.concentration.map(item => [item.ending, item.count, item.total]), [["大道", 3, 4]]);
  assert.ok(
    collection.entries
      .filter(result => result.text !== "王道")
      .every(result => result.failures.some(failure => failure.code === FAILURE_CODES.suffixOverconcentration))
  );
});

test("the fixed Toria baseline preserves the pre-fix failures", () => {
  const baseline = read("quality-baseline-toria.zh.json");
  const entries = baselineEntries(baseline);
  assert.ok(entries.length > 200);
  const audit = auditCollection(entries);
  assert.ok(audit.hardFailureCount > 0);
  assert.ok(audit.softFailureCount > 0);
  assert.ok(audit.concentration.some(item => item.group.endsWith("|route") && item.ending === "大道"));
  assert.ok(audit.concentration.some(item => item.group.endsWith("|regiment") && item.ending === "军团"));
});

test("the current fixture audit passes while retaining the known baseline report", () => {
  const report = runAudit();
  assert.equal(report.pass, true);
  assert.equal(report.golden.failed, 0);
  assert.equal(report.negative.missed, 0);
  assert.ok(report.baseline);
  assert.ok(report.baseline.hardFailureCount > 0);
  assert.equal(report.strictBaselinePass, false);
});
