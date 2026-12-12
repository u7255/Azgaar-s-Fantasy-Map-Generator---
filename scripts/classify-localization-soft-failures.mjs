import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { analyzeSourceName } from "../src/model/localization/source-name-analyzer.ts";

const TYPE_AND_CONNECTOR_WORDS = new Set([
  "the",
  "of",
  "and",
  "route",
  "trail",
  "lane",
  "track",
  "path",
  "way",
  "passage",
  "water",
  "road",
  "street",
  "highway",
  "railway",
  "rail",
  "regiment",
  "battalion",
  "company",
  "unit",
  "fleet"
]);

const ROOT_RELATION = {
  "same-root-type-variant": "natural-root-family",
  "same-root-morphology": "natural-root-family",
  "same-root-prefix": "natural-root-family",
  "shared-modifier-collision": "needs-review",
  "transliteration-collapse": "true-collision"
};

function normalizeSource(value) {
  return String(value ?? "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, " ")
    .trim()
    .replace(/\s+/gu, " ");
}

function sourceTokens(value) {
  return normalizeSource(value)
    .split(" ")
    .filter(Boolean);
}

function descriptiveTokens(value) {
  return sourceTokens(value).filter(token => token.length >= 3 && !TYPE_AND_CONNECTOR_WORDS.has(token));
}

function structuralBase(value) {
  return sourceTokens(value)
    .filter(token => !TYPE_AND_CONNECTOR_WORDS.has(token))
    .join(" ");
}

function compactSource(value) {
  return normalizeSource(value).replace(/\s+/gu, "");
}

function longestCommonPrefix(left, right) {
  let index = 0;
  while (index < left.length && index < right.length && left[index] === right[index]) index++;
  return index;
}

function sharedTokenCount(sources) {
  const [first = []] = sources.map(descriptiveTokens);
  return first.filter(token => sources.every(source => descriptiveTokens(source).includes(token))).length;
}

function minimumPairwisePrefix(sources) {
  if (sources.length < 2) return Infinity;
  const compact = sources.map(compactSource);
  const values = [];
  for (let index = 1; index < compact.length; index++) {
    values.push(longestCommonPrefix(compact[0], compact[index]));
  }
  return Math.min(...values);
}

export function countRawDuplicateFailures(members) {
  const seenSources = new Set();
  let failures = 0;

  for (const member of members) {
    const sourceKey = String(member.source ?? "").trim().normalize("NFKC") || `member:${String(member.text ?? "")}`;
    if ([...seenSources].some(source => source !== sourceKey)) failures++;
    seenSources.add(sourceKey);
  }

  return failures;
}

export function classifyDuplicateGroup(group) {
  const uniqueSources = [
    ...new Set(group.members.map(member => String(member.source ?? "").trim()).filter(Boolean))
  ];
  const rootFamilyKeys = uniqueSources.map(
    source => analyzeSourceName(source, group.entityType).rootFamilyKey
  );
  const bases = [...new Set(uniqueSources.map(structuralBase).filter(Boolean))];
  const sharedTokens = sharedTokenCount(uniqueSources);
  const prefixLength = minimumPairwisePrefix(uniqueSources);

  let classification;
  if (uniqueSources.length > 1 && bases.length === 1) {
    classification = "same-root-type-variant";
  } else if (sharedTokens > 0) {
    classification = "shared-modifier-collision";
  } else if (prefixLength >= 6) {
    classification = "same-root-morphology";
  } else if (prefixLength >= 4) {
    classification = "same-root-prefix";
  } else {
    classification = "transliteration-collapse";
  }

  const analyzerSaysNatural =
    rootFamilyKeys.length > 1 && new Set(rootFamilyKeys).size === 1;

  return {
    classification,
    rootRelation: analyzerSaysNatural ? "natural-root-family" : ROOT_RELATION[classification],
    rootFamilyKeys,
    failureCount: countRawDuplicateFailures(group.members),
    uniqueSourceCount: uniqueSources.length,
    prefixLength,
    sharedTokens
  };
}

function increment(target, key, amount = 1) {
  target[key] = (target[key] ?? 0) + amount;
}

function sortedRecord(record) {
  return Object.fromEntries(Object.entries(record).sort((left, right) => right[1] - left[1]));
}

export function analyzeDuplicateReport(report) {
  const groups = [];
  for (const style of report.styles ?? []) {
    for (const group of style.topDuplicateGroups ?? []) {
      if (group.classification !== "different-source-collision") continue;
      const classification = classifyDuplicateGroup(group);
      groups.push({
        style: style.style,
        entityType: group.entityType,
        stem: group.stem,
        stemLength: group.stemLength,
        count: group.count,
        ...classification,
        sources: group.members.map(member => member.source),
        texts: group.members.map(member => member.text)
      });
    }
  }

  const byStyle = {};
  const byType = {};
  const byStemLength = {};
  const byClassification = {};
  const byRootRelation = {};
  const classificationGroups = {};

  for (const group of groups) {
    increment(byStyle, group.style, group.failureCount);
    increment(byType, group.entityType, group.failureCount);
    increment(
      byStemLength,
      group.stemLength <= 1 ? "1" : group.stemLength === 2 ? "2" : group.stemLength === 3 ? "3" : group.stemLength === 4 ? "4" : "5+",
      group.failureCount
    );
    increment(byClassification, group.classification, group.failureCount);
    increment(byRootRelation, group.rootRelation, group.failureCount);
    increment(classificationGroups, group.classification);
  }

  const reportedSoftFailures = (report.styles ?? []).reduce(
    (total, style) => total + Number(style.softFailureCount ?? 0),
    0
  );
  const rawDuplicateStem = groups.reduce((total, group) => total + group.failureCount, 0);

  return {
    task: "T16-1 soft-failure classification",
    date: "2026-12-12",
    reportedSoftFailures,
    rawDuplicateStem,
    reconcilesReported: reportedSoftFailures === rawDuplicateStem,
    groupCount: groups.length,
    byStyle: sortedRecord(byStyle),
    byType: sortedRecord(byType),
    byStemLength: sortedRecord(byStemLength),
    byClassification: sortedRecord(byClassification),
    byRootRelation: sortedRecord(byRootRelation),
    classificationGroups: sortedRecord(classificationGroups),
    topGroups: [...groups]
      .sort(
        (left, right) =>
          right.failureCount - left.failureCount ||
          right.count - left.count ||
          left.stem.localeCompare(right.stem)
      )
      .slice(0, 100),
    groups
  };
}

function parseArgs(argv) {
  const options = {
    input: ".cache/t16-1-duplicate-stem-analysis-20261212-v18-full.json",
    output: "",
    evidence: ""
  };

  for (let index = 0; index < argv.length; index++) {
    const value = argv[index];
    if (value === "--input") options.input = argv[++index];
    else if (value === "--output") options.output = argv[++index];
    else if (value === "--evidence") options.evidence = argv[++index];
    else if (!value.startsWith("--")) options.input = value;
  }

  return options;
}

function writeJson(file, value) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function evidenceFrom(report) {
  const { groups, topGroups, ...summary } = report;
  return {
    ...summary,
    topGroups
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const options = parseArgs(process.argv.slice(2));
  const input = JSON.parse(readFileSync(options.input, "utf8"));
  const report = analyzeDuplicateReport(input);

  if (options.output) writeJson(options.output, report);
  if (options.evidence) writeJson(options.evidence, evidenceFrom(report));

  console.log(
    JSON.stringify(
      {
        input: options.input,
        output: options.output || null,
        evidence: options.evidence || null,
        reportedSoftFailures: report.reportedSoftFailures,
        rawDuplicateStem: report.rawDuplicateStem,
        reconcilesReported: report.reconcilesReported,
        groupCount: report.groupCount,
        byClassification: report.byClassification,
        byRootRelation: report.byRootRelation
      },
      null,
      2
    )
  );
}
