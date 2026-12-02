import { rankChunks, scanDocument } from "./analysis.mjs";
import { copy, examples } from "./copy.mjs";

const preference = window.ragPreferences;
const get = id => document.getElementById(id);
const element = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};

const doc = get("document");
const size = get("size");
const overlap = get("overlap");
const query = get("query");
const windows = get("windows");
const inspection = get("inspection");
const scanTrack = get("scan-track");
let chunks = [];
let documentLength = 0;
let selected = 0;
let results;
let translator;
let formatter;

function labelChunk(index) {
  return `${translator.chunk} ${formatter.format(index + 1)}`;
}

function updateLabels() {
  const lang = preference.language;
  translator = copy[lang];
  formatter = new Intl.NumberFormat(lang);
  for (const node of document.querySelectorAll("[data-i18n]")) node.textContent = translator[node.dataset.i18n];
  for (const node of document.querySelectorAll("[data-label]")) node.setAttribute("aria-label", translator[node.dataset.label]);
  document.title = translator.titleTag;
  const language = get("language");
  language.lang = lang === "en" ? "fa" : "en";
  language.textContent = lang === "en" ? "فارسی" : "English";
  language.setAttribute("aria-label", lang === "en" ? "نمایش به فارسی" : "Switch to English");
  get("portfolio").href = `https://mrzroot.github.io/?lang=${lang}`;
}

function renderChunk() {
  const chunk = chunks[selected];
  inspection.hidden = !chunk;
  scanTrack.hidden = !chunk;
  if (!chunk) return;
  scanTrack.style.setProperty("--from", 100 * chunk.start / documentLength + "%");
  scanTrack.style.setProperty("--width", 100 * (chunk.end - chunk.start) / documentLength + "%");
  get("coordinates").textContent = `[${chunk.start}, ${chunk.end})`;
  get("slice").textContent = chunk.text;
  const issues = chunk.issues.map(issue => {
    if (issue.kind === "near_duplicate_chunk") {
      const percent = new Intl.NumberFormat(preference.language, { style: "percent", maximumFractionDigits: 1 });
      return element("li", translator[issue.kind](formatter.format(issue.other + 1), percent.format(issue.similarity)));
    }
    return element("li", translator[issue.kind]);
  });
  get("issues").replaceChildren(...(issues.length ? issues : [element("li", translator.noIssues)]));
}

function chooseChunk(index, showInView = false) {
  selected = index;
  for (const [position, button] of [...windows.children].entries()) {
    button.setAttribute("aria-pressed", String(position === index));
  }
  renderChunk();
  if (showInView) {
    const button = windows.children[index];
    button.focus({ preventScroll: true });
    button.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  inspection.classList.remove("exposed");
  requestAnimationFrame(() => inspection.classList.add("exposed"));
}

function renderScan() {
  const findings = chunks.reduce((sum, chunk) => sum + chunk.issues.length, 0);
  get("scan-status").textContent = chunks.length ?
    translator.issueSummary(formatter.format(chunks.length), formatter.format(findings)) : translator.emptyDocument;
  const selectedButton = windows.contains(document.activeElement) ? selected : null;
  windows.replaceChildren(...chunks.map((chunk, index) => {
    const button = element("button", formatter.format(index + 1));
    button.type = "button";
    button.setAttribute("aria-label", labelChunk(index));
    button.setAttribute("aria-pressed", String(index === selected));
    button.dataset.fracture = String(chunk.issues.length > 0);
    button.addEventListener("click", () => chooseChunk(index));
    return button;
  }));
  if (selectedButton !== null) windows.children[selectedButton]?.focus();
  renderChunk();
}

function renderRanking(output, ranking) {
  if (!ranking.length) {
    output.replaceChildren(element("p", translator.noMatches));
    return;
  }
  const list = document.createElement("ol");
  for (const result of ranking) {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.append(element("span", labelChunk(result.index)), element("span", formatter.format(result.score)));
    const preview = element("small", Array.from(chunks[result.index].text).slice(0, 88).join("").replace(/\s+/g, " "));
    preview.dir = "auto";
    button.append(preview);
    button.addEventListener("click", () => chooseChunk(result.index, true));
    item.append(button);
    list.append(item);
  }
  output.replaceChildren(list);
}

function renderProbe() {
  const bm25Output = get("bm25-output");
  const trigramOutput = get("trigram-output");
  if (!results) {
    get("probe-status").textContent = translator.noQuery;
    bm25Output.replaceChildren();
    trigramOutput.replaceChildren();
    return;
  }
  const bm25Only = results.bm25.filter(item => !results.trigram.some(other => other.index === item.index)).length;
  const trigramOnly = results.trigram.filter(item => !results.bm25.some(other => other.index === item.index)).length;
  get("probe-status").textContent = translator.blindSpots(formatter.format(bm25Only), formatter.format(trigramOnly));
  renderRanking(bm25Output, results.bm25);
  renderRanking(trigramOutput, results.trigram);
}

function compare() {
  results = query.value.trim() ? rankChunks(query.value.trim(), chunks) : null;
  renderProbe();
}

function readSliders() {
  overlap.max = Number(size.value) - 40;
  get("size-value").value = size.value;
  get("overlap-value").value = overlap.value;
}

function inspect() {
  const scan = scanDocument(doc.value, Number(size.value), Number(overlap.value));
  chunks = scan.chunks;
  documentLength = scan.length;
  selected = Math.min(selected, Math.max(0, chunks.length - 1));
  renderScan();
  compare();
}

function loadExample() {
  const example = examples[preference.language];
  doc.value = example.document;
  query.value = example.query;
  selected = 0;
  inspect();
}

get("language").addEventListener("click", () => {
  preference.setLanguage(preference.language === "en" ? "fa" : "en");
  updateLabels();
  renderScan();
  renderProbe();
});
get("theme").value = preference.theme;
get("theme").addEventListener("change", event => preference.setTheme(event.target.value));
get("example").addEventListener("click", loadExample);
get("scan").addEventListener("submit", event => {
  event.preventDefault();
  inspect();
});
get("probe-form").addEventListener("submit", event => {
  event.preventDefault();
  inspect();
});
size.addEventListener("input", readSliders);
overlap.addEventListener("input", readSliders);

updateLabels();
readSliders();
loadExample();
for (const node of document.querySelectorAll(".preferences, .lab-grid, .probe")) node.hidden = false;
