import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { classifyDuplicateGroup } from "./classify-localization-soft-failures.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const FIXTURE_ROOT = path.join(ROOT, "tests", "fixtures", "localization");
const GOLDEN_PATH = path.join(FIXTURE_ROOT, "quality-golden.zh.json");
const NEGATIVE_PATH = path.join(FIXTURE_ROOT, "quality-negative.zh.json");
const BASELINE_PATH = path.join(FIXTURE_ROOT, "quality-baseline-toria.zh.json");

export const ENTITY_TYPES = [
  "state",
  "province",
  "burg",
  "river",
  "route",
  "feature",
  "marker",
  "zone",
  "journey",
  "market",
  "culture",
  "religion",
  "biome",
  "good",
  "regiment",
  "lore"
];

export const FAILURE_CODES = {
  empty: "empty",
  nonHan: "non-han",
  adjacentRepeat: "adjacent-repeat",
  missingProperStem: "missing-proper-stem",
  tooShort: "too-short",
  tooLong: "too-long",
  duplicateName: "duplicate-name",
  duplicateStem: "duplicate-stem",
  forbiddenSubstring: "forbidden-substring",
  expectation: "expectation",
  suffixOverconcentration: "suffix-overconcentration"
};

const HARD_CODES = new Set([
  FAILURE_CODES.empty,
  FAILURE_CODES.nonHan,
  FAILURE_CODES.adjacentRepeat,
  FAILURE_CODES.missingProperStem,
  FAILURE_CODES.tooShort,
  FAILURE_CODES.tooLong,
  FAILURE_CODES.duplicateName,
  FAILURE_CODES.forbiddenSubstring,
  FAILURE_CODES.expectation
]);

const SUFFIXES = {
  state: [
    "君主立宪国",
    "二元君主国",
    "联邦共和国",
    "人民共和国",
    "民主共和国",
    "共和联盟",
    "联合共和国",
    "联邦帝国",
    "共和邦联",
    "联合王国",
    "君主国",
    "教权国",
    "神权国",
    "自由城",
    "自由邦",
    "自治市",
    "自治领",
    "保护国",
    "托管地",
    "海外领地",
    "联合邦",
    "同盟",
    "盟邦",
    "大公国",
    "亲王国",
    "共和国",
    "王邦",
    "汗国",
    "王朝",
    "皇朝",
    "侯国",
    "帝国",
    "王国",
    "公国",
    "联邦",
    "邦联",
    "朝",
    "国",
    "邦"
  ],
  province: [
    "直隶州",
    "自治区",
    "行政区",
    "工业区",
    "都会区",
    "总督区",
    "联邦州",
    "伯爵领",
    "男爵领",
    "领地",
    "特区",
    "地区",
    "边区",
    "县",
    "领",
    "境",
    "地",
    "督府",
    "府",
    "厅",
    "道",
    "州",
    "郡",
    "省"
  ],
  burg: [
    "港区",
    "城区",
    "工业镇",
    "新城",
    "街道",
    "车站",
    "城堡",
    "堡垒",
    "堡",
    "镇",
    "港",
    "村",
    "寨",
    "城",
    "市",
    "区",
    "关",
    "驿",
    "坞",
    "津",
    "桥",
    "埠",
    "乡",
    "站"
  ],
  river: ["运河", "水道", "水系", "河", "江", "川", "溪", "渠", "水"],
  route: [
    "快速路",
    "高速路",
    "高速公路",
    "驰道",
    "官道",
    "驿道",
    "商道",
    "关道",
    "山道",
    "大道",
    "铁路",
    "公路",
    "线路",
    "步道",
    "环线",
    "驿路",
    "商路",
    "道路",
    "路",
    "径",
    "线",
    "街"
  ],
  feature: ["山脉", "山峰", "山", "岛", "湾", "湖", "峰", "原", "川", "河", "溪", "谷", "林", "岭", "崖", "漠"],
  marker: ["标记", "神龛", "祠", "碑", "塔", "门", "石", "广场", "公园", "中心", "港", "湾", "山", "湖", "谷", "林", "峰", "城", "关", "站", "台", "亭"],
  zone: ["生物群系", "荒原", "林地", "沼泽", "幽谷", "盆地", "区域", "新区", "片区", "地带", "地域", "区", "带", "省", "州", "郡", "边", "地", "境", "野"],
  journey: ["旅程", "航路", "航线", "商路", "远航", "行记", "远行", "游记", "之旅", "远征", "之行", "行程", "班次", "之路", "行", "途", "程"],
  market: [
    "商业区",
    "商贸区",
    "交易所",
    "港市",
    "集镇",
    "市集",
    "市场",
    "集市",
    "商埠",
    "集",
    "市",
    "埠",
    "墟",
    "场",
    "坊",
    "街"
  ],
  culture: ["文化", "族群", "族", "民", "人", "部", "裔"],
  religion: [
    "宗教团体",
    "信仰团体",
    "民俗会",
    "文化协会",
    "教团",
    "教派",
    "教会",
    "信仰",
    "信众",
    "寺院",
    "寺庙",
    "道观",
    "协会",
    "教",
    "宗",
    "寺",
    "观",
    "庙",
    "坛",
    "祠"
  ],
  biome: ["生物群系", "草原", "湿地", "林", "原", "地", "谷", "荒"],
  good: ["商品", "货物"],
  regiment: ["炮兵团", "骑兵团", "兵团", "军团", "部队", "水师", "旗队", "卫队", "营", "旅", "团", "军", "卫"],
  lore: ["地图", "记录", "之境", "境", "地", "海", "原", "界", "志", "纪", "录"]
};

const LIMITS = {
  state: [2, 12],
  province: [2, 12],
  burg: [2, 10],
  river: [2, 10],
  route: [2, 10],
  feature: [2, 10],
  marker: [2, 8],
  zone: [2, 10],
  journey: [2, 10],
  market: [2, 10],
  culture: [2, 8],
  religion: [2, 10],
  biome: [2, 10],
  good: [1, 8],
  regiment: [3, 12],
  lore: [2, 12]
};

const GENERIC_STEMS = new Set(["大", "某", "此地", "该地", "地名", "名称"]);
const SEMANTIC_COMPLETE_NAMES = {
  biome: new Set([
    "海洋",
    "热沙漠",
    "冷沙漠",
    "稀树草原",
    "草原",
    "热带季雨林",
    "温带落叶林",
    "热带雨林",
    "温带雨林",
    "针叶林",
    "苔原",
    "冰川",
    "湿地",
    "高地草原",
    "盐碱地"
  ])
};

const clean = value => (typeof value === "string" ? value.trim() : "");
const chars = value => [...clean(value)];
const normalize = value => clean(value).normalize("NFKC");
const isHanOnly = value => /^[\p{Script=Han}]+$/u.test(clean(value));
const hasAdjacentRepeat = value => /(.)\1/u.test(clean(value));

const suffixesFor = type => [...(SUFFIXES[type] ?? [])].sort((left, right) => right.length - left.length);

/** The longest known type suffix, so “直隶州” is not mistaken for “州”. */
export function knownSuffixFor(text, entityType) {
  const value = clean(text);
  return suffixesFor(entityType).find(suffix => value.endsWith(suffix)) ?? "";
}

/** Strip a leading state “大” and a regimental ordinal before judging the proper stem. */
export function properStemFor(text, entityType) {
  let value = clean(text);
  if (entityType === "regiment") value = value.replace(/^第[一二三四五六七八九十百\d]+/u, "");
  if (entityType === "state" && value.startsWith("大") && value.length > 1) value = value.slice(1);
  const suffix = knownSuffixFor(value, entityType);
  if (suffix) value = value.slice(0, -suffix.length).trim();
  return value;
}

const addFailure = (failures, code, detail) => {
  failures.push({ code, severity: HARD_CODES.has(code) ? "hard" : "soft", detail });
};

/** Audit one rendered name against the T16 quality contract. */
export function auditEntry(entry) {
  const failures = [];
  const text = clean(entry.text);
  const entityType = entry.entityType;
  const limit = LIMITS[entityType] ?? [2, 12];

  if (!text) {
    addFailure(failures, FAILURE_CODES.empty, "name is empty");
    return finish(entry, failures, "");
  }

  if (!isHanOnly(text)) addFailure(failures, FAILURE_CODES.nonHan, "name contains non-Han characters");
  if (hasAdjacentRepeat(text)) addFailure(failures, FAILURE_CODES.adjacentRepeat, "name has adjacent repeated characters");

  const stem = properStemFor(text, entityType);
  const completeSemanticName = SEMANTIC_COMPLETE_NAMES[entityType]?.has(text) ?? false;
  if (
    !completeSemanticName &&
    (!stem || GENERIC_STEMS.has(stem) || (entityType === "good" && GENERIC_STEMS.has(text)))
  ) {
    addFailure(failures, FAILURE_CODES.missingProperStem, "name has no identifiable proper stem");
  }

  const length = chars(text).length;
  if (length < limit[0]) addFailure(failures, FAILURE_CODES.tooShort, `name has ${length} characters`);
  if (length > limit[1]) addFailure(failures, FAILURE_CODES.tooLong, `name has ${length} characters`);

  for (const required of entry.expect?.mustInclude ?? []) {
    if (!text.includes(required)) addFailure(failures, FAILURE_CODES.expectation, `missing required text ${required}`);
  }
  for (const required of entry.expect?.mustEndWith ?? []) {
    if (!text.endsWith(required)) addFailure(failures, FAILURE_CODES.expectation, `does not end with ${required}`);
  }
  for (const forbidden of [...(entry.expect?.mustNotContain ?? []), ...(entry.forbiddenSubstrings ?? [])]) {
    if (text.includes(forbidden)) addFailure(failures, FAILURE_CODES.forbiddenSubstring, `contains forbidden text ${forbidden}`);
  }

  return finish(entry, failures, stem);
}

function finish(entry, failures, stem) {
  const hardFailures = failures.filter(failure => failure.severity === "hard");
  const softFailures = failures.filter(failure => failure.severity === "soft");
  return {
    id: entry.id,
    entityType: entry.entityType,
    style: entry.style,
    source: entry.source,
    text: clean(entry.text),
    stem,
    failures,
    hardFailures,
    softFailures,
    pass: hardFailures.length === 0 && softFailures.length === 0,
    duplicateLayers: {
      rawDuplicateStem: false,
      naturalRootFamily: false,
      trueCollision: false
    }
  };
}

/** Audit a collection, including duplicate, stem and type-suffix concentration checks. */
export function auditCollection(entries) {
  const results = entries.map(auditEntry);
  const resultById = new Map(results.map(result => [result.id, result]));
  const names = new Map();
  const stems = new Map();
  const stemMembers = new Map();

  for (const result of results) {
    if (!result.text) continue;
    const nameKey = `${result.style}|${result.entityType}|${normalize(result.text)}`;
    const previousName = names.get(nameKey);
    if (previousName) {
      addFailure(result.failures, FAILURE_CODES.duplicateName, `same name as ${previousName.id}`);
    } else {
      names.set(nameKey, result);
    }

    if (result.stem) {
      const stemKey = `${result.style}|${result.entityType}|${normalize(result.stem)}`;
      stemMembers.set(stemKey, [...(stemMembers.get(stemKey) ?? []), result]);
      const sourceKey = normalize(result.source) || `id:${result.id}`;
      const stemSources = stems.get(stemKey) ?? new Map();
      stems.set(stemKey, stemSources);
      const previousStem = [...stemSources.entries()].find(([source]) => source !== sourceKey)?.[1];
      if (previousStem) {
        addFailure(
          result.failures,
          FAILURE_CODES.duplicateStem,
          `same stem as ${previousStem.id} from another source`
        );
      }
      if (!stemSources.has(sourceKey)) stemSources.set(sourceKey, result);
    }
  }

  const duplicateLayerSummary = {
    rawDuplicateStemGroups: 0,
    rawDuplicateStemEntries: 0,
    naturalRootFamilyGroups: 0,
    naturalRootFamilyEntries: 0,
    trueCollisionGroups: 0,
    trueCollisionEntries: 0,
    needsReviewGroups: 0
  };
  const duplicateGroups = [];
  for (const [key, members] of stemMembers) {
    if (members.length < 2) continue;
    const sources = [...new Set(members.map(member => member.source).filter(Boolean))];
    const classification =
      sources.length <= 1
        ? {
            classification: "same-source-reuse",
            rootRelation: "natural-root-family"
          }
        : classifyDuplicateGroup({
            members: members.map(member => ({ source: member.source, text: member.text }))
          });
    const naturalRootFamily =
      sources.length <= 1 || classification.rootRelation === "natural-root-family";
    const trueCollision = classification.rootRelation === "true-collision";
    const needsReview = classification.rootRelation === "needs-review";

    duplicateLayerSummary.rawDuplicateStemGroups++;
    duplicateLayerSummary.rawDuplicateStemEntries += members.length;
    if (naturalRootFamily) {
      duplicateLayerSummary.naturalRootFamilyGroups++;
      duplicateLayerSummary.naturalRootFamilyEntries += members.length;
    }
    if (trueCollision) {
      duplicateLayerSummary.trueCollisionGroups++;
      duplicateLayerSummary.trueCollisionEntries += members.length;
    }
    if (needsReview) duplicateLayerSummary.needsReviewGroups++;

    for (const member of members) {
      member.duplicateLayers.rawDuplicateStem = true;
      member.duplicateLayers.naturalRootFamily = naturalRootFamily;
      member.duplicateLayers.trueCollision = trueCollision;
    }
    duplicateGroups.push({
      key,
      style: members[0].style,
      entityType: members[0].entityType,
      stem: members[0].stem,
      count: members.length,
      uniqueSourceCount: sources.length,
      classification: classification.classification,
      rootRelation: classification.rootRelation,
      memberIds: members.map(member => member.id)
    });
  }

  const groups = new Map();
  for (const result of results) {
    if (!SUFFIXES[result.entityType]?.length) continue;
    const key = `${result.style}|${result.entityType}`;
    const group = groups.get(key) ?? [];
    group.push(result);
    groups.set(key, group);
  }

  const concentration = [];
  for (const [key, group] of groups) {
    if (group.length < 3) continue;
    const endings = new Map();
    for (const result of group) {
      const ending = knownSuffixFor(result.text, result.entityType);
      if (ending) endings.set(ending, (endings.get(ending) ?? 0) + 1);
    }
    const [topEnding, topCount] = [...endings].sort((left, right) => right[1] - left[1])[0] ?? ["", 0];
    const share = topCount / group.length;
    if (topEnding && share > 0.5) {
      concentration.push({ group: key, ending: topEnding, count: topCount, total: group.length, share });
      for (const result of group) {
        if (knownSuffixFor(result.text, result.entityType) === topEnding) {
          addFailure(
            result.failures,
            FAILURE_CODES.suffixOverconcentration,
            `${topEnding} is ${(share * 100).toFixed(1)}% of this group`
          );
        }
      }
    }
  }

  for (const result of results) {
    result.hardFailures = result.failures.filter(failure => failure.severity === "hard");
    result.softFailures = result.failures.filter(failure => failure.severity === "soft");
    result.pass = result.hardFailures.length === 0 && result.softFailures.length === 0;
  }

  return {
    entries: results,
    byId: resultById,
    concentration,
    duplicateLayerSummary,
    duplicateGroups,
    hardFailureCount: results.reduce((sum, result) => sum + result.hardFailures.length, 0),
    softFailureCount: results.reduce((sum, result) => sum + result.softFailures.length, 0),
    passing: results.filter(result => result.pass).length,
    total: results.length
  };
}

const readJson = file => JSON.parse(readFileSync(file, "utf8"));

export function auditFixture(data, kind = data.kind) {
  const collection = auditCollection(data.entries ?? []);
  if (kind === "golden") {
    const failures = collection.entries.filter(result => !result.pass);
    return {
      kind,
      total: collection.total,
      passing: collection.passing,
      failed: failures.length,
      hardFailureCount: collection.hardFailureCount,
      softFailureCount: collection.softFailureCount,
      concentration: collection.concentration,
      duplicateLayerSummary: collection.duplicateLayerSummary,
      failures,
      entries: collection.entries
    };
  }

  const catches = collection.entries.map(result => {
    const expected = new Set(result.id ? data.entries.find(entry => entry.id === result.id)?.expectedFailures ?? [] : []);
    const actual = new Set(result.failures.map(failure => failure.code));
    const matched = [...expected].filter(code => actual.has(code));
    return {
      id: result.id,
      expected: [...expected],
      actual: [...actual],
      matched,
      caught: matched.length > 0
    };
  });
  const missed = catches.filter(item => !item.caught);
  return {
    kind,
    total: collection.total,
    caught: catches.filter(item => item.caught).length,
    missed: missed.length,
    misses: missed,
    concentration: collection.concentration,
    duplicateLayerSummary: collection.duplicateLayerSummary,
    entries: collection.entries
  };
}

export function baselineEntries(report) {
  const entries = [];
  for (const [type, value] of Object.entries(report)) {
    if (!value || typeof value !== "object" || !Array.isArray(value.samples)) continue;
    for (const [index, sample] of value.samples.entries()) {
      entries.push({
        id: `baseline-${type}-${index + 1}`,
        entityType: type,
        style: sample.styleId ?? report.localization?.nameStyle ?? "unknown",
        source: sample.source,
        text: sample.text,
        kind: "baseline"
      });
    }
  }
  return entries;
}

export function runAudit({
  goldenPath = GOLDEN_PATH,
  negativePath = NEGATIVE_PATH,
  baselinePath = BASELINE_PATH,
  includeBaseline = true
} = {}) {
  const golden = auditFixture(readJson(goldenPath), "golden");
  const negative = auditFixture(readJson(negativePath), "negative");
  let baseline = null;
  if (includeBaseline && existsSync(baselinePath)) {
    const source = readJson(baselinePath);
    const collection = auditCollection(baselineEntries(source));
    baseline = {
      entries: collection.entries,
      concentration: collection.concentration,
      duplicateLayerSummary: collection.duplicateLayerSummary,
      hardFailureCount: collection.hardFailureCount,
      softFailureCount: collection.softFailureCount,
      passing: collection.passing,
      total: collection.total
    };
  }
  return {
    generatedAt: new Date().toISOString(),
    golden,
    negative,
    baseline,
    pass: golden.failed === 0 && negative.missed === 0,
    strictBaselinePass:
      !baseline || (baseline.hardFailureCount === 0 && baseline.concentration.length === 0)
  };
}

const formatPercent = value => `${(value * 100).toFixed(1)}%`;

export function formatSummary(report) {
  const lines = [];
  lines.push("T16 localization quality audit");
  lines.push(`Golden: ${report.golden.passing}/${report.golden.total} passing, ${report.golden.failed} failing`);
  lines.push(`Negative: ${report.negative.caught}/${report.negative.total} caught, ${report.negative.missed} missed`);
  if (report.baseline) {
    const baseline = report.baseline;
    lines.push(
      `Baseline: ${baseline.passing}/${baseline.total} clean, ${baseline.hardFailureCount} hard failures, ${baseline.softFailureCount} soft failures`
    );
    const layers = baseline.duplicateLayerSummary;
    lines.push(
      `  duplicate layers: raw ${layers.rawDuplicateStemGroups} groups, natural ${layers.naturalRootFamilyGroups}, true collisions ${layers.trueCollisionGroups}`
    );
    for (const item of baseline.concentration) {
      lines.push(`  concentration ${item.group}: ${item.ending} ${formatPercent(item.share)}`);
    }
    lines.push(`Baseline gate: ${report.strictBaselinePass ? "PASS" : "FAIL (known pre-fix debt)"}`);
  }
  if (!report.pass) lines.push("Fixture gate: FAIL");
  else lines.push("Fixture gate: PASS");
  return lines.join("\n");
}

function parseArgs(argv) {
  const args = { json: false, out: null, noBaseline: false, strictBaseline: false };
  for (let index = 0; index < argv.length; index++) {
    const value = argv[index];
    if (value === "--json") args.json = true;
    else if (value === "--no-baseline") args.noBaseline = true;
    else if (value === "--strict-baseline") args.strictBaseline = true;
    else if (value === "--out") args.out = argv[++index];
  }
  return args;
}

export function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const report = runAudit({ includeBaseline: !args.noBaseline });
  if (args.out) {
    mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
    writeFileSync(path.resolve(args.out), `${JSON.stringify(report, null, 2)}\n`);
  }
  if (args.json) console.log(JSON.stringify(report, null, 2));
  else console.log(formatSummary(report));
  if (!report.pass || (args.strictBaseline && !report.strictBaselinePass)) process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) main();
