import { CATEGORIES, PHASES, parseMoney, parseOfferFromText, textFromItems, blankOffer, audit } from "./parse.js";

const catName = Object.fromEntries(CATEGORIES);
const app = document.getElementById("app");
const progress = document.getElementById("progress");
const progressText = document.getElementById("progressText");
const progressFill = document.getElementById("progressFill");
let offers = [];
let folders = [];
let folderId = localStorage.getItem("ponudbe.folder") || "all";
let screen = "home";
let draft = null;
let queue = [];
let selected = new Set();
let estimates = JSON.parse(localStorage.getItem("ponudbe.estimates") || "{}");

function esc(value) {
  return String(value ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[ch]));
}
function euro(value) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  const n = Number(value);
  const sign = n < 0 ? "−" : "";
  const cents = Math.round(Math.abs(n) * 100);
  const whole = Math.floor(cents / 100);
  const frac = String(cents % 100).padStart(2, "0");
  return sign + String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + frac + " €";
}
function moneyInput(value) {
  if (value == null || value === "") return "";
  return euro(value).replace(" €", "").replace("−", "-");
}
function slDate(iso) {
  const match = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? match[3] + "." + match[2] + "." + match[1] : "";
}
function uid() { return Math.random().toString(36).slice(2, 10); }
function addDays(iso, days) {
  if (!iso || days == null || days === "") return "";
  const date = new Date(iso + "T12:00:00");
  if (Number.isNaN(date.getTime())) return "";
  date.setDate(date.getDate() + Number(days));
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}
function validity(offer) {
  if (!offer.validUntil) return { cls: "", text: "Veljavnost ni navedena" };
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  const end = new Date(offer.validUntil + "T12:00:00");
  const days = Math.round((end - today) / 86400000);
  if (days < 0) return { cls: "bad", text: "Potekla " + slDate(offer.validUntil) };
  if (days <= 14) return { cls: "warn", text: "Do " + slDate(offer.validUntil) + " · še " + days + " dni" };
  return { cls: "ok", text: "Do " + slDate(offer.validUntil) };
}
function setProgress(text, ratio) {
  progress.hidden = false;
  progressText.textContent = text;
  progressFill.style.width = Math.round(Math.max(0, Math.min(1, ratio)) * 100) + "%";
}
function hideProgress() { progress.hidden = true; }

function db() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("ponudbe", 2);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("offers")) database.createObjectStore("offers", { keyPath: "id" });
      if (!database.objectStoreNames.contains("folders")) database.createObjectStore("folders", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function allFrom(database, store) {
  return new Promise((resolve, reject) => {
    const request = database.transaction(store).objectStore(store).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}
async function loadOffers() {
  const database = await db();
  offers = await allFrom(database, "offers");
  folders = await allFrom(database, "folders");
  offers.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  folders.sort((a, b) => a.name.localeCompare(b.name, "sl"));
}
async function saveFolder(folder) {
  const database = await db();
  await new Promise((resolve, reject) => {
    const request = database.transaction("folders", "readwrite").objectStore("folders").put(folder);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
async function removeFolder(id) {
  const database = await db();
  await new Promise((resolve, reject) => {
    const request = database.transaction("folders", "readwrite").objectStore("folders").delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  for (const offer of offers.filter(item => item.folderId === id)) {
    offer.folderId = "";
    await saveOffer(offer);
  }
}
async function saveOffer(offer) {
  const database = await db();
  await new Promise((resolve, reject) => {
    const request = database.transaction("offers", "readwrite").objectStore("offers").put(offer);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}
async function deleteOffer(id) {
  const database = await db();
  await new Promise((resolve, reject) => {
    const request = database.transaction("offers", "readwrite").objectStore("offers").delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
  selected.delete(id);
}

let pdfjsPromise = null;
function loadPdf() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs").then(lib => {
      lib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs";
      return lib;
    });
  }
  return pdfjsPromise;
}
let workerPromise = null;
let ocrStep = null;
async function ocrImage(url, onStep) {
  ocrStep = onStep;
  if (!workerPromise) {
    workerPromise = import("https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js").then(lib => {
      const api = lib.default || lib;
      return api.createWorker("slv+eng", 1, {
        logger(message) {
          if (message.status === "recognizing text" && ocrStep) ocrStep(message.progress || 0);
        }
      });
    });
  }
  const worker = await workerPromise;
  const result = await worker.recognize(url);
  return result.data.text || "";
}
async function renderPage(page, scale) {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  await page.render({ canvasContext: canvas.getContext("2d"), viewport, canvas }).promise;
  return canvas;
}
function preprocess(source) {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0);
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  const gray = new Uint8Array(data.length / 4);
  let min = 255, max = 0;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const value = Math.round(data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114);
    gray[p] = value;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  const mid = (min + max) / 2;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const value = gray[p] >= mid ? 255 : 0;
    data[i] = data[i + 1] = data[i + 2] = value;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
function isPdf(file) {
  return file.type === "application/pdf" || /\.pdf$/i.test(file.name || "");
}
function isImage(file) {
  return /^image\//.test(file.type || "") || /\.(png|jpe?g|webp|gif|heic|heif)$/i.test(file.name || "");
}
async function imageToJpeg(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Fotografije ni bilo mogoče odpreti. V Datotekah jo shrani kot JPEG ali PDF."));
      el.src = url;
    });
    const canvas = document.createElement("canvas");
    const max = 2200;
    const scale = Math.min(1, max / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height, 1));
    canvas.width = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    canvas.height = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const jpeg = canvas.toDataURL("image/jpeg", 0.92);
    const bytes = await (await fetch(jpeg)).arrayBuffer();
    return { jpeg, bytes };
  } finally {
    URL.revokeObjectURL(url);
  }
}
async function readFile(file) {
  if (!isPdf(file) && !isImage(file)) {
    throw new Error("»" + (file.name || "Datoteka") + "« ni podprta. Izberi PDF ali sliko (JPEG, PNG, HEIC).");
  }
  if (isImage(file)) {
    setProgress("Prepoznavam sliko…", 0.2);
    const decoded = await imageToJpeg(file);
    const text = await ocrImage(decoded.jpeg, ratio => setProgress("Prepoznavam sliko… " + Math.round(ratio * 100) + " %", 0.2 + ratio * 0.7));
    const original = await file.arrayBuffer();
    return finishDraft(parseOfferFromText(text), text, { name: file.name, type: file.type || "image/jpeg", data: original }, decoded.jpeg);
  }
  const buffer = await file.arrayBuffer();
  const stored = buffer.slice(0);
  const pdfjs = await loadPdf();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;
  let combined = "";
  let preview = "";
  for (let number = 1; number <= doc.numPages; number++) {
    setProgress("Berem stran " + number + " od " + doc.numPages + "…", (number - 1) / doc.numPages);
    const page = await doc.getPage(number);
    const content = await page.getTextContent();
    const items = content.items.filter(item => item.str && String(item.str).trim()).map(item => ({
      str: item.str, x: item.transform[4], y: item.transform[5]
    }));
    const plain = textFromItems(items);
    if (number === 1) preview = (await renderPage(page, 1.3)).toDataURL("image/jpeg", 0.72);
    if (plain.replace(/\s/g, "").length < 40) {
      setProgress("Stran " + number + " je skenirana. Prepoznavam besedilo…", (number - 0.6) / doc.numPages);
      const canvas = preprocess(await renderPage(page, 2.2));
      combined += await ocrImage(canvas.toDataURL("image/png"), ratio => setProgress("Stran " + number + ": " + Math.round((ratio || 0) * 100) + " %", (number - 1 + (ratio || 0)) / doc.numPages)) + "\n";
    } else combined += plain + "\n";
  }
  return finishDraft(parseOfferFromText(combined), combined, { name: file.name, type: file.type || "application/pdf", data: stored }, preview);
}
function finishDraft(parsed, raw, file, preview) {
  const offer = Object.assign(blankOffer(), parsed, { id: uid(), raw, file: file || null, preview: preview || "", folderId: folderId !== "all" && folderId !== "none" ? folderId : "", label: parsed.company || "" });
  offer.items = (offer.items || []).map(item => Object.assign({ id: uid(), title: "", price: null, category: "ostalo", included: true, detail: false }, item, { id: uid() }));
  offer.validUntil = addDays(offer.date, offer.validDays);
  offer.checks = audit(offer);
  return offer;
}

function paint() {
  document.getElementById("print").hidden = screen !== "compare";
  if (screen === "review") paintReview();
  else if (screen === "compare") paintCompare();
  else paintHome();
}
function visibleOffers() {
  if (folderId === "all") return offers;
  if (folderId === "none") return offers.filter(offer => !offer.folderId);
  return offers.filter(offer => offer.folderId === folderId);
}
function paintHome() {
  const shown = visibleOffers();
  const folderChoices = `<option value="">Brez mape</option>` + folders.map(folder => `<option value="${folder.id}">${esc(folder.name)}</option>`).join("");
  const chips = [`<button type="button" class="chip ${folderId === "all" ? "on" : ""}" data-folder="all">Vse</button>`, `<button type="button" class="chip ${folderId === "none" ? "on" : ""}" data-folder="none">Brez mape</button>`]
    .concat(folders.map(folder => `<button type="button" class="chip ${folderId === folder.id ? "on" : ""}" data-folder="${folder.id}">${esc(folder.name)}</button>`)).join("");
  const cards = shown.map(offer => {
    const state = validity(offer);
    const title = offer.label || offer.company || "Ponudba brez imena";
    return `<article class="card offer">
      <input type="checkbox" data-pick="${offer.id}" ${selected.has(offer.id) ? "checked" : ""} aria-label="Izberi ${esc(title)}">
      <div><b>${esc(title)}</b><span class="muted">${esc(offer.company || "")} · ${esc(offer.offerNo || "brez številke")} · ${esc(slDate(offer.date) || "brez datuma")}</span><br><span class="tag ${state.cls}">${esc(state.text)}</span></div>
      <div>
        <div class="price">${euro(offer.gross)}</div>
        <div class="actions">
          <button type="button" data-edit="${offer.id}">Uredi</button>
          <button type="button" data-rename="${offer.id}">Preimenuj</button>
          <button class="warn" type="button" data-del="${offer.id}">Izbriši</button>
        </div>
        <label class="mini">Mapa<select data-move="${offer.id}">${folderChoices.replace(`value="${offer.folderId || ""}"`, `value="${offer.folderId || ""}" selected`)}</select></label>
      </div>
    </article>`;
  }).join("");
  const current = folders.find(folder => folder.id === folderId);
  app.innerHTML = `<label class="drop noprint">
      <input id="files" type="file" accept=".pdf,.png,.jpg,.jpeg,.heic,.heif,.webp,.gif,application/pdf,image/*,image/heic,image/heif" multiple>
      <svg class="glyph" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="8" y="6" width="24" height="32" rx="4" stroke="currentColor" stroke-width="2"/><path d="M16 16h8M16 22h8M16 28h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="34" cy="34" r="8" fill="#fffaf4" stroke="currentColor" stroke-width="2"/><path d="M34 30v8M30 34h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
      <strong>Naloži ponudbo</strong>
      <span>PDF ali fotografija iz Datotek, Fotografij ali kamere. Lahko izbereš več datotek naenkrat, tudi HEIC.</span>
    </label>
    <div class="row noprint">
      <button class="primary" type="button" id="compare" ${[...selected].filter(id => shown.some(offer => offer.id === id)).length < 2 ? "disabled" : ""}>Primerjaj</button>
      <button type="button" id="newFolder">Nova mapa</button>
      ${current ? `<button type="button" id="renameFolder">Preimenuj mapo</button><button class="warn" type="button" id="deleteFolder">Izbriši mapo</button>` : ""}
      <button type="button" id="export">Izvozi kopijo</button>
      <label class="file">Uvozi kopijo<input id="import" type="file" accept=".json,application/json,text/plain,application/octet-stream"></label>
      <button type="button" id="sample">Izmišljen primer</button>
    </div>
    <div class="row chips">${chips}</div>
    <p class="note">Ponudbe in izvirne datoteke ostanejo v tem brskalniku. Izvoz shrani kopijo za drug telefon. <a href="gradnja/">Vodenje gradnje</a> hrani faze, račune in dnevnik.</p>
    ${cards || `<article class="card"><h2>Še ni ponudb</h2><p class="muted">Zgoraj izberi PDF ali fotografijo. Pred shranjevanjem preveri vsako polje ob predogledu.</p></article>`}`;
  document.getElementById("files").onchange = async (event) => {
    const files = [...event.target.files];
    event.target.value = "";
    if (!files.length) return;
    try {
      queue = [];
      for (let index = 0; index < files.length; index++) {
        setProgress(files[index].name, index / files.length);
        queue.push(await readFile(files[index]));
      }
      hideProgress();
      draft = queue.shift();
      screen = "review";
      paint();
    } catch (error) {
      hideProgress();
      app.insertAdjacentHTML("afterbegin", `<article class="card"><b>Branje ni uspelo.</b><p>${esc(error.message || "Neznana napaka")}</p></article>`);
    }
  };
  const compare = document.getElementById("compare");
  if (compare) compare.onclick = () => { screen = "compare"; paint(); };
  document.getElementById("sample").onclick = addSample;
  document.getElementById("newFolder").onclick = async () => {
    const name = prompt("Ime mape, na primer Prizidek Dornava");
    if (!name || !name.trim()) return;
    const folder = { id: uid(), name: name.trim() };
    await saveFolder(folder);
    folderId = folder.id;
    localStorage.setItem("ponudbe.folder", folderId);
    await loadOffers();
    paint();
  };
  const renameFolder = document.getElementById("renameFolder");
  if (renameFolder) renameFolder.onclick = async () => {
    const folder = folders.find(item => item.id === folderId);
    const name = prompt("Novo ime mape", folder.name);
    if (!name || !name.trim()) return;
    folder.name = name.trim();
    await saveFolder(folder);
    await loadOffers();
    paint();
  };
  const deleteFolder = document.getElementById("deleteFolder");
  if (deleteFolder) deleteFolder.onclick = async () => {
    if (!confirm("Mapo izbrišem. Ponudbe ostanejo brez mape.")) return;
    await removeFolder(folderId);
    folderId = "all";
    localStorage.setItem("ponudbe.folder", folderId);
    await loadOffers();
    paint();
  };
  document.getElementById("export").onclick = exportBackup;
  document.getElementById("import").onchange = importBackup;
  app.querySelectorAll("[data-folder]").forEach(button => button.onclick = () => {
    folderId = button.dataset.folder;
    localStorage.setItem("ponudbe.folder", folderId);
    paint();
  });
  app.querySelectorAll("[data-rename]").forEach(button => button.onclick = async () => {
    const offer = offers.find(item => item.id === button.dataset.rename);
    const name = prompt("Ime ponudbe", offer.label || offer.company || "");
    if (name == null) return;
    offer.label = name.trim();
    await saveOffer(offer);
    await loadOffers();
    paint();
  });
  app.querySelectorAll("[data-move]").forEach(select => select.onchange = async () => {
    const offer = offers.find(item => item.id === select.dataset.move);
    offer.folderId = select.value;
    await saveOffer(offer);
    await loadOffers();
    paint();
  });
  const wipe = document.getElementById("wipe");
  if (wipe) wipe.onclick = async () => {
    if (!confirm("Izbrišem vse shranjene ponudbe v tem brskalniku?")) return;
    for (const offer of offers) await deleteOffer(offer.id);
    await loadOffers();
    paint();
  };
  app.querySelectorAll("[data-pick]").forEach(box => box.onchange = () => {
    if (box.checked) selected.add(box.dataset.pick); else selected.delete(box.dataset.pick);
    paint();
  });
  app.querySelectorAll("[data-edit]").forEach(button => button.onclick = () => {
    draft = structuredClone(offers.find(offer => offer.id === button.dataset.edit));
    screen = "review";
    paint();
  });
  app.querySelectorAll("[data-del]").forEach(button => button.onclick = async () => {
    if (!confirm("Izbrišem to ponudbo?")) return;
    await deleteOffer(button.dataset.del);
    await loadOffers();
    paint();
  });
}

function confidenceTag(key) {
  const score = draft.confidence && draft.confidence[key];
  if (score == null) return "";
  const word = score >= 0.8 ? "visoka" : score >= 0.5 ? "srednja" : "nizka";
  const cls = score >= 0.8 ? "ok" : score >= 0.5 ? "warn" : "bad";
  return ` <span class="tag ${cls}">${word}</span>`;
}
function field(name, label, value, type) {
  return `<label>${label}${confidenceTag(name)}<input data-field="${name}" type="${type || "text"}" value="${esc(value ?? "")}"></label>`;
}
function paintReview() {
  const sum = draft.items.filter(item => item.price != null).reduce((total, item) => total + Number(item.price), 0);
  const same = draft.net != null && Math.abs(sum - Number(draft.net)) < 0.05;
  const options = CATEGORIES.map(([id, label]) => `<option value="${id}">${esc(label)}</option>`).join("");
  draft.checks = audit(draft);
  const checks = (draft.checks || []).map(check => `<p class="tag ${check.ok ? "ok" : "warn"}">${esc(check.text)}</p>`).join("");
  const preview = draft.preview ? `<img class="sheet" src="${draft.preview}" alt="Predogled prve strani dokumenta">` : `<p class="muted">Predogled ni na voljo. Besedilo je spodaj.</p>`;
  app.innerHTML = `<h2>Preveri ponudbo</h2>
    <p class="note">Polja so ocena branja. Popravi jih, preden shraniš. Oznaka pove, kako zanesljivo je bilo branje.</p>
    <div class="review">
    <aside class="card preview">${preview}</aside>
    <div>
    <article class="card"><div class="grid two">
      ${field("label", "Ime v mapi", draft.label || draft.company)}
      ${field("company", "Ponudnik", draft.company)}
      ${field("offerNo", "Številka ponudbe", draft.offerNo)}
      ${field("date", "Datum", draft.date, "date")}
      ${field("validDays", "Veljavnost (dni)", draft.validDays ?? "", "number")}
      ${field("advance", "Avans", draft.advance || "")}
      ${field("area", "BTP m²", draft.area ?? "", "text")}
      ${field("floors", "Etažnost", draft.floors)}
      ${field("parcel", "Parcela", draft.parcel)}
      ${field("net", "Neto", moneyInput(draft.net))}
      ${field("vatRate", "DDV %", draft.vatRate ?? "")}
      ${field("vatAmount", "Znesek DDV", moneyInput(draft.vatAmount))}
      ${field("gross", "Bruto", moneyInput(draft.gross))}
    </div>
    ${checks || `<p class="tag ${same ? "ok" : "warn"}">Seštevek postavk ${euro(sum)}. Neto v ponudbi ${euro(draft.net)}.</p>`}
    <p class="muted">Velja do ${esc(slDate(draft.validUntil) || "—")}.</p>
    <label>Plačilni pogoji<textarea data-field="payment">${esc(draft.payment)}</textarea></label>
    <label>Roki<textarea data-field="deadlines">${esc(draft.deadlines)}</textarea></label>
    <label>Izjeme, ni zajeto<textarea data-field="exclusions">${esc((draft.exclusions || []).join("\n"))}</textarea></label>
    </article>
    <article class="card"><div class="row"><b>Postavke</b><button type="button" id="addItem">Dodaj postavko</button></div>
      ${draft.items.map(item => `<div class="item grid">
        <label>Opis<input data-item="${item.id}" data-key="title" value="${esc(item.title)}"></label>
        <label>Cena<input data-item="${item.id}" data-key="price" value="${esc(moneyInput(item.price))}" inputmode="decimal" placeholder="prazno = v ceni sklopa"></label>
        <label>Kategorija<select data-item="${item.id}" data-key="category">${options.replace(`value="${item.category}"`, `value="${item.category}" selected`)}</select></label>
        <button class="warn" type="button" data-drop="${item.id}">Odstrani</button>
      </div>`).join("")}
    </article>
    <details class="card"><summary>Prepoznano besedilo</summary><pre style="white-space:pre-wrap">${esc(draft.raw || "")}</pre></details>
    <div class="row noprint"><button class="primary" type="button" id="save">Shrani</button><button type="button" id="cancel">Prekliči</button></div>
    </div></div>`;
  app.querySelectorAll("[data-field]").forEach(input => input.oninput = () => {
    const key = input.dataset.field;
    if (key === "exclusions") draft.exclusions = input.value.split("\n").map(line => line.trim()).filter(Boolean);
    else if (["net", "vatAmount", "gross", "area"].includes(key)) draft[key] = input.value === "" ? null : parseMoney(input.value);
    else if (key === "vatRate" || key === "validDays") draft[key] = input.value === "" ? null : Number(String(input.value).replace(",", "."));
    else draft[key] = input.value;
    draft.validUntil = addDays(draft.date, draft.validDays);
    if (draft.confidence) draft.confidence[key] = 1;
  });
  app.querySelectorAll("[data-item]").forEach(input => input.oninput = () => {
    const item = draft.items.find(row => row.id === input.dataset.item);
    if (!item) return;
    if (input.dataset.key === "price") item.price = input.value === "" ? null : parseMoney(input.value);
    else item[input.dataset.key] = input.value;
    item.detail = item.price == null;
  });
  app.querySelectorAll("[data-drop]").forEach(button => button.onclick = () => {
    draft.items = draft.items.filter(item => item.id !== button.dataset.drop);
    paint();
  });
  document.getElementById("addItem").onclick = () => {
    draft.items.push({ id: uid(), title: "", price: null, category: "ostalo", included: true, detail: false });
    paint();
  };
  document.getElementById("save").onclick = async () => {
    draft.items = draft.items.filter(item => item.title || item.price != null);
    draft.validUntil = addDays(draft.date, draft.validDays);
    await saveOffer(draft);
    await loadOffers();
    selected.add(draft.id);
    if (queue.length) { draft = queue.shift(); paint(); return; }
    draft = null;
    screen = offers.filter(offer => selected.has(offer.id)).length >= 2 ? "compare" : "home";
    paint();
  };
  document.getElementById("cancel").onclick = () => {
    if (queue.length) { draft = queue.shift(); paint(); return; }
    draft = null; screen = "home"; paint();
  };
}

function chosen() {
  const shown = new Set(visibleOffers().map(offer => offer.id));
  return offers.filter(offer => selected.has(offer.id) && shown.has(offer.id));
}
function fold(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function phaseState(offer, phase) {
  const priced = offer.items.find(item => item.category === phase && item.price != null);
  if (priced) return { kind: "price", price: Number(priced.price) };
  const named = offer.items.find(item => item.category === phase);
  if (named) return { kind: "included" };
  const text = fold((offer.exclusions || []).join(" ") + " " + (offer.payment || ""));
  const hints = { geodetski: /geodet/, geomehanika: /geomehan/, takse: /taks|prispev/, nadzor: /nadzor/ };
  if (hints[phase] && hints[phase].test(text)) return { kind: "excluded" };
  return { kind: "missing" };
}
function cellFor(offer, category) {
  return offer.items.find(item => item.category === category && item.price != null) || offer.items.find(item => item.category === category);
}
function paintCompare() {
  const list = chosen();
  if (list.length < 2) { screen = "home"; paint(); return; }
  const rows = PHASES;
  const priced = {};
  rows.forEach(([id]) => {
    const values = list.map(offer => phaseState(offer, id)).filter(state => state.kind === "price").map(state => state.price);
    priced[id] = values.length >= 2 ? Math.min(...values) : null;
  });
  const head = list.map(offer => `<th>${esc(offer.label || offer.company || "Ponudba")}<br><span class="muted">${esc(offer.offerNo || "")}</span></th>`).join("");
  const body = rows.map(([id, label]) => {
    const cells = list.map(offer => {
      const state = phaseState(offer, id);
      if (state.kind === "price") {
        const cheap = priced[id] != null && state.price === priced[id];
        return `<td class="${cheap ? "cheap" : ""}">${euro(state.price)}<br><span class="muted">vključeno</span></td>`;
      }
      if (state.kind === "included") return `<td class="okcell">vključeno<br><span class="muted">brez svoje cene</span></td>`;
      if (state.kind === "excluded") return `<td class="miss">izključeno</td>`;
      const current = estimates[offer.id] && estimates[offer.id][id];
      return `<td class="miss">manjka<br><input data-est="${offer.id}|${id}" inputmode="decimal" placeholder="ocena €" value="${esc(current ? moneyInput(current) : "")}"></td>`;
    }).join("");
    return `<tr><th>${esc(label)}</th>${cells}</tr>`;
  }).join("");
  const realOf = offer => {
    const extra = rows.reduce((sum, [id]) => {
      const state = phaseState(offer, id);
      if (state.kind !== "missing") return sum;
      const guess = estimates[offer.id] && estimates[offer.id][id];
      return sum + (guess ? Number(guess) : 0);
    }, 0);
    return offer.gross == null ? null : Math.round((Number(offer.gross) + extra) * 100) / 100;
  };
  const cards = summaryCards(list, realOf);
  const warnings = differenceNotes(list);
  const facts = list.map(offer => {
    const state = validity(offer);
    const per = offer.gross != null && offer.area ? euro(offer.gross / offer.area) : "—";
    return `<article class="card"><b>${esc(offer.label || offer.company || "Ponudba")}</b>
      <p>Neto ${euro(offer.net)} · DDV ${esc(offer.vatRate ?? "—")} % (${euro(offer.vatAmount)}) · bruto ${euro(offer.gross)}</p>
      <p>${esc(offer.area ? offer.area + " m² BTP" : "brez m²")} · ${esc(offer.floors || "etažnost ni navedena")} · ${per} / m²</p>
      <p>Parcela: ${esc(offer.parcel || "ni navedena")} · avans ${esc(offer.advance || "ni naveden")}</p>
      <p><span class="tag ${state.cls}">${esc(state.text)}</span></p>
      <p class="note">Z ocenami manjkajočega: <b>${euro(realOf(offer))}</b></p>
      <p><b>Plačilo.</b> ${esc(offer.payment || "Ni navedeno.")}</p>
      <p><b>Roki.</b> ${esc(offer.deadlines || "Ni navedeno.")}</p>
      <p><b>Ni zajeto.</b> ${offer.exclusions && offer.exclusions.length ? offer.exclusions.map(esc).join(" ") : "Ni posebej navedeno."}</p>
    </article>`;
  }).join("");
  app.innerHTML = `<div class="row noprint"><button type="button" id="back">Nazaj</button></div>
    <div class="cards3">${cards}</div>
    ${warnings ? `<article class="card"><b>Razlike med ponudbami</b>${warnings}</article>` : ""}
    <p class="note">To je pregled za odločanje, ne pravni ali strokovni nasvet.</p>
    <div class="scroll"><table><thead><tr><th>Faza</th>${head}</tr></thead><tbody>${body}</tbody></table></div>
    ${facts}
    <p class="note">Zelena cena je najnižja, kadar jo ima več ponudb. Manjkajoči fazi lahko dodaš svojo oceno.</p>`;
  document.getElementById("back").onclick = () => { screen = "home"; paint(); };
  app.querySelectorAll("[data-est]").forEach(input => input.onchange = () => {
    const [offerId, category] = input.dataset.est.split("|");
    estimates[offerId] = estimates[offerId] || {};
    const amount = parseMoney(input.value);
    if (amount == null) delete estimates[offerId][category];
    else estimates[offerId][category] = amount;
    localStorage.setItem("ponudbe.estimates", JSON.stringify(estimates));
    paint();
  });
}
function summaryCards(list, realOf) {
  const name = offer => offer.label || offer.company || "Ponudba";
  const priced = list.filter(offer => offer.gross != null).slice().sort((a, b) => a.gross - b.gross);
  const cheapest = priced[0];
  const areas = list.map(offer => Number(offer.area)).filter(value => value > 0);
  const sameArea = areas.length === list.length && new Set(areas).size === 1;
  const byValue = sameArea ? list.filter(offer => offer.gross != null).slice().sort((a, b) => a.gross / a.area - b.gross / b.area)[0] : null;
  const missingCount = offer => PHASES.filter(([id]) => phaseState(offer, id).kind === "missing" || phaseState(offer, id).kind === "excluded").length;
  const complete = list.slice().sort((a, b) => missingCount(a) - missingCount(b))[0];
  const valueText = byValue ? euro(byValue.gross / byValue.area) + " / m²" : "Površine se razlikujejo, zato €/m² ni ista mera.";
  return `<article class="card"><p class="kicker">Najcenejša</p><b>${cheapest ? esc(name(cheapest)) : "—"}</b><p>${cheapest ? euro(cheapest.gross) + " bruto" : ""}</p></article>
    <article class="card"><p class="kicker">Najboljša vrednost</p><b>${byValue ? esc(name(byValue)) : "Previdno"}</b><p>${esc(valueText)}</p></article>
    <article class="card"><p class="kicker">Najbolj popolna</p><b>${complete ? esc(name(complete)) : "—"}</b><p>${complete ? "Manjka ali je izključenih: " + missingCount(complete) : ""}</p></article>`;
}
function differenceNotes(list) {
  const notes = [];
  const areas = [...new Set(list.map(offer => offer.area).filter(value => value != null))];
  if (areas.length > 1) notes.push("<p>BTP ni enak: " + areas.map(area => area + " m²").join(" in ") + ".</p>");
  const parcels = [...new Set(list.map(offer => (offer.parcel || "").trim()).filter(Boolean))];
  if (parcels.length > 1) notes.push("<p>Parcela ni enaka: " + parcels.map(esc).join(" · ") + ".</p>");
  PHASES.forEach(([id, label]) => {
    const states = list.map(offer => phaseState(offer, id).kind);
    if (new Set(states).size > 1) notes.push("<p>" + esc(label) + " ni pri vseh enako: " + states.map(kind => ({ price: "cena", included: "vključeno", excluded: "izključeno", missing: "manjka" }[kind])).join(", ") + ".</p>");
  });
  return notes.join("");
}
function summaryText(list, rows, realOf) {
  const names = offer => offer.company || "ena ponudba";
  const byGross = list.filter(offer => offer.gross != null).slice().sort((a, b) => a.gross - b.gross);
  const byReal = list.filter(offer => realOf(offer) != null).slice().sort((a, b) => realOf(a) - realOf(b));
  const missing = offer => rows.filter(([id]) => !cellFor(offer, id)).map(([id]) => catName[id] || id);
  const byScope = list.slice().sort((a, b) => missing(a).length - missing(b).length);
  const areas = [...new Set(list.map(offer => offer.area).filter(Boolean))];
  const parts = [];
  if (byGross.length >= 2) {
    parts.push("Po bruto ceni, brez ocene manjkajočega, je nižji " + names(byGross[0]) + " (" + euro(byGross[0].gross) + " proti " + euro(byGross[1].gross) + ").");
  }
  const adjusted = byReal.some(offer => realOf(offer) !== offer.gross);
  if (adjusted && byReal.length >= 2) {
    parts.push("Z vpisanimi ocenami manjkajočega je nižji " + names(byReal[0]) + " (" + euro(realOf(byReal[0])) + ").");
  }
  if (byScope.length >= 2) {
    const wider = byScope[0];
    const narrower = byScope[byScope.length - 1];
    const gap = missing(narrower).filter(name => !missing(wider).includes(name));
    parts.push("Po obsegu je širši " + names(wider) + (gap.length ? ". Pri " + names(narrower) + " manjka: " + gap.slice(0, 6).join(", ") + "." : "."));
  }
  if (areas.length > 1) parts.push("Cena na m² ni neposredno primerljiva, ker ponudbe navajajo različno površino (" + areas.map(area => area + " m²").join(" in ") + ").");
  return parts.join(" ") || "Za pregled potrebujem vsaj dve ponudbi s cenami.";
}

function sampleOffer(partial) {
  const offer = Object.assign(blankOffer(), partial, { id: uid() });
  offer.items = partial.items.map(item => Object.assign({ id: uid(), included: true, detail: item.price == null }, item));
  offer.validUntil = addDays(offer.date, offer.validDays);
  offer.vatAmount = Math.round((offer.gross - offer.net) * 100) / 100;
  return offer;
}
async function addSample() {
  const first = sampleOffer({
    company: "Projektni biro Sever d.o.o.", offerNo: "12/2026", date: "2026-11-01", validDays: 30,
    net: 9000, vatRate: 22, gross: 10980, area: 140, floors: "P+1", parcel: "vzorec, k.o. Vzorčna",
    payment: "30 % ob naročilu, ostalo po fazah.", deadlines: "DPP 30 dni, DGD 60 dni, PZI 30 dni po dovoljenju.",
    exclusions: ["Geodetski posnetek ni zajet."],
    items: [
      { title: "DPP", price: 1800, category: "dpp" },
      { title: "DGD", price: 2800, category: "dgd" },
      { title: "PZI", price: 4400, category: "pzi" },
      { title: "Arhitektura", price: null, category: "pzi-arhitektura", detail: true },
      { title: "Konstrukcije", price: null, category: "pzi-konstrukcije", detail: true }
    ]
  });
  const second = sampleOffer({
    company: "Atelje Jug d.o.o.", offerNo: "44/2026", date: "2026-11-10", validDays: 15,
    net: 7600, vatRate: 22, gross: 9272, area: 140, floors: "P+1", parcel: "vzorec, k.o. Vzorčna",
    payment: "Po dogovoru ob fazah.", deadlines: "DGD 45 dni po projektnih pogojih.",
    exclusions: ["Popis del ni predmet ponudbe."],
    items: [
      { title: "Geodetski posnetek", price: 450, category: "geodetski" },
      { title: "DPP", price: 1500, category: "dpp" },
      { title: "DGD", price: 2500, category: "dgd" },
      { title: "PZI", price: 3150, category: "pzi" },
      { title: "Arhitektura", price: null, category: "pzi-arhitektura", detail: true }
    ]
  });
  await saveOffer(first);
  await saveOffer(second);
  await loadOffers();
  selected = new Set([first.id, second.id]);
  screen = "compare";
  paint();
}

function bytesToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
function exportBackup() {
  const payload = {
    version: 1,
    folders,
    offers: offers.map(offer => Object.assign({}, offer, {
      file: offer.file && offer.file.data ? { name: offer.file.name, type: offer.file.type, base64: bytesToBase64(offer.file.data) } : null
    }))
  };
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: "application/json" }));
  link.download = "ponudbe-kopija.json";
  link.click();
}
async function importBackup(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file) return;
  if (!/\.json$/i.test(file.name || "") && !/json|text\/plain|octet-stream/i.test(file.type || "")) {
    alert("Ta datoteka ni kopija ponudb. V Datotekah izberi datoteko .json.");
    return;
  }
  let payload;
  try { payload = JSON.parse(await file.text()); }
  catch { alert("Te datoteke ne znam prebrati. Kopija mora biti datoteka .json iz izvoza."); return; }
  if (!payload || !Array.isArray(payload.offers)) {
    alert("Ta datoteka ni kopija ponudb. Izvozi jo v aplikaciji in jo nato uvozi.");
    return;
  }
  for (const folder of payload.folders || []) await saveFolder(folder);
  for (const offer of payload.offers || []) {
    if (offer.file && offer.file.base64) {
      const binary = atob(offer.file.base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      offer.file = { name: offer.file.name, type: offer.file.type, data: bytes.buffer };
    }
    await saveOffer(offer);
  }
  await loadOffers();
  paint();
}
document.getElementById("print").onclick = () => window.print();
await loadOffers();
paint();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
