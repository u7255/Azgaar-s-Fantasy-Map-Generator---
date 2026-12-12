import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const q = String.fromCharCode(96);
const TYPE_CODES = {
  国家: "state",
  省份: "province",
  城镇: "burg",
  河流: "river",
  路线: "route",
  地物: "feature",
  标记: "marker",
  区域: "zone",
  市场: "market",
  文化: "culture",
  宗教: "religion",
  生物群系: "biome",
  商品: "good",
  军团: "regiment",
  世界观条目: "lore"
};

function parseMarkdown(file) {
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  let style = null;
  let current = null;
  const entries = [];

  for (const line of lines) {
    if (line.startsWith("## ") && line.includes(q)) {
      style = line.split(q)[1];
      continue;
    }
    const heading = /^#### (\d+) · (.+)$/u.exec(line);
    if (heading) {
      if (current) entries.push(current);
      current = {
        styleId: style,
        sampleId: `${style}-${heading[1]}`,
        label: heading[2].trim(),
        entityType: "",
        source: "",
        text: "",
        score: null
      };
      continue;
    }
    if (!current) continue;

    if (line.includes("地图原名")) {
      const start = line.indexOf(q);
      const end = line.indexOf(q, start + 1);
      current.source = start >= 0 && end > start ? line.slice(start + 1, end) : "";
    } else if (line.startsWith("- **当前建议中文：**")) {
      current.text = line.slice("- **当前建议中文：**".length).replaceAll("*", "").trim();
    } else if (line.startsWith("- **实体类型：**")) {
      const start = line.indexOf(q);
      const end = line.indexOf(q, start + 1);
      current.entityType = start >= 0 && end > start ? line.slice(start + 1, end) : TYPE_CODES[current.label] ?? "";
    } else if (line.startsWith("- **评分（1-5）：")) {
      const digits = line.match(/[1-5]/gu) ?? [];
      current.score = digits.length ? Number(digits.at(-1)) : null;
    }
  }
  if (current) entries.push(current);
  return entries.filter(entry => entry.sampleId && !entry.sampleId.startsWith("null-"));
}

function comparisonMap(report) {
  const map = new Map();
  for (const comparison of report.reviewComparisons ?? []) {
    const key = `${comparison.sampleId}\u0000${comparison.source}`;
    const values = map.get(key) ?? [];
    values.push(comparison.after);
    map.set(key, values);
  }
  return map;
}

function groupRules(entries) {
  const grouped = new Map();
  for (const entry of entries) {
    if (!entry.entityType || !entry.source || !entry.text) continue;
    const key = `${entry.styleId}\u0000${entry.entityType}\u0000${entry.source}`;
    const names = grouped.get(key) ?? new Set();
    names.add(entry.text);
    grouped.set(key, names);
  }

  return [...grouped.entries()]
    .map(([key, names]) => {
      const [styleId, entityType, source] = key.split("\u0000");
      const [preferred, ...collisions] = [...names];
      return {
        reviewed: true,
        styleId,
        entityType,
        source,
        preferred,
        ...(collisions.length ? { collisions } : {})
      };
    })
    .sort(
      (left, right) =>
        left.styleId.localeCompare(right.styleId) ||
        left.entityType.localeCompare(right.entityType) ||
        left.source.localeCompare(right.source)
    );
}

const originalFile = "docs/evidence/T16-1_MANUAL_LANGUAGE_SAMPLES_20261210.md";
const rescoreFile = "docs/evidence/T16-1_RESCORE_MANUAL_FORMATTED_20261211.md";
const consolidatedRescoreFile = "docs/evidence/T16-1_P1_CONSOLIDATED_RESCORE_20261212.md";
const reviewReportFile = ".cache/t16-1-duplicate-stem-analysis-20261212-v18-full.json";
const outputFile = "src/model/localization/reviewed-name-library.json";

const original = parseMarkdown(originalFile);
const rescore = parseMarkdown(rescoreFile);
const consolidatedRescore = parseMarkdown(consolidatedRescoreFile);
const reviewReport = JSON.parse(readFileSync(reviewReportFile, "utf8"));
const currentNames = comparisonMap(reviewReport);
const latestScores = new Map();
for (const entry of original) {
  latestScores.set(`${entry.sampleId}\u0000${entry.source}`, entry.score);
}
for (const entry of rescore) {
  const key = `${entry.sampleId}\u0000${entry.source}`;
  if (entry.score && original.some(item => item.sampleId === entry.sampleId && item.source === entry.source)) {
    latestScores.set(key, entry.score);
  }
}

const currentScores = new Map();
for (const entry of consolidatedRescore) {
  if (!entry.score) continue;
  const key = `${entry.styleId}\u0000${entry.entityType}\u0000${entry.source}`;
  currentScores.set(key, entry.score);
}

const seenOccurrences = new Map();
const reviewed = [];
let excludedByCurrentRescore = 0;
for (const entry of original) {
  if (entry.entityType === "good" || entry.entityType === "biome") continue;
  const key = `${entry.sampleId}\u0000${entry.source}`;
  const occurrence = seenOccurrences.get(key) ?? 0;
  seenOccurrences.set(key, occurrence + 1);
  const score = latestScores.get(key);
  if (!score || score < 4) continue;
  const currentScore = currentScores.get(
    `${entry.sampleId.slice(0, entry.sampleId.lastIndexOf("-"))}\u0000${entry.entityType}\u0000${entry.source}`
  );
  if (currentScore && currentScore < 4) {
    excludedByCurrentRescore++;
    continue;
  }
  const text = currentNames.get(key)?.[occurrence];
  if (!text) continue;
  reviewed.push({
    styleId: entry.sampleId.slice(0, entry.sampleId.lastIndexOf("-")),
    entityType: entry.entityType,
    source: entry.source,
    text
  });
}

const rules = groupRules(reviewed);
mkdirSync(path.dirname(outputFile), { recursive: true });
writeFileSync(outputFile, `${JSON.stringify(rules, null, 2)}\n`, "utf8");
console.log(
  JSON.stringify(
    {
      output: outputFile,
      originalSamples: original.length,
      rescoredSamples: rescore.length,
      consolidatedRescoredSamples: consolidatedRescore.length,
      excludedByCurrentRescore,
      reviewedNames: reviewed.length,
      rules: rules.length,
      preferred: rules.length,
      collisions: rules.reduce((total, rule) => total + (rule.collisions?.length ?? 0), 0)
    },
    null,
    2
  )
);
