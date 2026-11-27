import { CATEGORIES, parseMoney, parseOfferFromText, textFromItems, blankOffer } from "./parse.js";

const catName = Object.fromEntries(CATEGORIES);
const app = document.getElementById("app");
const progress = document.getElementById("progress");
const progressText = document.getElementById("progressText");
const progressFill = document.getElementById("progressFill");
let offers = [];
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
    const request = indexedDB.open("ponudbe", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("offers", { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function loadOffers() {
  const database = await db();
  offers = await new Promise((resolve, reject) => {
    const request = database.transaction("offers").objectStore("offers").getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
  offers.sort((a, b) => (a.date || "").localeCompare(b.date || ""));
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
      return api.createWorker("slv", 1, {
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
async function renderPage(page) {
  const viewport = page.getViewport({ scale: 1.6 });
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const task = page.render({ canvasContext: canvas.getContext("2d"), viewport, canvas });
  await task.promise;
  return canvas.toDataURL("image/png");
}
async function readFile(file) {
  if (/^image\//.test(file.type) || /\.(png|jpe?g|webp|gif)$/i.test(file.name)) {
    setProgress("Prepoznavam sliko…", 0.2);
    const url = await new Promise(resolve => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
    const text = await ocrImage(url, ratio => setProgress("Prepoznavam sliko… " + Math.round(ratio * 100) + " %", 0.2 + ratio * 0.7));
    return finishDraft(parseOfferFromText(text), text);
  }
  const buffer = await file.arrayBuffer();
  const pdfjs = await loadPdf();
  const doc = await pdfjs.getDocument({ data: buffer }).promise;
  let combined = "";
  for (let number = 1; number <= doc.numPages; number++) {
    setProgress("Berem stran " + number + " od " + doc.numPages + "…", (number - 1) / doc.numPages);
    const page = await doc.getPage(number);
    const content = await page.getTextContent();
    const items = content.items.filter(item => item.str && String(item.str).trim()).map(item => ({
      str: item.str, x: item.transform[4], y: item.transform[5]
    }));
    const plain = textFromItems(items);
    if (plain.replace(/\s/g, "").length < 40) {
      setProgress("Stran " + number + " je skenirana. Prepoznavam besedilo…", (number - 0.6) / doc.numPages);
      const image = await renderPage(page);
      combined += await ocrImage(image, ratio => setProgress("Stran " + number + ": " + Math.round((ratio || 0) * 100) + " %", (number - 1 + (ratio || 0)) / doc.numPages)) + "\n";
    } else combined += plain + "\n";
  }
  return finishDraft(parseOfferFromText(combined), combined);
}
function finishDraft(parsed, raw) {
  const offer = Object.assign(blankOffer(), parsed, { id: uid(), raw });
  offer.items = (offer.items || []).map(item => Object.assign({ id: uid(), title: "", price: null, category: "ostalo", included: true, detail: false }, item, { id: uid() }));
  offer.validUntil = addDays(offer.date, offer.validDays);
  return offer;
}

function paint() {
  document.getElementById("print").hidden = screen !== "compare";
  if (screen === "review") paintReview();
  else if (screen === "compare") paintCompare();
  else paintHome();
}
function paintHome() {
  const cards = offers.map(offer => {
    const state = validity(offer);
    return `<article class="card offer">
      <input type="checkbox" data-pick="${offer.id}" ${selected.has(offer.id) ? "checked" : ""} aria-label="Izberi ${esc(offer.company || "ponudbo")}">
      <div><b>${esc(offer.company || "Ponudba brez imena")}</b><span class="muted">${esc(offer.offerNo || "brez številke")} · ${esc(slDate(offer.date) || "brez datuma")}</span><br><span class="tag ${state.cls}">${esc(state.text)}</span></div>
      <div style="text-align:right"><b>${euro(offer.gross)}</b><br><button type="button" data-edit="${offer.id}">Uredi</button> <button class="warn" type="button" data-del="${offer.id}">Izbriši</button></div>
    </article>`;
  }).join("");
  app.innerHTML = `<div class="row noprint">
      <label class="file primary">Naloži ponudbo<input id="files" type="file" accept="application/pdf,image/*" multiple hidden></label>
      <button type="button" id="compare" ${selected.size < 2 ? "disabled" : ""}>Primerjaj (${selected.size})</button>
      <button type="button" id="sample">Izmišljen primer</button>
      ${offers.length ? `<button class="warn" type="button" id="wipe">Izbriši vse</button>` : ""}
    </div>
    <p class="note">PDF ali fotografija ponudbe se prebere v telefonu. Nič se ne pošlje na strežnik. Po prvem branju skenirane ponudbe deluje tudi brez povezave, ko so knjižnice že prenesene.</p>
    ${cards || `<article class="card"><h2>Še ni ponudb</h2><p class="muted">Naloži dve ali več ponudb za isto hišo. Pred shranjevanjem preveri vsako polje.</p></article>`}`;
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

function field(name, label, value, type) {
  return `<label>${label}<input data-field="${name}" type="${type || "text"}" value="${esc(value ?? "")}"></label>`;
}
function paintReview() {
  const sum = draft.items.filter(item => item.price != null).reduce((total, item) => total + Number(item.price), 0);
  const same = draft.net != null && Math.abs(sum - Number(draft.net)) < 0.05;
  const options = CATEGORIES.map(([id, label]) => `<option value="${id}">${esc(label)}</option>`).join("");
  app.innerHTML = `<h2>${draft.company ? "Preveri ponudbo" : "Nova ponudba"}</h2>
    <p class="note">Samodejno branje ni popolno. Popravi, kar ne drži, potem shrani.</p>
    <article class="card"><div class="grid two">
      ${field("company", "Ponudnik", draft.company)}
      ${field("offerNo", "Številka ponudbe", draft.offerNo)}
      ${field("date", "Datum", draft.date, "date")}
      ${field("validDays", "Veljavnost (dni)", draft.validDays ?? "", "number")}
      ${field("area", "Površina m²", draft.area ?? "", "text")}
      ${field("floors", "Etažnost", draft.floors)}
      ${field("parcel", "Parcela", draft.parcel)}
      ${field("net", "Neto", moneyInput(draft.net))}
      ${field("vatRate", "DDV %", draft.vatRate ?? "")}
      ${field("vatAmount", "Znesek DDV", moneyInput(draft.vatAmount))}
      ${field("gross", "Bruto", moneyInput(draft.gross))}
    </div>
    <p class="${same ? "tag ok" : "tag warn"}">Seštevek postavk ${euro(sum)}. Neto v ponudbi ${euro(draft.net)}.</p>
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
    <div class="row noprint"><button class="primary" type="button" id="save">Shrani</button><button type="button" id="cancel">Prekliči</button></div>`;
  app.querySelectorAll("[data-field]").forEach(input => input.oninput = () => {
    const key = input.dataset.field;
    if (key === "exclusions") draft.exclusions = input.value.split("\n").map(line => line.trim()).filter(Boolean);
    else if (["net", "vatAmount", "gross", "area"].includes(key)) draft[key] = input.value === "" ? null : parseMoney(input.value);
    else if (key === "vatRate" || key === "validDays") draft[key] = input.value === "" ? null : Number(String(input.value).replace(",", "."));
    else draft[key] = input.value;
    draft.validUntil = addDays(draft.date, draft.validDays);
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

function chosen() { return offers.filter(offer => selected.has(offer.id)); }
function cellFor(offer, category) {
  return offer.items.find(item => item.category === category && item.price != null) || offer.items.find(item => item.category === category);
}
function paintCompare() {
  const list = chosen();
  if (list.length < 2) { screen = "home"; paint(); return; }
  const present = new Set(list.flatMap(offer => offer.items.map(item => item.category)));
  const rows = CATEGORIES.filter(([id]) => present.has(id));
  const priced = {};
  rows.forEach(([id]) => {
    const values = list.map(offer => cellFor(offer, id)).map(cell => cell && cell.price != null ? Number(cell.price) : null).filter(value => value != null);
    priced[id] = values.length >= 2 ? Math.min(...values) : null;
  });
  const head = list.map(offer => `<th>${esc(offer.company || "Ponudba")}<br><span class="muted">${esc(offer.offerNo || "")}</span></th>`).join("");
  const body = rows.map(([id, label]) => {
    const cells = list.map(offer => {
      const cell = cellFor(offer, id);
      if (cell && cell.price != null) {
        const cheap = priced[id] != null && Number(cell.price) === priced[id];
        return `<td class="${cheap ? "cheap" : ""}">${euro(cell.price)}</td>`;
      }
      if (cell && cell.included) return `<td>v ceni sklopa</td>`;
      const current = estimates[offer.id] && estimates[offer.id][id];
      return `<td class="miss">ni vključeno<br><input data-est="${offer.id}|${id}" inputmode="decimal" placeholder="ocena €" value="${esc(current ? moneyInput(current) : "")}"></td>`;
    }).join("");
    return `<tr><th>${esc(label)}</th>${cells}</tr>`;
  }).join("");
  const realOf = offer => {
    const extra = rows.reduce((sum, [id]) => {
      const cell = cellFor(offer, id);
      if (cell) return sum;
      const guess = estimates[offer.id] && estimates[offer.id][id];
      return sum + (guess ? Number(guess) : 0);
    }, 0);
    return offer.gross == null ? null : Math.round((Number(offer.gross) + extra) * 100) / 100;
  };
  const summary = summaryText(list, rows, realOf);
  const facts = list.map(offer => {
    const state = validity(offer);
    const per = offer.gross != null && offer.area ? euro(offer.gross / offer.area) : "—";
    return `<article class="card"><b>${esc(offer.company || "Ponudba")}</b>
      <p>Neto ${euro(offer.net)} · DDV ${esc(offer.vatRate ?? "—")} % (${euro(offer.vatAmount)}) · bruto ${euro(offer.gross)}</p>
      <p>${esc(offer.area ? offer.area + " m²" : "brez m²")} · ${esc(offer.floors || "etažnost ni navedena")} · ${per} / m²</p>
      <p><span class="tag ${state.cls}">${esc(state.text)}</span></p>
      <p class="note">Realna primerjava z ocenami manjkajočega: <b>${euro(realOf(offer))}</b></p>
      <p><b>Plačilo.</b> ${esc(offer.payment || "Ni navedeno.")}</p>
      <p><b>Roki.</b> ${esc(offer.deadlines || "Ni navedeno.")}</p>
      <p><b>Ni zajeto.</b> ${offer.exclusions && offer.exclusions.length ? offer.exclusions.map(esc).join(" ") : "Ni posebej navedeno."}</p>
    </article>`;
  }).join("");
  app.innerHTML = `<div class="row noprint"><button type="button" id="back">Nazaj</button></div>
    <section class="summary"><article class="card"><h2>Pregled</h2><p>${summary}</p><p class="note">To je pregled za odločanje, ne pravni ali strokovni nasvet.</p></article>${facts}</section>
    <div class="scroll"><table><thead><tr><th>Postavka</th>${head}</tr></thead><tbody>${body}</tbody></table></div>
    <p class="note">Zelena celica je najnižja cena v vrstici, kadar jo navajata vsaj dve ponudbi. V prazno polje lahko vpišeš svojo oceno manjkajoče postavke. Prišteje se k realni primerjavi.</p>`;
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

document.getElementById("print").onclick = () => window.print();
await loadOffers();
paint();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
