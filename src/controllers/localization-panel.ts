import { Controllers } from "@/controllers";
import { NovelGazetteer } from "@/controllers/novel-gazetteer";
import {
  CHINESE_NAME_STYLE_CATEGORIES,
  type ChineseNameStyleCategory,
  type ChineseNameStyleId,
  DEFAULT_CHINESE_NAME_STYLE_ID,
  getChineseNameStylesByCategory,
  isChineseNameStyleCategory,
  isChineseNameStyleId,
  resolveChineseNameStyle
} from "@/model/localization/chinese-name-styles";
import { LOCALIZED_NAME_DISPLAY_MODES, type LocalizedNameDisplayMode } from "@/model/localization/localized-names";
import { CHINESE_MAP_FONTS, isChineseMapFontId } from "@/model/localization/map-fonts";
import {
  filterNameReviewRows,
  type NameReviewRow,
  type NameReviewStats,
  nameReview
} from "@/model/localization/name-review";
import { Options } from "@/model/options/options-model";
import { drawLabels } from "@/renderers/labels/labels-renderer";
import { is3dView } from "@/renderers/view-mode";
import { Dialog } from "@/ui/dialog/dialog";
import { announceLocalizationChanged } from "@/ui/entity-name";
import { t } from "@/utils/i18n";
import { ensureEl, findEl } from "@/utils/node-utils";
import { escapeHtml } from "@/utils/string-utils";

const PANEL_ID = "localizationPanel";
const STYLE_ID = "localizationPanelStyles";
const STATUS_ID = "localizationPanelStatus";
const PAGE_SIZE = 50;

const FILTERS = ["all", "stale", "conflict", "missing", "long"] as const;
type ReviewFilter = (typeof FILTERS)[number];

const CLASSIC_LOCALIZATION_STYLE = /* css */ `
  #localizationPanel.layout-classic {
    display: block;
    height: auto;
    min-height: 0;
    font: 0.95em/1.35 var(--sans-serif);
  }
  #localizationPanel.layout-classic .localization-toolbar {
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 0.55em;
    align-items: end;
    padding-bottom: 0;
  }
  #localizationPanel.layout-classic .localization-control {
    gap: 0.2em;
  }
  #localizationPanel.layout-classic .localization-control > span {
    font-size: 0.78em;
    font-weight: 700;
    line-height: normal;
  }
  #localizationPanel.layout-classic select {
    min-height: 0;
    padding: 0.28em 0.3em;
    font-size: 1em;
    font-weight: 400;
  }
  #localizationPanel.layout-classic .localization-stats {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 0.35em;
    margin: 0.9em 0 0.7em;
    padding: 0;
    overflow: visible;
  }
  #localizationPanel.layout-classic .localization-stat {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.1em;
    min-height: 0;
    padding: 0.4em 0.5em;
  }
  #localizationPanel.layout-classic .localization-stat strong {
    min-width: 0;
    font-size: 1.2em;
    text-align: left;
  }
  #localizationPanel.layout-classic .localization-stat span {
    overflow: hidden;
    font-size: 0.72em;
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  #localizationPanel.layout-classic .localization-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4em;
    margin: 0 0 0.55em;
    border-top: 0;
  }
  #localizationPanel.layout-classic .localization-actions button {
    display: inline-flex;
    width: auto;
    height: auto;
    min-height: 0;
    padding: 0.35em 0.65em;
    border: 1px solid #b9b4c3;
    background: #f7f6f9;
    box-shadow: none;
    color: #3e3948;
    font-size: 1em;
    font-weight: 400;
    line-height: normal;
    text-align: center;
  }
  #localizationPanel.layout-classic .localization-actions button:nth-of-type(-n + 4) {
    background: #f7f6f9;
    box-shadow: none;
    color: #3e3948;
    font-weight: 400;
  }
  #localizationPanel.layout-classic .localization-actions button:hover:not(:disabled) {
    background: #ebe8f1;
  }
  #localizationPanel.layout-classic .localization-force {
    display: inline-flex;
    height: auto;
    min-height: 0;
    gap: 0.3em;
    padding: 0.25em 0.45em;
    border: 1px solid var(--localization-line);
    background: color-mix(in srgb, var(--bg-light) 82%, white);
    font-size: 0.78em;
  }
  #localizationPanel.layout-classic #${STATUS_ID} {
    margin-bottom: 0.45em;
    font-size: 0.78em;
  }
  #localizationPanel.layout-classic .localization-table-shell {
    border: 0;
  }
  #localizationPanel.layout-classic .localization-table-head,
  #localizationPanel.layout-classic .localization-row {
    grid-template-columns:
      minmax(7em, 1.1fr)
      minmax(6.5em, 0.85fr)
      minmax(8em, 1.3fr)
      minmax(8em, 1.3fr)
      minmax(8em, 1.3fr)
      minmax(7.5em, auto);
    gap: 0.5em;
    min-width: 0;
  }
  #localizationPanel.layout-classic .localization-table-head {
    padding: 0.3em 0.5em;
    font-size: 0.72em;
    text-transform: uppercase;
  }
  #localizationPanel.layout-classic .localization-table-body {
    max-height: min(28em, 52vh);
    overflow: auto;
  }
  #localizationPanel.layout-classic .localization-row {
    padding: 0.45em 0.5em;
    cursor: default;
  }
  #localizationPanel.layout-classic .localization-row:hover {
    background: transparent;
  }
  #localizationPanel.layout-classic .localization-kind-name {
    font-size: 1em;
  }
  #localizationPanel.layout-classic .localization-value,
  #localizationPanel.layout-classic .localization-source {
    font-size: 0.88em;
    font-weight: 400;
  }
  #localizationPanel.layout-classic .localization-key,
  #localizationPanel.layout-classic .localization-length,
  #localizationPanel.layout-classic .localization-badge {
    font-size: 0.72em;
  }
  #localizationPanel.layout-classic .localization-row .localization-actions {
    display: flex;
    flex-wrap: nowrap;
    justify-content: flex-end;
    gap: 0.15em;
    margin: 0;
  }
  #localizationPanel.layout-classic .localization-row .localization-actions button {
    padding: 0.2em 0.35em;
  }
  #localizationPanel.layout-classic .localization-pagination {
    padding: 0.55em 0 0.2em;
    font-size: 0.78em;
  }
  @media (max-width: 720px) {
    #localizationPanel.layout-classic .localization-toolbar {
      grid-template-columns: 1fr;
    }
    #localizationPanel.layout-classic .localization-stats {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    #localizationPanel.layout-classic .localization-table-head {
      display: none;
    }
    #localizationPanel.layout-classic .localization-row {
      grid-template-columns: 1fr;
      gap: 0.35em;
      padding: 0.6em 0;
    }
    #localizationPanel.layout-classic .localization-cell::before {
      content: attr(data-label) ": ";
      flex: 0 0 7.8em;
      color: #777184;
      font-size: 0.72em;
      font-weight: 700;
      text-transform: uppercase;
    }
    #localizationPanel.layout-classic .localization-kind {
      display: flex;
      align-items: baseline;
    }
    #localizationPanel.layout-classic .localization-kind::before {
      content: attr(data-label) ": ";
    }
    #localizationPanel.layout-classic .localization-row .localization-actions {
      justify-content: flex-start;
    }
  }
  @media (max-width: 480px) {
    #localizationPanel.layout-classic .localization-stats {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    #localizationPanel.layout-classic .localization-cell::before {
      flex-basis: 6.5em;
    }
  }
`;

const FONT_LABELS: Record<string, string> = {
  "song-ke": t("Song Seal"),
  "title-song": t("Display Song"),
  "wen-kai": t("Literary Kai"),
  "xing-shu": t("Running Script")
};

function displayModeLabel(mode: LocalizedNameDisplayMode): string {
  if (mode === "source") return t("Original");
  if (mode === "bilingual") return t("Bilingual");
  return t("Chinese");
}

function nameStyleCategoryLabel(category: ChineseNameStyleCategory): string {
  if (category === "classic") return t("Classic styles");
  return t("Other naming styles");
}

function nameStyleLabel(id: ChineseNameStyleId): string {
  switch (id) {
    case "western-medieval":
      return t("Western medieval");
    case "western-early-modern":
      return t("Western early modern");
    case "western-industrial":
      return t("Western industrial");
    case "western-modern":
      return t("Western modern");
    case "chinese-classical":
      return t("Chinese classical");
    case "chinese-early-modern":
      return t("Chinese early modern");
    case "chinese-modern":
      return t("Chinese modern");
    case "mixed-chinese-slavic":
      return t("Mixed Chinese and Slavic");
  }
}

function statusLabel(row: NameReviewRow): string {
  if (row.isConflict) return t("Conflict");
  if (row.isStale) return t("Stale");
  if (row.candidate?.status === "preview" && row.length.overHard) return t("Too long");
  if (row.isOverlong) return t("Long");
  if (row.candidate?.status === "confirmed") return t("Confirmed");
  if (row.candidate?.status === "preview") return t("Preview");
  return t("No suggestion");
}

function renderStats(stats: NameReviewStats): string {
  const entries: Array<[string, number, string]> = [
    [t("Total"), stats.total, "total"],
    [t("Confirmed"), stats.confirmed, "confirmed"],
    [t("Preview"), stats.preview, "preview"],
    [t("Stale"), stats.stale, "stale"],
    [t("Conflict"), stats.conflict, "conflict"],
    [t("No suggestion"), stats.missing, "missing"],
    [t("Long"), stats.overlong, "long"]
  ];
  return entries
    .map(
      ([label, value, kind]) =>
        `<div class="localization-stat localization-stat-${kind}"><strong>${value}</strong><span>${escapeHtml(label)}</span></div>`
    )
    .join("");
}

function renderPreviewNote(stats: NameReviewStats): string {
  if (!stats.preview) return "";
  return `<div class="localization-preview-note" id="localizationPreviewNote" role="note">${t(
    "Existing previews are kept. Switching style does not overwrite them; accept or regenerate explicitly."
  )}</div>`;
}

function hasReplaceablePreviews(rows: readonly NameReviewRow[]): boolean {
  return rows.some(row => row.candidate?.slot === "zhPreview" && row.canRegenerate);
}

function renderRow(row: NameReviewRow, selectedKey?: string): string {
  const suggestion = row.candidateText || "—";
  const status = statusLabel(row);
  const source = row.originalText || "—";
  const current = row.currentText || "—";
  const conflict = row.isConflict
    ? `<span class="localization-row-note">${escapeHtml(t("Shared with {{sources}}", { sources: row.conflictSources.join(", ") }))}</span>`
    : "";

  return /* html */ `
    <div
      class="localization-row ${row.isStale ? "is-stale" : ""} ${row.isConflict ? "is-conflict" : ""} ${row.key === selectedKey ? "is-selected" : ""}"
      data-key="${escapeHtml(row.key)}"
      role="button"
      tabindex="0"
      aria-selected="${row.key === selectedKey}"
    >
      <div class="localization-cell localization-kind" data-label="${t("Kind")}">
        <span class="localization-kind-name">${escapeHtml(row.kind)}</span>
        <span class="localization-key">${escapeHtml(row.key)}</span>
      </div>
      <div class="localization-cell" data-label="${t("Status")}">
        <span class="localization-badge localization-badge-${row.isConflict ? "conflict" : row.isStale ? "stale" : row.isOverlong ? "long" : row.candidate?.status || "empty"}">${escapeHtml(status)}</span>
        ${conflict}
      </div>
      <div class="localization-cell" data-label="${t("Current display")}">
        <span class="localization-value">${escapeHtml(current)}</span>
      </div>
      <div class="localization-cell" data-label="${t("Original")}">
        <span class="localization-source">${escapeHtml(source)}</span>
      </div>
      <div class="localization-cell" data-label="${t("Suggestion")}">
        <span class="localization-value">${escapeHtml(suggestion)}</span>
      </div>
    </div>
  `;
}

function renderTable(rows: NameReviewRow[], selectedKey?: string): string {
  if (!rows.length) {
    return `<div class="localization-empty">${t("No names match this filter.")}</div>`;
  }
  return /* html */ `
    <div class="localization-table-shell">
      <div class="localization-table-head" aria-hidden="true">
        <span>${t("Kind")}</span>
        <span>${t("Status")}</span>
        <span>${t("Current display")}</span>
        <span>${t("Original")}</span>
        <span>${t("Suggestion")}</span>
      </div>
      <div class="localization-table-body">${rows.map(row => renderRow(row, selectedKey)).join("")}</div>
    </div>
  `;
}

function renderReview(row: NameReviewRow | undefined): string {
  if (!row) return `<div class="localization-review is-empty">${t("No names match this filter.")}</div>`;

  const status = statusLabel(row);
  const canAccept = Boolean(
    row.candidate && row.candidate.status === "preview" && row.conflictSeverity !== "hard" && !row.isStale
  );
  const canClear = row.hasLocalizedName;
  const length = row.hasLocalizedName ? `${row.length.charCount}/${row.length.hardMax}` : "—";

  return /* html */ `
    <section class="localization-review" data-key="${escapeHtml(row.key)}">
      <div class="localization-review-head">
        <span>${escapeHtml(row.kind)}</span>
        <strong>${escapeHtml(row.currentText || row.originalText || row.key)}</strong>
        <span class="localization-badge localization-badge-${row.isConflict ? "conflict" : row.isStale ? "stale" : row.isOverlong ? "long" : row.candidate?.status || "empty"}">${escapeHtml(status)}</span>
        <span class="localization-length ${row.length.overHard ? "is-hard" : row.length.overSoft ? "is-soft" : ""}">${length}</span>
      </div>
      <div class="localization-review-values">
        <div><span>${t("Current display")}</span><strong>${escapeHtml(row.currentText || "—")}</strong></div>
        <div><span>${t("Original")}</span><strong>${escapeHtml(row.originalText || "—")}</strong></div>
        <div><span>${t("Suggestion")}</span><strong>${escapeHtml(row.candidateText || "—")}</strong></div>
      </div>
      <div class="localization-review-actions">
        <button type="button" class="icon-check-empty sideButton" data-action="accept" data-key="${escapeHtml(row.key)}" data-tip="${t("Accept")}" aria-label="${t("Accept")}" ${canAccept ? "" : "disabled"}></button>
        <button type="button" class="icon-pencil sideButton" data-action="edit" data-key="${escapeHtml(row.key)}" data-tip="${t("Edit")}" aria-label="${t("Edit")}"></button>
        <button type="button" class="icon-cw sideButton" data-action="regenerate" data-key="${escapeHtml(row.key)}" data-tip="${t("Regenerate")}" aria-label="${t("Regenerate")}" ${row.canRegenerate ? "" : "disabled"}></button>
        <button type="button" class="icon-trash-empty sideButton" data-action="clear" data-key="${escapeHtml(row.key)}" data-tip="${t("Clear")}" aria-label="${t("Clear")}" ${canClear ? "" : "disabled"}></button>
      </div>
    </section>
  `;
}

function getSelectedMode(): LocalizedNameDisplayMode {
  const value = options.map.localization.displayMode;
  return LOCALIZED_NAME_DISPLAY_MODES.includes(value as LocalizedNameDisplayMode)
    ? (value as LocalizedNameDisplayMode)
    : "zh";
}

function getSelectedNameStyle() {
  const value = options.map.localization.nameStyle;
  return isChineseNameStyleId(value) ? value : DEFAULT_CHINESE_NAME_STYLE_ID;
}

function refreshMap(): void {
  if (typeof pack !== "undefined" && pack.cells?.i?.length && findEl("viewbox")) {
    drawLabels();
  }
  if (is3dView()) void Controllers.View3d.redraw();
  announceLocalizationChanged();
}

function renderPanel(
  filter: ReviewFilter,
  page: number,
  nameStyleCategory: ChineseNameStyleCategory,
  message = "",
  forceLongNames = false,
  selectedKey?: string
): { page: number; totalPages: number; selectedKey?: string } {
  const root = ensureEl(PANEL_ID);
  root.classList.remove("layout-classic");
  root.classList.add("layout-refined");
  const rows = nameReview.rows();
  const stats = nameReview.stats(rows);
  const visibleRows = filterNameReviewRows(rows, filter);
  const totalPages = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const pageRows = visibleRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const selectedRow = pageRows.find(row => row.key === selectedKey) || pageRows[0];
  const mode = getSelectedMode();
  const mapFont = options.map.localization.mapFont;
  const nameStyle = getSelectedNameStyle();
  const categoryStyles = getChineseNameStylesByCategory(nameStyleCategory);
  const activeStyleInCategory = categoryStyles.some(style => style.id === nameStyle);
  const emptyCategory = categoryStyles.length === 0;
  const categoryPlaceholder = emptyCategory ? t("No other naming styles yet") : t("Select a naming style");
  const replacePreviewsDisabled = hasReplaceablePreviews(rows) ? "" : "disabled";

  root.innerHTML = /* html */ `
    <div class="localization-toolbar">
      <label class="localization-control">
        <span>${t("Display mode")}</span>
        <select id="localizationDisplayMode">
          ${LOCALIZED_NAME_DISPLAY_MODES.map(
            value =>
              `<option value="${value}" ${value === mode ? "selected" : ""}>${escapeHtml(displayModeLabel(value))}</option>`
          ).join("")}
        </select>
      </label>
      <label class="localization-control">
        <span>${t("Map font")}</span>
        <select id="localizationMapFont">
          ${CHINESE_MAP_FONTS.map(
            font =>
              `<option value="${font.id}" ${font.id === mapFont ? "selected" : ""}>${escapeHtml(FONT_LABELS[font.id] || font.label)}</option>`
          ).join("")}
        </select>
      </label>
      <label class="localization-control">
        <span>${t("Name style category")}</span>
        <select id="localizationNameStyleCategory">
          ${CHINESE_NAME_STYLE_CATEGORIES.map(
            category =>
              `<option value="${category}" ${category === nameStyleCategory ? "selected" : ""}>${escapeHtml(nameStyleCategoryLabel(category))}</option>`
          ).join("")}
        </select>
      </label>
      <label class="localization-control">
        <span>${t("Name style")}</span>
        <select id="localizationNameStyle" ${emptyCategory ? "disabled" : ""}>
          ${activeStyleInCategory ? "" : `<option value="" selected disabled>${escapeHtml(categoryPlaceholder)}</option>`}
          ${categoryStyles
            .map(
              style =>
                `<option value="${style.id}" ${style.id === nameStyle ? "selected" : ""}>${escapeHtml(nameStyleLabel(style.id))}</option>`
            )
            .join("")}
        </select>
      </label>
      <label class="localization-control">
        <span>${t("Filter")}</span>
        <select id="localizationFilter">
          <option value="all" ${filter === "all" ? "selected" : ""}>${t("All")}</option>
          <option value="stale" ${filter === "stale" ? "selected" : ""}>${t("Stale")}</option>
          <option value="conflict" ${filter === "conflict" ? "selected" : ""}>${t("Conflict")}</option>
          <option value="missing" ${filter === "missing" ? "selected" : ""}>${t("No suggestion")}</option>
          <option value="long" ${filter === "long" ? "selected" : ""}>${t("Long")}</option>
        </select>
      </label>
    </div>
    <div id="${STATUS_ID}" role="status" aria-live="polite">${escapeHtml(message)}</div>
    ${renderPreviewNote(stats)}
    <div class="localization-workspace">
      <aside class="localization-summary" aria-label="${t("Status")}">
        <div class="localization-summary-title">${t("Status")}</div>
        <div class="localization-stats">${renderStats(stats)}</div>
        <div class="localization-actions">
          <button type="button" id="localizationGenerateMissing">${t("Generate missing")}</button>
          <button type="button" id="localizationRegenerateLong">${t("Regenerate long names")}</button>
          <button type="button" id="localizationReplacePreviews" ${replacePreviewsDisabled}>${t("Replace all previews")}</button>
          <button type="button" id="localizationApplyPreviews">${t("Apply previews")}</button>
          <button type="button" id="localizationUndo" ${nameReview.canUndo() ? "" : "disabled"}>${t("Undo last batch")}</button>
          <button type="button" id="localizationGazetteer" data-tip="${t("Export a gazetteer for a novel, game or world bible")}">${t("Novel Gazetteer")}</button>
          <label class="localization-force">
            <input class="native" id="localizationForceLongNames" type="checkbox" ${forceLongNames ? "checked" : ""} />
            <span>${t("Force long names")}</span>
          </label>
        </div>
      </aside>
      <div class="localization-main">
        ${renderTable(pageRows, selectedRow?.key)}
        <div class="localization-pagination">
          <button type="button" data-page="${currentPage - 1}" ${currentPage <= 1 ? "disabled" : ""}>${t("Previous")}</button>
          <span>${t("Page {{page}} of {{total}}", { page: currentPage, total: totalPages })}</span>
          <button type="button" data-page="${currentPage + 1}" ${currentPage >= totalPages ? "disabled" : ""}>${t("Next")}</button>
        </div>
        ${renderReview(selectedRow)}
      </div>
    </div>
  `;
  return { page: currentPage, totalPages, selectedKey: selectedRow?.key };
}

function renderClassicRow(row: NameReviewRow): string {
  const suggestion = row.candidateText || "—";
  const status = statusLabel(row);
  const source = row.originalText || "—";
  const current = row.currentText || "—";
  const canAccept = Boolean(
    row.candidate && row.candidate.status === "preview" && row.conflictSeverity !== "hard" && !row.isStale
  );
  const canClear = row.hasLocalizedName;
  const length = row.hasLocalizedName
    ? `<span class="localization-length ${row.length.overHard ? "is-hard" : row.length.overSoft ? "is-soft" : ""}">${row.length.charCount}/${row.length.hardMax}</span>`
    : "";
  const conflict = row.isConflict
    ? `<span class="localization-row-note">${escapeHtml(t("Shared with {{sources}}", { sources: row.conflictSources.join(", ") }))}</span>`
    : "";

  return /* html */ `
    <div class="localization-row ${row.isStale ? "is-stale" : ""} ${row.isConflict ? "is-conflict" : ""}" data-key="${escapeHtml(row.key)}">
      <div class="localization-cell localization-kind" data-label="${t("Kind")}">
        <span class="localization-kind-name">${escapeHtml(row.kind)}</span>
        <span class="localization-key">${escapeHtml(row.key)}</span>
      </div>
      <div class="localization-cell" data-label="${t("Status")}">
        <span class="localization-badge localization-badge-${row.isConflict ? "conflict" : row.isStale ? "stale" : row.isOverlong ? "long" : row.candidate?.status || "empty"}">${escapeHtml(status)}</span>
        ${conflict}
      </div>
      <div class="localization-cell" data-label="${t("Current display")}">
        <span class="localization-value">${escapeHtml(current)}</span>
      </div>
      <div class="localization-cell" data-label="${t("Original")}">
        <span class="localization-source">${escapeHtml(source)}</span>
      </div>
      <div class="localization-cell" data-label="${t("Suggestion")}">
        <span class="localization-value">${escapeHtml(suggestion)}</span>
        ${length}
      </div>
      <div class="localization-cell localization-actions" data-label="${t("Actions")}">
        <button type="button" class="icon-check-empty sideButton" data-action="accept" data-key="${escapeHtml(row.key)}" data-tip="${t("Accept")}" aria-label="${t("Accept")}" ${canAccept ? "" : "disabled"}></button>
        <button type="button" class="icon-pencil sideButton" data-action="edit" data-key="${escapeHtml(row.key)}" data-tip="${t("Edit")}" aria-label="${t("Edit")}"></button>
        <button type="button" class="icon-cw sideButton" data-action="regenerate" data-key="${escapeHtml(row.key)}" data-tip="${t("Regenerate")}" aria-label="${t("Regenerate")}" ${row.canRegenerate ? "" : "disabled"}></button>
        <button type="button" class="icon-trash-empty sideButton" data-action="clear" data-key="${escapeHtml(row.key)}" data-tip="${t("Clear")}" aria-label="${t("Clear")}" ${canClear ? "" : "disabled"}></button>
      </div>
    </div>
  `;
}

function renderClassicTable(rows: NameReviewRow[]): string {
  if (!rows.length) return `<div class="localization-empty">${t("No names match this filter.")}</div>`;
  return /* html */ `
    <div class="localization-table-shell">
      <div class="localization-table-head" aria-hidden="true">
        <span>${t("Kind")}</span>
        <span>${t("Status")}</span>
        <span>${t("Current display")}</span>
        <span>${t("Original")}</span>
        <span>${t("Suggestion")}</span>
        <span>${t("Actions")}</span>
      </div>
      <div class="localization-table-body">${rows.map(renderClassicRow).join("")}</div>
    </div>
  `;
}

function renderClassicPanel(
  filter: ReviewFilter,
  page: number,
  nameStyleCategory: ChineseNameStyleCategory,
  message = "",
  forceLongNames = false
): { page: number; totalPages: number } {
  const root = ensureEl(PANEL_ID);
  const rows = nameReview.rows();
  const stats = nameReview.stats(rows);
  const visibleRows = filterNameReviewRows(rows, filter);
  const totalPages = Math.max(1, Math.ceil(visibleRows.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const pageRows = visibleRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const mode = getSelectedMode();
  const mapFont = options.map.localization.mapFont;
  const nameStyle = getSelectedNameStyle();
  const categoryStyles = getChineseNameStylesByCategory(nameStyleCategory);
  const activeStyleInCategory = categoryStyles.some(style => style.id === nameStyle);
  const emptyCategory = categoryStyles.length === 0;
  const categoryPlaceholder = emptyCategory ? t("No other naming styles yet") : t("Select a naming style");
  const replacePreviewsDisabled = hasReplaceablePreviews(rows) ? "" : "disabled";

  root.classList.remove("layout-refined");
  root.classList.add("layout-classic");
  root.innerHTML = /* html */ `
    <div class="localization-toolbar">
      <label class="localization-control">
        <span>${t("Display mode")}</span>
        <select id="localizationDisplayMode">
          ${LOCALIZED_NAME_DISPLAY_MODES.map(
            value =>
              `<option value="${value}" ${value === mode ? "selected" : ""}>${escapeHtml(displayModeLabel(value))}</option>`
          ).join("")}
        </select>
      </label>
      <label class="localization-control">
        <span>${t("Map font")}</span>
        <select id="localizationMapFont">
          ${CHINESE_MAP_FONTS.map(
            font =>
              `<option value="${font.id}" ${font.id === mapFont ? "selected" : ""}>${escapeHtml(FONT_LABELS[font.id] || font.label)}</option>`
          ).join("")}
        </select>
      </label>
      <label class="localization-control">
        <span>${t("Name style category")}</span>
        <select id="localizationNameStyleCategory">
          ${CHINESE_NAME_STYLE_CATEGORIES.map(
            category =>
              `<option value="${category}" ${category === nameStyleCategory ? "selected" : ""}>${escapeHtml(nameStyleCategoryLabel(category))}</option>`
          ).join("")}
        </select>
      </label>
      <label class="localization-control">
        <span>${t("Name style")}</span>
        <select id="localizationNameStyle" ${emptyCategory ? "disabled" : ""}>
          ${activeStyleInCategory ? "" : `<option value="" selected disabled>${escapeHtml(categoryPlaceholder)}</option>`}
          ${categoryStyles
            .map(
              style =>
                `<option value="${style.id}" ${style.id === nameStyle ? "selected" : ""}>${escapeHtml(nameStyleLabel(style.id))}</option>`
            )
            .join("")}
        </select>
      </label>
      <label class="localization-control">
        <span>${t("Filter")}</span>
        <select id="localizationFilter">
          <option value="all" ${filter === "all" ? "selected" : ""}>${t("All")}</option>
          <option value="stale" ${filter === "stale" ? "selected" : ""}>${t("Stale")}</option>
          <option value="conflict" ${filter === "conflict" ? "selected" : ""}>${t("Conflict")}</option>
          <option value="missing" ${filter === "missing" ? "selected" : ""}>${t("No suggestion")}</option>
          <option value="long" ${filter === "long" ? "selected" : ""}>${t("Long")}</option>
        </select>
      </label>
    </div>
    <div class="localization-stats">${renderStats(stats)}</div>
    <div class="localization-actions">
      <button type="button" id="localizationGenerateMissing">${t("Generate missing")}</button>
      <button type="button" id="localizationRegenerateLong">${t("Regenerate long names")}</button>
      <button type="button" id="localizationReplacePreviews" ${replacePreviewsDisabled}>${t("Replace all previews")}</button>
      <button type="button" id="localizationApplyPreviews">${t("Apply previews")}</button>
      <button type="button" id="localizationUndo" ${nameReview.canUndo() ? "" : "disabled"}>${t("Undo last batch")}</button>
      <button type="button" id="localizationGazetteer" data-tip="${t("Export a gazetteer for a novel, game or world bible")}">${t("Novel Gazetteer")}</button>
      <label class="localization-force">
        <input class="native" id="localizationForceLongNames" type="checkbox" ${forceLongNames ? "checked" : ""} />
        <span>${t("Force long names")}</span>
      </label>
    </div>
    <div id="${STATUS_ID}" role="status" aria-live="polite">${escapeHtml(message)}</div>
    ${renderPreviewNote(stats)}
    ${renderClassicTable(pageRows)}
    <div class="localization-pagination">
      <button type="button" data-page="${currentPage - 1}" ${currentPage <= 1 ? "disabled" : ""}>${t("Previous")}</button>
      <span>${t("Page {{page}} of {{total}}", { page: currentPage, total: totalPages })}</span>
      <button type="button" data-page="${currentPage + 1}" ${currentPage >= totalPages ? "disabled" : ""}>${t("Next")}</button>
    </div>
  `;
  return { page: currentPage, totalPages };
}

function bindStyle(): void {
  if (findEl(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = /* css */ `
    .dialog-window.localization-dialog .dialog-titlebar {
      padding: 0.28em 0.7em;
      font-size: 1.55em;
    }
    .dialog-window.localization-dialog > .dialog-content {
      padding: 0.3em 0.55em 0.45em;
    }
    #localizationPanel {
      --localization-line: color-mix(in srgb, var(--dark-solid) 18%, transparent);
      display: flex;
      flex-direction: column;
      box-sizing: border-box;
      width: 100%;
      height: 100%;
      min-height: 0;
      min-width: 0;
      color: #30343b;
      user-select: text;
      font: 1em/1.4 var(--sans-serif);
    }
    #localizationPanel button,
    #localizationPanel select {
      font-family: var(--sans-serif);
    }
    #localizationPanel .localization-toolbar {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      flex: none;
      column-gap: 0.15em;
      row-gap: 0.3em;
      align-items: start;
      padding-bottom: 0.3em;
    }
    #localizationPanel .localization-control {
      display: grid;
      gap: 0.32em;
      min-width: 0;
    }
    #localizationPanel .localization-control > span {
      color: #5d596c;
      font-size: 1em;
      font-weight: 400;
      line-height: 1.2;
      text-transform: uppercase;
      letter-spacing: 0;
    }
    #localizationPanel select {
      min-width: 0;
      width: 100%;
      min-height: 2.8em;
      padding: 0.5em 0.25em;
      background: #fff;
      font-size: 1.2em;
      font-weight: 400;
    }
    #localizationPanel .localization-actions {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      grid-auto-rows: auto;
      flex: none;
      gap: 0;
      min-height: 0;
      margin: 0;
      border-top: 1px solid var(--localization-line);
    }
    #localizationPanel .localization-actions button {
      display: flex;
      align-items: center;
      box-sizing: border-box;
      width: 100%;
      height: 2em;
      min-height: 2em;
      padding: 0 0.6em;
      border: 0;
      border-bottom: 1px solid #b9b4c3;
      background: color-mix(in srgb, var(--header) 9%, white);
      color: #3e3948;
      cursor: pointer;
      font-size: 1.22em;
      font-weight: 700;
      line-height: 1.25;
      text-align: left;
    }
    #localizationPanel .localization-actions button:nth-of-type(-n + 4) {
      box-shadow: inset 0.24em 0 0 var(--header);
      background: color-mix(in srgb, var(--header) 18%, white);
      color: #332c3f;
      font-weight: 800;
    }
    #localizationPanel .localization-actions button:hover:not(:disabled) {
      background: color-mix(in srgb, var(--header) 26%, white);
    }
    #localizationPanel .localization-actions button:disabled,
    #localizationPanel .localization-actions button[disabled] {
      cursor: default;
      opacity: 0.45;
    }
    #localizationPanel .localization-force {
      display: flex;
      align-items: center;
      box-sizing: border-box;
      gap: 0.3em;
      height: 2.45em;
      min-height: 2.45em;
      padding: 0 0.6em;
      border-bottom: 1px solid var(--localization-line);
      background: color-mix(in srgb, var(--bg-light) 82%, white);
      color: #5d596c;
      font-size: 1em;
      font-weight: 700;
    }
    #localizationPanel #${STATUS_ID} {
      min-height: 1.35em;
      flex: none;
      margin-bottom: 0.3em;
      color: #625d6d;
      font-size: 0.8em;
    }
    #localizationPanel .localization-preview-note {
      padding: 0.45em 0.7em;
      border-left: 3px solid #b88a45;
      background: #fff8e8;
      color: #5f4728;
      font-size: 0.78em;
      line-height: 1.4;
    }
    #localizationPanel .localization-workspace {
      display: grid;
      grid-template-columns: minmax(11em, 0.25fr) minmax(0, 1fr);
      flex: 1;
      gap: 0.55em;
      min-height: 0;
    }
    #localizationPanel .localization-summary {
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
      border: 1px solid var(--localization-line);
      background: color-mix(in srgb, var(--bg-light) 78%, white);
      scrollbar-width: thin;
    }
    #localizationPanel .localization-summary-title {
      flex: none;
      padding: 0.55em 0.5em;
      border-bottom: 1px solid var(--localization-line);
      background: color-mix(in srgb, var(--bg-light) 92%, white);
      color: #625d6d;
      font-size: 0.76em;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    #localizationPanel .localization-stats {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: none;
      flex: 0 0 auto;
      gap: 0.18em;
      padding: 0.3em 0.35em;
      min-height: 0;
      overflow: visible;
    }
    #localizationPanel .localization-stat {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      gap: 0.45em;
      align-items: center;
      min-width: 0;
      min-height: 2em;
      padding: 0.24em 0.45em;
      border: 1px solid var(--localization-line);
      background: #fff;
    }
    #localizationPanel .localization-stat strong {
      min-width: 1.4em;
      font-size: 1.3em;
      line-height: 1;
      text-align: right;
    }
    #localizationPanel .localization-stat span {
      min-width: 0;
      color: #625d6d;
      font-size: 0.76em;
      font-weight: 700;
      text-align: right;
    }
    #localizationPanel .localization-main {
      display: grid;
      grid-template-rows: minmax(9em, 1fr) auto minmax(8.5em, auto);
      min-width: 0;
      min-height: 0;
      gap: 0.35em;
    }
    #localizationPanel .localization-table-shell {
      min-width: 0;
      min-height: 0;
      overflow: auto;
      border: 1px solid var(--localization-line);
      background: #fff;
      scrollbar-width: none;
    }
    #localizationPanel .localization-table-shell::-webkit-scrollbar {
      display: none;
    }
    #localizationPanel .localization-table-head,
    #localizationPanel .localization-row {
      display: grid;
      grid-template-columns: minmax(7.5em, 0.9fr) minmax(6.5em, 0.65fr) minmax(11em, 1.25fr) minmax(11em, 1.25fr) minmax(8.5em, 0.95fr);
      gap: 0.45em;
      align-items: center;
      min-width: 54em;
    }
    #localizationPanel .localization-table-head {
      position: sticky;
      z-index: 2;
      top: 0;
      padding: 0.3em 0.5em;
      border-bottom: 1px solid var(--localization-line);
      background: color-mix(in srgb, var(--bg-light) 90%, white);
      color: #625d6d;
      font-size: 1.05em;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0;
    }
    #localizationPanel .localization-row {
      padding: 0.32em 0.5em;
      border-bottom: 1px solid var(--localization-line);
      cursor: pointer;
    }
    #localizationPanel .localization-row:hover {
      background: color-mix(in srgb, var(--header) 8%, transparent);
    }
    #localizationPanel .localization-row.is-selected {
      box-shadow: inset 0.22em 0 0 var(--header);
      background: color-mix(in srgb, var(--header) 12%, transparent);
    }
    #localizationPanel .localization-row.is-stale {
      background: color-mix(in srgb, #d49b36 8%, transparent);
    }
    #localizationPanel .localization-row.is-conflict {
      background: color-mix(in srgb, #bf4b54 8%, transparent);
    }
    #localizationPanel .localization-cell {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.2em;
      min-width: 0;
    }
    #localizationPanel .localization-kind {
      display: grid;
      gap: 0.1em;
    }
    #localizationPanel .localization-kind-name,
    #localizationPanel .localization-value,
    #localizationPanel .localization-source {
      overflow-wrap: anywhere;
    }
    #localizationPanel .localization-kind-name {
      font-size: 1.55em;
      font-weight: 700;
      line-height: 1.15;
    }
    #localizationPanel .localization-key {
      color: #777184;
      font: 700 1.05em/1.15 var(--monospace);
    }
    #localizationPanel .localization-value {
      font-size: 1.5em;
      font-weight: 700;
      line-height: 1.2;
    }
    #localizationPanel .localization-source {
      color: #5c5668;
      font-size: 1.5em;
      font-weight: 700;
      line-height: 1.2;
    }
    #localizationPanel .localization-length {
      color: #625d6d;
      font: 700 0.92em var(--monospace);
    }
    #localizationPanel .localization-length.is-soft {
      color: #8a5a16;
      font-weight: 700;
    }
    #localizationPanel .localization-length.is-hard {
      color: #8e2f39;
      font-weight: 700;
    }
    #localizationPanel .localization-badge {
      display: inline-block;
      padding: 0.12em 0.35em;
      border: 1px solid var(--localization-line);
      color: #625d6d;
      font-size: 1.02em;
      font-weight: 700;
    }
    #localizationPanel .localization-badge-confirmed { color: #2b6e4e; border-color: #7eb59a; }
    #localizationPanel .localization-badge-preview { color: #735a22; border-color: #d5b96d; }
    #localizationPanel .localization-badge-stale { color: #8a5a16; border-color: #d49b36; }
    #localizationPanel .localization-badge-conflict { color: #8e2f39; border-color: #bf4b54; }
    #localizationPanel .localization-badge-long { color: #8a5a16; border-color: #d49b36; }
    #localizationPanel .localization-row-note {
      flex-basis: 100%;
      color: #8e2f39;
      font-size: 1em;
      font-weight: 700;
    }
    #localizationPanel .localization-empty {
      padding: 1.2em 0;
      color: #777184;
      text-align: center;
    }
    #localizationPanel .localization-pagination {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.6em;
      padding: 0.15em 0;
      color: #625d6d;
      font-size: 1.05em;
    }
    #localizationPanel .localization-pagination button {
      padding: 0.2em 0.5em;
      border: 1px solid #b9b4c3;
      background: #f7f6f9;
    }
    #localizationPanel .localization-review {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-rows: auto 1fr;
      align-items: center;
      gap: 0.3em 0.8em;
      min-width: 0;
      min-height: 8.5em;
      padding: 0.45em 0.6em;
      border: 1px solid var(--localization-line);
      background: color-mix(in srgb, var(--bg-light) 76%, white);
    }
    #localizationPanel .localization-review.is-empty {
      display: block;
      color: #777184;
      font-size: 0.8em;
    }
    #localizationPanel .localization-review-head {
      display: flex;
      grid-column: 1;
      align-items: center;
      gap: 0.45em;
      min-width: 0;
    }
    #localizationPanel .localization-review-head > span:first-child {
      flex: none;
      color: #625d6d;
      font-size: 1.02em;
      font-weight: 700;
      text-transform: uppercase;
    }
    #localizationPanel .localization-review-head > strong {
      min-width: 0;
      overflow: hidden;
      font-size: 1.5em;
      font-weight: 700;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    #localizationPanel .localization-review-values {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 0.55em;
      min-width: 0;
    }
    #localizationPanel .localization-review-values > div {
      display: grid;
      gap: 0.08em;
      min-width: 0;
    }
    #localizationPanel .localization-review-values span {
      color: #6c6679;
      font-size: 1.05em;
      font-weight: 700;
      text-transform: uppercase;
    }
    #localizationPanel .localization-review-values strong {
      overflow: hidden;
      font-size: 1.4em;
      font-weight: 700;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    #localizationPanel .localization-review-actions {
      display: grid;
      grid-column: 2;
      grid-row: 1 / 3;
      grid-template-columns: repeat(2, 3.5em);
      grid-template-rows: repeat(2, 3.5em);
      align-content: center;
      justify-content: end;
      align-self: center;
      gap: 0.3em;
      padding-left: 0.35em;
    }
    #localizationPanel .localization-review-actions button {
      display: grid;
      width: 100%;
      height: 100%;
      min-height: 0;
      place-items: center;
      padding: 0;
      font-size: 1.15em;
    }
    @media (max-width: 720px) {
      #localizationPanel .localization-toolbar {
        grid-template-columns: 1fr;
      }
      #localizationPanel .localization-workspace {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: none;
        overflow: auto;
      }
      #localizationPanel .localization-summary {
        max-height: none;
        min-height: auto;
        overflow: visible;
      }
      #localizationPanel .localization-stats {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-template-rows: none;
        flex: none;
        overflow: visible;
      }
      #localizationPanel .localization-stat:last-child {
        grid-column: 1 / -1;
      }
      #localizationPanel .localization-actions {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-auto-rows: auto;
        flex: none;
      }
      #localizationPanel .localization-actions button,
      #localizationPanel .localization-force {
        border-right: 1px solid #b9b4c3;
      }
      #localizationPanel .localization-main {
        grid-template-rows: minmax(9em, 1fr) auto minmax(8em, auto);
        min-height: 24em;
      }
      #localizationPanel .localization-table-head {
        display: none;
      }
      #localizationPanel .localization-row {
        grid-template-columns: 1fr;
        gap: 0.35em;
        min-width: 0;
        padding: 0.6em 0;
      }
      #localizationPanel .localization-cell::before {
        content: attr(data-label) ": ";
        flex: 0 0 7.8em;
        color: #777184;
        font-size: 0.72em;
        font-weight: 700;
        text-transform: uppercase;
      }
      #localizationPanel .localization-kind {
        display: flex;
        align-items: baseline;
      }
      #localizationPanel .localization-kind::before {
        content: attr(data-label) ": ";
      }
      #localizationPanel .localization-actions {
        justify-content: flex-start;
      }
      #localizationPanel .localization-review {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto;
      }
      #localizationPanel .localization-review-head,
      #localizationPanel .localization-review-values {
        grid-column: 1;
        grid-row: auto;
      }
      #localizationPanel .localization-review-values {
        grid-template-columns: minmax(0, 1fr);
      }
      #localizationPanel .localization-review-actions {
        grid-column: 1;
        grid-row: auto;
        justify-content: start;
      }
    }
    @media (max-width: 480px) {
      #localizationPanel .localization-cell::before {
        flex-basis: 6.5em;
      }
    }
  ${CLASSIC_LOCALIZATION_STYLE}`;
  document.head.append(style);
}

class LocalizationPanelController {
  private filter: ReviewFilter = "all";
  private page = 1;
  private forceLongNames = false;
  private nameStyleCategory?: ChineseNameStyleCategory;
  private selectedKey?: string;
  private root?: HTMLElement;
  private abortController?: AbortController;

  open(): void {
    bindStyle();
    if (!this.root?.isConnected) {
      let root = findEl<HTMLElement>(PANEL_ID);
      if (!root) {
        root = document.createElement("div");
        root.id = PANEL_ID;
        ensureEl("dialogs").append(root);
      }
      this.root = root;
      this.bindEvents();
    }
    this.page = 1;
    this.selectedKey = undefined;
    this.nameStyleCategory = resolveChineseNameStyle(options.map.localization.nameStyle).category;
    this.render();
    Dialog.open(PANEL_ID, {
      title: t("Deep Localization"),
      width: "min(76em, calc(100vw - 2em))",
      height: Math.max(240, Math.min(700, window.innerHeight - 40)),
      resizable: true,
      closeOnEscape: true,
      className: document.documentElement.dataset.uiVariant === "classic" ? "" : "localization-dialog",
      onClose: () => {
        this.abortController?.abort();
        this.abortController = undefined;
        this.root = undefined;
      }
    });
  }

  close(): void {
    Dialog.close(PANEL_ID);
  }

  refreshVariant(): void {
    if (!this.root?.isConnected) return;
    const classic = document.documentElement.dataset.uiVariant === "classic";
    this.root.closest(".dialog-window")?.classList.toggle("localization-dialog", !classic);
    this.selectedKey = undefined;
    this.render();
  }

  private bindEvents(): void {
    const root = this.root;
    if (!root) return;
    this.abortController?.abort();
    this.abortController = new AbortController();
    const listenerOptions = { signal: this.abortController.signal };

    root.addEventListener(
      "change",
      event => {
        const target = event.target as HTMLSelectElement;
        if (target.id === "localizationDisplayMode") {
          const mode = target.value as LocalizedNameDisplayMode;
          if (!LOCALIZED_NAME_DISPLAY_MODES.includes(mode)) return;
          options.map.localization.displayMode = mode;
          Options.save();
          refreshMap();
          this.render(t("Display mode updated"));
        } else if (target.id === "localizationMapFont" && isChineseMapFontId(target.value)) {
          options.map.localization.mapFont = target.value;
          Options.save();
          refreshMap();
          this.render(t("Map font updated"));
        } else if (target.id === "localizationNameStyleCategory" && isChineseNameStyleCategory(target.value)) {
          this.nameStyleCategory = target.value;
          this.page = 1;
          this.selectedKey = undefined;
          this.render(getChineseNameStylesByCategory(target.value).length ? "" : t("No other naming styles yet"));
        } else if (target.id === "localizationNameStyle" && isChineseNameStyleId(target.value)) {
          options.map.localization.nameStyle = target.value;
          this.nameStyleCategory = resolveChineseNameStyle(target.value).category;
          Options.save();
          this.render(t("Name style updated. Existing previews and confirmed names were not changed."));
        } else if (target.id === "localizationFilter" && FILTERS.includes(target.value as ReviewFilter)) {
          this.filter = target.value as ReviewFilter;
          this.page = 1;
          this.render();
        } else if (target.id === "localizationForceLongNames") {
          this.forceLongNames = (target as unknown as HTMLInputElement).checked;
          this.render();
        }
      },
      listenerOptions
    );

    root.addEventListener(
      "click",
      event => {
        const action = (event.target as Element).closest<HTMLElement>("[data-action]");
        if (action) {
          this.runRowAction(action.dataset.action || "", action.dataset.key || "");
          return;
        }
        const row = (event.target as Element).closest<HTMLElement>(".localization-row");
        if (row?.dataset.key && this.root?.classList.contains("layout-refined")) {
          this.selectedKey = row.dataset.key;
          this.render();
          return;
        }
        const pageButton = (event.target as Element).closest<HTMLElement>("[data-page]");
        if (pageButton && !(pageButton as HTMLButtonElement).disabled) {
          this.page = Number(pageButton.dataset.page);
          this.render();
          return;
        }
        const id = (event.target as HTMLElement).id;
        if (id === "localizationGenerateMissing") this.generateMissing();
        else if (id === "localizationRegenerateLong") this.regenerateLong();
        else if (id === "localizationReplacePreviews") this.replacePreviews();
        else if (id === "localizationApplyPreviews") this.applyPreviews();
        else if (id === "localizationUndo") this.undoLastBatch();
        else if (id === "localizationGazetteer") NovelGazetteer.open();
      },
      listenerOptions
    );

    root.addEventListener(
      "keydown",
      event => {
        const row = (event.target as Element).closest<HTMLElement>(".localization-row");
        if (!row?.dataset.key || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
        this.selectedKey = row.dataset.key;
        this.render();
      },
      listenerOptions
    );
  }

  private render(message = ""): void {
    if (!this.root?.isConnected) return;
    this.nameStyleCategory ??= resolveChineseNameStyle(options.map.localization.nameStyle).category;
    if (document.documentElement.dataset.uiVariant === "classic") {
      const result = renderClassicPanel(this.filter, this.page, this.nameStyleCategory, message, this.forceLongNames);
      this.page = result.page;
      this.selectedKey = undefined;
      return;
    }

    const result = renderPanel(
      this.filter,
      this.page,
      this.nameStyleCategory,
      message,
      this.forceLongNames,
      this.selectedKey
    );
    this.page = result.page;
    this.selectedKey = result.selectedKey;
  }

  private runRowAction(action: string, key: string): void {
    const row = nameReview.rows().find(candidate => candidate.key === key);
    if (!row) return;
    if (action === "accept") {
      const changed = nameReview.accept(row, { forceLongNames: true });
      if (changed) refreshMap();
      this.render(changed ? t("Name accepted") : t("This name is not ready to accept"));
    } else if (action === "edit") {
      Dialog.prompt(
        t("Enter a reviewed Chinese name"),
        { default: row.candidateText || row.currentText, required: true },
        value => {
          if (nameReview.edit(row, value)) {
            refreshMap();
            this.render(t("Name edited"));
          }
        }
      );
    } else if (action === "regenerate") {
      const changed = nameReview.regenerate(row);
      if (changed) refreshMap();
      this.render(changed ? t("New preview generated") : t("This name cannot be regenerated"));
    } else if (action === "clear") {
      const changed = nameReview.clear(row);
      if (changed) refreshMap();
      this.render(changed ? t("Chinese name cleared") : t("Nothing to clear"));
    }
  }

  private generateMissing(): void {
    const result = nameReview.generateMissing();
    if (result.changed) refreshMap();
    this.render(
      result.changed ? t("Generated {{count}} previews", { count: result.changed }) : t("No missing names to generate")
    );
  }

  private applyPreviews(): void {
    const result = nameReview.applyPreviews(undefined, { forceLongNames: this.forceLongNames });
    if (result.changed) refreshMap();
    this.render(
      result.changed
        ? result.skippedLong
          ? t("Applied {{count}} previews; skipped {{skipped}} over the hard limit", {
              count: result.changed,
              skipped: result.skippedLong
            })
          : t("Applied {{count}} previews", { count: result.changed })
        : result.skippedLong
          ? t("Skipped {{count}} names over the hard limit", { count: result.skippedLong })
          : t("No eligible previews to apply")
    );
  }

  private regenerateLong(): void {
    const result = nameReview.regenerateLong();
    if (result.changed) refreshMap();
    this.render(
      result.changed
        ? t("Regenerated {{count}} long-name previews", { count: result.changed })
        : t("No long names need regeneration")
    );
  }

  private replacePreviews(): void {
    const result = nameReview.regenerateStylePreviews();
    if (result.changed) refreshMap();
    this.render(
      result.changed ? t("Replaced {{count}} previews", { count: result.changed }) : t("No previews to replace")
    );
  }

  private undoLastBatch(): void {
    const changed = nameReview.undo();
    if (changed) refreshMap();
    this.render(changed ? t("Last batch undone") : t("No batch to undo"));
  }
}

window.addEventListener("map:generated", () => nameReview.discardPendingBatch());
window.addEventListener("ui:variant-changed", () => LocalizationPanel.refreshVariant());

export const LocalizationPanel = new LocalizationPanelController();
