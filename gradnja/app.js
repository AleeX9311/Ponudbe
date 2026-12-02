import { configureCloud, currentUser, isConfigured, queueCloud, signInEmail, signInGoogle, signOutCloud, startCloud } from "./cloud.js";
import { PLAN_SKETCH, createDefaultPlan, mountPlan } from "./plan.js";

const FILE_ACCEPT = ".pdf,.png,.jpg,.jpeg,.heic,.heif,.webp,.gif,application/pdf,image/*,image/heic,image/heif";
const CAMERA_ACCEPT = "image/*,.heic,.heif,image/heic,image/heif";
const GROUPS = [["priprava", "Priprava in dovoljenja"], ["gradnja", "Gradnja"], ["zakljucek", "Zaključek"], ["dodatno", "Dodatno"]];
const STATUSES = [["caka", "Čaka"], ["vteku", "V teku"], ["koncano", "Končano"], ["zamuda", "Zamuda"]];
const OFFER_STATUSES = [["osnutek", "Osnutek"], ["poslano", "Poslano"], ["sprejeta", "Sprejeta"], ["zavrnjena", "Zavrnjena"]];
const CATEGORIES = [["dokumentacija", "Projektna dokumentacija"], ["dovoljenja", "Dovoljenja"], ["pogodbe", "Pogodbe"], ["nacrti", "Načrti"], ["drugo", "Drugo"]];
const WEATHER = [["", "Ni zabeleženo"], ["soncno", "Sončno"], ["delno", "Delno oblačno"], ["oblacno", "Oblačno"], ["dez", "Dež"], ["sneg", "Sneg"], ["veter", "Veter"]];
const ROOTS = ["dashboard", "plan", "phases", "invoices", "diary", "more"];
const TITLES = {
  dashboard: "Pregled", plan: "Načrt", phases: "Faze", phase: "Faza", invoices: "Računi", invoice: "Račun",
  costs: "Stroški", diary: "Dnevnik", diaryForm: "Zapis", documents: "Dokumenti", document: "Dokument",
  contacts: "Izvajalci", contact: "Stik", search: "Iskanje", project: "Projekt", more: "Več",
  backup: "Kopija", offer: "Ponudba", account: "Oblak"
};
const HINTS = {
  izp: "Zasnova, s katero se zmenita obseg in videz. Ni obvezna, je pa dobra osnova za DGD.",
  dgd: "Dokumentacija za mnenja in gradbeno dovoljenje. Mnenja priložiš vlogi, niso del načrtov.",
  gd: "Vlogo vložiš na upravni enoti. Zidati smeš, ko je dovoljenje dokončno ali pravnomočno.",
  pzi: "Načrti, po katerih se zida: arhitektura, konstrukcija in inštalacije.",
  prijava: "Pred prijavo imenuj nadzornika in naroči zakoličbo. Gradnja lahko steče osem dni po uspešni prijavi.",
  zakolicba: "Geodet prenese objekt iz dovoljenja na parcelo.",
  izkop: "Izkop po načrtu, preden se vlije temeljna plošča.",
  temelj: "Armiranobetonska plošča na tamponu, s hidroizolacijo.",
  "stene-p": "Opečne stene pritličja, skupaj z odprtino za garažo.",
  plosca: "Medetažna plošča med garažo in stanovanjem.",
  "stene-n": "Opečne stene nadstropja in venci.",
  streha: "Ravna streha z naklonom, izolacijo in hidroizolacijo.",
  okna: "Okna in vrata po merah iz PZI, vgradnja in tesnjenje.",
  instalacije: "Elektrika, voda, odtoki in ogrevanje.",
  ometi: "Notranji ometi in estrihi. Estrih se mora posušiti, preden pridejo obloge.",
  fasada: "Toplotna izolacija in zaključni sloj.",
  zakljucna: "Tlaki, notranja vrata, sanitarna oprema in slikopleskarska dela.",
  pid: "Načrti dejansko izvedenih del. Brez njih ni uporabnega dovoljenja.",
  ud: "Za manj zahtevno stavbo se uporabno dovoljenje pogosto izda na podlagi dokumentacije in izjav, brez tehničnega pregleda. Pregled se opravi za zahtevne objekte ali če ga zahtevaš sam."
};

const data = { project: null, phases: [], invoices: [], offers: [], documents: [], contacts: [], diary: [], files: [], plans: [] };
let planUi = null;
const ui = {
  view: "dashboard", id: null, q: "", pay: "all", phaseFilter: "", contactFilter: "", docCat: "all",
  form: null, pending: [], presetPhase: "", returnTo: "invoices", returnId: null, focus: ""
};
const urls = new Map();
let db;
let chain = Promise.resolve();
let saving = false;

function enqueue(work) {
  const run = chain.then(work, work);
  chain = run.then(() => {}, () => {});
  return run;
}
function esc(value) {
  return String(value ?? "").replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[ch]));
}
function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
function byId(list, id) { return (list || []).find(item => item.id === id) || null; }
function labelOf(list, id) { return (list.find(item => item[0] === id) || ["", ""])[1]; }
function statusLabel(id) { return labelOf(STATUSES, id) || "Čaka"; }
function statusClass(id) { return STATUSES.some(item => item[0] === id) ? id : "caka"; }
function weatherLabel(id) { return labelOf(WEATHER, id || ""); }
function catLabel(id) { return labelOf(CATEGORIES, id) || "Drugo"; }
function offerLabel(id) { return labelOf(OFFER_STATUSES, id) || "Osnutek"; }
function todayIso() {
  const date = new Date();
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}
function slDate(iso) {
  const match = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? Number(match[3]) + ". " + Number(match[2]) + ". " + match[1] : "";
}
function daysUntil(iso) {
  return Math.round((new Date(iso + "T12:00:00") - new Date(todayIso() + "T12:00:00")) / 86400000);
}
function relative(iso) {
  const days = daysUntil(iso);
  if (days === 0) return "danes";
  if (days === 1) return "jutri";
  if (days === -1) return "včeraj";
  if (days > 1) return "čez " + days + " dni";
  return "pred " + (-days) + " dni";
}
function dueClass(iso) {
  if (!iso) return "";
  const days = daysUntil(iso);
  if (days < 0) return "bad";
  if (days <= 14) return "warn";
  return "";
}
function euro(value) {
  if (value == null || value === "" || !Number.isFinite(Number(value))) return "—";
  const n = Number(value);
  const sign = n < 0 ? "−" : "";
  const cents = Math.round(Math.abs(n) * 100);
  const whole = Math.floor(cents / 100);
  const frac = String(cents % 100).padStart(2, "0");
  return sign + String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + frac + " €";
}
function moneyInput(value) {
  if (value == null || value === "" || !Number.isFinite(Number(value))) return "";
  return euro(value).replace(" €", "").replace("−", "-");
}
function parseMoney(value) {
  if (value == null) return null;
  let s = String(value).trim().replace(/\s/g, "").replace("€", "").replace("−", "-");
  if (!s || s === "-") return null;
  const neg = s.startsWith("-");
  if (neg) s = s.slice(1);
  if (s.includes(",") && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");
  else if (s.includes(",")) s = s.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  return (neg ? -1 : 1) * Math.round(n * 100) / 100;
}
function splitGross(gross, rate) {
  const net = Math.round(gross * 100 / (1 + rate / 100)) / 100;
  const vat = Math.round((gross - net) * 100) / 100;
  return { net, vat, gross };
}
function fromNet(net, rate) {
  const gross = Math.round(net * (1 + rate / 100) * 100) / 100;
  const vat = Math.round((gross - net) * 100) / 100;
  return { net, vat, gross };
}
function norm(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function todayLabel() {
  const text = new Date().toLocaleDateString("sl-SI", { weekday: "long", day: "numeric", month: "long" });
  return text.charAt(0).toUpperCase() + text.slice(1);
}
function rangeText(a, b) {
  if (a && b) return slDate(a) + " – " + slDate(b);
  if (a) return "od " + slDate(a);
  if (b) return "do " + slDate(b);
  return "";
}
function moneySum(list, pred) {
  return (list || []).filter(pred || (() => true)).reduce((sum, row) => sum + (Number(row.gross) || 0), 0);
}
function budgetSum(list) {
  return (list || data.phases).reduce((sum, phase) => sum + (Number(phase.budget) || 0), 0);
}
function pct(part, whole) {
  if (!(whole > 0)) return part > 0 ? 100 : 0;
  return Math.max(0, Math.min(100, part / whole * 100));
}
function currentPhase() {
  return data.phases.find(phase => phase.status === "vteku") || data.phases.find(phase => phase.status === "zamuda") || null;
}
function checkRatio(phase) {
  const list = phase?.checklist || [];
  if (!list.length) return phase?.status === "koncano" ? 1 : 0;
  return list.filter(item => item.done).length / list.length;
}
function telHref(phone) {
  let digits = String(phone || "").replace(/[^\d+]/g, "");
  if (digits.startsWith("00")) digits = "+" + digits.slice(2);
  else if (digits.startsWith("0")) digits = "+386" + digits.slice(1);
  return "tel:" + digits;
}
function isImage(item) {
  const mime = (item?.mime || "").toLowerCase();
  const name = (item?.name || "").toLowerCase();
  return mime.startsWith("image/") || /\.(heic|heif|jpe?g|png|gif|webp|tiff?)$/.test(name);
}
function allowedFile(file) {
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").toLowerCase();
  if (type.startsWith("video/")) return false;
  if (type === "application/pdf" || name.endsWith(".pdf")) return true;
  if (type.startsWith("image/")) return true;
  return /\.(heic|heif|jpe?g|png|gif|webp|tiff?)$/.test(name);
}
function guessMime(name) {
  const lower = (name || "").toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".heic")) return "image/heic";
  if (lower.endsWith(".heif")) return "image/heif";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  return "image/jpeg";
}
function niceName(file) {
  if (file.name) return file.name;
  const mime = file.type || "";
  const ext = mime.includes("pdf") ? "pdf" : (mime.includes("png") ? "png" : (mime.includes("heic") ? "heic" : "jpg"));
  return "fotografija-" + todayIso() + "." + ext;
}
function fileUrl(file) {
  if (!file?.blob) return "";
  if (!urls.has(file.id)) urls.set(file.id, URL.createObjectURL(file.blob));
  return urls.get(file.id);
}
function revokeAll() {
  for (const url of urls.values()) URL.revokeObjectURL(url);
  urls.clear();
}

function icon(name) {
  const paths = {
    back: '<path d="M15 5 7 12l8 7"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
    home: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6 10.5V20h12v-9.5"/>',
    camera: '<path d="M4 8h3l2-2h6l2 2h3v11H4Z"/><circle cx="12" cy="13" r="3.2"/>',
    image: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="m4 15 4-3 3 2 3-4 6 5"/>',
    phone: '<path d="M8 4h2l1 4-2 1a12 12 0 0 0 6 6l1-2 4 1v2a2 2 0 0 1-2 2A14 14 0 0 1 6 6a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m4 8 8 6 8-6"/>',
    file: '<path d="M7 3h7l5 5v13H7Z"/><path d="M14 3v5h5"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    book: '<path d="M7 3h11v18H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M11 8h5M11 12h5"/>',
    chart: '<path d="M4 19V5M4 19h16"/><path d="M8 16v-5M12 16V8M16 16v-7"/>',
    pencil: '<path d="M4 20h4l10-10-4-4L4 16v4z"/><path d="m13 7 4 4"/>',
    doc: '<path d="M7 3h7l5 5v13H7Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    shield: '<path d="M12 3 5 6v6c0 4 3 6.5 7 8 4-1.5 7-4 7-8V6l-7-3z"/>',
    ruler: '<path d="M4 16 16 4l4 4L8 20H4v-4z"/><path d="m8 12 1.5 1.5M11 9l1.5 1.5"/>',
    flag: '<path d="M6 21V4"/><path d="M6 5h11l-2 3 2 3H6"/>',
    pin: '<path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z"/><circle cx="12" cy="11" r="1.6"/>',
    shovel: '<path d="M14 3 9 8l2 2-6 6v3h3l6-6 2 2 5-5"/>',
    layers: '<path d="m12 3 8 4-8 4-8-4 8-4z"/><path d="m4 12 8 4 8-4M4 16l8 4 8-4"/>',
    wall: '<path d="M4 8h16M4 14h16M4 20h16M9 4v4M15 8v6M8 14v6"/>',
    square: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    building: '<path d="M5 20V6l7-3 7 3v14"/><path d="M9 20v-4h6v4M9 9h.01M12 9h.01M15 9h.01M9 13h.01M12 13h.01M15 13h.01"/>',
    roof: '<path d="M3 12 12 4l9 8"/><path d="M6 11v8h12v-8"/>',
    window: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16M4 12h16"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
    brush: '<path d="M14 4c2 2 2 5 0 7l-7 7H4v-3l7-7c2-2 5-2 7-1z"/>',
    check: '<circle cx="12" cy="12" r="8"/><path d="m8.5 12 2.2 2.2 4.8-5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    badge: '<circle cx="12" cy="9" r="5"/><path d="m8 13 1 8 3-2 3 2 1-8"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .4-8 6 6 0 0 0-11.5 1.5A3.5 3.5 0 0 0 7 18z"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ""}</svg>`;
}
function field(label, inner) { return `<label class="field">${esc(label)}${inner}</label>`; }
function emptyHtml(title, text) {
  return `<div class="card empty"><div class="empty-mark">${icon("file")}</div><h2>${esc(title)}</h2><p class="muted">${esc(text)}</p></div>`;
}
function options(list, selected) {
  return list.map(([value, label]) => `<option value="${value}"${value === selected ? " selected" : ""}>${esc(label)}</option>`).join("");
}
function phaseOptions(selected, emptyLabel) {
  let html = emptyLabel ? `<option value=""${!selected ? " selected" : ""}>${esc(emptyLabel)}</option>` : "";
  for (const [gid, label] of GROUPS) {
    const items = data.phases.filter(phase => phase.group === gid);
    if (!items.length) continue;
    html += `<optgroup label="${esc(label)}">`;
    for (const phase of items) html += `<option value="${phase.id}"${phase.id === selected ? " selected" : ""}>${esc(phase.name)}</option>`;
    html += "</optgroup>";
  }
  return html;
}
function contactOptions(selected, emptyLabel) {
  let html = `<option value=""${!selected ? " selected" : ""}>${esc(emptyLabel || "Brez izvajalca")}</option>`;
  for (const contact of data.contacts) html += `<option value="${contact.id}"${contact.id === selected ? " selected" : ""}>${esc(contact.name)}</option>`;
  return html;
}
function segment(act, current, items) {
  return `<div class="segment">${items.map(([value, label]) => `<button type="button" data-act="${act}" data-value="${value}" class="${String(current) === String(value) ? "on" : ""}">${esc(label)}</button>`).join("")}</div>`;
}
function fileTile(item, removeAct) {
  const url = item.url || (item.blob ? fileUrl(item) : "");
  const name = esc(item.name || "Datoteka");
  const open = url ? `<a href="${url}" target="_blank" rel="noopener">Odpri</a>` : "";
  const remove = removeAct ? `<button type="button" class="btn warn" data-act="${removeAct}" data-id="${esc(item.id)}">Odstrani</button>` : "";
  if (isImage(item)) {
    return `<figure class="preview"><img data-preview data-name="${name}" src="${url}" alt="${name}"><div class="row">${open}${remove}</div></figure>`;
  }
  return `<div class="filechip"><span>${icon("file")} ${name}</span>${open}${remove}</div>`;
}
function fileTiles(items, removeAct) {
  if (!items?.length) return "";
  return `<div class="previews">${items.map(item => fileTile(item, removeAct)).join("")}</div>`;
}
function pickersHtml(prefix) {
  return `<div class="shots">
      <label class="shot cam"><input id="${prefix}Cam" type="file" data-file="camera" accept="${CAMERA_ACCEPT}" capture="environment">${icon("camera")}<strong>Fotografiraj</strong><span>Kamera</span></label>
      <label class="shot"><input id="${prefix}File" type="file" data-file="library" accept="${FILE_ACCEPT}" multiple>${icon("image")}<strong>Izberi</strong><span>PDF, HEIC, fotografije</span></label>
    </div>${fileTiles(ui.pending, "drop-file")}`;
}
function saveBar(label) {
  return `<div class="savbar"><button class="btn primary block" type="submit">${esc(label)}</button></div>`;
}
function badge(fileIds) {
  const ids = fileIds || [];
  if (!ids.length) return `<span class="tag warn">Brez datoteke</span>`;
  const file = byId(data.files, ids[0]);
  if (!file) return `<span class="tag">Datoteka</span>`;
  const extra = ids.length > 1 ? `<span class="small muted">+${ids.length - 1}</span>` : "";
  if (isImage(file)) return `<img class="mini" data-preview data-name="${esc(file.name)}" src="${fileUrl(file)}" alt="">${extra}`;
  return `<span class="tag">${/pdf/i.test((file.mime || "") + file.name) ? "PDF" : "Datoteka"}</span>${extra}`;
}
function thumbs(ids) {
  const images = (ids || []).map(id => byId(data.files, id)).filter(file => file && isImage(file));
  if (!images.length) return "";
  return `<div class="thumbs">${images.slice(0, 6).map(file => `<img data-preview data-name="${esc(file.name)}" src="${fileUrl(file)}" alt="">`).join("")}</div>`;
}
function ring(ratio) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(1, ratio)));
  const shown = Math.round(ratio * 100);
  return `<div class="ringwrap" role="img" aria-label="${shown} odstotkov"><svg viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="${r}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="7"></circle><circle cx="44" cy="44" r="${r}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}" transform="rotate(-90 44 44)"></circle></svg><b>${shown}<small>%</small></b></div>`;
}
const PHASE_FACE = {
  izp: ["#5856d6", "pencil"], dgd: ["#007aff", "doc"], gd: ["#32ade6", "shield"], pzi: ["#00c7be", "ruler"],
  prijava: ["#30b0c7", "flag"], zakolicba: ["#34c759", "pin"], izkop: ["#8e8e93", "shovel"], temelj: ["#a2845e", "layers"],
  "stene-p": ["#ff9500", "wall"], plosca: ["#ff6b00", "square"], "stene-n": ["#ff3b30", "building"], streha: ["#ff2d55", "roof"],
  okna: ["#af52de", "window"], instalacije: ["#5e5ce6", "bolt"], ometi: ["#64d2ff", "brush"], fasada: ["#0a84ff", "home"],
  zakljucna: ["#30d158", "check"], pid: ["#bf5af2", "folder"], ud: ["#c9a227", "badge"]
};
function faceFor(id) {
  if (PHASE_FACE[id]) return PHASE_FACE[id];
  const hues = ["#007aff", "#34c759", "#ff9500", "#ff2d55", "#af52de", "#5ac8fa"];
  let n = 0;
  for (const ch of String(id || "")) n += ch.charCodeAt(0);
  return [hues[n % hues.length], "layers"];
}
function phaseMark(phase) {
  const [color, glyph] = faceFor(phase?.id);
  return { color, html: `<span class="picon" style="--c:${color}">${icon(glyph)}</span>` };
}

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("gradnja", 3);
    request.onupgradeneeded = () => {
      const database = request.result;
      for (const name of ["meta", "phases", "invoices", "offers", "documents", "contacts", "diary", "files", "plans", "tombstones"]) {
        if (!database.objectStoreNames.contains(name)) database.createObjectStore(name, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
function tx(store, mode, fn) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const result = fn(transaction.objectStore(store));
    transaction.oncomplete = () => resolve(result?.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error || new Error("Shranjevanje je prekinjeno."));
  });
}
function put(store, value) { return tx(store, "readwrite", objectStore => objectStore.put(value)); }
function get(store, id) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(store).objectStore(store).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}
function all(store) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(store).objectStore(store).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}
function clearStore(store) { return tx(store, "readwrite", objectStore => objectStore.clear()); }
function remember(store, record) {
  const list = data[store];
  if (!Array.isArray(list)) return;
  const index = list.findIndex(item => item.id === record.id);
  if (index >= 0) list[index] = record;
  else list.push(record);
}
function save(store, record, opts = {}) {
  return enqueue(async () => {
    if (!opts.remote) {
      record.updated_at = new Date().toISOString();
      record.dirty = true;
    }
    await put(store, record);
    remember(store, record);
    if (!opts.remote) queueCloud();
  });
}
function remove(store, id, opts = {}) {
  return enqueue(async () => {
    if (!opts.remote) {
      await put("tombstones", { id: store + ":" + id, store, rowId: id, updated_at: new Date().toISOString() });
    }
    await tx(store, "readwrite", objectStore => objectStore.delete(id));
    if (Array.isArray(data[store])) data[store] = data[store].filter(item => item.id !== id);
    if (!opts.remote) queueCloud();
  });
}
async function wipe() {
  await chain;
  for (const store of ["meta", "phases", "invoices", "offers", "documents", "contacts", "diary", "files", "plans", "tombstones"]) await clearStore(store);
  revokeAll();
  data.project = null;
  data.phases = [];
  data.invoices = [];
  data.offers = [];
  data.documents = [];
  data.contacts = [];
  data.diary = [];
  data.files = [];
  data.plans = [];
}
function sortData() {
  data.phases.sort((a, b) => (a.order || 0) - (b.order || 0));
  const byDate = (a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
  data.invoices.sort(byDate);
  data.offers.sort(byDate);
  data.documents.sort(byDate);
  data.diary.sort(byDate);
  data.contacts.sort((a, b) => String(a.name || "").localeCompare(String(b.name || ""), "sl"));
}
function phaseSeed(partial, checks) {
  return Object.assign({
    status: "caka", plannedStart: "", plannedEnd: "", actualStart: "", actualEnd: "",
    notes: "", budget: 0, fileIds: [], custom: false,
    checklist: checks.map((item, index) => ({ id: partial.id + "-c" + (index + 1), text: item[0], done: !!item[1] }))
  }, partial);
}
function buildSample() {
  const phases = [
    phaseSeed({ id: "izp", group: "priprava", order: 1, name: "Idejna zasnova / IZP", budget: 2500, status: "vteku", plannedStart: "2026-12-01", plannedEnd: "2027-01-15", actualStart: "2026-12-01", notes: "Geokelenc d.o.o. pripravlja projektno dokumentacijo." }, [["Ponudba projektanta sprejeta", true], ["Tloris pritličja in nadstropja", false], ["Garaža, stanovanje in dostop usklajeni", false], ["Zasnova potrjena", false]]),
    phaseSeed({ id: "dgd", group: "priprava", order: 2, name: "DGD", budget: 4500, plannedStart: "2027-01-16", plannedEnd: "2027-03-31" }, [["Tehnično poročilo", false], ["Lokacijski in tehnični prikazi", false], ["Mnenja mnenjedajalcev k vlogi", false]]),
    phaseSeed({ id: "gd", group: "priprava", order: 3, name: "Gradbeno dovoljenje (UE)", budget: 1200, plannedStart: "2027-04-01", plannedEnd: "2027-06-30" }, [["Vloga na upravni enoti", false], ["Dopolnitve, če jih zahtevajo", false], ["Dokončnost ali pravnomočnost", false]]),
    phaseSeed({ id: "pzi", group: "priprava", order: 4, name: "PZI", budget: 6000, plannedStart: "2027-07-01", plannedEnd: "2027-08-15" }, [["Arhitektura", false], ["Gradbene konstrukcije", false], ["Inštalacije", false], ["Popis del in količin", false]]),
    phaseSeed({ id: "prijava", group: "priprava", order: 5, name: "Prijava začetka gradnje", budget: 200, plannedStart: "2027-08-16", plannedEnd: "2027-08-31" }, [["Nadzornik imenovan", false], ["Zakoličba naročena", false], ["Prijava vložena", false], ["Počakati osem dni", false]]),
    phaseSeed({ id: "zakolicba", group: "gradnja", order: 6, name: "Zakoličba", budget: 600, plannedStart: "2027-09-01", plannedEnd: "2027-09-05" }, [["Geodet na parceli", false], ["Zapisnik zakoličenja", false], ["Oznake na terenu", false]]),
    phaseSeed({ id: "izkop", group: "gradnja", order: 7, name: "Izkop", budget: 3500, plannedStart: "2027-09-08", plannedEnd: "2027-09-19" }, [["Izkop na globino iz PZI", false], ["Dno izkopa preverjeno", false], ["Nasip in utrjenost", false]]),
    phaseSeed({ id: "temelj", group: "gradnja", order: 8, name: "Temeljna plošča", budget: 16000, plannedStart: "2027-09-22", plannedEnd: "2027-10-10" }, [["Tampon in hidroizolacija", false], ["Armatura po načrtu", false], ["Betoniranje plošče", false], ["Nega betona", false]]),
    phaseSeed({ id: "stene-p", group: "gradnja", order: 9, name: "Stene pritličja", budget: 12000, plannedStart: "2027-10-13", plannedEnd: "2027-11-07" }, [["Zidanje z opeko", false], ["Preklade in odprtina za garažo", false], ["Vertikalni venci", false]]),
    phaseSeed({ id: "plosca", group: "gradnja", order: 10, name: "Plošča", budget: 14000, plannedStart: "2027-11-10", plannedEnd: "2027-11-28" }, [["Opaž in podpore", false], ["Armatura in preboji", false], ["Betoniranje", false], ["Sprostitev opaža", false]]),
    phaseSeed({ id: "stene-n", group: "gradnja", order: 11, name: "Stene nadstropja", budget: 11000, plannedStart: "2027-12-01", plannedEnd: "2027-12-19" }, [["Zidanje", false], ["Odprtine za okna", false], ["Venci", false]]),
    phaseSeed({ id: "streha", group: "gradnja", order: 12, name: "Ravna streha", budget: 18000, plannedStart: "2028-01-10", plannedEnd: "2028-02-06" }, [["Naklon proti odtokom", false], ["Toplotna izolacija", false], ["Hidroizolacija in atika", false], ["Preizkus tesnosti", false]]),
    phaseSeed({ id: "okna", group: "gradnja", order: 13, name: "Okna in vrata", budget: 14000, plannedStart: "2028-02-15", plannedEnd: "2028-03-05" }, [["Naročilo po merah iz PZI", false], ["Vgradnja", false], ["Tesnjenje špalet", false]]),
    phaseSeed({ id: "instalacije", group: "gradnja", order: 14, name: "Inštalacije", budget: 22000, plannedStart: "2028-02-20", plannedEnd: "2028-04-15" }, [["Elektrika", false], ["Voda in odtoki", false], ["Ogrevanje", false], ["Preboji zatesnjeni", false]]),
    phaseSeed({ id: "ometi", group: "gradnja", order: 15, name: "Ometi in estrihi", budget: 12000, plannedStart: "2028-03-15", plannedEnd: "2028-04-30" }, [["Notranji ometi", false], ["Estrihi in dilatacije", false], ["Čas sušenja", false]]),
    phaseSeed({ id: "fasada", group: "gradnja", order: 16, name: "Fasada", budget: 16000, plannedStart: "2028-04-15", plannedEnd: "2028-05-20" }, [["Izolacija", false], ["Armirni sloj in vogalniki", false], ["Zaključni sloj", false], ["Police", false]]),
    phaseSeed({ id: "zakljucna", group: "gradnja", order: 17, name: "Zaključna dela", budget: 24000, plannedStart: "2028-04-01", plannedEnd: "2028-06-30" }, [["Tlaki", false], ["Notranja vrata in sanitarna oprema", false], ["Slikopleskarska dela", false], ["Zunanja ureditev ob objektu", false]]),
    phaseSeed({ id: "pid", group: "zakljucek", order: 18, name: "PID", budget: 2500, plannedStart: "2028-06-01", plannedEnd: "2028-06-30" }, [["Načrti izvedenega stanja", false], ["Izjave nadzornika in izvajalcev", false], ["Geodetski posnetek", false]]),
    phaseSeed({ id: "ud", group: "zakljucek", order: 19, name: "Tehnični pregled / uporabno dovoljenje", budget: 800, plannedStart: "2028-07-01", plannedEnd: "2028-08-31" }, [["Zahteva za uporabno dovoljenje", false], ["Izjava, da so dela skladna z dovoljenjem", false], ["Minimalna komunalna oskrba", false], ["Odprava morebitnih pripomb", false]])
  ];
  return {
    project: {
      id: "project", name: "Prizidek P+1", place: "Mezgovci", parcel: "parc. 358/2, k.o. 383 Mezgovci",
      size: "8 × 10 m, približno 160 m² bruto",
      program: "Garaža v pritličju (približno 80 m²) in stanovanje v nadstropju (približno 80 m²).",
      structure: "Temeljna plošča, opečne stene in ravna streha.",
      designer: "Geokelenc d.o.o.", designerNote: "Ponudba za projektno dokumentacijo je sprejeta 30. 11. 2026.",
      owner: "Aleks", budgetNote: "Zneski pri fazah so okviren vzorec, da vidiš proračun. Popravi jih, ko dobiš ponudbe."
    },
    phases,
    invoices: [],
    offers: [{
      id: "off-geokelenc", phaseId: "izp", contactId: "geokelenc", title: "Projektna dokumentacija",
      status: "sprejeta", date: "2026-11-30", validUntil: "", net: null, vatRate: 22, vat: null, gross: null,
      notes: "Sprejeta 30. 11. 2026. Velja za idejno zasnovo, DGD in PZI. Znesek vpiši, ko ga imaš pri roki.",
      fileIds: [], createdAt: "2026-11-30T12:00:00.000Z"
    }],
    documents: [{
      id: "doc-geokelenc", category: "pogodbe", phaseId: "izp", title: "Ponudba Geokelenc d.o.o.",
      date: "2026-11-30", deadline: "", notes: "Ponudba za projektno dokumentacijo je sprejeta.",
      fileIds: [], createdAt: "2026-11-30T12:00:00.000Z"
    }],
    contacts: [{
      id: "geokelenc", name: "Geokelenc d.o.o.", role: "Projektant dokumentacije",
      phone: "041 457 909", phoneLabel: "Pisarna", phone2: "031 670 697", phone2Label: "Damir",
      email: "info@geodet-kelenc.si", address: "Gorišnica 54, 2272 Gorišnica",
      notes: "Ponudba sprejeta 30. 11. 2026.", phaseIds: ["izp", "dgd", "pzi"]
    }],
    diary: [{
      id: "note-sprejem", date: "2026-11-30", weather: "", crew: "Aleks", phaseId: "izp",
      notes: "Sprejeta ponudba Geokelenc d.o.o. za projektno dokumentacijo prizidka.",
      fileIds: [], createdAt: "2026-11-30T12:00:00.000Z"
    }],
    files: []
  };
}
async function seed() {
  const sample = buildSample();
  data.project = sample.project;
  data.phases = sample.phases;
  data.invoices = [];
  data.offers = sample.offers;
  data.documents = sample.documents;
  data.contacts = sample.contacts;
  data.diary = sample.diary;
  data.files = [];
  await put("meta", data.project);
  await put("meta", { id: "seeded", value: true });
  for (const phase of data.phases) await put("phases", phase);
  for (const offer of data.offers) await put("offers", offer);
  for (const doc of data.documents) await put("documents", doc);
  for (const contact of data.contacts) await put("contacts", contact);
  for (const entry of data.diary) await put("diary", entry);
  sortData();
}
async function ensurePlan() {
  const current = data.plans[0];
  if (current?.sketch === PLAN_SKETCH) return;
  const fresh = createDefaultPlan();
  if (current?.id) fresh.id = current.id;
  if (current?.theme) fresh.theme = current.theme;
  data.plans = [fresh];
  await save("plans", fresh);
}
async function load() {
  data.project = await get("meta", "project");
  if (!data.project) await seed();
  else {
    data.phases = await all("phases");
    data.invoices = await all("invoices");
    data.offers = await all("offers");
    data.documents = await all("documents");
    data.contacts = await all("contacts");
    data.diary = await all("diary");
    data.files = await all("files");
  }
  data.plans = await all("plans");
  await ensurePlan();
  if (data.plans[0]?.theme === "dark") document.body.dataset.theme = "dark";
  sortData();
}

function nextTasks() {
  const tasks = [];
  const active = data.phases.filter(phase => phase.status === "vteku" || phase.status === "zamuda");
  const pools = active.length ? active : data.phases.filter(phase => phase.status === "caka").slice(0, 1);
  for (const phase of pools) {
    for (const item of phase.checklist || []) {
      if (!item.done) tasks.push({ phase, item });
      if (tasks.length >= 4) return tasks;
    }
  }
  return tasks;
}
function upcomingItems() {
  const items = [];
  for (const phase of data.phases) {
    if ((phase.status === "vteku" || phase.status === "zamuda") && phase.plannedEnd) {
      items.push({ date: phase.plannedEnd, title: phase.name, sub: "Načrtovan zaključek", go: "phase", id: phase.id });
    }
  }
  const next = data.phases.find(phase => phase.status === "caka" && phase.plannedStart);
  if (next) items.push({ date: next.plannedStart, title: next.name, sub: "Načrtovan začetek", go: "phase", id: next.id });
  for (const doc of data.documents) if (doc.deadline) items.push({ date: doc.deadline, title: doc.title, sub: "Rok dokumenta", go: "document", id: doc.id });
  for (const inv of data.invoices) if (!inv.paid && inv.due) items.push({ date: inv.due, title: inv.title || "Račun", sub: "Rok plačila", go: "invoice", id: inv.id });
  return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
}
function filteredInvoices() {
  return data.invoices.filter(inv => {
    if (ui.pay === "paid" && !inv.paid) return false;
    if (ui.pay === "open" && inv.paid) return false;
    if (ui.phaseFilter && inv.phaseId !== ui.phaseFilter) return false;
    if (ui.contactFilter && inv.contactId !== ui.contactFilter) return false;
    return true;
  });
}
function invoiceCard(inv) {
  const contact = byId(data.contacts, inv.contactId);
  const phase = byId(data.phases, inv.phaseId);
  const due = inv.due && !inv.paid ? " · rok " + slDate(inv.due) : "";
  const mark = phaseMark(phase || { id: inv.phaseId });
  return `<article class="card invcard" data-go="invoice" data-id="${inv.id}" style="--accent:${mark.color}">
    <div class="inv-head">${badge(inv.fileIds)}<div><span class="name">${esc(inv.title || "Račun")}</span><p class="muted small">${esc(contact?.name || "Brez izvajalca")} · ${esc(slDate(inv.date) || "brez datuma")}</p></div></div>
    <div class="inv-sum"><b class="money">${euro(inv.gross)}</b><span class="tag ${inv.paid ? "ok" : "bad"}">${inv.paid ? "Plačano" : "Neplačano"}</span></div>
    <p class="muted small"><i class="dot" style="--c:${mark.color}"></i> ${esc(phase?.name || "Brez faze")}${esc(due)}</p>
    <label class="field">Premakni v fazo<select data-move="${inv.id}">${phaseOptions(inv.phaseId)}</select></label>
  </article>`;
}
function callButtons(contact) {
  const bits = [];
  if (contact.phone) bits.push(`<a class="btn" href="${telHref(contact.phone)}">${icon("phone")} ${esc(contact.phoneLabel || "Pokliči")}</a>`);
  if (contact.phone2) bits.push(`<a class="btn" href="${telHref(contact.phone2)}">${icon("phone")} ${esc(contact.phone2Label || "Pokliči")}</a>`);
  if (contact.email) bits.push(`<a class="btn" href="mailto:${esc(contact.email)}">${icon("mail")} Piši</a>`);
  return bits.length ? `<div class="callrow">${bits.join("")}</div>` : "";
}

function dashboardHtml() {
  const project = data.project;
  const current = currentPhase();
  const ratio = current ? checkRatio(current) : (data.phases.filter(phase => phase.status === "koncano").length / (data.phases.length || 1));
  const checks = current?.checklist || [];
  const doneChecks = checks.filter(item => item.done).length;
  const donePhases = data.phases.filter(phase => phase.status === "koncano").length;
  const budget = budgetSum();
  const billed = moneySum(data.invoices);
  const paid = moneySum(data.invoices, inv => inv.paid);
  const open = billed - paid;
  const tasks = nextTasks();
  const deadlines = upcomingItems();
  const unpaid = data.invoices.filter(inv => !inv.paid).slice(0, 3);
  const entry = data.diary[0];
  const currentMark = current ? phaseMark(current) : null;
  const cloudNote = isConfigured() ? "" : `<section class="notice span"><b>Oblak še ni nastavljen.</b><p class="muted">Podatki ostanejo v tem telefonu. Ko bo povezava pripravljena, se ob prijavi sami prenesejo v oblak.</p></section>`;
  return `<div class="dash">
    <p class="muted small span">${esc(todayLabel())}</p>
    <section class="bank span">
      ${ring(ratio)}
      <h2>${esc(project.name)}</h2>
      <p class="bank-label">Računi</p>
      <b class="bank-num">${euro(billed)}</b>
      <p class="bank-sub">od ${euro(budget)} proračuna</p>
      <div class="bar ${billed > budget && budget > 0 ? "over" : ""}"><i style="width:${pct(billed, budget).toFixed(1)}%"></i></div>
      <div class="bank-row">
        <div><span>Plačano</span><b>${euro(paid)}</b></div>
        <div><span>Odprto</span><b>${euro(open)}</b></div>
        <div><span>Faze</span><b>${donePhases}/${data.phases.length}</b></div>
      </div>
    </section>
    ${cloudNote}
    ${current ? `<button type="button" class="phasecard span" data-go="phase" data-id="${current.id}" style="--accent:${currentMark.color}">${currentMark.html}<span class="body"><span class="name">${esc(current.name)}</span><span class="muted small">${doneChecks} od ${checks.length} opravil · ${esc(project.place || "")}</span></span></button>` : ""}
    <button type="button" class="tile span" data-go="plan"><span class="tile-icon">${icon("ruler")}</span><span class="tile-copy"><b>Načrt prizidka</b><small>Tloris, 3D, prerez in predračun</small></span>${icon("arrow")}</button>
    <div class="actions3 span">
      <button type="button" class="primary" data-go="invoice" data-phase="current">${icon("camera")}<span>Račun</span></button>
      <button type="button" data-go="diaryForm">${icon("book")}<span>Dnevnik</span></button>
      <a href="../"><span class="logo" style="width:28px;height:28px;border-radius:10px"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 11.5 12 4l8 7.5"/><path d="M6 10.5V20h12v-9.5"/></svg></span><span>Ponudbe</span></a>
    </div>
    <section class="card"><h2>Naslednja opravila</h2>${tasks.length ? `<div class="stack">${tasks.map(({ phase, item }) => `<label class="check"><input type="checkbox" data-check="${phase.id}" data-id="${item.id}" aria-label="${esc(item.text)}"><span><b>${esc(item.text)}</b><br><span class="muted small">${esc(phase.name)}</span></span></label>`).join("")}</div>` : `<p class="muted">V odprtih fazah ni odprtih opravil.</p>`}</section>
    <section class="card"><h2>Prihajajoči roki</h2><div class="stack">${deadlines.length ? deadlines.map(item => `<button type="button" class="hit" data-go="${item.go}" data-id="${item.id}"><span class="tag ${dueClass(item.date)}">${esc(relative(item.date))}</span><b>${esc(item.title)}</b><span class="muted small">${esc(item.sub)} · ${esc(slDate(item.date))}</span></button>`).join("") : `<p class="muted">Ni bližnjih rokov.</p>`}</div></section>
    <section class="card"><div class="row-between"><h2>Neplačani računi</h2><button type="button" class="btn" data-go="invoices">Vsi</button></div>${unpaid.length ? `<div class="stack" style="margin-top:8px">${unpaid.map(inv => `<button type="button" class="hit" data-go="invoice" data-id="${inv.id}"><b>${esc(inv.title || "Račun")}</b><span class="muted small">${euro(inv.gross)} · ${esc(byId(data.phases, inv.phaseId)?.name || "")}</span></button>`).join("")}</div>` : `<p class="muted">Ni neplačanih računov.</p>`}</section>
    <section class="card">${entry ? `<div class="row-between"><h2>Zadnji zapis</h2><button type="button" class="btn" data-go="diary">Vsi</button></div><p class="name">${esc(slDate(entry.date))}</p><p class="muted">${esc([weatherLabel(entry.weather), entry.crew].filter(Boolean).join(" · "))}</p><p>${esc(entry.notes || "")}</p>${thumbs(entry.fileIds)}` : `<h2>Dnevnik</h2><p class="muted">Še ni zapisov. Na gradbišču fotografiraj dan in zapiši, kdo je delal.</p><button type="button" class="btn" data-go="diaryForm">Nov zapis</button>`}</section>
  </div>`;
}
function phasesHtml() {
  let html = `<p class="lede">Od zasnove in dovoljenj do uporabnega dovoljenja. Termini so okvir, premakneš jih na fazi.</p>`;
  for (const [gid, label] of GROUPS) {
    const items = data.phases.filter(phase => phase.group === gid);
    if (!items.length) continue;
    html += `<h2 class="grouptitle">${esc(label)}</h2><div class="stack">`;
    for (const phase of items) {
      const checks = phase.checklist || [];
      const done = checks.filter(item => item.done).length;
      const inv = data.invoices.filter(item => item.phaseId === phase.id);
      const dates = rangeText(phase.plannedStart, phase.plannedEnd);
      const mark = phaseMark(phase);
      html += `<article class="card phasecard" data-go="phase" data-id="${phase.id}" tabindex="0" style="--accent:${mark.color}">
        ${mark.html}
        <div class="body">
          <div class="row-between"><span class="name">${esc(phase.name)}</span><span class="tag ${statusClass(phase.status)}">${esc(statusLabel(phase.status))}</span></div>
          ${dates ? `<p class="muted small">${esc(dates)}</p>` : ""}
          <p class="meta"><span>${done} od ${checks.length} opravil</span><span>${euro(phase.budget || 0)}</span><span>Računi ${euro(moneySum(inv))}</span></p>
        </div>
      </article>`;
    }
    html += `</div>`;
  }
  html += `<form data-form="phase" class="card stack" style="margin-top:16px"><h2>Dodaj fazo</h2>${field("Ime", `<input name="name" maxlength="80" placeholder="Na primer nadstrešek" autocapitalize="sentences">`)}<button class="btn" type="submit">Dodaj</button></form>`;
  return html;
}
function phaseHtml() {
  const phase = byId(data.phases, ui.id);
  if (!phase) return emptyHtml("Faza ni najdena", "Vrni se na seznam faz.");
  const inv = data.invoices.filter(item => item.phaseId === phase.id);
  const offers = data.offers.filter(item => item.phaseId === phase.id);
  const entries = data.diary.filter(item => item.phaseId === phase.id).slice(0, 3);
  const contacts = contactsFor(phase.id);
  const files = (phase.fileIds || []).map(id => byId(data.files, id)).filter(Boolean);
  return `<div class="stack">
    <section class="card stack" id="phaseFields">
      <div class="row-between"><h2>${esc(phase.name)}</h2><span class="tag ${statusClass(phase.status)}">${esc(statusLabel(phase.status))}</span></div>
      ${HINTS[phase.id] ? `<p class="hint">${esc(HINTS[phase.id])}</p>` : ""}
      ${field("Stanje", `<select name="status" data-phase-field>${options(STATUSES, phase.status)}</select>`)}
      <div class="grid2">
        ${field("Načrtovan začetek", `<input type="date" name="plannedStart" data-phase-field value="${esc(phase.plannedStart || "")}">`)}
        ${field("Načrtovan zaključek", `<input type="date" name="plannedEnd" data-phase-field value="${esc(phase.plannedEnd || "")}">`)}
        ${field("Dejanski začetek", `<input type="date" name="actualStart" data-phase-field value="${esc(phase.actualStart || "")}">`)}
        ${field("Dejanski zaključek", `<input type="date" name="actualEnd" data-phase-field value="${esc(phase.actualEnd || "")}">`)}
      </div>
      ${field("Proračun z DDV", `<input name="budget" data-phase-field inputmode="decimal" value="${esc(moneyInput(phase.budget || 0))}">`)}
      ${field("Opomba", `<textarea name="notes" data-phase-field>${esc(phase.notes || "")}</textarea>`)}
    </section>
    <section class="card stack">
      <h3>Opravila</h3>
      ${(phase.checklist || []).map(item => `<div class="check ${item.done ? "done" : ""}"><input type="checkbox" data-check="${phase.id}" data-id="${item.id}" ${item.done ? "checked" : ""} aria-label="Opravljeno"><input class="plain" type="text" data-checktext="${item.id}" value="${esc(item.text)}" aria-label="Besedilo opravila"><button type="button" class="iconbtn" data-act="del-check" data-phase="${phase.id}" data-id="${item.id}" aria-label="Odstrani opravilo">${icon("x")}</button></div>`).join("")}
      <form data-form="check" class="row">${field("Novo opravilo", `<input name="text" maxlength="140" placeholder="Na primer naroči beton">`)}<button class="btn" type="submit">Dodaj</button></form>
    </section>
    <section class="card stack">
      <div class="row-between"><h3>Računi te faze</h3><b class="money">${euro(moneySum(inv))}</b></div>
      <p class="muted small">${inv.length} ${inv.length === 1 ? "račun" : "računov"} · odprto ${euro(moneySum(inv, item => !item.paid))}</p>
      <button type="button" class="btn primary" data-go="invoice" data-phase="${phase.id}">Dodaj račun</button>
      ${inv.length ? inv.map(invoiceCard).join("") : `<p class="muted">Pri tej fazi še ni računov. Fotografija računa zadošča za začetek.</p>`}
    </section>
    ${offers.length ? `<section class="card stack"><h3>Ponudbe</h3>${offers.map(offerCard).join("")}</section>` : ""}
    <section class="card stack">
      <h3>Datoteke faze</h3>
      <div class="shots">
        <label class="shot cam"><input type="file" data-file="phase" accept="${CAMERA_ACCEPT}" capture="environment">${icon("camera")}<strong>Fotografiraj</strong><span>Kamera</span></label>
        <label class="shot"><input type="file" data-file="phase" accept="${FILE_ACCEPT}" multiple>${icon("image")}<strong>Izberi</strong><span>PDF, HEIC, fotografije</span></label>
      </div>
      ${fileTiles(files.map(file => Object.assign({ url: fileUrl(file) }, file)), "drop-phase-file")}
    </section>
    ${contacts.length ? `<section class="card stack"><h3>Izvajalci</h3>${contacts.map(contact => `<div class="stack"><b>${esc(contact.name)}</b><span class="muted small">${esc(contact.role || "")}</span>${callButtons(contact)}</div>`).join("")}</section>` : ""}
    ${entries.length ? `<section class="card stack"><h3>Dnevnik te faze</h3>${entries.map(diaryCard).join("")}</section>` : ""}
    ${phase.custom ? `<button type="button" class="btn warn" data-act="del-phase">Izbriši fazo</button>` : ""}
  </div>`;
}
function contactsFor(phaseId) {
  const ids = new Set();
  for (const contact of data.contacts) if ((contact.phaseIds || []).includes(phaseId)) ids.add(contact.id);
  for (const inv of data.invoices) if (inv.phaseId === phaseId && inv.contactId) ids.add(inv.contactId);
  for (const offer of data.offers) if (offer.phaseId === phaseId && offer.contactId) ids.add(offer.contactId);
  return [...ids].map(id => byId(data.contacts, id)).filter(Boolean);
}
function invoicesHtml() {
  const list = filteredInvoices();
  const chips = [["all", "Vsi"], ["open", "Neplačani"], ["paid", "Plačani"]].map(([value, label]) => `<button type="button" class="chip ${ui.pay === value ? "on" : ""}" data-act="payfilter" data-value="${value}">${label}</button>`).join("");
  return `<div class="stack">
    <p class="lede">Vsak račun je shranjen z datoteko in pripada eni fazi. Premakneš ga s seznama.</p>
    <button type="button" class="btn primary block" data-go="invoice" data-phase="current">Nov račun</button>
    <div class="chips">${chips}</div>
    <div class="grid2">
      ${field("Faza", `<select data-filter="phase">${phaseOptions(ui.phaseFilter, "Vse faze")}</select>`)}
      ${field("Izvajalec", `<select data-filter="contact">${contactOptions(ui.contactFilter, "Vsi izvajalci")}</select>`)}
    </div>
    <section class="card sumcard">
      <div class="grid2">
        <div><span class="muted small">V tem izboru</span><b class="figure">${euro(moneySum(list))}</b></div>
        <div><span class="muted small">Odprto</span><b class="figure">${euro(moneySum(list, inv => !inv.paid))}</b></div>
      </div>
    </section>
    ${list.length ? `<div class="cards stack">${list.map(invoiceCard).join("")}</div>` : emptyHtml("Še ni računov", "Fotografiraj račun ali potrdilo. Shrani se k fazi, skupaj z datoteko.")}
  </div>`;
}
function invoiceFormHtml() {
  const form = ui.form;
  if (!form) return "";
  return `<form data-form="invoice" data-capture="1" class="stack">
    <p class="lede">Fotografija ali PDF, znesek in faza. Ostalo lahko dodaš spodaj.</p>
    ${pickersHtml("invoice")}
    ${field("Znesek z DDV", `<input class="amount" name="gross" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(form.gross)}">`)}
    <p id="split" class="muted small">Neto in DDV se izračunata iz zneska.</p>
    ${segment("vat", form.vatRate, [["22", "22 %"], ["9.5", "9,5 %"], ["0", "0 %"]])}
    ${field("Neto, če računaš od njega", `<input name="net" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${esc(form.net)}">`)}
    ${field("Faza", `<select name="phaseId">${phaseOptions(form.phaseId)}</select>`)}
    ${field("Izvajalec", `<select name="contactId">${contactOptions(form.contactId)}</select>`)}
    <div class="grid2">
      ${field("Nov izvajalec", `<input name="newContact" value="${esc(form.newContact)}" placeholder="Če ga še ni na seznamu" autocapitalize="words">`)}
      ${field("Njegov telefon", `<input name="newPhone" inputmode="tel" autocomplete="tel" value="${esc(form.newPhone)}">`)}
    </div>
    ${segment("paid", form.paid ? "1" : "0", [["0", "Neplačano"], ["1", "Plačano"]])}
    <div class="grid2">
      ${field("Datum računa", `<input type="date" name="date" value="${esc(form.date)}">`)}
      ${field("Rok plačila", `<input type="date" name="due" value="${esc(form.due)}">`)}
    </div>
    ${field("Datum plačila", `<input type="date" name="paidDate" value="${esc(form.paidDate)}">`)}
    <div class="grid2">
      ${field("Številka", `<input name="number" value="${esc(form.number)}">`)}
      ${field("Naziv", `<input name="title" value="${esc(form.title)}" placeholder="Če ostane prazno, se vzame izvajalec">`)}
    </div>
    ${field("Opomba", `<textarea name="notes">${esc(form.notes)}</textarea>`)}
    ${saveBar("Shrani račun")}
    ${ui.id ? `<button type="button" class="btn warn block" data-act="del-invoice">Izbriši račun</button>` : ""}
  </form>`;
}
function costsHtml() {
  const budget = budgetSum();
  const billed = moneySum(data.invoices);
  let html = `<p class="lede">Proračun po fazah in seštevek računov. Dejansko so računi te faze.</p>
    <section class="card stack">
      <div class="row-between"><span class="statlabel">Celota</span><b class="money">${euro(billed)} / ${euro(budget)}</b></div>
      <div class="bar ${billed > budget && budget > 0 ? "over" : ""}"><i style="width:${pct(billed, budget).toFixed(1)}%"></i></div>
      <p class="legend"><span><i class="swatch"></i> Računi</span><span><i class="swatch track"></i> Proračun</span></p>
    </section>`;
  for (const [gid, label] of GROUPS) {
    const items = data.phases.filter(phase => phase.group === gid);
    if (!items.length) continue;
    const groupBudget = budgetSum(items);
    const groupBilled = moneySum(data.invoices.filter(inv => items.some(phase => phase.id === inv.phaseId)));
    html += `<h2 class="grouptitle">${esc(label)}</h2><div class="stack">`;
    for (const phase of items) {
      const actual = moneySum(data.invoices.filter(inv => inv.phaseId === phase.id));
      const ordered = moneySum(data.offers.filter(offer => offer.phaseId === phase.id && offer.status === "sprejeta"), () => true);
      html += `<article class="card cost" data-go="phase" data-id="${phase.id}"><div class="top"><b>${esc(phase.name)}</b></div>
        <div class="track ${actual > Number(phase.budget) && Number(phase.budget) > 0 ? "over" : ""}"><i style="width:${pct(actual, Number(phase.budget) || 0).toFixed(1)}%"></i></div>
        <p class="muted small">Proračun ${euro(phase.budget || 0)} · računi ${euro(actual)}${ordered ? " · naročeno " + euro(ordered) : ""}</p></article>`;
    }
    html += `<p class="subtotal"><span>Skupaj ${esc(label.toLowerCase())}</span><b>${euro(groupBilled)} / ${euro(groupBudget)}</b></p></div>`;
  }
  html += `<p class="muted small">${esc(data.project.budgetNote || "")}</p>`;
  html += `<div class="row-between"><h2>Ponudbe</h2><button type="button" class="btn" data-go="offer">Nova ponudba</button></div>`;
  html += data.offers.length ? `<div class="stack">${data.offers.map(offerCard).join("")}</div>` : emptyHtml("Še ni ponudb", "Ponudbo lahko shraniš sem, preden pride račun. Za primerjavo več ponudb odpri primerjalnik.");
  html += `<a class="btn" href="../">Primerjalnik ponudb</a>`;
  return `<div class="stack">${html}</div>`;
}
function offerCard(offer) {
  const contact = byId(data.contacts, offer.contactId);
  const phase = byId(data.phases, offer.phaseId);
  const amount = offer.gross == null ? "Znesek še ni vpisan" : euro(offer.gross);
  return `<article class="card" data-go="offer" data-id="${offer.id}"><div class="row-between"><span class="name">${esc(offer.title || "Ponudba")}</span><span class="tag ${esc(offer.status)}">${esc(offerLabel(offer.status))}</span></div><p class="muted small">${esc(contact?.name || "Brez izvajalca")} · ${esc(phase?.name || "Brez faze")} · ${esc(slDate(offer.date))}</p><p class="money">${esc(amount)}</p></article>`;
}
function offerFormHtml() {
  const form = ui.form;
  if (!form) return "";
  return `<form data-form="offer" data-capture="1" class="stack">
    <p class="lede">Ponudba še ni račun. Ko jo plačaš, shrani račun s PDF-jem ali fotografijo.</p>
    ${pickersHtml("offer")}
    ${field("Naziv", `<input name="title" value="${esc(form.title)}" autocapitalize="sentences">`)}
    ${field("Stanje", `<select name="status">${options(OFFER_STATUSES, form.status)}</select>`)}
    ${field("Znesek z DDV", `<input class="amount" name="gross" inputmode="decimal" placeholder="0,00" value="${esc(form.gross)}">`)}
    <p id="split" class="muted small">Neto in DDV se izračunata iz zneska.</p>
    ${segment("vat", form.vatRate, [["22", "22 %"], ["9.5", "9,5 %"], ["0", "0 %"]])}
    ${field("Neto", `<input name="net" inputmode="decimal" placeholder="0,00" value="${esc(form.net)}">`)}
    ${field("Faza", `<select name="phaseId">${phaseOptions(form.phaseId, "Brez faze")}</select>`)}
    ${field("Izvajalec", `<select name="contactId">${contactOptions(form.contactId)}</select>`)}
    <div class="grid2">
      ${field("Datum", `<input type="date" name="date" value="${esc(form.date)}">`)}
      ${field("Velja do", `<input type="date" name="validUntil" value="${esc(form.validUntil)}">`)}
    </div>
    ${field("Opomba", `<textarea name="notes">${esc(form.notes)}</textarea>`)}
    ${saveBar("Shrani ponudbo")}
    ${ui.id ? `<button type="button" class="btn warn block" data-act="del-offer">Izbriši ponudbo</button>` : ""}
  </form>`;
}
function diaryCard(entry) {
  const phase = byId(data.phases, entry.phaseId);
  return `<article class="card" data-go="diaryForm" data-id="${entry.id}"><p class="name">${esc(slDate(entry.date))}</p><p class="muted small">${esc([weatherLabel(entry.weather), entry.crew, phase?.name].filter(Boolean).join(" · "))}</p><p>${esc(entry.notes || "")}</p>${thumbs(entry.fileIds)}</article>`;
}
function diaryHtml() {
  let html = `<div class="stack"><p class="lede">Kdo je delal, kakšno je bilo vreme in kaj se vidi na fotografijah.</p><button type="button" class="btn primary block" data-go="diaryForm">Nov zapis</button>`;
  if (!data.diary.length) html += emptyHtml("Dnevnik je prazen", "Na gradbišču dodaj fotografijo in kratek zapis. To je sled, če kasneje kaj ni jasno.");
  let month = "";
  for (const entry of data.diary) {
    const label = new Date(entry.date + "T12:00:00").toLocaleDateString("sl-SI", { month: "long", year: "numeric" });
    const title = label.charAt(0).toUpperCase() + label.slice(1);
    if (title !== month) { month = title; html += `<h2 class="grouptitle">${esc(title)}</h2>`; }
    html += diaryCard(entry);
  }
  return html + "</div>";
}
function diaryFormHtml() {
  const form = ui.form;
  if (!form) return "";
  const names = new Set();
  for (const contact of data.contacts) if (contact.name) names.add(contact.name);
  for (const entry of data.diary) if (entry.crew) names.add(entry.crew);
  return `<form data-form="diary" data-capture="1" class="stack">
    <p class="lede">Najprej fotografija, potem kdo in kaj se je delalo.</p>
    ${pickersHtml("diary")}
    ${field("Datum", `<input type="date" name="date" value="${esc(form.date)}">`)}
    <div class="chips">${WEATHER.map(([value, label]) => `<button type="button" class="chip ${form.weather === value ? "on" : ""}" data-act="weather" data-value="${value}">${esc(label)}</button>`).join("")}</div>
    ${field("Kdo je delal", `<input name="crew" list="crews" value="${esc(form.crew)}" placeholder="Na primer zidar, Aleks">`)}
    <datalist id="crews">${[...names].map(name => `<option value="${esc(name)}"></option>`).join("")}</datalist>
    ${field("Kaj se je delalo", `<textarea name="notes">${esc(form.notes)}</textarea>`)}
    ${field("Faza", `<select name="phaseId">${phaseOptions(form.phaseId, "Brez faze")}</select>`)}
    ${saveBar("Shrani zapis")}
    ${ui.id ? `<button type="button" class="btn warn block" data-act="del-diary">Izbriši zapis</button>` : ""}
  </form>`;
}
function documentsHtml() {
  const chips = [["all", "Vse"]].concat(CATEGORIES).map(([value, label]) => `<button type="button" class="chip ${ui.docCat === value ? "on" : ""}" data-act="doccat" data-value="${value}">${esc(label)}</button>`).join("");
  const list = data.documents.filter(doc => ui.docCat === "all" || doc.category === ui.docCat);
  return `<div class="stack"><p class="lede">Dovoljenja, pogodbe in načrti. Rok se pokaže na pregledu, ko se približa.</p>
    <button type="button" class="btn primary block" data-go="document">Nov dokument</button>
    <div class="chips">${chips}</div>
    ${list.length ? list.map(doc => {
      const phase = byId(data.phases, doc.phaseId);
      return `<article class="card" data-go="document" data-id="${doc.id}"><div class="row-between"><span class="name">${esc(doc.title)}</span>${doc.deadline ? `<span class="tag ${dueClass(doc.deadline)}">${esc(slDate(doc.deadline))}</span>` : ""}</div><p class="muted small">${esc(catLabel(doc.category))}${phase ? " · " + esc(phase.name) : ""}</p>${badge(doc.fileIds)}</article>`;
    }).join("") : emptyHtml("Ni dokumentov", "Sem spadajo dovoljenja, pogodbe in načrti. Računi imajo svoj seznam.")}
  </div>`;
}
function documentFormHtml() {
  const form = ui.form;
  if (!form) return "";
  return `<form data-form="document" data-capture="1" class="stack">
    ${pickersHtml("doc")}
    ${field("Naslov", `<input name="title" value="${esc(form.title)}" autocapitalize="sentences">`)}
    ${field("Vrsta", `<select name="category">${options(CATEGORIES, form.category)}</select>`)}
    ${field("Faza", `<select name="phaseId">${phaseOptions(form.phaseId, "Brez faze")}</select>`)}
    <div class="grid2">
      ${field("Datum", `<input type="date" name="date" value="${esc(form.date)}">`)}
      ${field("Rok ali veljavnost", `<input type="date" name="deadline" value="${esc(form.deadline)}">`)}
    </div>
    ${field("Opomba", `<textarea name="notes">${esc(form.notes)}</textarea>`)}
    ${saveBar("Shrani dokument")}
    ${ui.id ? `<button type="button" class="btn warn block" data-act="del-document">Izbriši dokument</button>` : ""}
  </form>`;
}
function contactsHtml() {
  let html = `<div class="stack"><p class="lede">Pokliči ali piši, ne da bi iskal številko.</p><button type="button" class="btn primary block" data-go="contact">Nov stik</button>`;
  if (!data.contacts.length) html += emptyHtml("Ni stikov", "Dodaj izvajalca, nadzornika ali projektanta.");
  for (const contact of data.contacts) {
    const phases = (contact.phaseIds || []).map(id => byId(data.phases, id)?.name).filter(Boolean);
    html += `<article class="card stack"><button type="button" class="hit" data-go="contact" data-id="${contact.id}"><b class="name">${esc(contact.name)}</b><span class="muted small">${esc(contact.role || "")}</span>${phases.length ? `<span class="muted small">${esc(phases.slice(0, 3).join(" · "))}</span>` : ""}</button>${callButtons(contact)}</article>`;
  }
  return html + "</div>";
}
function contactFormHtml() {
  const form = ui.form;
  if (!form) return "";
  let checks = "";
  for (const [gid, label] of GROUPS) {
    const items = data.phases.filter(phase => phase.group === gid);
    if (!items.length) continue;
    checks += `<h3 class="grouptitle">${esc(label)}</h3>` + items.map(phase => `<label class="check"><input type="checkbox" data-phase-check value="${phase.id}" ${(form.phaseIds || []).includes(phase.id) ? "checked" : ""}><span>${esc(phase.name)}</span></label>`).join("");
  }
  const existing = ui.id ? byId(data.contacts, ui.id) : null;
  return `<form data-form="contact" data-capture="1" class="stack">
    ${field("Ime", `<input name="name" value="${esc(form.name)}" autocapitalize="words">`)}
    ${field("Vloga", `<input name="role" value="${esc(form.role)}" placeholder="Na primer zidar">`)}
    <div class="grid2">
      ${field("Telefon", `<input name="phone" inputmode="tel" autocomplete="tel" value="${esc(form.phone)}">`)}
      ${field("Napis ob telefonu", `<input name="phoneLabel" value="${esc(form.phoneLabel)}" placeholder="Pisarna">`)}
      ${field("Drugi telefon", `<input name="phone2" inputmode="tel" value="${esc(form.phone2)}">`)}
      ${field("Napis", `<input name="phone2Label" value="${esc(form.phone2Label)}" placeholder="Ime">`)}
    </div>
    ${field("E-pošta", `<input name="email" type="email" inputmode="email" autocomplete="email" value="${esc(form.email)}">`)}
    ${field("Naslov", `<input name="address" value="${esc(form.address)}">`)}
    ${field("Opomba", `<textarea name="notes">${esc(form.notes)}</textarea>`)}
    <h3>Povezane faze</h3>
    ${checks}
    ${existing ? callButtons(existing) : ""}
    ${existing?.address ? `<a class="btn" href="https://maps.apple.com/?q=${encodeURIComponent(existing.address)}">Zemljevid</a>` : ""}
    ${saveBar("Shrani stik")}
    ${ui.id ? `<button type="button" class="btn warn block" data-act="del-contact">Izbriši stik</button>` : ""}
  </form>`;
}
function searchHits(query) {
  const needle = norm(query.trim());
  if (needle.length < 2) return [];
  const hits = [];
  const has = (...parts) => norm(parts.filter(Boolean).join(" ")).includes(needle);
  for (const phase of data.phases) {
    if (has(phase.name, phase.notes, statusLabel(phase.status), ...(phase.checklist || []).map(item => item.text))) hits.push(["Faza", phase.name, statusLabel(phase.status), "phase", phase.id]);
  }
  for (const inv of data.invoices) {
    const contact = byId(data.contacts, inv.contactId);
    const phase = byId(data.phases, inv.phaseId);
    const names = (inv.fileIds || []).map(id => byId(data.files, id)?.name).join(" ");
    if (has(inv.title, inv.number, inv.notes, inv.gross, euro(inv.gross), contact?.name, phase?.name, names, inv.paid ? "plačano" : "neplačano")) hits.push(["Račun", inv.title || "Račun", euro(inv.gross) + " · " + (phase?.name || ""), "invoice", inv.id]);
  }
  for (const offer of data.offers) {
    const contact = byId(data.contacts, offer.contactId);
    if (has(offer.title, offer.notes, offerLabel(offer.status), contact?.name, offer.gross)) hits.push(["Ponudba", offer.title || "Ponudba", offerLabel(offer.status), "offer", offer.id]);
  }
  for (const doc of data.documents) {
    if (has(doc.title, doc.notes, catLabel(doc.category))) hits.push(["Dokument", doc.title, catLabel(doc.category), "document", doc.id]);
  }
  for (const contact of data.contacts) {
    if (has(contact.name, contact.role, contact.phone, contact.phone2, contact.email, contact.notes, contact.address)) hits.push(["Izvajalec", contact.name, contact.role || contact.phone || "", "contact", contact.id]);
  }
  for (const entry of data.diary) {
    if (has(entry.notes, entry.crew, weatherLabel(entry.weather), slDate(entry.date))) hits.push(["Dnevnik", slDate(entry.date), entry.crew || weatherLabel(entry.weather), "diaryForm", entry.id]);
  }
  return hits;
}
function searchResultsHtml(query) {
  const trimmed = query.trim();
  if (norm(trimmed).length < 2) return `<p class="muted">Vpiši vsaj dve črki. Išče po fazah, računih, ponudbah, dokumentih, stikih in dnevniku.</p>`;
  const hits = searchHits(trimmed);
  if (!hits.length) return emptyHtml("Ni zadetkov", "Nič se ne ujema z »" + trimmed + "«.");
  return `<div class="stack">${hits.map(([type, title, sub, view, id]) => `<button type="button" class="card hit" data-go="${view}" data-id="${esc(id)}"><span class="tag">${esc(type)}</span><b>${esc(title)}</b><span class="muted">${esc(sub)}</span></button>`).join("")}</div>`;
}
function searchHtml() {
  return `<div class="stack"><label class="field searchbox">Iskanje<input id="q" value="${esc(ui.q)}" placeholder="Faza, račun, izvajalec, opomba…" autocomplete="off" enterkeyhint="search"></label><div id="results">${searchResultsHtml(ui.q)}</div></div>`;
}
function projectHtml() {
  const form = ui.form;
  if (!form) return "";
  const keys = [["name", "Ime"], ["place", "Kraj"], ["parcel", "Parcela"], ["size", "Velikost"], ["program", "Program"], ["structure", "Konstrukcija"], ["designer", "Projektant"], ["designerNote", "Opomba o projektantu"], ["owner", "Investitor"], ["budgetNote", "Opomba o proračunu"]];
  return `<form data-form="project" data-capture="1" class="stack"><p class="lede">Vzorčni opis prizidka. Vse lahko popraviš.</p>${keys.map(([key, label]) => field(label, key.endsWith("Note") || key === "program" || key === "structure" ? `<textarea name="${key}">${esc(form[key] || "")}</textarea>` : `<input name="${key}" value="${esc(form[key] || "")}">`)).join("")}${saveBar("Shrani projekt")}</form>`;
}
function accountHtml() {
  if (!isConfigured()) {
    return `<div class="notice"><b>Oblak še ni nastavljen.</b><p>Podatki ostanejo v tem telefonu. Ko bo povezava pripravljena, se ob prvi prijavi sami naložijo v oblak. JSON kopija še vedno dela kot rezerva.</p></div>`;
  }
  const person = currentUser();
  if (!person) {
    return `<div class="stack">
      <p class="lede">Prijava poveže ta telefon z oblakom. Vidiš samo svoje vrstice.</p>
      <button type="button" class="btn primary block" data-act="google">Prijava z Google</button>
      <form data-form="magic" class="card stack">
        ${field("E-pošta", `<input name="email" type="email" inputmode="email" autocomplete="email" placeholder="ime@email.si">`)}
        <button class="btn block" type="submit">Pošlji povezavo</button>
      </form>
      ${ui.mailNote ? `<p class="notice">${esc(ui.mailNote)}</p>` : ""}
    </div>`;
  }
  return `<section class="card stack">
    <p class="muted">Prijavljen</p>
    <p class="name">${esc(person.email || "Google račun")}</p>
    <p class="sync" data-kind="${esc(ui.syncKind || "")}">${esc(ui.syncText || "")}</p>
    <button type="button" class="btn warn" data-act="signout">Odjava</button>
  </section>`;
}
function moreHtml() {
  const tiles = [
    ["account", "cloud", "Oblak", isConfigured() ? "Prijava in sinhronizacija" : "Še ni povezan"],
    ["costs", "chart", "Stroški", "Proračun, ponudbe in graf"],
    ["documents", "file", "Dokumenti", "Dovoljenja, pogodbe, načrti"],
    ["contacts", "phone", "Izvajalci", "Klic, e-pošta, faze"],
    ["search", "search", "Iskanje", "Po vsem projektu"],
    ["project", "home", "Projekt", "Parcela, mere, opis"],
    ["backup", "file", "Kopija", "JSON izvoz in uvoz"]
  ];
  return `<div class="tiles">${tiles.map(([view, glyph, title, text]) => `<button type="button" class="tile" data-go="${view}"><span class="tile-icon">${icon(glyph)}</span><span class="tile-copy"><b>${title}</b><small>${text}</small></span>${icon("arrow")}</button>`).join("")}
    <a class="tile" href="../"><span class="tile-icon">${icon("home")}</span><span class="tile-copy"><b>Primerjalnik ponudb</b><small>PDF-ji in fotografije ponudb</small></span>${icon("arrow")}</a>
    <p class="muted small">Različica 5. Načrt je približen in ga lahko popraviš. V oblak gre po prijavi.</p></div>`;
}
function backupHtml() {
  return `<div class="stack">
    <p class="lede">Kopija je datoteka JSON. V njej so projekt, faze, računi, ponudbe, dokumenti, stiki, dnevnik in vse priložene datoteke.</p>
    <button type="button" class="btn primary block" id="exportBtn" data-act="export">Izvozi kopijo</button>
    <label class="pick">Uvozi kopijo<input id="importFile" type="file" data-file="import" accept=".json,application/json,text/plain,application/octet-stream"></label>
    <p class="muted small">Na iPhonu shraniš izvoz v Datoteke. Uvoz odpreš od tam. Uvoz zamenja vse, kar je zdaj na tej napravi.</p>
    <button type="button" class="btn warn" data-act="reset">Ponastavi vzorec</button>
  </div>`;
}
function viewHtml() {
  switch (ui.view) {
    case "plan": return `<div id="planHost" class="plan-host"></div>`;
    case "phases": return phasesHtml();
    case "phase": return phaseHtml();
    case "invoices": return invoicesHtml();
    case "invoice": return invoiceFormHtml();
    case "costs": return costsHtml();
    case "offer": return offerFormHtml();
    case "diary": return diaryHtml();
    case "diaryForm": return diaryFormHtml();
    case "documents": return documentsHtml();
    case "document": return documentFormHtml();
    case "contacts": return contactsHtml();
    case "contact": return contactFormHtml();
    case "search": return searchHtml();
    case "project": return projectHtml();
    case "more": return moreHtml();
    case "account": return accountHtml();
    case "backup": return backupHtml();
    default: return dashboardHtml();
  }
}

function captureForm() {
  const form = document.querySelector("[data-capture]");
  if (!form || !ui.form) return;
  form.querySelectorAll("[name]").forEach(el => {
    if (el.type === "file") return;
    ui.form[el.name] = el.type === "checkbox" ? el.checked : el.value;
  });
}
function readPhaseDom(phase) {
  const root = document.getElementById("phaseFields");
  if (!root || !phase) return;
  const value = name => root.querySelector(`[name="${name}"]`)?.value ?? "";
  phase.status = value("status") || phase.status;
  phase.plannedStart = value("plannedStart");
  phase.plannedEnd = value("plannedEnd");
  phase.actualStart = value("actualStart");
  phase.actualEnd = value("actualEnd");
  phase.notes = value("notes");
  const raw = value("budget").trim();
  if (raw === "") phase.budget = 0;
  else {
    const amount = parseMoney(raw);
    if (amount != null) phase.budget = amount;
  }
}
async function persistPhase() {
  if (ui.view !== "phase" || !ui.id) return;
  const phase = byId(data.phases, ui.id);
  if (!phase || !document.getElementById("phaseFields")) return;
  readPhaseDom(phase);
  await save("phases", phase);
}
function liveSplit() {
  const node = document.getElementById("split");
  if (!node || !ui.form) return;
  const rate = Number(ui.form.vatRate || 22);
  let parts = null;
  if (ui.form.mode === "net") {
    const net = parseMoney(ui.form.net);
    if (net != null) parts = fromNet(net, rate);
  } else {
    const gross = parseMoney(ui.form.gross);
    if (gross != null) parts = splitGross(gross, rate);
  }
  node.textContent = parts ? "Neto " + euro(parts.net) + " · DDV " + euro(parts.vat) : "Neto in DDV se izračunata iz zneska.";
  if (!parts) return;
  if (ui.form.mode !== "net") {
    const netEl = document.querySelector("[data-capture] [name=net]");
    if (netEl && document.activeElement !== netEl) { netEl.value = moneyInput(parts.net); ui.form.net = netEl.value; }
  } else {
    const grossEl = document.querySelector("[data-capture] [name=gross]");
    if (grossEl && document.activeElement !== grossEl) { grossEl.value = moneyInput(parts.gross); ui.form.gross = grossEl.value; }
  }
}
function bindImages() {
  document.querySelectorAll("img[data-preview]").forEach(img => {
    img.addEventListener("error", () => {
      const note = document.createElement("p");
      note.className = "muted";
      note.textContent = img.getAttribute("data-name") || "Slika";
      img.replaceWith(note);
    });
  });
}
function paintChrome() {
  let title = TITLES[ui.view] || "Gradnja";
  if (ui.view === "invoice" && !ui.id) title = "Nov račun";
  if (ui.view === "diaryForm" && !ui.id) title = "Nov zapis";
  if (ui.view === "contact" && !ui.id) title = "Nov stik";
  if (ui.view === "document" && !ui.id) title = "Nov dokument";
  if (ui.view === "offer" && !ui.id) title = "Nova ponudba";
  document.getElementById("title").textContent = title;
  document.title = title + " · Gradnja";
  const sync = document.getElementById("syncStatus");
  if (sync) {
    sync.textContent = ui.syncText || (isConfigured() ? "Ni prijavljen" : "Samo v telefonu");
    sync.dataset.kind = ui.syncKind || (isConfigured() ? "signedout" : "local");
  }
  document.body.classList.toggle("plan-mode", ui.view === "plan");
  const root = ROOTS.includes(ui.view);
  document.getElementById("back").hidden = root;
  document.getElementById("searchBtn").hidden = ui.view === "search";
  const key = ui.view === "phase" ? "phases" : ui.view === "invoice" ? "invoices" : ui.view === "diaryForm" ? "diary" : (ROOTS.includes(ui.view) ? ui.view : "more");
  document.querySelectorAll("[data-nav]").forEach(btn => {
    const on = btn.dataset.nav === key;
    btn.classList.toggle("on", on);
    if (on) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
}
function paint(opts = {}) {
  try {
    if (!opts.fresh) captureForm();
    const y = window.scrollY;
    const active = document.activeElement;
    const restore = opts.keepScroll && active && (active.tagName === "INPUT" || active.tagName === "TEXTAREA") && active.type !== "file" && active.type !== "checkbox" ? (active.id || active.name) : "";
    sortData();
    if (planUi) { planUi.destroy(); planUi = null; }
    document.getElementById("app").innerHTML = `<div class="view${opts.keepScroll ? " still" : ""}">${viewHtml()}</div>`;
    paintChrome();
    if (ui.view === "plan" && data.plans[0]) {
      planUi = mountPlan(document.getElementById("planHost"), {
        project: data.project,
        plan: data.plans[0],
        persist: plan => save("plans", plan),
        applyBudget: amounts => applyPlanBudget(amounts)
      });
    }
    bindImages();
    liveSplit();
    if (opts.keepScroll) {
      window.scrollTo(0, y);
      if (restore) {
        const el = document.getElementById(restore) || document.getElementsByName(restore)[0];
        if (el) el.focus();
      }
    } else window.scrollTo(0, 0);
    if (ui.focus) {
      const el = document.querySelector(ui.focus);
      if (el) el.focus();
      ui.focus = "";
    }
  } catch (error) {
    console.error(error);
    document.getElementById("app").innerHTML = `<div class="card"><h2>Nekaj je šlo narobe</h2><p>${esc(error.message || error)}</p></div>`;
  }
}
function blankMoney() {
  return { gross: "", net: "", vatRate: "22", mode: "gross" };
}
function pendingFrom(ids) {
  return (ids || []).map(id => {
    const file = byId(data.files, id);
    if (!file) return null;
    return { id: file.id, name: file.name, mime: file.mime, size: file.size, blob: file.blob, url: fileUrl(file), stored: true };
  }).filter(Boolean);
}
function initInvoice() {
  const existing = ui.id ? byId(data.invoices, ui.id) : null;
  if (existing) {
    ui.form = {
      kind: "invoice", touched: false, mode: "gross", title: existing.title || "", number: existing.number || "",
      gross: moneyInput(existing.gross), net: moneyInput(existing.net), vatRate: String(existing.vatRate ?? 22),
      date: existing.date || todayIso(), due: existing.due || "", paid: !!existing.paid, paidDate: existing.paidDate || "",
      phaseId: existing.phaseId || "", contactId: existing.contactId || "", newContact: "", newPhone: "", notes: existing.notes || ""
    };
    ui.pending = pendingFrom(existing.fileIds);
    return;
  }
  const phaseId = ui.presetPhase || currentPhase()?.id || data.phases[0]?.id || "";
  ui.presetPhase = "";
  ui.form = Object.assign({ kind: "invoice", touched: false, title: "", number: "", date: todayIso(), due: "", paid: false, paidDate: "", phaseId, contactId: "", newContact: "", newPhone: "", notes: "" }, blankMoney());
  ui.pending = [];
}
function initOffer() {
  const existing = ui.id ? byId(data.offers, ui.id) : null;
  if (existing) {
    ui.form = {
      kind: "offer", touched: false, mode: "gross", title: existing.title || "", status: existing.status || "osnutek",
      gross: moneyInput(existing.gross), net: moneyInput(existing.net), vatRate: String(existing.vatRate ?? 22),
      date: existing.date || todayIso(), validUntil: existing.validUntil || "", phaseId: existing.phaseId || "",
      contactId: existing.contactId || "", notes: existing.notes || ""
    };
    ui.pending = pendingFrom(existing.fileIds);
    return;
  }
  ui.form = Object.assign({ kind: "offer", touched: false, title: "", status: "osnutek", date: todayIso(), validUntil: "", phaseId: ui.presetPhase || currentPhase()?.id || "", contactId: "", notes: "" }, blankMoney());
  ui.presetPhase = "";
  ui.pending = [];
}
function initDocument() {
  const existing = ui.id ? byId(data.documents, ui.id) : null;
  if (existing) {
    ui.form = { kind: "document", touched: false, title: existing.title || "", category: existing.category || "drugo", phaseId: existing.phaseId || "", date: existing.date || "", deadline: existing.deadline || "", notes: existing.notes || "" };
    ui.pending = pendingFrom(existing.fileIds);
    return;
  }
  ui.form = { kind: "document", touched: false, title: "", category: "dovoljenja", phaseId: ui.presetPhase || "", date: todayIso(), deadline: "", notes: "" };
  ui.presetPhase = "";
  ui.pending = [];
}
function initDiary() {
  const existing = ui.id ? byId(data.diary, ui.id) : null;
  if (existing) {
    ui.form = { kind: "diary", touched: false, date: existing.date || todayIso(), weather: existing.weather || "", crew: existing.crew || "", notes: existing.notes || "", phaseId: existing.phaseId || "" };
    ui.pending = pendingFrom(existing.fileIds);
    return;
  }
  ui.form = { kind: "diary", touched: false, date: todayIso(), weather: "", crew: "", notes: "", phaseId: ui.presetPhase || currentPhase()?.id || "" };
  ui.presetPhase = "";
  ui.pending = [];
}
function initContact() {
  const existing = ui.id ? byId(data.contacts, ui.id) : null;
  const base = existing || { name: "", role: "", phone: "", phoneLabel: "", phone2: "", phone2Label: "", email: "", address: "", notes: "", phaseIds: [] };
  ui.form = { kind: "contact", touched: false, name: base.name || "", role: base.role || "", phone: base.phone || "", phoneLabel: base.phoneLabel || "", phone2: base.phone2 || "", phone2Label: base.phone2Label || "", email: base.email || "", address: base.address || "", notes: base.notes || "", phaseIds: [...(base.phaseIds || [])] };
  ui.pending = [];
}
function initProject() {
  const project = data.project || {};
  ui.form = { kind: "project", touched: false };
  for (const key of ["name", "place", "parcel", "size", "program", "structure", "designer", "designerNote", "owner", "budgetNote"]) ui.form[key] = project[key] || "";
  ui.pending = [];
}
function prepare() {
  if (ui.view === "invoice") initInvoice();
  else if (ui.view === "offer") initOffer();
  else if (ui.view === "document") initDocument();
  else if (ui.view === "diaryForm") initDiary();
  else if (ui.view === "contact") initContact();
  else if (ui.view === "project") initProject();
  else if (ui.view === "search") ui.focus = "#q";
}
async function go(view, id, opts = {}) {
  if (!opts.saved) {
    captureForm();
    if (ui.view === "phase") await persistPhase();
    if (ui.form?.touched && !confirm("Sprememba še ni shranjena. Odidem brez shranjevanja?")) return false;
  }
  if (!opts.replace && ROOTS.includes(view) && ui.view === view && !id) return true;
  ui.view = view;
  ui.id = id || null;
  ui.form = null;
  ui.pending = [];
  prepare();
  const state = { view: ui.view, id: ui.id };
  if (opts.replace) history.replaceState(state, "");
  else history.pushState(state, "");
  paint({ fresh: true });
  return true;
}
async function back() {
  captureForm();
  if (ui.view === "phase") await persistPhase();
  if (ui.form?.touched && !confirm("Sprememba še ni shranjena. Odidem brez shranjevanja?")) return;
  if (ui.form) ui.form.touched = false;
  history.back();
}
function openGo(el) {
  const snapshot = { presetPhase: ui.presetPhase, returnTo: ui.returnTo, returnId: ui.returnId };
  const view = el.dataset.go;
  const id = el.dataset.id || null;
  if (el.dataset.phase) {
    ui.presetPhase = el.dataset.phase === "current" ? (currentPhase()?.id || data.phases[0]?.id || "") : el.dataset.phase;
  }
  if (view === "invoice") ui.returnTo = ui.view === "phase" ? "phase" : "invoices";
  else if (view === "diaryForm") ui.returnTo = ui.view === "phase" ? "phase" : "diary";
  else if (view === "offer") ui.returnTo = "costs";
  else if (view === "document") ui.returnTo = ui.view === "phase" ? "phase" : "documents";
  ui.returnId = ui.returnTo === "phase" ? (ui.view === "phase" ? ui.id : ui.presetPhase) : null;
  go(view, id).then(ok => { if (ok === false) Object.assign(ui, snapshot); });
}
function amountsFrom(required) {
  const rate = Number(ui.form.vatRate || 22);
  if (ui.form.mode === "net" && parseMoney(ui.form.net) != null) return Object.assign(fromNet(parseMoney(ui.form.net), rate), { vatRate: rate });
  if (parseMoney(ui.form.gross) != null) return Object.assign(splitGross(parseMoney(ui.form.gross), rate), { vatRate: rate });
  if (!required) return { net: null, vat: null, gross: null, vatRate: rate };
  return null;
}
async function commitPending() {
  const ids = [];
  for (const item of ui.pending) {
    if (!item.stored) {
      await save("files", { id: item.id, name: item.name, mime: item.mime || "application/octet-stream", size: item.size || item.blob?.size || 0, blob: item.blob });
    }
    ids.push(item.id);
  }
  return ids;
}
async function gcFiles() {
  const used = new Set();
  for (const list of [data.phases, data.invoices, data.offers, data.documents, data.diary]) {
    for (const row of list) for (const id of row.fileIds || []) used.add(id);
  }
  for (const file of [...data.files]) {
    if (!used.has(file.id)) {
      await remove("files", file.id);
      if (urls.has(file.id)) { URL.revokeObjectURL(urls.get(file.id)); urls.delete(file.id); }
    }
  }
}
async function linkContact(contactId, phaseId) {
  const contact = byId(data.contacts, contactId);
  if (!contact || !phaseId || (contact.phaseIds || []).includes(phaseId)) return;
  contact.phaseIds = [...(contact.phaseIds || []), phaseId];
  await save("contacts", contact);
}
async function finishTo(fallback) {
  if (ui.form) ui.form.touched = false;
  const view = ui.returnTo || fallback;
  const id = view === "phase" ? ui.returnId : null;
  await go(view, id, { replace: true, saved: true });
}
async function saveInvoice() {
  if (saving) return;
  saving = true;
  try {
    captureForm();
    const amounts = amountsFrom(true);
    if (!amounts || !(amounts.gross > 0)) { alert("Vpiši znesek."); return; }
    if (!ui.form.phaseId) { alert("Izberi fazo."); return; }
    let contactId = ui.form.contactId || "";
    if ((ui.form.newContact || "").trim()) {
      const created = { id: uid(), name: ui.form.newContact.trim(), role: "", phone: (ui.form.newPhone || "").trim(), phoneLabel: "", phone2: "", phone2Label: "", email: "", address: "", notes: "", phaseIds: ui.form.phaseId ? [ui.form.phaseId] : [] };
      await save("contacts", created);
      contactId = created.id;
    }
    await linkContact(contactId, ui.form.phaseId);
    const existing = ui.id ? byId(data.invoices, ui.id) : null;
    const contact = byId(data.contacts, contactId);
    const rec = {
      id: existing?.id || uid(), createdAt: existing?.createdAt || new Date().toISOString(),
      phaseId: ui.form.phaseId, contactId, title: (ui.form.title || "").trim() || (contact ? contact.name : "Račun"),
      number: (ui.form.number || "").trim(), net: amounts.net, vatRate: amounts.vatRate, vat: amounts.vat, gross: amounts.gross,
      date: ui.form.date || todayIso(), due: ui.form.due || "", paid: !!ui.form.paid,
      paidDate: ui.form.paid ? (ui.form.paidDate || todayIso()) : "", notes: ui.form.notes || "",
      fileIds: await commitPending()
    };
    await save("invoices", rec);
    await gcFiles();
    sortData();
    await finishTo("invoices");
  } finally { saving = false; }
}
async function saveOffer() {
  if (saving) return;
  saving = true;
  try {
    captureForm();
    if (!(ui.form.title || "").trim()) { alert("Vpiši naziv ponudbe."); return; }
    const amounts = amountsFrom(false);
    const existing = ui.id ? byId(data.offers, ui.id) : null;
    const rec = {
      id: existing?.id || uid(), createdAt: existing?.createdAt || new Date().toISOString(),
      title: ui.form.title.trim(), status: ui.form.status || "osnutek", phaseId: ui.form.phaseId || "",
      contactId: ui.form.contactId || "", date: ui.form.date || todayIso(), validUntil: ui.form.validUntil || "",
      net: amounts.net, vatRate: amounts.vatRate, vat: amounts.vat, gross: amounts.gross, notes: ui.form.notes || "",
      fileIds: await commitPending()
    };
    await save("offers", rec);
    await linkContact(rec.contactId, rec.phaseId);
    await gcFiles();
    await finishTo("costs");
  } finally { saving = false; }
}
async function saveDocument() {
  if (saving) return;
  saving = true;
  try {
    captureForm();
    if (!(ui.form.title || "").trim()) { alert("Vpiši naslov dokumenta."); return; }
    const existing = ui.id ? byId(data.documents, ui.id) : null;
    const rec = {
      id: existing?.id || uid(), createdAt: existing?.createdAt || new Date().toISOString(),
      title: ui.form.title.trim(), category: ui.form.category || "drugo", phaseId: ui.form.phaseId || "",
      date: ui.form.date || "", deadline: ui.form.deadline || "", notes: ui.form.notes || "",
      fileIds: await commitPending()
    };
    await save("documents", rec);
    await gcFiles();
    await finishTo("documents");
  } finally { saving = false; }
}
async function saveDiary() {
  if (saving) return;
  saving = true;
  try {
    captureForm();
    if (!(ui.form.notes || "").trim() && !ui.pending.length) { alert("Vpiši, kaj se je delalo, ali dodaj fotografijo."); return; }
    const existing = ui.id ? byId(data.diary, ui.id) : null;
    const rec = {
      id: existing?.id || uid(), createdAt: existing?.createdAt || new Date().toISOString(),
      date: ui.form.date || todayIso(), weather: ui.form.weather || "", crew: ui.form.crew || "",
      notes: ui.form.notes || "", phaseId: ui.form.phaseId || "", fileIds: await commitPending()
    };
    await save("diary", rec);
    await gcFiles();
    await finishTo("diary");
  } finally { saving = false; }
}
async function saveContact() {
  if (saving) return;
  saving = true;
  try {
    captureForm();
    if (!(ui.form.name || "").trim()) { alert("Vpiši ime."); return; }
    const form = document.querySelector("[data-form=contact]");
    const phaseIds = [...form.querySelectorAll("[data-phase-check]:checked")].map(el => el.value);
    const existing = ui.id ? byId(data.contacts, ui.id) : null;
    await save("contacts", {
      id: existing?.id || uid(), name: ui.form.name.trim(), role: ui.form.role || "", phone: ui.form.phone || "",
      phoneLabel: ui.form.phoneLabel || "", phone2: ui.form.phone2 || "", phone2Label: ui.form.phone2Label || "",
      email: ui.form.email || "", address: ui.form.address || "", notes: ui.form.notes || "", phaseIds
    });
    ui.form.touched = false;
    await go("contacts", null, { replace: true, saved: true });
  } finally { saving = false; }
}
async function saveProject() {
  if (saving) return;
  saving = true;
  try {
    captureForm();
    if (!(ui.form.name || "").trim()) { alert("Vpiši ime projekta."); return; }
    const next = { id: "project" };
    for (const key of ["name", "place", "parcel", "size", "program", "structure", "designer", "designerNote", "owner", "budgetNote"]) next[key] = ui.form[key] || "";
    next.updated_at = new Date().toISOString();
    next.dirty = true;
    data.project = next;
    await put("meta", next);
    queueCloud();
    ui.form.touched = false;
    await go("more", null, { replace: true, saved: true });
  } finally { saving = false; }
}
async function addCheck(form) {
  const text = (form.querySelector("[name=text]")?.value || "").trim();
  if (!text) return;
  const phase = byId(data.phases, ui.id);
  if (!phase) return;
  readPhaseDom(phase);
  phase.checklist = [...(phase.checklist || []), { id: uid(), text, done: false }];
  await save("phases", phase);
  paint({ fresh: true, keepScroll: true });
}
async function addPhase(form) {
  const name = (form.querySelector("[name=name]")?.value || "").trim();
  if (!name) return;
  const order = data.phases.reduce((max, phase) => Math.max(max, phase.order || 0), 0) + 1;
  await save("phases", { id: uid(), group: "dodatno", order, name, status: "caka", custom: true, plannedStart: "", plannedEnd: "", actualStart: "", actualEnd: "", notes: "", budget: 0, fileIds: [], checklist: [] });
  sortData();
  paint({ fresh: true });
}
async function storeFile(file) {
  const rec = { id: uid(), name: niceName(file), mime: file.type || guessMime(file.name), size: file.size, blob: file };
  await save("files", rec);
  return rec;
}
function addPending(file) {
  const id = uid();
  ui.pending.push({ id, name: niceName(file), mime: file.type || guessMime(file.name), size: file.size, blob: file, url: URL.createObjectURL(file), stored: false });
}
async function onFiles(input) {
  const files = [...(input.files || [])];
  input.value = "";
  if (!files.length) return;
  if (input.dataset.file === "import") { await importBackup(files[0]); return; }
  const accepted = [];
  for (const file of files) {
    if (!allowedFile(file)) { alert("»" + (file.name || "Datoteka") + "« ni podprta. Izberi PDF ali sliko, tudi HEIC."); continue; }
    if (file.size > 25 * 1024 * 1024) { alert("»" + (file.name || "Datoteka") + "« je večja od 25 MB."); continue; }
    accepted.push(file);
  }
  if (!accepted.length) return;
  if (input.dataset.file === "phase") {
    const phase = byId(data.phases, ui.id);
    if (!phase) return;
    readPhaseDom(phase);
    for (const file of accepted) {
      const rec = await storeFile(file);
      phase.fileIds = [...(phase.fileIds || []), rec.id];
    }
    await save("phases", phase);
    paint({ fresh: true, keepScroll: true });
    return;
  }
  captureForm();
  for (const file of accepted) addPending(file);
  if (ui.form) ui.form.touched = true;
  paint({ keepScroll: true });
}
async function blobToBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
function b64ToBlob(b64, mime) {
  const binary = atob(b64 || "");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mime || "application/octet-stream" });
}
async function exportBackup() {
  const button = document.getElementById("exportBtn");
  if (button) { button.disabled = true; button.textContent = "Pripravljam kopijo…"; }
  try {
    const files = [];
    for (const file of data.files) {
      files.push({ id: file.id, name: file.name, mime: file.mime, size: file.size || file.blob?.size || 0, base64: await blobToBase64(file.blob) });
    }
    const payload = {
      app: "gradnja", version: 1, exportedAt: new Date().toISOString(), project: data.project,
      phases: data.phases, invoices: data.invoices, offers: data.offers, documents: data.documents,
      contacts: data.contacts, diary: data.diary, plans: data.plans, files
    };
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    const filename = "gradnja-kopija-" + todayIso() + ".json";
    const shareFile = new File([blob], filename, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [shareFile] })) {
      try { await navigator.share({ files: [shareFile], title: "Kopija gradnje" }); return; }
      catch (error) { if (error && error.name === "AbortError") return; }
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    if (button) { button.disabled = false; button.textContent = "Izvozi kopijo"; }
  }
}
async function importBackup(file) {
  if (!file) return;
  let payload;
  try { payload = JSON.parse(await file.text()); }
  catch { alert("Te datoteke ne znam prebrati. Kopija mora biti datoteka JSON."); return; }
  if (!payload || payload.app !== "gradnja" || !payload.project || !Array.isArray(payload.phases)) {
    alert("To ni kopija gradnje. Izvozi jo v tej aplikaciji in jo nato uvozi.");
    return;
  }
  if (!confirm("Uvoz zamenja projekt, faze, račune, dnevnik in datoteke na tej napravi. Nadaljujem?")) return;
  let files;
  try {
    files = (payload.files || []).map(item => ({ id: item.id, name: item.name || "datoteka", mime: item.mime || "application/octet-stream", size: item.size || 0, blob: b64ToBlob(item.base64 || "", item.mime) }));
  } catch {
    alert("Datoteka v kopiji je poškodovana. Uvoz je preklican, sedanji podatki ostanejo.");
    return;
  }
  const oldTombs = tombstoneSnapshot();
  await wipe();
  for (const tomb of oldTombs) await put("tombstones", tomb);
  const project = Object.assign({}, payload.project, { id: "project", dirty: true, updated_at: new Date().toISOString() });
  await put("meta", project);
  await put("meta", { id: "seeded", value: true });
  data.project = project;
  for (const store of ["phases", "invoices", "offers", "documents", "contacts", "diary"]) {
    data[store] = [];
    for (const row of payload[store] || []) await save(store, row);
  }
  data.files = [];
  for (const item of files) await save("files", item);
  data.plans = [];
  for (const plan of payload.plans || []) await save("plans", plan);
  if (!data.plans.length) await save("plans", createDefaultPlan());
  sortData();
  ui.form = null;
  ui.pending = [];
  ui.view = "dashboard";
  ui.id = null;
  history.pushState({ view: "dashboard", id: null }, "");
  paint({ fresh: true });
}
async function touchAll() {
  const now = new Date().toISOString();
  if (data.project) {
    data.project.updated_at = now;
    data.project.dirty = true;
    await put("meta", data.project);
  }
  for (const store of ["phases", "invoices", "offers", "documents", "contacts", "diary", "files", "plans"]) {
    for (const row of data[store] || []) {
      row.updated_at = now;
      row.dirty = true;
      await put(store, row);
    }
  }
  queueCloud();
}
async function drop(store, id) {
  await tx(store, "readwrite", objectStore => objectStore.delete(id));
}
async function applyPlanBudget(amounts) {
  const lines = [
    ["temelj", amounts.temelj, "Beton temeljne plošče iz načrta."],
    ["stene-p", amounts.steneP, "Opeka pritličja iz načrta."],
    ["stene-n", amounts.steneN, "Opeka nadstropja iz načrta."],
    ["streha", amounts.streha, "Ravna streha in izolacija iz načrta."]
  ];
  for (const [id, value, note] of lines) {
    const phase = byId(data.phases, id);
    if (!phase) continue;
    phase.budget = Math.round(value);
    const kept = (phase.notes || "").split("\n").filter(line => !line.startsWith("Predračun iz načrta:"));
    kept.push("Predračun iz načrta: " + euro(value) + ". " + note);
    phase.notes = kept.filter(Boolean).join("\n");
    await save("phases", phase);
  }
  alert("Zneske sem vpisal v proračun temelja, sten in strehe. Odpri Stroške, če jih želiš popraviti.");
}
function tombstoneSnapshot() {
  const now = new Date().toISOString();
  const rows = [];
  for (const store of ["phases", "invoices", "offers", "documents", "contacts", "diary", "files", "plans"]) {
    for (const row of data[store] || []) rows.push({ id: store + ":" + row.id, store, rowId: row.id, updated_at: now });
  }
  if (data.project) rows.push({ id: "projects:" + (data.project.id || "project"), store: "projects", rowId: data.project.id || "project", updated_at: now });
  return rows;
}
async function resetSample() {
  if (!confirm("Ponastavim vzorčni projekt? Vse na tej napravi se zamenja z vzorcem.")) return;
  const oldTombs = tombstoneSnapshot();
  await wipe();
  for (const tomb of oldTombs) await put("tombstones", tomb);
  await seed();
  data.plans = [];
  await save("plans", createDefaultPlan());
  await touchAll();
  ui.form = null;
  ui.pending = [];
  ui.view = "dashboard";
  ui.id = null;
  history.pushState({ view: "dashboard", id: null }, "");
  paint({ fresh: true });
}
async function removeCurrent(store, fallback) {
  if (!ui.id) return;
  const names = { invoices: "ta račun", offers: "to ponudbo", documents: "ta dokument", diary: "ta zapis", contacts: "ta stik" };
  if (!confirm("Izbrišem " + (names[store] || "zapis") + "?")) return;
  await remove(store, ui.id);
  await gcFiles();
  if (ui.form) ui.form.touched = false;
  await go(ui.returnTo || fallback, ui.returnTo === "phase" ? ui.returnId : null, { replace: true, saved: true });
}
function onClick(e) {
  const button = e.target.closest("button");
  if (button?.dataset.nav) { go(button.dataset.nav); return; }
  if (button?.dataset.go) { openGo(button); return; }
  if (button?.dataset.act) { onAct(button); return; }
  if (e.target.closest("a, input, select, textarea, label")) return;
  const card = e.target.closest("[data-go]");
  if (card) openGo(card);
}
function onAct(button) {
  const act = button.dataset.act;
  if (act === "paid" || act === "vat" || act === "weather") {
    captureForm();
    if (act === "paid") ui.form.paid = button.dataset.value === "1";
    if (act === "vat") ui.form.vatRate = button.dataset.value;
    if (act === "weather") ui.form.weather = button.dataset.value;
    ui.form.touched = true;
    paint({ keepScroll: true });
    return;
  }
  if (act === "payfilter") { ui.pay = button.dataset.value; paint({ fresh: true, keepScroll: true }); return; }
  if (act === "doccat") { ui.docCat = button.dataset.value; paint({ fresh: true, keepScroll: true }); return; }
  if (act === "drop-file") {
    captureForm();
    ui.pending = ui.pending.filter(item => item.id !== button.dataset.id);
    if (ui.form) ui.form.touched = true;
    paint({ keepScroll: true });
    return;
  }
  if (act === "drop-phase-file") { dropPhaseFile(button.dataset.id); return; }
  if (act === "del-check") { deleteCheck(button); return; }
  if (act === "google") { signInGoogle().then(result => { if (result?.error) alert(result.error); }); return; }
  if (act === "signout") { signOutCloud().then(() => paint({ fresh: true })); return; }
  if (act === "export") { exportBackup().catch(error => alert(error.message || "Izvoz ni uspel.")); return; }
  if (act === "reset") { resetSample(); return; }
  if (act === "del-invoice") { removeCurrent("invoices", "invoices"); return; }
  if (act === "del-offer") { removeCurrent("offers", "costs"); return; }
  if (act === "del-document") { removeCurrent("documents", "documents"); return; }
  if (act === "del-diary") { removeCurrent("diary", "diary"); return; }
  if (act === "del-contact") { removeCurrent("contacts", "contacts"); return; }
  if (act === "del-phase") { deletePhase(); }
}
async function dropPhaseFile(fileId) {
  if (!confirm("Odstranim to datoteko?")) return;
  const phase = byId(data.phases, ui.id);
  if (!phase) return;
  readPhaseDom(phase);
  phase.fileIds = (phase.fileIds || []).filter(id => id !== fileId);
  await save("phases", phase);
  await gcFiles();
  paint({ fresh: true, keepScroll: true });
}
async function deleteCheck(button) {
  const phase = byId(data.phases, button.dataset.phase || ui.id);
  if (!phase) return;
  readPhaseDom(phase);
  phase.checklist = (phase.checklist || []).filter(item => item.id !== button.dataset.id);
  await save("phases", phase);
  paint({ fresh: true, keepScroll: true });
}
async function deletePhase() {
  const phase = byId(data.phases, ui.id);
  if (!phase?.custom) return;
  if (data.invoices.some(inv => inv.phaseId === phase.id) || data.offers.some(offer => offer.phaseId === phase.id)) {
    alert("Najprej premakni račune in ponudbe s te faze.");
    return;
  }
  if (!confirm("Izbrišem fazo »" + phase.name + "«?")) return;
  await remove("phases", phase.id);
  await go("phases", null, { replace: true, saved: true });
}
async function onChange(e) {
  const target = e.target;
  if (target.dataset.file) { await onFiles(target); return; }
  if (target.closest("[data-capture]") && target.name) syncField(target);
  if (target.dataset.move) {
    const inv = byId(data.invoices, target.dataset.move);
    if (!inv) return;
    inv.phaseId = target.value;
    await save("invoices", inv);
    await linkContact(inv.contactId, inv.phaseId);
    paint({ fresh: true, keepScroll: true });
    return;
  }
  if (target.dataset.check) {
    const phase = byId(data.phases, target.dataset.check);
    if (!phase) return;
    readPhaseDom(phase);
    const item = (phase.checklist || []).find(row => row.id === target.dataset.id);
    if (!item) return;
    item.done = target.checked;
    await save("phases", phase);
    paint({ fresh: true, keepScroll: true });
    return;
  }
  if (target.dataset.checktext) {
    const phase = byId(data.phases, ui.id);
    if (!phase) return;
    readPhaseDom(phase);
    const item = (phase.checklist || []).find(row => row.id === target.dataset.checktext);
    if (item) item.text = target.value;
    await save("phases", phase);
    return;
  }
  if (target.dataset.filter === "phase") { ui.phaseFilter = target.value; paint({ fresh: true, keepScroll: true }); return; }
  if (target.dataset.filter === "contact") { ui.contactFilter = target.value; paint({ fresh: true, keepScroll: true }); return; }
  if (target.dataset.phaseField) {
    await persistPhase();
    if (target.name === "status") paint({ fresh: true, keepScroll: true });
    return;
  }
  if (target.hasAttribute("data-phase-check") && ui.form) ui.form.touched = true;
}
function syncField(target) {
  if (!ui.form || !target.name) return;
  ui.form[target.name] = target.type === "checkbox" ? target.checked : target.value;
  ui.form.touched = true;
  if (target.name === "gross") ui.form.mode = "gross";
  if (target.name === "net") ui.form.mode = "net";
  if (target.name === "gross" || target.name === "net" || target.name === "vatRate") liveSplit();
}
function onInput(e) {
  const target = e.target;
  if (target.id === "q") {
    ui.q = target.value;
    const box = document.getElementById("results");
    if (box) box.innerHTML = searchResultsHtml(ui.q);
    return;
  }
  if (target.closest("[data-capture]") && target.name) syncField(target);
}
function onSubmit(e) {
  const form = e.target;
  if (!(form instanceof HTMLFormElement) || !form.dataset.form) return;
  e.preventDefault();
  const kind = form.dataset.form;
  const run = () => {
    if (kind === "invoice") return saveInvoice();
    if (kind === "offer") return saveOffer();
    if (kind === "document") return saveDocument();
    if (kind === "diary") return saveDiary();
    if (kind === "contact") return saveContact();
    if (kind === "project") return saveProject();
    if (kind === "check") return addCheck(form);
    if (kind === "phase") return addPhase(form);
    if (kind === "magic") return sendMagic(form);
  };
  Promise.resolve(run()).catch(error => alert(error.message || "Shranjevanje ni uspelo."));
}
async function onPop(e) {
  if (ui.view === "phase") await persistPhase();
  const state = e.state || { view: "dashboard", id: null };
  ui.view = state.view || "dashboard";
  ui.id = state.id || null;
  ui.form = null;
  ui.pending = [];
  prepare();
  paint({ fresh: true });
}
function onKey(e) {
  if ((e.key === "Enter" || e.key === " ") && e.target.matches("article[data-go]")) {
    e.preventDefault();
    openGo(e.target);
  }
}

async function sendMagic(form) {
  const email = (form.querySelector("[name=email]")?.value || "").trim();
  if (!email.includes("@")) { alert("Vpiši e-pošto."); return; }
  const result = await signInEmail(email);
  if (result?.error) alert(result.error);
  else {
    ui.mailNote = "Povezava je poslana. Odpri jo v tem telefonu.";
    paint({ fresh: true });
  }
}
async function boot() {
  db = await openDb();
  await load();
  configureCloud({
    data: () => data,
    put, save, remove, drop,
    tombs: () => all("tombstones"),
    refresh() {
      sortData();
      if (ui.form?.touched) return;
      paint({ fresh: true, keepScroll: true });
    },
    status(text, kind) {
      ui.syncText = text;
      ui.syncKind = kind;
      const el = document.getElementById("syncStatus");
      if (el) { el.textContent = text; el.dataset.kind = kind; }
    }
  });
  document.getElementById("back").addEventListener("click", () => back());
  document.getElementById("searchBtn").addEventListener("click", () => go("search"));
  document.body.addEventListener("click", onClick);
  document.body.addEventListener("change", event => { onChange(event).catch(error => alert(error.message || "Shranjevanje ni uspelo.")); });
  document.body.addEventListener("input", onInput);
  document.body.addEventListener("submit", onSubmit);
  document.body.addEventListener("keydown", onKey);
  window.addEventListener("popstate", event => { onPop(event).catch(error => console.error(error)); });
  history.replaceState({ view: "dashboard", id: null }, "");
  paint({ fresh: true });
  startCloud().catch(error => console.error(error));
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
}
boot().catch(error => {
  document.getElementById("app").textContent = "";
  const box = document.createElement("div");
  box.className = "card";
  box.innerHTML = "<h2>Shranjevanje ni na voljo</h2>";
  const p = document.createElement("p");
  p.className = "muted";
  p.textContent = "Odpri aplikacijo v Safariju, ne v zasebnem oknu. " + (error?.message || "");
  box.appendChild(p);
  document.getElementById("app").appendChild(box);
});
