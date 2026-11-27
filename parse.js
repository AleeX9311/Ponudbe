/* Client-side offer parser. Nothing leaves the browser. */

export const PHASES = [
  ["idz", "IDZ, idejna zasnova"],
  ["dpp", "DPP, projektni pogoji"],
  ["dgd", "DGD"],
  ["pzi", "PZI"],
  ["nadzor", "Nadzor"],
  ["geodetski", "Geodetski načrt"],
  ["geomehanika", "Geomehanika"],
  ["takse", "Takse in prispevki"]
];

export const CATEGORIES = [
  ["idz", "IDZ, idejna zasnova"],
  ["dpp", "DPP, projektni pogoji"],
  ["dgd", "DGD, gradbeno dovoljenje"],
  ["pzi", "PZI, projekt za izvedbo"],
  ["nadzor", "Nadzor"],
  ["geodetski", "Geodetski načrt"],
  ["meja", "Ureditev parcelne meje"],
  ["kataster", "Kataster nepremičnin"],
  ["geomehanika", "Geomehanika"],
  ["takse", "Takse in prispevki"],
  ["pzi-arhitektura", "PZI · arhitektura"],
  ["pzi-konstrukcije", "PZI · gradbene konstrukcije"],
  ["pzi-elektro", "PZI · elektro"],
  ["pzi-strojne", "PZI · strojne instalacije"],
  ["pzi-fizika", "PZI · gradbena fizika"],
  ["pzi-pozar", "PZI · požarna varnost"],
  ["pzi-hrup", "PZI · hrup"],
  ["pzi-prezracevanje", "PZI · prezračevanje"],
  ["pzi-popis", "PZI · popis del"],
  ["zemeljska", "Zemeljska dela"],
  ["temelji", "Temelji"],
  ["zidovi", "Zidovi"],
  ["streha", "Streha"],
  ["okna", "Okna in vrata"],
  ["instalacije", "Instalacije"],
  ["fasada", "Fasada"],
  ["zunanja", "Zunanja ureditev"],
  ["ostalo", "Ostalo"]
];

const MONEY = /\d{1,3}(?:\.\d{3})*,\d{2}/g;

export function norm(value) {
  return String(value || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function parseMoney(raw) {
  let s = String(raw || "").replace(/\s/g, "").replace(/€|eur/ig, "");
  if (!s) return null;
  if (s.includes(",") && s.includes(".")) s = s.replace(/\./g, "").replace(",", ".");
  else if (s.includes(",")) s = s.replace(",", ".");
  const n = Number(s);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : null;
}

export function squash(value) {
  let text = String(value || "").replace(/\u00a0/g, " ");
  let prev;
  do {
    prev = text;
    text = text.replace(/(\d)\s+(?=\d)/g, (match, digit, offset, source) => {
      const tail = source.slice(Math.max(0, offset - 3), offset + 1);
      if (/,\d{2}$/.test(tail)) return match;
      return digit;
    });
    text = text.replace(/(\d)\s*([.,])\s*(?=\d)/g, "$1$2");
  } while (text !== prev);
  text = text.replace(/([+])\s+(?=\d)/g, "$1");
  text = text.replace(/\bD\s+PP\b/gi, "DPP");
  text = text.replace(/\bD\s+GD\b/gi, "DGD");
  text = text.replace(/\bP\s+ZI\b/gi, "PZI");
  text = text.replace(/\bm\s*2\b/gi, "m2");
  text = text.replace(/Neto\s+c\s*ena/gi, "Neto cena");
  return text.replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").trim();
}

export function textFromItems(items) {
  const rows = (items || []).filter(item => item && String(item.str || "").trim()).map(item => ({
    str: String(item.str),
    x: Number(item.x) || 0,
    y: Number(item.y) || 0
  })).sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = [];
  rows.forEach(item => {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last.y - item.y) <= 2.5) last.items.push(item);
    else lines.push({ y: item.y, items: [item] });
  });
  return lines.map(line => squash(line.items.map(item => item.str).join(" "))).filter(Boolean).join("\n");
}

function moneys(line) {
  return [...String(line).matchAll(MONEY)].map(match => parseMoney(match[0])).filter(value => value != null);
}

function prettyCompany(value) {
  const match = String(value || "").match(/.*d\.o\.o\.?/i);
  const name = (match ? match[0] : String(value || "")).replace(/\s+/g, " ").trim();
  return name.replace(/\b([A-ZŠŽČĆ]{4,})\b/g, word => word[0] + word.slice(1).toLowerCase());
}

function companyOf(text) {
  const labeled = text.match(/Podjetje\s*:?\s*([^\n]{0,90}?d\.o\.o\.?)/i);
  if (labeled) return prettyCompany(labeled[1]);
  const found = [...text.matchAll(/([A-ZŠŽČĆ][A-ZŠŽČĆa-zšžčć0-9&.,\- ]{1,60}d\.o\.o\.?)/g)].map(match => match[1].trim());
  const ranked = found.map(name => ({
    name,
    score: (/invest|inzenir|projekt|gradben/i.test(norm(name)) ? 4 : 0) + Math.min(name.length, 40) / 20
  })).sort((a, b) => b.score - a.score);
  return ranked.length ? prettyCompany(ranked[0].name) : "";
}

function categoryOf(title) {
  const s = norm(title);
  if (/geomehan/.test(s)) return "geomehanika";
  if (/taks|prispevek|komunaln/.test(s)) return "takse";
  if (/nadzor/.test(s)) return "nadzor";
  if (/\bidz\b|idejn/.test(s)) return "idz";
  if (/geodet/.test(s)) return "geodetski";
  if (/parceln/.test(s) && /mej/.test(s)) return "meja";
  if (/kataster/.test(s)) return "kataster";
  if (/\bpzi\b|projekt za izvedbo|za izvedbo/.test(s)) return "pzi";
  if (/\bdgd\b/.test(s)) return "dgd";
  if (/\bdpp\b|projektnih pogojev|projektne pogoje/.test(s)) return "dpp";
  if (/zemeljsk/.test(s)) return "zemeljska";
  if (/temelj/.test(s)) return "temelji";
  if (/zidov|zidar/.test(s)) return "zidovi";
  if (/streh|krov/.test(s)) return "streha";
  if (/okn|vrat|pohistv/.test(s)) return "okna";
  if (/fasad/.test(s)) return "fasada";
  if (/instalac/.test(s)) return "instalacije";
  if (/zunanj/.test(s)) return "zunanja";
  return "ostalo";
}

function subCategory(line) {
  const s = norm(line);
  if (/arhitektur/.test(s)) return "pzi-arhitektura";
  if (/konstrukc|gradbenist|static|armaturn/.test(s)) return "pzi-konstrukcije";
  if (/elektro/.test(s)) return "pzi-elektro";
  if (/hrup/.test(s)) return "pzi-hrup";
  if (/pozar/.test(s)) return "pzi-pozar";
  if (/fizik/.test(s)) return "pzi-fizika";
  if (/prezrac/.test(s)) return "pzi-prezracevanje";
  if (/popis/.test(s)) return "pzi-popis";
  if (/strojn|ogrevan|vodovod|kanaliz/.test(s)) return "pzi-strojne";
  return "";
}

function isoDate(slovenian) {
  const match = String(slovenian || "").match(/(\d{1,2})\.(\d{1,2})\.(\d{4})/);
  if (!match) return "";
  return match[3] + "-" + match[2].padStart(2, "0") + "-" + match[1].padStart(2, "0");
}

function addDays(iso, days) {
  if (!iso || !days) return "";
  const date = new Date(iso + "T12:00:00");
  date.setDate(date.getDate() + Number(days));
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

function sliceBetween(text, startRe, endRe) {
  const start = text.search(startRe);
  if (start < 0) return "";
  const rest = text.slice(start);
  const end = rest.slice(12).search(endRe);
  return (end < 0 ? rest : rest.slice(0, end + 12)).trim();
}

function exclusionsOf(flat) {
  const out = [];
  const re = /(?:ni zajet|niso zajet|ni predmet|niso predmet|niso vključen)[^.]{0,220}/gi;
  for (const match of flat.matchAll(re)) {
    const window = flat.slice(Math.max(0, match.index - 160), match.index + match[0].length).replace(/\s+/g, " ");
    const key = window.search(/ni zajet|niso zajet|ni predmet|niso predmet|niso vključen/i);
    const named = window.slice(0, key).match(/(V zgornji ceni|Prav tako|Geomehansko poročilo|Usklajevanje s projektom|Projekt zunanje ureditve)[\s\S]*$/i);
    let bit = (named ? named[0] : window.slice(Math.max(0, key - 40))).trim();
    bit = bit.charAt(0).toUpperCase() + bit.slice(1);
    if (bit.length > 20 && !out.some(item => item.slice(0, 48) === bit.slice(0, 48))) out.push(bit);
  }
  return out;
}

function newItem(title, price) {
  return {
    title: title.replace(/\s+/g, " ").trim(),
    price,
    category: categoryOf(title),
    included: true,
    subs: []
  };
}

function parseItems(lines) {
  const items = [];
  let open = null;
  let stopped = false;
  const flush = () => { if (open && open.title) items.push(open); open = null; };
  lines.forEach(raw => {
    const line = raw.trim();
    if (!line) return;
    if (/^(veljavnost ponudbe|nacin placila|opomba:|opcije ponudbe|potrditev ponudbe|rok izvedbe)/i.test(norm(line))) {
      flush();
      stopped = true;
      return;
    }
    if (stopped) return;
    if (/^(skupaj|skupna neto|neto cena|bruto cena|ddv\b)/i.test(norm(line))) {
      flush();
      return;
    }
    const lead = line.match(/^(\d{1,3}(?:\.\d{3})*,\d{2})\s+(\d{1,2})\s+(.+)$/);
    if (lead) {
      flush();
      open = newItem(lead[3], parseMoney(lead[1]));
      return;
    }
    const numbered = line.match(/^(\d{1,2})(?!\.)\s+(\S.*)$/);
    if (numbered && Number(numbered[1]) <= 30 && !/^(skupaj|neto|bruto)/i.test(numbered[2])) {
      flush();
      const trail = numbered[2].match(/^(.*\S)\s+(\d{1,3}(?:\.\d{3})*,\d{2})$/);
      open = newItem(trail ? trail[1] : numbered[2], trail ? parseMoney(trail[2]) : null);
      return;
    }
    const service = line.match(/^(.*\S)\s+(\d{1,3}(?:\.\d{3})*,\d{2})\s*(?:eur)?$/i);
    const serviceTitle = service ? service[1].replace(/^projekt\s+/i, "").trim() : "";
    if (service && /^(dpp|dgd|pzi)\b/i.test(serviceTitle)) {
      flush();
      items.push(newItem(serviceTitle, parseMoney(service[2])));
      return;
    }
    if (!open) return;
    const priceLead = line.match(/^(\d{1,3}(?:\.\d{3})*,\d{2})\s+(.+)$/);
    const foundMoney = moneys(line);
    if (foundMoney.length && open.price == null) open.price = foundMoney[foundMoney.length - 1];
    const body = (priceLead ? priceLead[2] : line).replace(/^[•\-–]\s*/, "").replace(/\d{1,3}(?:\.\d{3})*,\d{2}/g, "").trim();
    const sub = body.match(/^(?:[a-h]\)\s*)?(.*)$/i);
    const label = (sub ? sub[1] : body).replace(/\s+/g, " ").trim();
    const isSub = /^[•\-–]/.test(line) || /^[a-h]\)/i.test(body) || /^(\d{1,3}(?:\.\d{3})*,\d{2}\s+)?[•\-–]/.test(line) || /^(načrt|nacrt|elaborat|popis|izkaz|zbirni|arhitektura|vloga|projektni pogoji|tehničn|lokacijsk|mnenja)/i.test(label);
    if (isSub && label) open.subs.push(label);
    else if (label && open.title.length < 160 && !foundMoney.length) open.title += " " + label;
  });
  flush();
  return items.filter(item => item.price != null || item.subs.length);
}

function attachScope(text, items) {
  const block = sliceBetween(text, /Obseg ponudbe/i, /Ponudbena cena|VELJAVNOST|Način plačila/i);
  if (!block) return;
  let phase = "";
  block.split("\n").slice(1).forEach(raw => {
    const line = raw.trim();
    if (!line) return;
    const head = line.match(/^(DPP|DGD|PZI)\b/i);
    if (head) { phase = head[1].toLowerCase(); return; }
    if (!phase) return;
    const parent = items.find(item => item.category === phase);
    if (!parent) return;
    const label = line.replace(/^[•\-–]\s*/, "").trim();
    if (label && !parent.subs.includes(label)) parent.subs.push(label);
  });
}

function expandSubs(items) {
  const out = [];
  items.forEach(item => {
    out.push({
      title: item.title,
      price: item.price,
      category: item.category,
      included: true,
      detail: false
    });
    if (item.category !== "pzi") return;
    item.subs.forEach(label => {
      const category = subCategory(label);
      if (!category || out.some(row => row.category === category)) return;
      out.push({ title: label, price: null, category, included: true, detail: true });
    });
  });
  return out;
}

export function parseOfferFromText(raw) {
  const text = squash(raw).replace(/\r/g, "");
  const lines = text.split("\n").map(line => line.trim()).filter(Boolean);
  const flat = text.replace(/\n/g, " ");
  const dateLabel = flat.match(/(?:^|\s)datum\s*:?\s*[^0-9]{0,24}(\d{1,2}\.\d{1,2}\.\d{4})/i)
    || flat.match(/kraj in datum\s*:?\s*[^0-9]{0,40}(\d{1,2}\.\d{1,2}\.\d{4})/i);
  const date = isoDate(dateLabel && dateLabel[1]);
  const validMatch = flat.match(/(?:veljavnost ponudbe je|opcija ponudbe)\s*:?\s*-?\s*(\d+)\s*dni/i);
  const validDays = validMatch ? Number(validMatch[1]) : null;
  const offerRaw = flat.match(/ponudb[ae]\s*št\.?\s*(\d[\d\s]*\/\s*\d{4}|\d[\dA-Za-z]*[-/][\dA-Za-z/\-]+)/i);
  const offerNo = offerRaw ? offerRaw[1].replace(/\s/g, "") : "";
  const areaMatch = flat.match(/(?:btp|bruto tlorisn\w*|znaša|tlorisn\w*\s*površin\w*)\s*[:=]?\s*(?:cca\s*)?(\d+(?:[.,]\d+)?)\s*m2/i)
    || flat.match(/(\d+(?:[.,]\d+)?)\s*m2/i);
  const floorsMatch = flat.match(/etažnost\s*:?\s*(P\s*[+:]\s*\d+)/i) || flat.match(/\b(P\s*[+:]\s*\d+)\b/i);
  let floors = floorsMatch ? floorsMatch[1].replace(/\s/g, "").replace(":", "+") : "";
  if (!floors && /dveh etažah|dve etaži/i.test(flat)) floors = "P+1";
  const parcelNo = (flat.match(/parc(?:elna|\.)?\s*št(?:evila|\.)?\s*:?\s*(\d+\/\d+)/i) || [])[1] || "";
  const ko = ((flat.match(/\bk\.o\.\s*:?\s*(\d+\s+[A-ZŠŽČĆ0-9]{2,}|[A-ZŠŽČĆ][A-Za-zŠŽČĆšžčć]+(?:\s+[A-Za-zŠŽČĆšžčć]+){0,3})/i) || [])[1] || "").replace(/\s+Namembnost.*/i, "").trim();
  let net = null, gross = null, vatRate = null, vatAmount = null, seenVat = false;
  lines.forEach(line => {
    const folded = norm(line);
    if (/^ddv\b/.test(folded) && !/id za ddv/.test(folded)) {
      const rate = line.match(/(\d{1,2})\s*%/);
      if (rate) vatRate = Number(rate[1]);
      const amounts = moneys(line).filter(value => value !== vatRate);
      if (amounts.length) vatAmount = amounts[amounts.length - 1];
      seenVat = true;
    }
    if (/bruto cena/.test(folded)) {
      gross = moneys(line).pop() ?? gross;
      const rate = line.match(/(\d{1,2})\s*%/);
      if (rate) vatRate = Number(rate[1]);
    }
    if (/neto cena dokumentacije|skupna neto|^skupaj\b/.test(folded)) {
      const amount = moneys(line).pop();
      if (amount == null) return;
      if (/^skupaj\b/.test(folded) && seenVat) gross = amount;
      else net = amount;
    }
  });
  if (vatAmount == null && net != null && gross != null) vatAmount = Math.round((gross - net) * 100) / 100;
  if (vatRate == null && net && vatAmount != null) vatRate = Math.round(vatAmount / net * 100);
  const items = parseItems(lines);
  attachScope(text, items);
  const exclusions = exclusionsOf(flat);
  const payment = sliceBetween(flat, /Način plačila/i, /Rok izvedbe|Opcija ponudbe|POTRDITEV|Veljavnost ponudbe je/i).replace(/Telefon:\s*[0-9 +\-]{6,22}(?:,\s*email:\s*\S+)?/gi, "");
  const deadlines = sliceBetween(flat, /Rok izvedbe/i, /Opcija ponudbe|Pred predajo|POTRDITEV|VELJAVNOST/i);
  const advanceMatch = flat.match(/(\d{1,2})\s*%\s*avans/i) || flat.match(/avans\w*[^\d]{0,16}(\d{1,2})\s*%/i) || flat.match(/(\d{1,3})\s*odstot\w*\s*ob naro[cč]ilu/i);
  const offer = {
    company: companyOf(text),
    offerNo,
    date,
    validDays,
    validUntil: addDays(date, validDays),
    net,
    vatRate,
    vatAmount,
    gross,
    area: areaMatch ? parseMoney(String(areaMatch[1]).replace(/\./g, "").replace(",", ".")) : null,
    floors,
    parcel: [parcelNo, ko.trim()].filter(Boolean).join(", k.o. ").replace(", k.o. , k.o. ", ", k.o. "),
    advance: advanceMatch ? advanceMatch[1] + " %" : "",
    payment: payment.replace(/\s+/g, " ").trim(),
    deadlines: deadlines.replace(/\s+/g, " ").trim(),
    exclusions,
    items: expandSubs(items)
  };
  if (offer.area != null && offer.area > 100000) offer.area = null;
  offer.confidence = confidenceOf(offer, flat);
  offer.checks = audit(offer);
  return offer;
}

function confidenceOf(offer, flat) {
  const has = (value) => value != null && value !== "";
  return {
    company: offer.company ? 0.9 : 0.25,
    offerNo: offer.offerNo ? 0.9 : 0.25,
    date: /datum/i.test(flat) && offer.date ? 0.92 : offer.date ? 0.6 : 0.25,
    validDays: offer.validDays ? 0.88 : 0.3,
    net: offer.net != null ? 0.86 : 0.25,
    vatRate: offer.vatRate != null ? 0.9 : 0.3,
    vatAmount: offer.vatAmount != null ? 0.84 : 0.3,
    gross: offer.gross != null ? 0.86 : 0.25,
    area: offer.area != null ? 0.8 : 0.3,
    floors: offer.floors ? 0.75 : 0.3,
    parcel: offer.parcel ? 0.82 : 0.3,
    advance: offer.advance ? 0.8 : 0.35
  };
}

export function audit(offer) {
  const checks = [];
  const sum = Math.round((offer.items || []).filter(item => item.price != null && !item.detail).reduce((total, item) => total + Number(item.price), 0) * 100) / 100;
  if (offer.net != null && sum > 0) {
    const ok = Math.abs(sum - Number(offer.net)) < 1;
    checks.push({ ok, text: ok ? "Seštevek postavk se ujema z neto zneskom." : "Seštevek postavk je " + sum + ", neto v dokumentu je " + offer.net + "." });
  }
  if (offer.net != null && offer.vatRate != null && offer.gross != null) {
    const expect = Math.round(Number(offer.net) * (1 + Number(offer.vatRate) / 100) * 100) / 100;
    const ok = Math.abs(expect - Number(offer.gross)) < 1.5;
    checks.push({ ok, text: ok ? "Neto in DDV se ujemata z bruto zneskom." : "Neto z DDV bi bilo " + expect + ", bruto je " + offer.gross + "." });
  }
  if (offer.net != null && offer.gross != null && offer.vatAmount != null) {
    const diff = Math.round((Number(offer.gross) - Number(offer.net)) * 100) / 100;
    const ok = Math.abs(diff - Number(offer.vatAmount)) < 1.5;
    checks.push({ ok, text: ok ? "Znesek DDV se ujema z razliko bruto in neto." : "DDV " + offer.vatAmount + " se ne ujema z razliko " + diff + "." });
  }
  return checks;
}

export function blankOffer() {
  return {
    company: "", offerNo: "", date: "", validDays: null, validUntil: "",
    net: null, vatRate: 22, vatAmount: null, gross: null, area: null, floors: "", parcel: "",
    payment: "", deadlines: "", exclusions: [], advance: "", items: [], confidence: {}, checks: []
  };
}
