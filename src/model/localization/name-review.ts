import { type EntityRef, type EntityType, MapEntities } from "@/model/map-entities";
import { t } from "@/utils/i18n";
import { resolveChineseNameStyle } from "./chinese-name-styles";
import { setEntityChineseOverride } from "./entity-display-name";
import {
  getLocalizedNameSourceHash,
  isLocalizedNameStale,
  type LocalizedName,
  type LocalizedNameSourceFields,
  type LocalizedNameStatus,
  type LocalizedNames,
  parseLocalizedNames,
  resolveLocalizedName
} from "./localized-names";
import {
  assessChineseNameLength,
  type ChineseNameEntityType,
  type ChineseNameLengthAssessment
} from "./name-length-budget";
import {
  allocateChineseNames,
  type ChineseNameConflictSeverity,
  type ChineseNameSourceContext,
  getChineseNameStem,
  suggestChineseName
} from "./transliteration-engine";

export const REVIEW_ENTITY_TYPES = [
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
  "regiment",
  "addedLabel",
  "culture",
  "religion",
  "biome",
  "good"
] as const satisfies readonly ChineseNameEntityType[];

export type ReviewEntityType = (typeof REVIEW_ENTITY_TYPES)[number];
export type NameReviewType = ReviewEntityType | "lore";
export type ReviewSlot = "zh" | "zhOverride" | "zhPreview";

export interface NameReviewCandidate {
  name: LocalizedName;
  slot: ReviewSlot;
  status: LocalizedNameStatus;
}

export interface NameReviewRow {
  key: string;
  ref?: EntityRef;
  type: NameReviewType;
  kind: string;
  sourceFields: LocalizedNameSourceFields & { type?: string };
  context?: ChineseNameSourceContext;
  sourceLabel: string;
  originalText: string;
  currentText: string;
  candidate?: NameReviewCandidate;
  candidateText?: string;
  candidateSlot?: ReviewSlot;
  candidateStatus?: LocalizedNameStatus;
  staleSlots: ReviewSlot[];
  conflictSources: string[];
  conflictKeys: string[];
  conflictSeverity?: ChineseNameConflictSeverity;
  hasLocalizedName: boolean;
  isStale: boolean;
  isConflict: boolean;
  canRegenerate: boolean;
  length: ChineseNameLengthAssessment;
  isOverlong: boolean;
}

export interface NameReviewStats {
  total: number;
  confirmed: number;
  preview: number;
  stale: number;
  conflict: number;
  missing: number;
  overlong: number;
}

export interface NameReviewBatchResult {
  changed: number;
  skipped: number;
  skippedLong: number;
}

interface ReviewEntity extends LocalizedNameSourceFields {
  i: number;
  capital?: number;
  centerBurgId?: number;
  culture?: number;
  n?: number;
  name?: string;
  fullName?: string;
  port?: number;
  type?: string;
  label?: { text?: string };
  localizedNames?: LocalizedNames;
}

interface ReviewSnapshot {
  ref?: EntityRef;
  type: NameReviewType;
  localizedNames: unknown;
}

interface PendingBatch {
  entries: ReviewSnapshot[];
}

const REVIEW_SLOTS: ReviewSlot[] = ["zh", "zhOverride", "zhPreview"];

function entityOf(ref: EntityRef): ReviewEntity | undefined {
  return MapEntities.get(ref) as ReviewEntity | undefined;
}

function reviewEntityOfRow(row: NameReviewRow): ReviewEntity | undefined {
  if (row.type === "lore") return options.map.lore as unknown as ReviewEntity;
  return row.ref ? entityOf(row.ref) : undefined;
}

function clean(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  return text || undefined;
}

function sourceFieldsOf(ref: EntityRef): LocalizedNameSourceFields & { type?: string } {
  return MapEntities.getSourceFields(ref);
}

function sourceNameFor(fields: LocalizedNameSourceFields): string | undefined {
  return clean(fields.name) || clean(fields.labelText) || clean(fields.fallbackText);
}

function suggestionSource(
  fields: LocalizedNameSourceFields & { type?: string },
  context?: ChineseNameSourceContext
): { name: string; fullName?: string; type?: string; context?: ChineseNameSourceContext } | undefined {
  const name = clean(fields.name) || clean(fields.labelText) || clean(fields.fallbackText);
  if (!name) return undefined;
  return { name, fullName: clean(fields.fullName), type: clean(fields.type), context };
}

function generationContext(
  ref: EntityRef | undefined,
  type: NameReviewType,
  entity: ReviewEntity,
  fields: LocalizedNameSourceFields & { type?: string }
): ChineseNameSourceContext {
  const sourceType = clean(fields.type);
  if (type === "burg") {
    const isCapital = Boolean(
      ref && pack.states.some(state => state.i > 0 && !state.removed && state.capital === ref.id)
    );
    return {
      role: entity.port ? "port" : isCapital ? "capital" : "inland",
      sourceType
    };
  }
  if (type === "state") {
    return {
      role: "state",
      sourceType,
      form: clean((entity as ReviewEntity & { form?: string }).form)
    };
  }
  if (type === "regiment") {
    return { role: entity.n ? "fleet" : "regiment", sourceType };
  }
  if (type === "market") return { role: "market", sourceType };
  if (type === "route") return { role: "route", sourceType };
  if (type === "river") return { role: "river", sourceType };
  if (type === "religion" || type === "culture") return { role: sourceType, sourceType };
  return { sourceType };
}

function generationOptions(row: NameReviewRow) {
  return {
    entityType: row.type,
    style: resolveChineseNameStyle(options.map.localization.nameStyle)
  };
}

function slotName(localizedNames: LocalizedNames, slot: ReviewSlot): LocalizedName | undefined {
  return localizedNames[slot];
}

function candidateFor(
  localizedNames: LocalizedNames | undefined,
  fields: LocalizedNameSourceFields
): NameReviewCandidate | undefined {
  if (!localizedNames) return undefined;

  const order: ReviewSlot[] = ["zhOverride", "zh", "zhPreview"];
  for (const slot of order) {
    const name = slotName(localizedNames, slot);
    if (!name || isLocalizedNameStale(name, fields)) continue;
    if (slot === "zh" && name.status !== "confirmed" && name.status !== "preview") continue;
    return {
      name,
      slot,
      status: slot === "zhOverride" ? "confirmed" : slot === "zhPreview" ? "preview" : name.status
    };
  }
  return undefined;
}

function staleSlotsFor(localizedNames: LocalizedNames | undefined, fields: LocalizedNameSourceFields): ReviewSlot[] {
  if (!localizedNames) return [];
  return REVIEW_SLOTS.filter(slot => {
    const name = slotName(localizedNames, slot);
    return Boolean(name && isLocalizedNameStale(name, fields));
  });
}

function firstStoredCandidate(
  localizedNames: LocalizedNames | undefined
): { name: LocalizedName; slot: ReviewSlot } | undefined {
  if (!localizedNames) return undefined;
  for (const slot of REVIEW_SLOTS) {
    const name = localizedNames[slot];
    if (name) return { name, slot };
  }
  return undefined;
}

function buildRows(): NameReviewRow[] {
  if (typeof pack === "undefined" || !pack.cells?.i?.length) return [];

  const rows: NameReviewRow[] = [];
  for (const type of REVIEW_ENTITY_TYPES) {
    for (const target of MapEntities.collect(type as EntityType)) {
      const entity = target.entity as ReviewEntity;
      const fields = sourceFieldsOf(target.ref);
      const context = generationContext(target.ref, type, entity, fields);
      const localizedNames = parseLocalizedNames(entity.localizedNames);
      const candidate = candidateFor(localizedNames, fields);
      const stored = firstStoredCandidate(localizedNames);
      const staleSlots = staleSlotsFor(localizedNames, fields);
      const originalText = resolveLocalizedName({ ...fields, displayMode: "source" }).text;
      const currentText = candidate?.name.text || originalText;
      const length = assessChineseNameLength(currentText, type);

      rows.push({
        key: MapEntities.key(target.ref),
        ref: target.ref,
        type,
        kind: MapEntities.getDisplay(target.ref).kind,
        sourceFields: fields,
        context,
        sourceLabel: clean(fields.name) || clean(fields.fullName) || clean(fields.labelText) || "",
        originalText,
        currentText,
        candidate,
        candidateText: stored?.name.text,
        candidateSlot: stored?.slot,
        candidateStatus: stored?.name.status,
        staleSlots,
        conflictSources: [],
        conflictKeys: [],
        hasLocalizedName: Boolean(stored),
        isStale: staleSlots.length > 0,
        isConflict: false,
        canRegenerate: Boolean(suggestionSource(fields, context)),
        length,
        isOverlong: Boolean(candidate && length.overSoft)
      });
    }
  }

  const loreRow = buildLoreRow();
  if (loreRow) rows.push(loreRow);
  return markConflicts(rows);
}

function buildLoreRow(): NameReviewRow | undefined {
  const lore = options.map.lore;
  if (!lore?.name) return undefined;
  const entity = lore as unknown as ReviewEntity;
  const fields = { name: lore.name, fallbackText: lore.name, type: "lore" };
  const localizedNames = parseLocalizedNames(entity.localizedNames);
  const candidate = candidateFor(localizedNames, fields);
  const stored = firstStoredCandidate(localizedNames);
  const staleSlots = staleSlotsFor(localizedNames, fields);
  const originalText = resolveLocalizedName({ ...fields, displayMode: "source" }).text;
  const currentText = candidate?.name.text || originalText;
  const length = assessChineseNameLength(currentText, "lore");
  return {
    key: "lore:0",
    type: "lore",
    kind: t("Map"),
    sourceFields: fields,
    context: { role: "lore", sourceType: "lore" },
    sourceLabel: lore.name,
    originalText,
    currentText,
    candidate,
    candidateText: stored?.name.text,
    candidateSlot: stored?.slot,
    candidateStatus: stored?.name.status,
    staleSlots,
    conflictSources: [],
    conflictKeys: [],
    hasLocalizedName: Boolean(stored),
    isStale: staleSlots.length > 0,
    isConflict: false,
    canRegenerate: true,
    length,
    isOverlong: Boolean(candidate && length.overSoft)
  };
}

function normalizedConflictText(value: string): string {
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ");
}

function markConflicts(rows: NameReviewRow[]): NameReviewRow[] {
  const candidateRows = rows.flatMap(row =>
    row.candidate ? [{ row, text: normalizedConflictText(row.candidate.name.text) }] : []
  );
  if (!candidateRows.length) return rows;

  const style = resolveChineseNameStyle(options.map.localization.nameStyle);
  const byTypeAndText = new Map<string, typeof candidateRows>();
  const byTypeAndStem = new Map<string, typeof candidateRows>();
  const byText = new Map<string, typeof candidateRows>();
  const byTypeAndSource = new Map<string, typeof candidateRows>();
  for (const candidate of candidateRows) {
    const typeKey = `${candidate.row.type}\u0000${candidate.text}`;
    byTypeAndText.set(typeKey, [...(byTypeAndText.get(typeKey) ?? []), candidate]);
    const stem =
      candidate.row.type === "lore" ? undefined : getChineseNameStem(candidate.text, candidate.row.type, style);
    if (stem) {
      const stemKey = `${candidate.row.type}\u0000${stem}`;
      byTypeAndStem.set(stemKey, [...(byTypeAndStem.get(stemKey) ?? []), candidate]);
    }
    byText.set(candidate.text, [...(byText.get(candidate.text) ?? []), candidate]);
    const source = candidate.row.sourceLabel.trim();
    if (source) {
      const sourceKey = `${candidate.row.type}\u0000${source}`;
      byTypeAndSource.set(sourceKey, [...(byTypeAndSource.get(sourceKey) ?? []), candidate]);
    }
  }

  const hardKeys = new Set<string>();
  const softKeys = new Set<string>();
  const relatedKeys = new Map<string, Set<string>>();
  const sourcesByKey = new Map<string, Set<string>>();

  const includeGroup = (group: typeof candidateRows, severity: ChineseNameConflictSeverity) => {
    const keys = new Set(group.map(candidate => candidate.row.key));
    for (const candidate of group) {
      const related = relatedKeys.get(candidate.row.key) ?? new Set<string>();
      for (const key of keys) related.add(key);
      relatedKeys.set(candidate.row.key, related);
      const sources = sourcesByKey.get(candidate.row.key) ?? new Set<string>();
      for (const source of group) {
        if (source.row.sourceLabel) sources.add(source.row.sourceLabel);
      }
      sourcesByKey.set(candidate.row.key, sources);
      if (severity === "hard") hardKeys.add(candidate.row.key);
      else if (!hardKeys.has(candidate.row.key)) softKeys.add(candidate.row.key);
    }
  };

  for (const group of byTypeAndText.values()) {
    if (group.length > 1) includeGroup(group, "hard");
  }
  for (const group of byTypeAndStem.values()) {
    if (group.length > 1) includeGroup(group, "hard");
  }
  for (const group of byText.values()) {
    if (new Set(group.map(candidate => candidate.row.type)).size > 1) includeGroup(group, "soft");
  }
  for (const group of byTypeAndSource.values()) {
    if (group.length > 1) includeGroup(group, "soft");
  }

  return rows.map(row => {
    const severity = hardKeys.has(row.key) ? "hard" : softKeys.has(row.key) ? "soft" : undefined;
    if (!severity) return row;
    return {
      ...row,
      conflictSources: [...(sourcesByKey.get(row.key) ?? [])].sort(),
      conflictKeys: [...(relatedKeys.get(row.key) ?? [])].sort(),
      conflictSeverity: severity,
      isConflict: true
    };
  });
}

export function listNameReviewRows(): NameReviewRow[] {
  return buildRows();
}

export function getNameReviewStats(rows: NameReviewRow[] = buildRows()): NameReviewStats {
  return rows.reduce<NameReviewStats>(
    (stats, row) => {
      stats.total++;
      if (row.candidate?.slot === "zhOverride" || row.candidate?.status === "confirmed") stats.confirmed++;
      if (row.candidate?.status === "preview") stats.preview++;
      if (row.isStale) stats.stale++;
      if (row.isConflict) stats.conflict++;
      if (!row.hasLocalizedName) stats.missing++;
      if (row.isOverlong) stats.overlong++;
      return stats;
    },
    { total: 0, confirmed: 0, preview: 0, stale: 0, conflict: 0, missing: 0, overlong: 0 }
  );
}

export function filterNameReviewRows(rows: NameReviewRow[], filter: string): NameReviewRow[] {
  if (filter === "stale") return rows.filter(row => row.isStale);
  if (filter === "conflict") return rows.filter(row => row.isConflict);
  if (filter === "missing") return rows.filter(row => !row.hasLocalizedName);
  if (filter === "long") return rows.filter(row => row.isOverlong);
  return rows;
}

function rawLocalizedNames(entity: ReviewEntity): Record<string, unknown> {
  const value = entity.localizedNames;
  return value && typeof value === "object" && !Array.isArray(value) ? ({ ...value } as Record<string, unknown>) : {};
}

function writeLocalizedNames(entity: ReviewEntity, value: Record<string, unknown>): void {
  entity.localizedNames = value as LocalizedNames;
}

function removeLocalizedNames(entity: ReviewEntity): void {
  delete entity.localizedNames;
}

function candidateWithCurrentSource(
  candidate: LocalizedName,
  fields: LocalizedNameSourceFields,
  status: LocalizedNameStatus,
  source = candidate.source
): LocalizedName {
  const name = sourceNameFor(fields);
  return {
    ...candidate,
    status,
    source,
    sourceName: clean(fields.name),
    sourceFullName: clean(fields.fullName),
    sourceHash: getLocalizedNameSourceHash(name)
  };
}

function cloneNames(value: unknown): unknown {
  if (value === undefined) return undefined;
  return typeof structuredClone === "function" ? structuredClone(value) : JSON.parse(JSON.stringify(value));
}

export class NameReviewStore {
  private pendingBatch: PendingBatch | undefined;

  rows(): NameReviewRow[] {
    return buildRows();
  }

  stats(rows = buildRows()): NameReviewStats {
    return getNameReviewStats(rows);
  }

  canUndo(): boolean {
    return Boolean(this.pendingBatch?.entries.length);
  }

  discardPendingBatch(): void {
    this.pendingBatch = undefined;
  }

  snapshot(rows: NameReviewRow[]): void {
    const entries = rows.flatMap(row => {
      const entity = reviewEntityOfRow(row);
      return entity ? [{ ref: row.ref, type: row.type, localizedNames: cloneNames(entity.localizedNames) }] : [];
    });
    this.pendingBatch = entries.length ? { entries } : undefined;
  }

  private restorePendingBatch(): number {
    const entries = this.pendingBatch?.entries;
    this.pendingBatch = undefined;
    if (!entries?.length) return 0;

    let restored = 0;
    for (const entry of entries) {
      const entity =
        entry.type === "lore"
          ? (options.map.lore as unknown as ReviewEntity | undefined)
          : entry.ref
            ? entityOf(entry.ref)
            : undefined;
      if (!entity) continue;
      if (entry.localizedNames === undefined) removeLocalizedNames(entity);
      else entity.localizedNames = entry.localizedNames as LocalizedNames;
      restored++;
    }
    return restored;
  }

  undo(): number {
    return this.restorePendingBatch();
  }

  private allocateRows(targets: readonly NameReviewRow[], rows: readonly NameReviewRow[]): Map<string, LocalizedName> {
    const targetKeys = new Set(targets.map(row => row.key));
    const requests = targets.flatMap(row => {
      const source = suggestionSource(row.sourceFields, row.context);
      return source
        ? [
            {
              source,
              entityType: row.type,
              entityKey: row.key
            } as const
          ]
        : [];
    });
    const result = allocateChineseNames(requests, {
      reservations: rows.flatMap(row =>
        !targetKeys.has(row.key) && row.candidate
          ? [{ entityType: row.type, entityKey: row.key, text: row.candidate.name.text }]
          : []
      ),
      style: resolveChineseNameStyle(options.map.localization.nameStyle)
    });
    return new Map(result.allocations.map(allocation => [allocation.entityKey, allocation.localizedName]));
  }

  generateMissing(rows = buildRows()): NameReviewBatchResult {
    const targets = rows.filter(row => !row.hasLocalizedName && row.canRegenerate);
    if (!targets.length) return { changed: 0, skipped: rows.length, skippedLong: 0 };

    this.snapshot(targets);
    const suggestions = this.allocateRows(targets, rows);
    let changed = 0;
    for (const row of targets) {
      const entity = reviewEntityOfRow(row);
      const suggestion = suggestions.get(row.key);
      if (!entity || !suggestion) continue;
      writeLocalizedNames(entity, {
        ...rawLocalizedNames(entity),
        zhPreview: candidateWithCurrentSource(suggestion, row.sourceFields, "preview", "transliteration")
      });
      changed++;
    }
    return { changed, skipped: rows.length - changed, skippedLong: 0 };
  }

  regenerateLong(rows = buildRows()): NameReviewBatchResult {
    const targets = rows.filter(row => row.isOverlong && row.canRegenerate);
    if (!targets.length) return { changed: 0, skipped: rows.length, skippedLong: 0 };

    this.snapshot(targets);
    const suggestions = this.allocateRows(targets, rows);
    let changed = 0;
    for (const row of targets) {
      const entity = reviewEntityOfRow(row);
      const suggestion = suggestions.get(row.key);
      if (!entity || !suggestion) continue;
      writeLocalizedNames(entity, {
        ...rawLocalizedNames(entity),
        zhPreview: candidateWithCurrentSource(suggestion, row.sourceFields, "preview", "transliteration")
      });
      changed++;
    }
    return { changed, skipped: rows.length - changed, skippedLong: 0 };
  }

  regenerateStylePreviews(rows = buildRows()): NameReviewBatchResult {
    const targets = rows.filter(row => row.candidate?.slot === "zhPreview" && row.canRegenerate);
    if (!targets.length) return { changed: 0, skipped: rows.length, skippedLong: 0 };

    this.snapshot(targets);
    const suggestions = this.allocateRows(targets, rows);
    let changed = 0;
    for (const row of targets) {
      const entity = reviewEntityOfRow(row);
      const suggestion = suggestions.get(row.key);
      if (!entity || !suggestion) continue;
      writeLocalizedNames(entity, {
        ...rawLocalizedNames(entity),
        zhPreview: candidateWithCurrentSource(suggestion, row.sourceFields, "preview", "transliteration")
      });
      changed++;
    }
    return { changed, skipped: rows.length - changed, skippedLong: 0 };
  }

  applyPreviews(
    rows = buildRows(),
    { forceLongNames = false }: { forceLongNames?: boolean } = {}
  ): NameReviewBatchResult {
    const requestedKeys = new Set(rows.map(row => row.key));
    const currentRows = buildRows();
    const previews = currentRows.filter(
      row =>
        requestedKeys.has(row.key) &&
        row.candidate?.status === "preview" &&
        row.conflictSeverity !== "hard" &&
        !row.isStale
    );
    const targets = forceLongNames ? previews : previews.filter(row => !row.length.overHard);
    const skippedLong = previews.length - targets.length;
    if (!targets.length) return { changed: 0, skipped: rows.length, skippedLong };

    this.snapshot(targets);
    let changed = 0;
    for (const row of targets) {
      const entity = reviewEntityOfRow(row);
      const candidate = row.candidate;
      if (!entity || !candidate) continue;
      const raw = rawLocalizedNames(entity);
      raw.zh = candidateWithCurrentSource(candidate.name, row.sourceFields, "confirmed");
      delete raw.zhPreview;
      writeLocalizedNames(entity, raw);
      changed++;
    }
    return { changed, skipped: rows.length - changed, skippedLong };
  }

  accept(row: NameReviewRow, { forceLongNames = false }: { forceLongNames?: boolean } = {}): boolean {
    const currentRow = buildRows().find(candidate => candidate.key === row.key);
    const entity = currentRow ? reviewEntityOfRow(currentRow) : undefined;
    const candidate = currentRow?.candidate;
    if (!entity || !candidate || candidate.status === "stale") return false;
    if (currentRow.isConflict && currentRow.conflictSeverity !== "soft") return false;
    if (currentRow.length.overHard && !forceLongNames) return false;

    const raw = rawLocalizedNames(entity);
    raw.zh = candidateWithCurrentSource(candidate.name, currentRow.sourceFields, "confirmed");
    if (candidate.slot === "zhPreview") delete raw.zhPreview;
    writeLocalizedNames(entity, raw);
    this.pendingBatch = undefined;
    return true;
  }

  edit(row: NameReviewRow, text: string): boolean {
    const entity = reviewEntityOfRow(row);
    if (!entity || !setEntityChineseOverride(entity, row.sourceFields, text)) return false;
    this.pendingBatch = undefined;
    return true;
  }

  regenerate(row: NameReviewRow): boolean {
    const entity = reviewEntityOfRow(row);
    const source = suggestionSource(row.sourceFields, row.context);
    if (!entity || !source) return false;
    const suggestion = suggestChineseName(source, generationOptions(row));
    writeLocalizedNames(entity, {
      ...rawLocalizedNames(entity),
      zhPreview: candidateWithCurrentSource(suggestion, row.sourceFields, "preview", "transliteration")
    });
    this.pendingBatch = undefined;
    return true;
  }

  clear(row: NameReviewRow): boolean {
    const entity = reviewEntityOfRow(row);
    if (!entity) return false;
    const raw = rawLocalizedNames(entity);
    let removed = false;
    for (const slot of REVIEW_SLOTS) {
      if (slot in raw) {
        delete raw[slot];
        removed = true;
      }
    }
    if (removed) {
      if (Object.keys(raw).length) writeLocalizedNames(entity, raw);
      else removeLocalizedNames(entity);
    }
    this.pendingBatch = undefined;
    return removed;
  }
}

export const nameReview = new NameReviewStore();
