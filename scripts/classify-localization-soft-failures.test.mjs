import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  analyzeDuplicateReport,
  classifyDuplicateGroup,
  countRawDuplicateFailures
} from "./classify-localization-soft-failures.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const fixture = JSON.parse(
  readFileSync(
    path.join(ROOT, "tests", "fixtures", "localization", "soft-failure-classification.json"),
    "utf8"
  )
);

test("counts duplicate-stem failures with the audit's entry-order semantics", () => {
  assert.equal(
    countRawDuplicateFailures([
      { source: "Alpha", text: "阿城" },
      { source: "Beta", text: "阿镇" },
      { source: "Alpha", text: "阿村" }
    ]),
    2
  );
});

test("classifies the five P0 soft-failure families", () => {
  const expected = new Map([
    ["G1", "same-root-type-variant"],
    ["G2", "same-root-morphology"],
    ["G3", "same-root-prefix"],
    ["G4", "shared-modifier-collision"],
    ["G5", "transliteration-collapse"]
  ]);
  const groups = fixture.styles[0].topDuplicateGroups;

  for (const group of groups) {
    assert.equal(classifyDuplicateGroup(group).classification, expected.get(group.stem), group.stem);
  }
});

test("classifies root relations without hiding true collisions", () => {
  const groups = fixture.styles[0].topDuplicateGroups;
  assert.equal(classifyDuplicateGroup(groups[0]).rootRelation, "natural-root-family");
  assert.equal(classifyDuplicateGroup(groups[1]).rootRelation, "natural-root-family");
  assert.equal(classifyDuplicateGroup(groups[2]).rootRelation, "natural-root-family");
  assert.equal(classifyDuplicateGroup(groups[3]).rootRelation, "needs-review");
  assert.equal(classifyDuplicateGroup(groups[4]).rootRelation, "true-collision");
});

test("reconciles reported soft failures and returns deterministic output", () => {
  const first = analyzeDuplicateReport(fixture);
  const second = analyzeDuplicateReport(fixture);

  assert.equal(first.reportedSoftFailures, 6);
  assert.equal(first.rawDuplicateStem, 6);
  assert.equal(first.reconcilesReported, true);
  assert.equal(first.byRootRelation["natural-root-family"], 4);
  assert.equal(first.byRootRelation["needs-review"], 1);
  assert.equal(first.byRootRelation["true-collision"], 1);
  assert.deepEqual(first, second);
});
