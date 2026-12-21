// The collapsible panel on the right and the sticked menu below it
import { showExportPane, showLoadPane, showSavePane } from "@/app/chrome/io-panes";
import { regeneratePrompt } from "@/app/lifecycle";
import { Controllers } from "@/controllers";
import { ARROW_TIP_KEY } from "@/services/versioning";
import { makeDraggable } from "@/ui/draggable";
import { resetZoom } from "@/ui/map/zoom";
import { StatusLine } from "@/ui/status-line";
import { changeViewMode } from "@/ui/view-mode-switch";
import { addStyle, ensureEl, findEl } from "@/utils/node-utils";

addStyle(
  "options-panel",
  /* css */ `
  #optionsContainer {
    user-select: none;
  }

  #collapsible {
    margin: 11px;
    border: 0;
    position: absolute;
    z-index: 2;
    display: grid;
    grid-template-columns: 2fr 7fr;
  }

  #optionsTrigger {
    padding: 0.6em 0.45em;
  }

  #optionsTrigger.glow {
    animation: glowing 3s infinite ease-in-out;
  }

  @keyframes glowing {
    0% { box-shadow: 0 0 1px #f44336; }
    50% { box-shadow: 0 0 10px #f44336; }
    100% { box-shadow: 0 0 1px #f44336; }
  }

  @media (max-width: 600px) {
    #optionsTrigger {
      font-size: 2em;
      padding: 0;
      width: 1.3em;
      height: 1.6em;
      border: solid 1px #5e4fa2;
    }
  }

  #options {
    position: absolute;
    font-family: var(--monospace);
    border: solid 1px #5e4fa2;
    margin: 10px;
    padding-bottom: 0.3em;
    background: var(--bg-light);
  }

  #options .drag-trigger {
    border-left: 1em solid transparent;
    border-right: 1em solid #000;
    border-top: 1em solid transparent;
    position: absolute;
    right: -1px;
    bottom: -1px;
    opacity: 0.3;
    touch-action: none; /* a drag, not a scroll */
  }

  #options .drag-trigger:hover {
    cursor: move;
    opacity: 0.6;
  }

  div.tab > button#optionsHide {
    width: auto;
    font-family: var(--sans-serif);
    padding: 0.6em 0.45em;
  }

  #options input,
  #options select,
  #options button {
    font-family: var(--monospace);
  }

  #localizationTab {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.25em;
    padding-inline: 0.45em;
  }

  #localizationTab > .icon-globe {
    font-size: 0.9em;
  }

  #options p {
    font-style: italic;
    font-weight: bold;
    margin: 0.8em 0 0 0;
  }

  #options .tip {
    color: #444;
    font-size: 0.9em;
    font-family: sans-serif;
    font-style: italic;
    margin-left: 0.5em;
  }

  #aboutContent {
    text-align: justify;
  }

  #aboutContent p {
    font-weight: normal;
    font-style: normal;
  }

  #aboutContent .aboutActions {
    display: flex;
    gap: 0.5em;
    margin: 0.8em 0 0.4em 0;
  }

  #aboutContent ul.share-buttons {
    margin: 4px 0 0 0;
    padding-left: 8%;
  }

  #aboutContent ul.share-buttons li {
    float: left;
    width: 16%;
    list-style-type: none;
    text-align: center;
  }

  #aboutContent ul.share-buttons img {
    width: 2em;
  }

  #aboutContent a {
    color: #1d1b1c;
    font-weight: bold;
    text-decoration: underline;
  }

  :root[data-ui-variant="refined"] #aboutContent {
    font-size: 1.2em;
  }

  :root[data-ui-variant="refined"] #aboutContent .editionCard {
    display: flex;
    align-items: center;
    gap: 0.75em;
    margin: 0 0 0.65em;
    padding: 0.75em 0.8em;
    border: 1px solid color-mix(in srgb, var(--dark-solid) 24%, transparent);
    background: color-mix(in srgb, var(--bg-light) 86%, white);
    text-align: left;
  }

  :root[data-ui-variant="refined"] #aboutContent .editionLogo {
    position: relative;
    flex: none;
    width: 3.6em;
    height: 3.6em;
  }

  :root[data-ui-variant="refined"] #aboutContent .editionLogo img {
    width: 100%;
    height: 100%;
    border: 1px solid color-mix(in srgb, var(--dark-solid) 32%, transparent);
    border-radius: 0.35em;
    object-fit: cover;
  }

  :root[data-ui-variant="refined"] #aboutContent .editionLogo span {
    position: absolute;
    right: -0.3em;
    bottom: -0.25em;
    padding: 0.08em 0.28em;
    border: 1px solid #ffffff;
    border-radius: 0.2em;
    background: var(--header);
    color: #ffffff;
    font: 700 0.62em/1.2 var(--sans-serif);
  }

  :root[data-ui-variant="refined"] #aboutContent .editionCard strong {
    display: block;
    margin-bottom: 0.18em;
    font-size: 1.05em;
  }

  :root[data-ui-variant="refined"] #aboutContent .editionCard p,
  :root[data-ui-variant="refined"] #aboutContent .maintainerNotice p {
    margin: 0;
    color: #4f4a55;
    font-size: 0.9em;
    line-height: 1.45;
  }

  :root[data-ui-variant="refined"] #aboutContent .maintainerNotice p {
    user-select: text;
  }

  :root[data-ui-variant="refined"] #aboutContent .maintainerNotice p strong {
    color: #40394a;
  }

  :root[data-ui-variant="refined"] #aboutContent .maintainerNotice {
    display: grid;
    gap: 0.22em;
    margin: 0 0 0.9em;
    padding: 0.6em 0.75em;
    border-left: 3px solid var(--header);
    background: color-mix(in srgb, var(--header) 8%, transparent);
    text-align: left;
  }

  :root[data-ui-variant="refined"] #aboutContent .maintainerNotice > span {
    color: #5d596c;
    font: 700 0.78em/1.3 var(--sans-serif);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  #optionsContent span {
    font-size: 0.9em;
  }

  #options i {
    color: #31272c;
    font-size: 0.85em;
    cursor: pointer;
  }

  #options input[type="color"] {
    width: 2em;
    height: 1em;
    border: 0;
    padding: 1px;
  }

  #options select {
    height: 1.5em;
    border: 0;
    cursor: pointer;
    font-size: smaller;
    width: 100%;
  }

  #options input[type="text"] {
    border: 0px;
    width: 62%;
    font-size: smaller;
  }

  #options output {
    text-align: right;
    font-size: smaller;
    white-space: nowrap;
  }

  #options input[type="number"] {
    font-size: 0.8em;
    border: 0;
    text-align: right;
    background-color: transparent;
    width: 3.3em;
    appearance: textfield;
    -moz-appearance: textfield;
  }

  #options input[type="number"]::-webkit-inner-spin-button,
  #options input[type="number"]::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  #options input[type="number"]:hover {
    outline: 1px solid var(--dark-solid);
  }

  #options input.paired {
    text-align: center;
    background-color: white;
  }

  #options input.long {
    width: 100%;
    background-color: white;
    text-align: left;
  }

  #options input[type="range"] {
    width: 100%;
    height: 8px;
    background: 0;
    appearance: none;
    margin-left: 0;
    border: 0;
    padding: 0;
  }

  #options input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    border-radius: 15%;
    width: 0.91em;
    height: 0.91em;
    background: var(--light-solid);
    border: 1px solid var(--dark-solid);
    cursor: pointer;
    margin-top: -0.4em;
    box-shadow: 0.5px 0.5px 0px var(--dark-solid);
  }

  #options input[type="range"]::-moz-range-thumb {
    -moz-appearance: none;
    border-radius: 15%;
    width: 0.73em;
    height: 0.73em;
    background: var(--light-solid);
    border: 1px solid var(--dark-solid);
    cursor: pointer;
    box-shadow: 0.5px 0.5px 0px var(--dark-solid);
  }

  #options input[type="range"]::-webkit-slider-runnable-track {
    height: 2px;
    background: #ffffff;
  }

  #options input[type="range"]::-moz-range-track {
    -moz-appearance: none;
    background-color: #ffffff;
    height: 2px;
  }

  #options .head {
    display: flex;
    align-items: center;
    gap: 0.4em;
    margin: 0.3em 0;
  }

  #options .head > p {
    flex: 0 0 8.5em;
    margin: 0;
  }

  #options .head > select {
    flex: 1 1 auto;
    min-width: 0;
  }

  #options .head > button.sideButton {
    flex: none;
    margin-block: 0;
  }

  /* .tabcontent rules stay unscoped: the tabs' own id rules (#stylePreset…) must keep beating them */
  .tabcontent {
    display: none;
    padding: 0 12px 2px 12px;
    opacity: 0.9;
  }

  .tabcontent button {
    background-color: var(--bg-lighter);
    border: none;
    padding: 0.45em 0.75em;
    margin: 0.35em 0;
    transition: 0.1s;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .tabcontent button.pressed {
    background-color: var(--header);
    font-style: italic;
  }

  .tabcontent button:hover {
    background-color: var(--header);
  }

  .tabcontent button.sideButton {
    border-radius: 15%;
    font-size: 0.8em;
    margin-block: -1em;
  }

  #styleContent button:active {
    transform: translate(0px, 1px);
  }

  #toolsContent button {
    padding: 0.35em 0;
    margin: 0.16em 0.12em;
    white-space: normal;
    hyphens: auto;
  }

  #toolsContent > .grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    margin: 0.2em 0;
  }

  #toolsContent .separator {
    display: flex;
    align-items: center;
    text-align: center;
    font-style: italic;
    font-weight: bold;
    color: #222;
    margin: 0.8em 0 0 0;
  }

  #toolsContent .separator::before,
  #toolsContent .separator::after {
    content: "";
    flex: 1;
    border-bottom: 1px solid #333;
  }

  #toolsContent .separator:not(:empty)::before {
    margin-right: 0.25em;
  }

  #toolsContent .separator:not(:empty)::after {
    margin-left: 0.25em;
  }

  #mapLayers {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.4em;
    margin: 0.4em 0;
    user-select: none;
  }

  #mapLayers > button {
    margin: 0;
    padding: 0.35em 0.15em;
    background-color: var(--bg-main);
  }

  #mapLayers > button.buttonoff {
    background-color: var(--bg-disabled);
    color: #444444aa;
  }

  #viewMode > button {
    padding: 0.35em;
    margin: 0.3em 0.3em 0.6em 0.3em;
    float: left;
    width: 30.7%;
  }

  /* Keep the main menu readable without changing its tab order or interaction model */
  :root[data-ui-variant="refined"] #options {
    box-sizing: border-box;
    width: min(48rem, calc(100vw - 1.25rem));
    max-height: calc(100vh - 20px);
    overflow-x: hidden;
    overflow-y: auto;
    padding-bottom: 0.45em;
    font-size: 1.05em;
    scrollbar-width: none;
  }

  :root[data-ui-variant="refined"] #options::-webkit-scrollbar {
    display: none;
  }

  :root[data-ui-variant="refined"] #options .tab {
    height: 2.75em;
  }

  :root[data-ui-variant="refined"] button.options {
    padding: 0.45em 0.35em;
    font-size: 0.88em;
    font-weight: 700;
    line-height: 1.15;
  }

  :root[data-ui-variant="refined"] .tabcontent {
    padding: 0 0.65rem 0.3rem;
    opacity: 1;
  }

  :root[data-ui-variant="refined"] #options .head {
    gap: 0.5em;
    margin: 0.45em 0;
  }

  :root[data-ui-variant="refined"] #options .head > p {
    flex-basis: 7.2em;
    font-size: 1.12em;
    font-weight: 700;
    line-height: 1.25;
  }

  :root[data-ui-variant="refined"] #options select {
    height: 2em;
    padding: 0.12em 0.25em;
    font-size: 1.06em;
    font-weight: 600;
  }

  :root[data-ui-variant="refined"] #optionsContent {
    font-size: 1.12em;
    font-weight: 600;
  }

  :root[data-ui-variant="refined"] #optionsContent table {
    width: 100%;
    border-spacing: 0 0.28em;
  }

  :root[data-ui-variant="refined"] #optionsContent td {
    padding: 0.16em 0.12em;
    line-height: 1.35;
  }

  :root[data-ui-variant="refined"] #optionsContent span {
    font-size: 1em;
  }

  :root[data-ui-variant="refined"] #optionsContent table td:nth-child(2) {
    font-size: 1.2em;
    font-weight: 700;
  }

  :root[data-ui-variant="refined"] #optionsContent input,
  :root[data-ui-variant="refined"] #optionsContent output {
    font-size: 0.9em;
    font-weight: 600;
  }

  :root[data-ui-variant="refined"] #styleContent .head > p {
    flex-basis: 5.6em;
  }

  :root[data-ui-variant="refined"] #styleContent #stylePreset,
  :root[data-ui-variant="refined"] #styleContent select {
    font-size: 1.1em;
    font-weight: 600;
  }

  :root[data-ui-variant="refined"] #styleForm {
    font-size: 1.2em;
    font-weight: 600;
  }

  :root[data-ui-variant="refined"] #styleForm .pick {
    min-height: 2em;
    padding: 0.3em 0.4em;
    font-size: 0.92em;
    font-weight: 600;
  }

  :root[data-ui-variant="refined"] #styleForm summary {
    min-height: 2em;
    line-height: 1.5;
  }

  :root[data-ui-variant="refined"] #toolsContent > .grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.28em;
  }

  :root[data-ui-variant="refined"] #toolsContent button {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    height: auto;
    min-height: 2.2em;
    margin: 0;
    padding: 0.16em 0.08em;
    font-size: 1.4em;
    font-weight: 700;
    line-height: 1.15;
    overflow-wrap: anywhere;
    white-space: normal;
  }

  :root[data-ui-variant="refined"] #toolsContent > .separator {
    margin: 0.85em 0 0.35em;
    font-size: 1.18em;
  }

  :root[data-ui-variant="refined"] #mapLayers {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.32em;
  }

  :root[data-ui-variant="refined"] #mapLayers > button {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    height: auto;
    min-height: 2.2em;
    padding: 0.16em 0.08em;
    font-size: 1.4em;
    font-weight: 700;
    line-height: 1.15;
    overflow-wrap: anywhere;
    white-space: normal;
  }

  :root[data-ui-variant="refined"] #layersContent .tip {
    font-size: 1.05em;
  }

  :root[data-ui-variant="refined"] #viewMode {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.32em;
    margin-top: 0.55em;
  }

  :root[data-ui-variant="refined"] #viewMode > p {
    grid-column: 1 / -1;
    margin: 0;
    font-size: 1.12em;
  }

  :root[data-ui-variant="refined"] #viewMode > button {
    float: none;
    width: auto;
    min-height: 2.5em;
    margin: 0;
    padding: 0.55em 0.2em;
    font-size: 1.15em;
    font-weight: 700;
  }

  :root[data-ui-variant="refined"] #sticked button {
    min-height: 1.8em;
    padding: 0.18em 0.25em;
    font-size: 1.02em;
  }

  @media (max-width: 600px) {
    :root[data-ui-variant="refined"] #options {
      width: calc(100vw - 1.25rem);
      font-size: 1em;
    }

    :root[data-ui-variant="refined"] #mapLayers {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    :root[data-ui-variant="refined"] #toolsContent > .grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  #optionsContent table {
    border-spacing: 0;
    line-height: 1.2em;
  }

  #optionsContent table td:nth-of-type(1) {
    width: 3%;
  }

  #optionsContent table td:nth-of-type(2) {
    width: 40%;
  }

  #optionsContent table td:nth-of-type(4) {
    text-align: right;
    width: 6%;
  }

  #optionsContent .optionsActions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3em;
    margin: 0.3em 0.3em 0;
  }

  #optionsContent .optionsActions > button {
    flex: 1;
    min-width: max-content;
  }

  #sticked {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-evenly;
    width: 100%;
  }

  #sticked button {
    background-color: transparent;
    font-weight: bold;
    border: 0;
    padding: 1px 2px;
  }

  #sticked button:hover {
    color: white;
  }

  #saveButton:disabled {
    opacity: 0.5;
    cursor: default;
  }

  #heightmapFinalize {
    right: 10px;
    bottom: 10px;
    position: absolute;
    display: none;
  }

  #heightmapFinalize > div {
    width: 12em;
    background: var(--dark-solid);
    cursor: move;
    touch-action: none;
  }

  #finalizeHeightmap {
    width: 100%;
    border: none;
    padding: 0.45em 0.75em;
    margin: 0.4em 0;
    white-space: nowrap;
    font-family: var(--monospace);
    animation: glowing 2s infinite;
  }

  @media only screen and (max-width: 420px) {
    .tabcontent {
      max-width: 100%;
    }

    #options .drag-trigger {
      display: none;
    }
  }

  body.view-only #options :is(#styleTab, #optionsTab, #toolsTab) {
    display: none !important;
  }
`
);

const TAB_CONTENT: Record<string, string> = {
  layersTab: "layersContent",
  styleTab: "styleContent",
  optionsTab: "optionsContent",
  toolsTab: "toolsContent",
  aboutTab: "aboutContent"
};

function showOptions(event?: Event): void {
  if (!localStorage.getItem(ARROW_TIP_KEY)) {
    StatusLine.unpin("firstVisit");
    localStorage.setItem(ARROW_TIP_KEY, "true");
    ensureEl("optionsTrigger").classList.remove("glow");
  }

  ensureEl("regenerate").style.display = "none";
  ensureEl("options").style.display = "block";
  ensureEl("optionsTrigger").style.display = "none";
  event?.stopPropagation();
}

export function hideOptions(event?: Event): void {
  ensureEl("options").style.display = "none";
  ensureEl("optionsTrigger").style.display = "block";
  event?.stopPropagation();
}

export function toggleOptions(event?: Event): void {
  if (ensureEl("options").style.display === "none") showOptions(event);
  else hideOptions(event);
}

/** Open the panel on the given tab */
export function openTab(id: string): void {
  showOptions();
  selectTab(id);
}

/** Show the clicked tab, hiding whichever was open. Tools swaps in the customization menu instead */
function selectTab(id: string): void {
  const active = ensureEl("options").querySelector(".tab > button.active");
  if (active?.id === id) return;
  if (active?.id === "styleTab") void Controllers.StyleEditor.close();

  active?.classList.remove("active");
  ensureEl(id).classList.add("active");
  for (const content of ensureEl("options").querySelectorAll<HTMLElement>(".tabcontent")) {
    content.style.display = "none";
  }

  const shown = id === "toolsTab" && options.app.mode === "heightmap" ? "heightmapMenu" : TAB_CONTENT[id];
  if (shown) ensureEl(shown).style.display = "block";
  if (id === "styleTab") void Controllers.StyleEditor.open();
}

/** Keep every `<x>Input` and its `<x>Output` showing the same value */
function onPanelInput(event: Event): void {
  const target = event.target as HTMLInputElement;
  if (target.closest("[data-option]")) return;
  const { id, value } = target;

  if (id.endsWith("Input")) {
    const output = findEl<HTMLOutputElement>(`${id.slice(0, -5)}Output`);
    if (output) output.value = value;
  } else if (id.endsWith("Output")) {
    const input = findEl<HTMLInputElement>(`${id.slice(0, -6)}Input`);
    if (input) input.value = value;
  }
}

function initialize(): void {
  makeDraggable(ensureEl("optionsContainer"), ".drag-trigger");
  makeDraggable(ensureEl("heightmapFinalize"), "div");

  if (localStorage.getItem(ARROW_TIP_KEY)) {
    StatusLine.unpin("firstVisit");
    ensureEl("optionsTrigger").classList.remove("glow");
  }

  const trigger = ensureEl("optionsTrigger");
  trigger.addEventListener("mouseenter", () => {
    if (trigger.classList.contains("glow")) return;
    if (ensureEl("options").style.display === "none") ensureEl("regenerate").style.display = "block";
  });
  ensureEl("collapsible").addEventListener("mouseleave", () => {
    ensureEl("regenerate").style.display = "none";
  });

  ensureEl("options")
    .querySelector("div.tab")
    ?.addEventListener("click", event => {
      const button = (event.target as Element).closest("button");
      if (!button) return;
      if (button.id === "localizationTab") Controllers.LocalizationPanel.open();
      else selectTab(button.id);
    });

  for (const id of ["options", "dialogs"]) {
    ensureEl(id).addEventListener("input", onPanelInput);
  }

  ensureEl("sticked").addEventListener("click", event => {
    const id = (event.target as HTMLElement).id;
    if (id === "newMapButton") regeneratePrompt();
    else if (id === "saveButton") showSavePane();
    else if (id === "exportButton") showExportPane();
    else if (id === "loadButton") void showLoadPane();
    else if (id === "zoomReset") resetZoom(1000);
    else if (id === "searchButton") Controllers.Omnibar.open();
  });

  ensureEl("viewMode").addEventListener("click", changeViewMode);
  ensureEl("optionsTrigger").addEventListener("click", showOptions);
  ensureEl("regenerate").addEventListener("click", () => regeneratePrompt());
  ensureEl("optionsHide").addEventListener("click", hideOptions);
}

initialize();
