const ROOM_TYPES = [
  ["garaza", "Garaža"], ["dnevna", "Dnevna soba"], ["kuhinja", "Kuhinja"], ["jedilnica", "Jedilnica"], ["kopalnica", "Kopalnica"],
  ["spalnica", "Spalnica"], ["otroska", "Otroška soba"], ["hodnik", "Hodnik"], ["terasa", "Terasa"], ["shramba", "Shramba"],
  ["garderoba", "Garderoba"], ["pralnica", "Pralnica"], ["soba", "Soba"]
];
const FINISHES = [["beton", "Beton"], ["keramika", "Keramika"], ["parket", "Parket"], ["laminat", "Laminat"], ["pvc", "PVC"]];
const DOORS = [["80", "Vrata 80", 80, 210], ["90", "Vrata 90", 90, 210], ["100", "Vrata 100", 100, 210], ["240", "Drsna 240", 240, 210], ["480", "Garažna 480", 480, 230], ["500", "Garažna 500", 500, 230]];
const WINDOWS = [["60", "60 × 60", 60, 60, 120], ["100", "100 × 120", 100, 120, 90], ["120", "120 × 140", 120, 140, 90], ["160", "160 × 140", 160, 140, 90], ["200", "200 × 150", 200, 150, 80], ["240", "Drsna 240", 240, 210, 0]];
const FURN = [["kavc", "Kavč", 220, 90], ["fotelj", "Fotelj", 80, 80], ["postelja", "Zakonska postelja", 180, 200], ["enojna", "Enojna postelja", 90, 200], ["miza", "Miza", 160, 90], ["stol", "Stol", 45, 45], ["pisarna", "Pisalna miza", 120, 60], ["avto", "Avto", 180, 440], ["kuhinja", "Kuhinjski niz", 240, 60], ["otok", "Otok", 140, 80], ["korito", "Korito", 60, 45], ["omara", "Omara", 120, 60], ["polica", "Polica", 120, 40], ["wc", "WC", 40, 70], ["tus", "Tuš", 90, 160], ["kad", "Kada", 70, 170], ["umivalnik", "Umivalnik", 120, 45], ["pralni", "Pralni stroj", 60, 60], ["susilni", "Sušilni stroj", 60, 60], ["televizija", "TV", 140, 40], ["preproga", "Preproga", 200, 140], ["lezalnik", "Ležalnik", 70, 180], ["korito_r", "Korito", 50, 50], ["plosca", "Kuhalna plošča", 60, 50]];
export const PLAN_SKETCH = "priblizen-2";
const TOOLS = {
  risba: [["select", "Izberi"], ["wall", "Stena"], ["room", "Prostor"], ["door", "Vrata"], ["window", "Okno"], ["stair", "Stopnice"], ["dim", "Mera"], ["erase", "Briši"]],
  oprema: [["furn", "Pohištvo"], ["socket", "Vtičnica"], ["switch", "Stikalo"], ["light", "Luč"], ["drain", "Odtok"], ["pin", "Zaznamek"], ["text", "Besedilo"]],
  pogled: [["v2d", "Tloris"], ["v3d", "3D"], ["vsec", "Prerez"], ["vfac", "Fasade"], ["walk", "Hoja"], ["sun", "Sonce"]],
  vec: [["layers", "Plasti"], ["templates", "Predloge"], ["versions", "Različice"], ["estimate", "Predračun"], ["export", "Izvoz"], ["help", "Pomoč"], ["theme", "Tema"]]
};
const FACES = [["J", "Jug"], ["S", "Sever"], ["V", "Vzhod"], ["Z", "Zahod"]];

function uid() { return Math.random().toString(36).slice(2, 9); }
function hypot(a, b) { return Math.hypot(a, b); }
function dist(ax, ay, bx, by) { return hypot(ax - bx, ay - by); }
function slNum(n, d = 2) { return Number(n || 0).toLocaleString("sl-SI", { minimumFractionDigits: d, maximumFractionDigits: d }); }
function meters(cm) { return slNum(cm / 100) + " m"; }
function areaM(cm2) { return slNum(cm2 / 10000) + " m²"; }
function typeName(id) { return (ROOM_TYPES.find(t => t[0] === id) || ["", "Soba"])[1]; }
function finishName(id) { return (FINISHES.find(t => t[0] === id) || ["", ""])[1]; }

export function createDefaultPlan() {
  const wall = (id, floorId, x1, y1, x2, y2, t, kind, side) => ({ id, floorId, x1, y1, x2, y2, t, kind, side: side || "" });
  const hole = (id, wallId, kind, width, height, sill, offset, extra) => ({ id, wallId, kind, width, height, sill, offset, lib: String(width), ...(extra || {}) });
  const room = (id, floorId, name, type, finish, x, y, w, d, zone) => ({ id, floorId, name, type, finish, x, y, w, d, zone: zone || "novo" });
  const furn = (id, floorId, kind, x, y, w, d) => ({ id, floorId, kind, x, y, w, d, rot: 0 });
  const old = "obstojece";
  const brick = "opeka";
  const part = "pregrada";
  const walls = [
    wall("p-hn", "p", 0, 0, 820, 0, 30, old, "S"),
    wall("p-hw", "p", 0, 0, 0, 1125, 30, old, "Z"),
    wall("p-hch", "p", 0, 1125, 145, 1270, 30, old),
    wall("p-hs", "p", 145, 1270, 820, 1270, 30, old, "J"),
    wall("p-he", "p", 820, 0, 820, 800, 35, old),
    wall("p-hee", "p", 820, 800, 820, 1270, 30, old, "V"),
    wall("p-i280", "p", 280, 0, 280, 280, 15, old),
    wall("p-i170", "p", 480, 100, 480, 270, 15, old),
    wall("p-i415", "p", 130, 0, 130, 415, 15, old),
    wall("p-stub", "p", 0, 430, 55, 430, 15, old),
    wall("p-y430", "p", 55, 430, 630, 430, 15, old),
    wall("p-y645", "p", 0, 645, 620, 645, 15, old),
    wall("p-x178", "p", 178, 430, 178, 645, 15, old),
    wall("p-x355", "p", 355, 430, 355, 645, 15, old),
    wall("p-x620", "p", 620, 430, 620, 780, 15, old),
    wall("p-cor", "p", 0, 750, 683, 750, 15, old),
    wall("p-low", "p", 410, 765, 410, 1270, 15, old),
    wall("p-dim", "p", 790, 700, 790, 730, 30, old),
    wall("p-en", "p", 820, 0, 1820, 0, 30, brick, "S"),
    wall("p-ee", "p", 1820, 0, 1820, 800, 30, brick, "V"),
    wall("p-es1", "p", 820, 800, 900, 800, 30, brick, "J"),
    wall("p-es2", "p", 1740, 800, 1820, 800, 30, brick, "J"),
    wall("p-egar", "p", 900, 800, 1740, 800, 20, brick, "J"),
    wall("p-srw", "p", 1445, 0, 1445, 305, 15, part),
    wall("p-srs", "p", 1445, 305, 1820, 305, 15, part),
    wall("n-hn", "n", 0, 0, 820, 0, 30, old, "S"),
    wall("n-hw", "n", 0, 0, 0, 1270, 30, old, "Z"),
    wall("n-hs", "n", 0, 1270, 820, 1270, 30, old, "J"),
    wall("n-he", "n", 820, 0, 820, 800, 35, old),
    wall("n-hee", "n", 820, 800, 820, 1270, 30, old, "V"),
    wall("n-xbed", "n", 355, 0, 355, 430, 12, old),
    wall("n-ygard", "n", 355, 213, 530, 213, 12, old),
    wall("n-xgard", "n", 530, 0, 530, 415, 12, old),
    wall("n-ybed", "n", 0, 430, 535, 430, 12, old),
    wall("n-xbath", "n", 535, 0, 535, 388, 12, old),
    wall("n-ybath", "n", 535, 388, 810, 388, 12, old),
    wall("n-kop70", "n", 620, 150, 690, 150, 10, old),
    wall("n-hod", "n", 0, 660, 350, 660, 12, old),
    wall("n-kids", "n", 0, 845, 820, 845, 12, old),
    wall("n-k1", "n", 384, 845, 384, 1255, 12, old),
    wall("n-k2", "n", 454, 845, 454, 1255, 12, old),
    wall("n-en", "n", 820, 0, 1820, 0, 30, brick, "S"),
    wall("n-ee", "n", 1820, 0, 1820, 800, 30, brick, "V"),
    wall("n-es", "n", 820, 800, 1820, 800, 30, brick, "J"),
    wall("n-v170", "n", 1060, 0, 1060, 170, 12, part),
    wall("n-h350", "n", 1470, 160, 1820, 160, 15, part)
  ];
  const openings = [
    hole("p-w1", "p-hn", "okno", 120, 120, 90, 70),
    hole("p-w2", "p-hn", "okno", 120, 120, 90, 340),
    hole("p-w3", "p-hn", "okno", 120, 120, 90, 600),
    hole("p-w4", "p-hs", "okno", 120, 120, 90, 80),
    hole("p-w5", "p-hs", "okno", 120, 120, 90, 380),
    hole("p-dh", "p-he", "vrata", 90, 210, 0, 40),
    hole("p-d415", "p-i415", "vrata", 80, 210, 0, 325),
    hole("p-dx178", "p-x178", "vrata", 80, 210, 0, 40),
    hole("p-dx355", "p-x355", "vrata", 80, 210, 0, 40),
    hole("p-dcor", "p-cor", "vrata", 90, 210, 0, 480),
    hole("p-dlow", "p-low", "vrata", 80, 210, 0, 200),
    hole("p-vhod", "p-ee", "vrata", 100, 210, 0, 255),
    hole("p-dsr", "p-srw", "vrata", 90, 210, 0, 15),
    hole("p-gar", "p-egar", "vrata", 840, 230, 0, 0, { dash: true }),
    hole("n-bedw", "n-hn", "okno", 140, 120, 90, 80),
    hole("n-bw", "n-hs", "vrata", 90, 210, 0, 300),
    hole("n-dbed", "n-ybed", "vrata", 80, 210, 0, 140),
    hole("n-dkop", "n-xbath", "vrata", 80, 210, 0, 220),
    hole("n-dk1", "n-kids", "vrata", 80, 210, 0, 140),
    hole("n-dk2", "n-kids", "vrata", 80, 210, 0, 560),
    hole("n-en1", "n-en", "okno", 140, 140, 90, 160),
    hole("n-en2", "n-en", "okno", 140, 140, 90, 620),
    hole("n-ee1", "n-ee", "okno", 140, 140, 90, 180),
    hole("n-ee2", "n-ee", "okno", 140, 140, 90, 480),
    hole("n-es1", "n-es", "okno", 140, 140, 90, 40),
    hole("n-es2", "n-es", "okno", 120, 140, 90, 240),
    hole("n-slide", "n-es", "okno", 240, 220, 0, 620)
  ];
  const chairs = [];
  const table = { x: 980, y: 530 };
  [[-70, -20], [160, -20], [-20, -55], [110, -55], [-20, 90], [110, 90], [-70, 20], [160, 20]].forEach((c, i) => {
    chairs.push(furn("f-st" + i, "n", "stol", table.x + c[0], table.y + c[1], 45, 45));
  });
  return {
    id: "main",
    sketch: PLAN_SKETCH,
    title: "Približen načrt",
    snap: 10,
    activeFloor: "p",
    mode: "2d",
    face: "J",
    walk: false,
    sun: false,
    ghost: false,
    theme: "light",
    north: 0,
    tool: "select",
    group: "risba",
    panel: "",
    furn: "kavc",
    doorLib: "90",
    winLib: "120",
    sectionAxis: "y",
    sectionAt: 80,
    slab: 20,
    roofT: 18,
    attika: 40,
    block: 30,
    perM2: 16,
    floors: [
      { id: "p", name: "Pritličje", elev: 0, height: 280 },
      { id: "n", name: "Mansarda", elev: 288, height: 250 }
    ],
    walls, openings,
    rooms: [
      room("r-gar", "p", "Garaža", "garaza", "beton", 850, 40, 570, 720, "novo"),
      room("r-vhod", "p", "Vhod", "hodnik", "keramika", 1460, 20, 340, 270, "novo"),
      room("r-p1", "p", "Prostor", "soba", "parket", 150, 40, 640, 360, "obstojece"),
      room("r-p2", "p", "Prostor", "soba", "parket", 20, 450, 150, 180, "obstojece"),
      room("r-p3", "p", "Prostor", "soba", "parket", 190, 450, 155, 180, "obstojece"),
      room("r-p4", "p", "Prostor", "soba", "parket", 370, 450, 230, 180, "obstojece"),
      room("r-ph", "p", "Hodnik", "hodnik", "keramika", 20, 760, 760, 80, "obstojece"),
      room("r-pl", "p", "Prostor", "soba", "parket", 160, 860, 230, 380, "obstojece"),
      room("r-pr", "p", "Prostor", "soba", "parket", 430, 860, 360, 380, "obstojece"),
      room("r-kuh", "n", "Kuhinja", "kuhinja", "keramika", 850, 40, 420, 380, "novo"),
      room("r-jed", "n", "Jedilnica", "jedilnica", "parket", 850, 440, 420, 262, "novo"),
      room("r-dne", "n", "Dnevna soba", "dnevna", "parket", 1285, 40, 510, 745, "novo"),
      room("r-bal", "n", "Balkon", "terasa", "keramika", 1220, 830, 600, 200, "novo"),
      room("r-spa", "n", "Spalnica", "spalnica", "parket", 15, 16, 340, 412, "obstojece"),
      room("r-grd", "n", "Garderoba", "garderoba", "parket", 362, 18, 165, 195, "obstojece"),
      room("r-sh3", "n", "Shramba", "shramba", "parket", 362, 220, 165, 182, "obstojece"),
      room("r-kop", "n", "Kopalnica", "kopalnica", "keramika", 542, 18, 268, 370, "obstojece"),
      room("r-sh5", "n", "Shramba", "shramba", "parket", 18, 448, 320, 156, "obstojece"),
      room("r-pra", "n", "Pralnica", "pralnica", "keramika", 350, 448, 250, 200, "obstojece"),
      room("r-hod", "n", "Hodnik", "hodnik", "parket", 18, 668, 784, 165, "obstojece"),
      room("r-o1", "n", "Otroška soba 1", "otroska", "parket", 16, 852, 366, 410, "obstojece"),
      room("r-ost", "n", "Shramba", "shramba", "parket", 388, 855, 62, 400, "obstojece"),
      room("r-o2", "n", "Otroška soba 2", "otroska", "parket", 458, 852, 354, 410, "obstojece"),
      room("r-balh", "n", "Balkon", "terasa", "keramika", 105, 1290, 610, 100, "obstojece")
    ],
    furniture: [
      furn("f-c1", "p", "avto", 900, 160, 180, 440),
      furn("f-c2", "p", "avto", 1140, 160, 180, 440),
      furn("f-c3", "p", "avto", 1520, 360, 180, 400),
      furn("f-pol", "p", "polica", 1460, 255, 345, 40),
      furn("f-cab", "p", "omara", 1470, 25, 80, 50),
      furn("f-cnt", "n", "kuhinja", 870, 50, 380, 60),
      furn("f-sink", "n", "korito", 1040, 55, 70, 45),
      furn("f-isl", "n", "otok", 980, 200, 150, 80),
      furn("f-cook", "n", "plosca", 1020, 215, 60, 50),
      furn("f-tab", "n", "miza", 960, 520, 180, 90),
      ...chairs,
      furn("f-tv", "n", "televizija", 1520, 175, 180, 40),
      furn("f-sf1", "n", "kavc", 1480, 420, 240, 90),
      furn("f-sf2", "n", "kavc", 1480, 420, 90, 180),
      furn("f-arm", "n", "fotelj", 1660, 560, 80, 80),
      furn("f-rug", "n", "preproga", 1460, 430, 240, 180),
      furn("f-bt", "n", "miza", 1400, 900, 120, 70),
      furn("f-lz1", "n", "lezalnik", 1560, 880, 70, 160),
      furn("f-lz2", "n", "lezalnik", 1680, 880, 70, 160),
      furn("f-pl1", "n", "korito_r", 1240, 860, 40, 40),
      furn("f-pl2", "n", "korito_r", 1740, 960, 40, 40),
      furn("f-bed", "n", "postelja", 50, 50, 200, 180),
      furn("f-shw", "n", "tus", 552, 36, 90, 150),
      furn("f-tub", "n", "kad", 660, 36, 140, 70),
      furn("f-bas", "n", "umivalnik", 555, 250, 150, 48),
      furn("f-wc", "n", "wc", 745, 250, 42, 68),
      furn("f-wm", "n", "pralni", 365, 470, 60, 60),
      furn("f-dr", "n", "susilni", 435, 470, 60, 60),
      furn("f-b1", "n", "enojna", 40, 900, 90, 190),
      furn("f-d1", "n", "pisarna", 150, 1120, 120, 55),
      furn("f-r1", "n", "preproga", 150, 980, 150, 90),
      furn("f-b2", "n", "enojna", 500, 900, 90, 190),
      furn("f-d2", "n", "pisarna", 620, 1120, 120, 55),
      furn("f-r2", "n", "preproga", 580, 980, 150, 90),
      furn("f-hp1", "n", "korito_r", 140, 1320, 40, 40),
      furn("f-hp2", "n", "korito_r", 560, 1320, 40, 40)
    ],
    stairs: [{ id: "st1", floors: ["p", "n"], x: 1485, y: 30, w: 100, d: 100, run: 19, along: "x" }],
    mep: [
      { id: "m1", floorId: "p", kind: "luc", x: 1100, y: 400 },
      { id: "m2", floorId: "p", kind: "vticnica", x: 980, y: 620 },
      { id: "m3", floorId: "p", kind: "stikalo", x: 1700, y: 250 },
      { id: "m4", floorId: "n", kind: "luc", x: 1000, y: 200 },
      { id: "m5", floorId: "n", kind: "luc", x: 1550, y: 480 },
      { id: "m6", floorId: "n", kind: "vticnica", x: 900, y: 360 },
      { id: "m7", floorId: "n", kind: "odtok", x: 600, y: 80 },
      { id: "m8", floorId: "n", kind: "odtok", x: 1100, y: 90 },
      { id: "m9", floorId: "n", kind: "stikalo", x: 1320, y: 220 }
    ],
    pins: [
      { id: "pin1", floorId: "p", x: 1760, y: 250, text: "Vhod" },
      { id: "pin2", floorId: "p", x: 760, y: 680, text: "Dimnik" },
      { id: "pin3", floorId: "n", x: 1580, y: 70, text: "Prihod" }
    ],
    texts: [],
    dims: [],
    existing: { x: 0, y: 0, w: 820, d: 1270 },
    outline: {
      p: [[0, 0], [820, 0], [820, 1270], [145, 1270], [0, 1125]],
      n: [[0, 0], [820, 0], [820, 1270], [0, 1270]]
    },
    parcel: { x: -350, y: -350, w: 2550, d: 2100 },
    layers: { stene: true, odprtine: true, prostori: true, pohistvo: true, instalacije: true, mere: true, parcela: true, obstojece: true, stopnice: true, odmiki: false },
    prices: { beton: 140, blok: 1.6, malta: 8, streha: 90, izolacija: 25 },
    versions: [],
    compareId: ""
  };
}

function floorOf(plan, id) { return plan.floors.find(f => f.id === id) || plan.floors[0]; }
function nextFloor(plan, id) {
  const i = plan.floors.findIndex(f => f.id === id);
  return plan.floors[i + 1] || null;
}
function wallLen(w) { return hypot(w.x2 - w.x1, w.y2 - w.y1); }
function wallPoly(w) {
  const len = wallLen(w) || 1;
  const nx = -(w.y2 - w.y1) / len * w.t / 2;
  const ny = (w.x2 - w.x1) / len * w.t / 2;
  return [[w.x1 + nx, w.y1 + ny], [w.x2 + nx, w.y2 + ny], [w.x2 - nx, w.y2 - ny], [w.x1 - nx, w.y1 - ny]];
}
function outerBox(plan, floorId) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const w of plan.walls.filter(w => !floorId || w.floorId === floorId)) {
    for (const p of wallPoly(w)) {
      minX = Math.min(minX, p[0]); minY = Math.min(minY, p[1]);
      maxX = Math.max(maxX, p[0]); maxY = Math.max(maxY, p[1]);
    }
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 1000, maxY: 800 };
  return { minX, minY, maxX, maxY };
}
function builtBox(plan) {
  const b = outerBox(plan);
  const e = plan.existing;
  if (e) {
    b.minX = Math.min(b.minX, e.x); b.minY = Math.min(b.minY, e.y);
    b.maxX = Math.max(b.maxX, e.x + e.w); b.maxY = Math.max(b.maxY, e.y + e.d);
  }
  return b;
}
function setbacks(plan) {
  const b = builtBox(plan);
  const p = plan.parcel;
  return {
    sever: b.minY - p.y,
    jug: p.y + p.d - b.maxY,
    vzhod: p.x + p.w - b.maxX,
    zahod: b.minX - p.x
  };
}
function extensionBox(plan) {
  const walls = plan.walls.filter(w => w.kind === "opeka");
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const w of walls) {
    minX = Math.min(minX, w.x1, w.x2); minY = Math.min(minY, w.y1, w.y2);
    maxX = Math.max(maxX, w.x1, w.x2); maxY = Math.max(maxY, w.y1, w.y2);
  }
  if (!Number.isFinite(minX)) return outerBox(plan);
  return { minX, minY, maxX, maxY };
}
function extensionGross(plan) {
  const b = extensionBox(plan);
  return Math.abs((b.maxX - b.minX) * (b.maxY - b.minY));
}
function stairBox(plan, s) {
  const len = stairMath(activeStairRise(plan), s.run || 27).length;
  if (s.along === "x") return { x: s.x, y: s.y, w: len, d: s.w };
  return { x: s.x, y: s.y, w: s.w, d: len };
}
function roomArea(r) { return Math.abs(r.w * r.d); }
function floorNet(plan, floorId) {
  return plan.rooms.filter(r => r.floorId === floorId).reduce((s, r) => s + roomArea(r), 0);
}
function stairMath(total, run) {
  let steps = Math.max(3, Math.round(total / 17.5));
  const rise = total / steps;
  const goings = steps - 1;
  const length = goings * run;
  const rule = 2 * rise + run;
  const ok = rise >= 15 && rise <= 19 && rule >= 60 && rule <= 65;
  return { steps, rise, goings, length, rule, ok };
}
function activeStairRise(plan) {
  const up = nextFloor(plan, "p");
  const low = floorOf(plan, "p");
  return Math.max(200, (up ? up.elev : low.height) - low.elev);
}

export function estimatePlan(plan) {
  const gross = extensionGross(plan);
  const floorsN = plan.floors.length;
  const slabM3 = gross / 10000 * (plan.slab / 100);
  let wallM2 = 0;
  const perFloor = {};
  for (const f of plan.floors) {
    let a = 0;
    for (const w of plan.walls.filter(w => w.floorId === f.id && w.kind !== "obstojece")) {
      const face = wallLen(w) * f.height;
      const holes = plan.openings.filter(o => o.wallId === w.id).reduce((s, o) => s + o.width * o.height, 0);
      a += Math.max(0, face - holes);
    }
    perFloor[f.id] = a / 10000;
    wallM2 += a / 10000;
  }
  const blocks = wallM2 * (plan.perM2 || 16);
  const roof = gross / 10000;
  const p = plan.prices;
  const betonC = slabM3 * p.beton;
  const blokC = blocks * p.blok;
  const maltaC = wallM2 * p.malta;
  const strehaC = roof * p.streha;
  const izoC = roof * p.izolacija;
  const wallsCost = blokC + maltaC;
  const shareP = wallM2 ? (perFloor.p || 0) / wallM2 : 0.5;
  return {
    gross: gross / 10000, floorsN, slabM3, wallM2, blocks, roof,
    betonC, blokC, maltaC, strehaC, izoC,
    total: betonC + blokC + maltaC + strehaC + izoC,
    temelj: betonC,
    steneP: wallsCost * shareP,
    steneN: wallsCost * (1 - shareP),
    streha: strehaC + izoC
  };
}

function cloneGeom(plan) {
  const copy = JSON.parse(JSON.stringify(plan));
  delete copy.versions;
  delete copy.compareId;
  delete copy.updated_at;
  delete copy.dirty;
  delete copy.id;
  return copy;
}

export function mountPlan(host, api) {
  const plan = api.plan;
  const undo = [];
  const redo = [];
  let view = { k: 0.12, ox: 40, oy: 40 };
  let pointers = new Map();
  let pinch = null;
  let drag = null;
  let draft = null;
  let selected = null;
  let threeApi = null;
  let raf = 0;
  let saveT = 0;
  const wide = () => matchMedia("(min-width: 960px)").matches;

  host.innerHTML = `<div class="plan-app">
    <div class="plan-bar">
      <div class="plan-floors" id="planFloors"></div>
      <button type="button" class="chip" data-pact="ghost">Senca</button>
      <div class="plan-groups" id="planGroups"></div>
      <div class="plan-tools" id="planTools"></div>
      <button type="button" class="iconbtn" data-pact="undo" aria-label="Razveljavi">↶</button>
      <button type="button" class="iconbtn" data-pact="redo" aria-label="Uveljavi">↷</button>
    </div>
    <div class="plan-body">
      <div class="plan-stage">
        <canvas id="plan2d"></canvas>
        <div id="plan3d" hidden></div>
        <p class="plan-sum" id="planSum"></p>
        <div class="plan-float" id="planFloat"></div>
      </div>
      <aside class="plan-side" id="planSide"></aside>
    </div>
    <div class="plan-tour" id="planTour" hidden></div>
  </div>`;

  const canvas = host.querySelector("#plan2d");
  const ctx = canvas.getContext("2d");
  const stage = host.querySelector(".plan-stage");
  const side = host.querySelector("#planSide");
  const threeHost = host.querySelector("#plan3d");

  function persist() {
    clearTimeout(saveT);
    saveT = setTimeout(() => api.persist(plan), 280);
  }
  function pushUndo() {
    undo.push(JSON.stringify(cloneGeom(plan)));
    if (undo.length > 40) undo.shift();
    redo.length = 0;
  }
  function applyGeom(raw) {
    const next = JSON.parse(raw);
    for (const key of Object.keys(cloneGeom(plan))) delete plan[key];
    Object.assign(plan, next);
  }
  function snap(v) { return Math.round(v / (plan.snap || 10)) * (plan.snap || 10); }
  function worldFrom(sx, sy) {
    return { x: snap((sx - view.ox) / view.k), y: snap((sy - view.oy) / view.k) };
  }
  function localPoint(ev) {
    const r = canvas.getBoundingClientRect();
    return { sx: ev.clientX - r.left, sy: ev.clientY - r.top };
  }
  function zoomAt(sx, sy, factor) {
    const x = (sx - view.ox) / view.k;
    const y = (sy - view.oy) / view.k;
    view.k = Math.min(1.6, Math.max(0.03, view.k * factor));
    view.ox = sx - x * view.k;
    view.oy = sy - y * view.k;
  }
  function contentBounds() {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const grow = (x, y) => { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); };
    for (const w of plan.walls) { grow(w.x1, w.y1); grow(w.x2, w.y2); }
    for (const r of plan.rooms) { grow(r.x, r.y); grow(r.x + r.w, r.y + r.d); }
    if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 1000, maxY: 800 };
    return { minX, minY, maxX, maxY };
  }
  function fit() {
    const b = contentBounds();
    const pad = 120;
    const boxW = (b.maxX - b.minX) + pad * 2;
    const boxH = (b.maxY - b.minY) + pad * 2;
    const w = canvas.clientWidth || 360;
    const h = canvas.clientHeight || 360;
    view.k = Math.min((w - 8) / boxW, (h - 8) / boxH);
    view.ox = (w - boxW * view.k) / 2 - (b.minX - pad) * view.k;
    view.oy = (h - boxH * view.k) / 2 - (b.minY - pad) * view.k;
  }
  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = stage.clientWidth || 320;
    const h = stage.clientHeight || 320;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    if (plan.mode === "3d" && threeApi) threeApi.resize();
    draw();
  }
  function onFloor(item) { return !item.floorId || item.floorId === plan.activeFloor || (item.floors || []).includes(plan.activeFloor); }
  function layerOn(name) { return plan.layers[name] !== false; }

  function hit(x, y) {
    const fl = plan.activeFloor;
    const near = (px, py, r) => dist(x, y, px, py) <= r;
    if (layerOn("opombe")) for (const p of [...plan.pins, ...plan.texts].filter(i => i.floorId === fl)) if (near(p.x, p.y, 28)) return { type: plan.pins.includes(p) ? "pin" : "text", id: p.id };
    if (layerOn("instalacije")) for (const m of plan.mep.filter(i => i.floorId === fl)) if (near(m.x, m.y, 22)) return { type: "mep", id: m.id };
    if (layerOn("pohistvo")) for (const f of plan.furniture.filter(i => i.floorId === fl)) if (x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.d) return { type: "furn", id: f.id };
    if (layerOn("stopnice")) for (const s of plan.stairs.filter(onFloor)) {
      const b = stairBox(plan, s);
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.d) return { type: "stair", id: s.id };
    }
    if (layerOn("prostori")) for (const r of plan.rooms.filter(i => i.floorId === fl)) if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.d) return { type: "room", id: r.id };
    if (layerOn("odprtine") || layerOn("stene")) {
      for (const w of plan.walls.filter(i => i.floorId === fl)) {
        const o = openingAt(w, x, y);
        if (o) return { type: "opening", id: o.id };
        if (wallDist(w, x, y) <= w.t / 2 + 8) {
          const end = Math.min(dist(x, y, w.x1, w.y1), dist(x, y, w.x2, w.y2));
          return { type: "wall", id: w.id, end: end < 18 };
        }
      }
    }
    return null;
  }
  function wallDist(w, x, y) {
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1;
    const l2 = dx * dx + dy * dy || 1;
    let t = ((x - w.x1) * dx + (y - w.y1) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return dist(x, y, w.x1 + t * dx, w.y1 + t * dy);
  }
  function along(w, x, y) {
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1;
    const len = wallLen(w) || 1;
    return ((x - w.x1) * dx + (y - w.y1) * dy) / len;
  }
  function openingAt(w, x, y) {
    if (wallDist(w, x, y) > w.t / 2 + 10) return null;
    const a = along(w, x, y);
    return plan.openings.find(o => o.wallId === w.id && a >= o.offset - 4 && a <= o.offset + o.width + 4) || null;
  }
  function find(type, id) {
    const map = { wall: plan.walls, opening: plan.openings, room: plan.rooms, furn: plan.furniture, stair: plan.stairs, mep: plan.mep, pin: plan.pins, text: plan.texts, dim: plan.dims };
    return (map[type] || []).find(i => i.id === id) || null;
  }

  function draw() {
    if (raf) return;
    raf = requestAnimationFrame(() => { raf = 0; paintCanvas(); if (plan.mode === "3d" && threeApi) threeApi.syncSelection(); });
  }

  function paintCanvas() {
    const dpr = canvas.width / (canvas.clientWidth || 1);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dark = plan.theme === "dark";
    ctx.fillStyle = dark ? "#1c1c1e" : "#f4f4f6";
    ctx.fillRect(0, 0, w, h);
    if (plan.mode === "prerez") { drawSection(w, h); decorate(w); return; }
    if (plan.mode === "fasada") { drawFacade(w, h); decorate(w); return; }
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.k, view.k);
    drawGrid();
    if (layerOn("parcela")) drawParcel();
    if (layerOn("obstojece") && plan.existing) drawExisting();
    if (plan.ghost) drawGhost();
    if (plan.compareId) drawCompare();
    if (layerOn("prostori")) plan.rooms.filter(r => r.floorId === plan.activeFloor).forEach(drawRoom);
    if (layerOn("stene") || layerOn("obstojece")) plan.walls.filter(wl => wl.floorId === plan.activeFloor).forEach(drawWall);
    if (layerOn("stopnice")) plan.stairs.filter(onFloor).forEach(drawStair);
    if (layerOn("pohistvo")) plan.furniture.filter(f => f.floorId === plan.activeFloor).forEach(drawFurn);
    if (layerOn("instalacije")) plan.mep.filter(m => m.floorId === plan.activeFloor).forEach(drawMep);
    if (layerOn("opombe")) {
      plan.pins.filter(p => p.floorId === plan.activeFloor).forEach(p => drawPin(p));
      plan.texts.filter(t => t.floorId === plan.activeFloor).forEach(t => drawText(t));
    }
    if (layerOn("prostori")) drawLabels();
    if (layerOn("mere")) {
      plan.dims.filter(d => d.floorId === plan.activeFloor).forEach(d => dimLine(d.x1, d.y1, d.x2, d.y2, meters(dist(d.x1, d.y1, d.x2, d.y2))));
      drawChains();
      if (plan.layers.odmiki) drawSetbacks();
      drawDrains();
    }
    if (draft) {
      ctx.strokeStyle = "#007aff"; ctx.lineWidth = 2 / view.k; ctx.setLineDash([6 / view.k, 4 / view.k]);
      ctx.beginPath(); ctx.moveTo(draft.x1, draft.y1); ctx.lineTo(draft.x2, draft.y2); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
    decorate(w);
  }
  function decorate(w) {
    const dark = plan.theme === "dark";
    ctx.save();
    ctx.setTransform(canvas.width / (canvas.clientWidth || 1), 0, 0, canvas.width / (canvas.clientWidth || 1), 0, 0);
    ctx.translate(34, 42);
    ctx.strokeStyle = dark ? "#f5f5f7" : "#1d1d1f";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.stroke();
    ctx.save();
    ctx.rotate((plan.north || 0) * Math.PI / 180);
    ctx.fillStyle = "#c45c4a";
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(5, 1); ctx.lineTo(0, -1); ctx.lineTo(-5, 1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark ? "#8e8e93" : "#b7b1a8";
    ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(4, -1); ctx.lineTo(0, 1); ctx.lineTo(-4, -1); ctx.closePath(); ctx.fill();
    ctx.fillStyle = dark ? "#f5f5f7" : "#1d1d1f";
    ctx.font = "700 11px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("S", 0, -24);
    ctx.restore();
    ctx.restore();
    const px = 100 * view.k;
    ctx.save();
    ctx.setTransform(canvas.width / (canvas.clientWidth || 1), 0, 0, canvas.width / (canvas.clientWidth || 1), 0, 0);
    ctx.strokeStyle = dark ? "#f5f5f7" : "#1d1d1f";
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(16, canvas.clientHeight - 22); ctx.lineTo(16 + px, canvas.clientHeight - 22); ctx.stroke();
    ctx.font = "600 12px Inter, sans-serif";
    ctx.fillText("1 m", 16, canvas.clientHeight - 28);
    ctx.restore();
  }
  function drawGrid() {
    const dark = plan.theme === "dark";
    ctx.strokeStyle = dark ? "rgba(255,255,255,.04)" : "rgba(0,0,0,.05)";
    ctx.lineWidth = 1 / view.k;
    const p = plan.parcel;
    for (let x = Math.floor(p.x / 100) * 100; x <= p.x + p.w; x += 100) {
      ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x, p.y + p.d); ctx.stroke();
    }
    for (let y = Math.floor(p.y / 100) * 100; y <= p.y + p.d; y += 100) {
      ctx.beginPath(); ctx.moveTo(p.x, y); ctx.lineTo(p.x + p.w, y); ctx.stroke();
    }
  }
  function drawParcel() {
    const p = plan.parcel;
    ctx.save();
    ctx.strokeStyle = plan.theme === "dark" ? "#8e8e93" : "#8e8e93";
    ctx.setLineDash([10 / view.k, 8 / view.k]);
    ctx.lineWidth = 1.5 / view.k;
    ctx.strokeRect(p.x, p.y, p.w, p.d);
    ctx.setLineDash([]);
    ctx.restore();
  }
  function drawExisting() {
    const outline = plan.outline?.[plan.activeFloor];
    const e = plan.existing;
    if (!outline && !e) return;
    ctx.save();
    ctx.fillStyle = plan.theme === "dark" ? "#3a3a3c" : "#e4e0d8";
    const poly = outline || [[e.x, e.y], [e.x + e.w, e.y], [e.x + e.w, e.y + e.d], [e.x, e.y + e.d]];
    ctx.beginPath();
    poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    const xs = poly.map(p => p[0]);
    const ys = poly.map(p => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    ctx.strokeStyle = plan.theme === "dark" ? "rgba(255,255,255,.16)" : "rgba(80,70,60,.28)";
    ctx.lineWidth = 1 / view.k;
    for (let x = minX - (maxY - minY); x < maxX; x += 36) {
      ctx.beginPath(); ctx.moveTo(x, minY); ctx.lineTo(x + (maxY - minY), maxY); ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath();
    poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.closePath();
    ctx.strokeStyle = "#8d8a82";
    ctx.lineWidth = 1 / view.k;
    ctx.stroke();
    ctx.fillStyle = "#6e6e73";
    ctx.font = `600 ${15 / view.k}px Inter, sans-serif`;
    ctx.fillText("Obstoječa hiša", (e?.x || minX) + 24, (e?.y || minY) + 48);
    ctx.restore();
  }
  function drawGhost() {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.setLineDash([5 / view.k, 4 / view.k]);
    for (const w of plan.walls.filter(w => w.floorId !== plan.activeFloor)) strokePoly(wallPoly(w), "#8e8e93", 1);
    ctx.restore();
  }
  function drawCompare() {
    const v = (plan.versions || []).find(item => item.id === plan.compareId);
    if (!v) return;
    ctx.save();
    ctx.globalAlpha = 0.7;
    for (const w of (v.data.walls || []).filter(w => w.floorId === plan.activeFloor)) strokePoly(wallPoly(w), "#ff3b30", 2);
    ctx.restore();
  }
  function strokePoly(poly, color, width) {
    ctx.beginPath();
    poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.closePath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width / view.k;
    ctx.stroke();
  }
  function fillPoly(poly, color) {
    ctx.beginPath();
    poly.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }
  function drawWall(w) {
    if (w.kind === "obstojece" && !layerOn("obstojece")) return;
    if (w.kind !== "obstojece" && !layerOn("stene")) return;
    const poly = wallPoly(w);
    fillPoly(poly, w.kind === "obstojece" ? "#9a958c" : w.kind === "pregrada" ? "#d5d0c8" : "#c4654a");
    const on = selected && selected.type === "wall" && selected.id === w.id;
    strokePoly(poly, on ? "#007aff" : "rgba(0,0,0,.35)", on ? 3 : 1);
    if (layerOn("odprtine")) plan.openings.filter(o => o.wallId === w.id).forEach(o => drawOpening(w, o));
  }
  function drawOpening(w, o) {
    const len = wallLen(w) || 1;
    const ux = (w.x2 - w.x1) / len, uy = (w.y2 - w.y1) / len;
    const nx = -uy, ny = ux;
    const x = w.x1 + ux * (o.offset + o.width / 2);
    const y = w.y1 + uy * (o.offset + o.width / 2);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(uy, ux));
    ctx.fillStyle = plan.theme === "dark" ? "#1c1c1e" : "#f4f4f6";
    ctx.fillRect(-o.width / 2, -w.t / 2 - 1, o.width, w.t + 2);
    ctx.strokeStyle = selected && selected.id === o.id ? "#007aff" : "#1d1d1f";
    ctx.lineWidth = 1.4 / view.k;
    if (o.dash || o.width >= 400) {
      ctx.setLineDash([10 / view.k, 7 / view.k]);
      ctx.beginPath(); ctx.moveTo(-o.width / 2, 0); ctx.lineTo(o.width / 2, 0); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      return;
    }
    if (o.kind === "okno") {
      ctx.strokeRect(-o.width / 2, -w.t / 4, o.width, w.t / 2);
      ctx.beginPath(); ctx.moveTo(-o.width / 2, 0); ctx.lineTo(o.width / 2, 0); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-o.width / 2, 0); ctx.lineTo(o.width / 2, 0); ctx.stroke();
      ctx.beginPath(); ctx.arc(-o.width / 2, 0, o.width, -Math.PI / 2, 0); ctx.stroke();
    }
    ctx.restore();
    void nx; void ny;
  }
  function drawRoom(r) {
    const colors = { garaza: "#e7e7ea", dnevna: "#e7f0ff", kuhinja: "#fff4e0", jedilnica: "#fff8ea", kopalnica: "#e5f8f6", spalnica: "#f3e8ff", otroska: "#f7e8ff", hodnik: "#f2f2f7", terasa: "#e8f6e8", shramba: "#f6f0e6", garderoba: "#f3eee6", pralnica: "#e7f3fb", soba: "#f2f2f7" };
    ctx.fillStyle = colors[r.type] || "#f3f1ec";
    if (plan.theme === "dark") ctx.fillStyle = "rgba(255,255,255,.08)";
    ctx.fillRect(r.x, r.y, r.w, r.d);
    if (selected && selected.id === r.id) { ctx.strokeStyle = "#007aff"; ctx.lineWidth = 2 / view.k; ctx.strokeRect(r.x, r.y, r.w, r.d); }
  }
  function drawLabels() {
    const rooms = plan.rooms.filter(r => r.floorId === plan.activeFloor);
    const ranked = rooms.map(r => ({ r, area: Math.abs(r.w * r.d) })).sort((a, b) => b.area - a.area);
    const used = [];
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const { r } of ranked) {
      const rw = Math.abs(r.w), rd = Math.abs(r.d);
      const pxW = rw * view.k, pxH = rd * view.k;
      if (pxW < 34 || pxH < 18) continue;
      const name = r.name || typeName(r.type);
      let font = Math.max(9, Math.min(14, Math.floor(pxW / 6.2)));
      let lines = wrapLabel(name, rw * 0.9, font / view.k);
      while (lines.length * (font + 2) > pxH * 0.78 && font > 9) {
        font -= 1;
        lines = wrapLabel(name, rw * 0.9, font / view.k);
      }
      if (lines.length * (font + 2) > pxH * 0.86) lines = [lines[0]];
      const showArea = pxW >= 86 && pxH >= 54 && (lines.length + 1) * (font + 2) < pxH * 0.9;
      const area = areaM(roomArea(r));
      ctx.font = `600 ${font / view.k}px Inter, sans-serif`;
      const widest = Math.max(...lines.map(line => ctx.measureText(line).width), showArea ? ctx.measureText(area).width : 0);
      if (widest > rw * 0.94) continue;
      const blockH = lines.length * (font + 1) + (showArea ? font + 1 : 0);
      const halfW = (widest / 2 + 2) / view.k;
      const halfH = (blockH / 2) / view.k;
      const cx = r.x + r.w / 2;
      const cy = r.y + r.d / 2;
      let box = null;
      for (const shift of [0, -8, 8, -16, 16, -24, 24]) {
        const y = cy + shift / view.k;
        if (y - halfH < r.y + 2 || y + halfH > r.y + r.d - 2) continue;
        const next = { x: cx - halfW, y: y - halfH, w: halfW * 2, h: halfH * 2, cy: y };
        if (!used.some(u => u.x < next.x + next.w && next.x < u.x + u.w && u.y < next.y + next.h && next.y < u.y + u.h)) { box = next; break; }
      }
      if (!box) continue;
      used.push(box);
      ctx.fillStyle = plan.theme === "dark" ? "#f5f5f7" : "#1d1d1f";
      ctx.font = `600 ${font / view.k}px Inter, sans-serif`;
      lines.forEach((line, i) => {
        const y = box.cy - (blockH / 2) / view.k + ((i + 0.5) * (font + 1)) / view.k;
        ctx.fillText(line, cx, y);
      });
      if (showArea) {
        ctx.fillStyle = "#6e6e73";
        ctx.font = `500 ${Math.max(8, font - 1) / view.k}px Inter, sans-serif`;
        ctx.fillText(area, cx, box.cy - (blockH / 2) / view.k + (lines.length * (font + 1) + font * 0.45) / view.k);
      }
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
  }
  function wrapLabel(text, maxPx, font) {
    ctx.font = `600 ${font}px Inter, sans-serif`;
    const words = String(text).split(" ");
    const lines = [];
    let line = "";
    for (const word of words) {
      const next = line ? line + " " + word : word;
      if (ctx.measureText(next).width <= maxPx || !line) line = next;
      else { lines.push(line); line = word; }
    }
    if (line) lines.push(line);
    return lines.slice(0, 3);
  }
  function drawStair(s) {
    const calc = stairMath(activeStairRise(plan), s.run || 27);
    const box = stairBox(plan, s);
    const alongX = s.along === "x";
    ctx.fillStyle = plan.theme === "dark" ? "rgba(255,255,255,.05)" : "#fff";
    ctx.fillRect(box.x, box.y, box.w, box.d);
    ctx.strokeStyle = selected && selected.id === s.id ? "#007aff" : "#1d1d1f";
    ctx.lineWidth = 1.4 / view.k;
    ctx.strokeRect(box.x, box.y, box.w, box.d);
    ctx.beginPath();
    for (let i = 1; i < calc.steps; i++) {
      const at = i * (s.run || 27);
      if (alongX) { ctx.moveTo(s.x + at, s.y); ctx.lineTo(s.x + at, s.y + s.w); }
      else { ctx.moveTo(s.x, s.y + at); ctx.lineTo(s.x + s.w, s.y + at); }
    }
    if (alongX) {
      ctx.moveTo(s.x + 10, s.y + s.w * 0.7); ctx.lineTo(s.x + calc.length - 10, s.y + s.w * 0.7);
      ctx.stroke();
      ctx.strokeRect(s.x + calc.length - s.w, s.y + s.w, s.w, s.w);
    } else {
      ctx.moveTo(s.x + s.w * 0.7, s.y + 10); ctx.lineTo(s.x + s.w * 0.7, s.y + calc.length - 10);
      ctx.stroke();
    }
    s.d = alongX ? s.w : calc.length;
  }
  function drawFurn(f) {
    const w = f.w, d = f.d;
    const on = selected && selected.id === f.id;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.fillStyle = plan.theme === "dark" ? "#3a3a3c" : "#f7f4ee";
    ctx.strokeStyle = on ? "#007aff" : "#5c564e";
    ctx.lineWidth = 1.25 / view.k;
    const box = () => { ctx.fillRect(0, 0, w, d); ctx.strokeRect(0, 0, w, d); };
    const oval = (x, y, rw, rh) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rw), Math.max(1, rh), 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); };
    if (f.kind === "postelja" || f.kind === "enojna") {
      box();
      ctx.strokeRect(w * 0.08, d * 0.08, w * 0.84, d * 0.28);
      ctx.beginPath(); ctx.moveTo(w * 0.5, d * 0.4); ctx.lineTo(w * 0.5, d * 0.92); ctx.stroke();
    } else if (f.kind === "kavc" || f.kind === "fotelj") {
      box();
      ctx.strokeRect(w * 0.08, d * 0.1, w * 0.84, d * 0.32);
      const seats = f.kind === "fotelj" ? 1 : 2;
      for (let i = 0; i < seats; i++) ctx.strokeRect(w * (0.08 + i * 0.84 / seats), d * 0.5, w * 0.84 / seats - 4, d * 0.38);
    } else if (f.kind === "miza") {
      ctx.strokeRect(w * 0.12, d * 0.12, w * 0.76, d * 0.76);
    } else if (f.kind === "stol") {
      oval(w / 2, d / 2, w * 0.38, d * 0.38);
    } else if (f.kind === "kuhinja" || f.kind === "polica" || f.kind === "omara") {
      box();
      ctx.beginPath(); ctx.moveTo(0, d * 0.62); ctx.lineTo(w, d * 0.62); ctx.stroke();
    } else if (f.kind === "korito" || f.kind === "umivalnik") {
      box();
      const basins = f.kind === "umivalnik" && w > 90 ? 2 : 1;
      for (let i = 0; i < basins; i++) oval(w * ((i + 1) / (basins + 1)), d * 0.55, w * 0.22, d * 0.28);
    } else if (f.kind === "wc") {
      ctx.strokeRect(w * 0.22, 0, w * 0.56, d * 0.26);
      oval(w / 2, d * 0.64, w * 0.36, d * 0.3);
    } else if (f.kind === "tus") {
      box();
      ctx.beginPath(); ctx.moveTo(2, 2); ctx.lineTo(w - 2, d - 2); ctx.moveTo(w - 2, 2); ctx.lineTo(2, d - 2); ctx.stroke();
    } else if (f.kind === "kad") {
      box();
      ctx.strokeRect(w * 0.1, d * 0.14, w * 0.8, d * 0.72);
    } else if (f.kind === "avto") {
      box();
      ctx.strokeRect(w * 0.15, d * 0.18, w * 0.7, d * 0.22);
      ctx.strokeRect(w * 0.15, d * 0.6, w * 0.7, d * 0.18);
    } else if (f.kind === "preproga") {
      ctx.setLineDash([4 / view.k, 3 / view.k]);
      ctx.strokeRect(0, 0, w, d);
      ctx.setLineDash([]);
    } else if (f.kind === "lezalnik") {
      box();
      ctx.beginPath(); ctx.moveTo(w * 0.2, d * 0.15); ctx.lineTo(w * 0.8, d * 0.85); ctx.stroke();
    } else {
      box();
    }
    ctx.restore();
  }
  function drawMep(m) {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.strokeStyle = selected && selected.id === m.id ? "#007aff" : "#5e5ce6";
    ctx.fillStyle = ctx.strokeStyle;
    ctx.lineWidth = 1.4 / view.k;
    const r = 10;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.font = `700 ${10 / view.k}px Inter, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const mark = { vticnica: "V", stikalo: "S", luc: "L", odtok: "O" }[m.kind] || "•";
    ctx.fillText(mark, 0, 1);
    ctx.restore();
  }
  function drawPin(p) {
    ctx.fillStyle = "#ff3b30";
    ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = plan.theme === "dark" ? "#f5f5f7" : "#1d1d1f";
    ctx.font = `600 ${12 / view.k}px Inter, sans-serif`;
    ctx.fillText(p.text || "Opomba", p.x + 12, p.y + 4);
  }
  function drawText(t) {
    ctx.fillStyle = plan.theme === "dark" ? "#f5f5f7" : "#1d1d1f";
    ctx.font = `600 ${14 / view.k}px Inter, sans-serif`;
    ctx.fillText(t.text || "Besedilo", t.x, t.y);
  }
  function dimLine(x1, y1, x2, y2, label) {
    ctx.strokeStyle = "#007aff";
    ctx.fillStyle = "#007aff";
    ctx.lineWidth = 1 / view.k;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.font = `600 ${12 / view.k}px Inter, sans-serif`;
    ctx.fillText(label, (x1 + x2) / 2 + 4, (y1 + y2) / 2 - 4);
  }
  function drawChains() {
    const walls = plan.walls.filter(w => w.floorId === plan.activeFloor && w.side);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const w of walls) {
      minX = Math.min(minX, w.x1, w.x2); minY = Math.min(minY, w.y1, w.y2);
      maxX = Math.max(maxX, w.x1, w.x2); maxY = Math.max(maxY, w.y1, w.y2);
    }
    if (!Number.isFinite(minX)) return;
    const outer = contentBounds();
    const y = Math.max(maxY, outer.maxY) + 70;
    const x = Math.max(maxX, outer.maxX) + 70;
    ctx.strokeStyle = "#007aff";
    ctx.fillStyle = "#007aff";
    ctx.lineWidth = 1 / view.k;
    ctx.font = `600 ${12 / view.k}px Inter, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.beginPath(); ctx.moveTo(minX, y); ctx.lineTo(maxX, y); ctx.stroke();
    ctx.fillText(meters(maxX - minX), (minX + maxX) / 2, y - 6 / view.k);
    ctx.beginPath(); ctx.moveTo(x, minY); ctx.lineTo(x, maxY); ctx.stroke();
    ctx.save();
    ctx.translate(x + 14 / view.k, (minY + maxY) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(meters(maxY - minY), 0, 0);
    ctx.restore();
    ctx.textAlign = "left";
  }
  function drawSetbacks() {
    const s = setbacks(plan);
    const b = builtBox(plan);
    ctx.fillStyle = "#c93400";
    ctx.font = `600 ${12 / view.k}px Inter, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillText(meters(s.sever), (b.minX + b.maxX) / 2, b.minY - 150);
    ctx.fillText(meters(s.jug), (b.minX + b.maxX) / 2, b.maxY + 118);
    ctx.fillText(meters(s.zahod), b.minX - 90, (b.minY + b.maxY) / 2);
    ctx.fillText(meters(s.vzhod), b.maxX + 150, (b.minY + b.maxY) / 2);
    ctx.textAlign = "left";
  }
  function drawDrains() {
    const b = extensionBox(plan);
    ctx.fillStyle = "#5e5ce6";
    for (const t of [0.33, 0.66]) {
      const x = b.minX + (b.maxX - b.minX) * t;
      ctx.beginPath(); ctx.arc(x, b.maxY + 18, 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawSection(w, h) {
    const dark = plan.theme === "dark";
    const rise = activeStairRise(plan);
    const top = plan.floors[plan.floors.length - 1];
    const maxH = top.elev + top.height + plan.roofT + plan.attika;
    const axis = plan.sectionAxis === "x" ? "y" : "x";
    const b = outerBox(plan);
    const span = axis === "y" ? (b.maxY - b.minY) : (b.maxX - b.minX);
    const pad = 50;
    const k = Math.min((w - 80) / span, (h - 90) / (maxH + plan.slab + 40));
    const ox = 40 - (axis === "y" ? b.minY : b.minX) * k;
    const base = h - 40;
    const X = v => ox + v * k;
    const Y = hv => base - (hv + plan.slab) * k;
    ctx.fillStyle = dark ? "#f5f5f7" : "#1d1d1f";
    ctx.font = "700 16px Inter, sans-serif";
    ctx.fillText("Prerez " + (plan.sectionAxis === "x" ? "po X " + slNum(plan.sectionAt / 100) + " m" : "po Y " + slNum(plan.sectionAt / 100) + " m"), 16, 26);
    ctx.strokeStyle = "#8e8e93";
    ctx.beginPath(); ctx.moveTo(20, Y(0)); ctx.lineTo(w - 16, Y(0)); ctx.stroke();
    ctx.fillStyle = "#b7b7b7";
    const x0 = X(axis === "y" ? b.minY : b.minX);
    const x1 = X(axis === "y" ? b.maxY : b.maxX);
    ctx.fillRect(x0, Y(0), x1 - x0, plan.slab * k);
    for (const f of plan.floors) {
      ctx.fillStyle = "#d0d0d4";
      ctx.fillRect(x0, Y(f.elev + f.height), x1 - x0, 8);
      const crossings = plan.walls.filter(wl => wl.floorId === f.id && crosses(wl));
      for (const wl of crossings) {
        const at = crossPoint(wl);
        const coord = axis === "y" ? at.y : at.x;
        ctx.fillStyle = wl.kind === "obstojece" ? "#9a958c" : "#c4654a";
        ctx.fillRect(X(coord) - wl.t / 2 * k, Y(f.elev + f.height), wl.t * k, f.height * k);
      }
    }
    const roofY = top.elev + top.height;
    ctx.fillStyle = "#4a4e53";
    ctx.fillRect(x0, Y(roofY + plan.roofT), x1 - x0, plan.roofT * k);
    ctx.fillStyle = "#e7e1d6";
    ctx.fillRect(x0, Y(roofY + plan.roofT + plan.attika), 12 * k, plan.attika * k);
    ctx.fillRect(x1 - 12 * k, Y(roofY + plan.roofT + plan.attika), 12 * k, plan.attika * k);
    const stair = plan.stairs[0];
    const stairAlong = stair?.along === "x" ? "x" : "y";
    const sectionAlong = plan.sectionAxis === "x" ? "y" : "x";
    if (stair && stairAlong === sectionAlong && cutHitsStair(stair)) {
      const calc = stairMath(rise, stair.run || 27);
      ctx.strokeStyle = "#1d1d1f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      let pos = stairAlong === "x" ? stair.x : stair.y;
      ctx.moveTo(X(pos), Y(plan.floors[0].elev));
      for (let i = 0; i < calc.goings; i++) {
        pos += stair.run || 27;
        ctx.lineTo(X(pos), Y(plan.floors[0].elev + i * calc.rise));
        ctx.lineTo(X(pos), Y(plan.floors[0].elev + (i + 1) * calc.rise));
      }
      ctx.stroke();
    }
    ctx.fillStyle = "#6e6e73";
    ctx.font = "600 12px Inter, sans-serif";
    ctx.fillText("Atika " + plan.attika + " cm · naklon strehe 2 % · odtok na atiki", 16, h - 14);
    ctx.fillText(calcLabel(), 16, 48);
    function crosses(wl) {
      if (plan.sectionAxis === "x") return (wl.x1 - plan.sectionAt) * (wl.x2 - plan.sectionAt) <= 0 && Math.abs(wl.x2 - wl.x1) > 1;
      return (wl.y1 - plan.sectionAt) * (wl.y2 - plan.sectionAt) <= 0 && Math.abs(wl.y2 - wl.y1) > 1;
    }
    function crossPoint(wl) {
      const t = plan.sectionAxis === "x"
        ? (plan.sectionAt - wl.x1) / ((wl.x2 - wl.x1) || 1)
        : (plan.sectionAt - wl.y1) / ((wl.y2 - wl.y1) || 1);
      return { x: wl.x1 + (wl.x2 - wl.x1) * t, y: wl.y1 + (wl.y2 - wl.y1) * t };
    }
    function cutHitsStair(s) {
      const box = stairBox(plan, s);
      if (plan.sectionAxis === "x") return plan.sectionAt >= box.x && plan.sectionAt <= box.x + box.w;
      return plan.sectionAt >= box.y && plan.sectionAt <= box.y + box.d;
    }
  }
  function calcLabel() {
    const s = plan.stairs[0];
    if (!s) return "";
    const c = stairMath(activeStairRise(plan), s.run || 27);
    return `Stopnice: ${c.steps} × ${slNum(c.rise, 1)} cm, nastop ${s.run} cm, 2v+n = ${slNum(c.rule, 1)} cm`;
  }
  function drawFacade(w, h) {
    const face = plan.face || "J";
    const b = outerBox(plan);
    const width = face === "J" || face === "S" ? b.maxX - b.minX : b.maxY - b.minY;
    const top = plan.floors[plan.floors.length - 1];
    const maxH = top.elev + top.height + plan.roofT + plan.attika;
    const k = Math.min((w - 70) / width, (h - 80) / (maxH + plan.slab + 30));
    const ox = (w - width * k) / 2;
    const base = h - 36;
    const X = v => ox + v * k;
    const Y = hv => base - (hv + plan.slab) * k;
    ctx.fillStyle = plan.theme === "dark" ? "#f5f5f7" : "#1d1d1f";
    ctx.font = "700 16px Inter, sans-serif";
    const title = { J: "Južna fasada", S: "Severna fasada", V: "Vzhodna fasada", Z: "Zahodna fasada" }[face];
    ctx.fillText(title, 16, 26);
    const x0 = 0;
    ctx.fillStyle = "#c8c8cc";
    ctx.fillRect(X(x0), Y(0), width * k, plan.slab * k);
    ctx.fillStyle = "#efece6";
    ctx.fillRect(X(0), Y(maxH - plan.attika), width * k, (maxH - plan.attika) * k);
    ctx.fillStyle = "#4a4e53";
    ctx.fillRect(X(0), Y(top.elev + top.height + plan.roofT), width * k, plan.roofT * k);
    ctx.strokeStyle = "#1d1d1f";
    ctx.strokeRect(X(0), Y(maxH), width * k, maxH * k);
    const walls = wallsForFace(face);
    const origin = face === "J" || face === "S" ? b.minX : b.minY;
    for (const wl of walls) {
      const len = wallLen(wl) || 1;
      for (const o of plan.openings.filter(op => op.wallId === wl.id)) {
        const floor = floorOf(plan, wl.floorId);
        const mid = (o.offset + o.width / 2) / len;
        const world = face === "J" || face === "S" ? wl.x1 + (wl.x2 - wl.x1) * mid : wl.y1 + (wl.y2 - wl.y1) * mid;
        const px = world - origin - o.width / 2;
        ctx.fillStyle = o.kind === "okno" ? "rgba(120,190,230,.85)" : "#f7f3ec";
        ctx.fillRect(X(px), Y(floor.elev + o.sill + o.height), o.width * k, o.height * k);
        ctx.strokeRect(X(px), Y(floor.elev + o.sill + o.height), o.width * k, o.height * k);
      }
    }
    ctx.fillStyle = "#6e6e73";
    ctx.font = "600 12px Inter, sans-serif";
    ctx.fillText(meters(width) + " · atika " + plan.attika + " cm", 16, h - 14);
  }
  function wallsForFace(face) {
    const tagged = plan.walls.filter(w => w.side === face);
    if (tagged.length) return tagged;
    const groups = { J: [], S: [], V: [], Z: [] };
    for (const floorId of plan.floors.map(f => f.id)) {
      const list = plan.walls.filter(w => w.floorId === floorId);
      const b = outerBox({ walls: list });
      for (const w of list) {
        const mx = (w.x1 + w.x2) / 2, my = (w.y1 + w.y2) / 2;
        const horiz = Math.abs(w.y2 - w.y1) < Math.abs(w.x2 - w.x1);
        if (horiz && Math.abs(my - b.maxY) < w.t) groups.J.push(w);
        else if (horiz && Math.abs(my - b.minY) < w.t) groups.S.push(w);
        else if (!horiz && Math.abs(mx - b.maxX) < w.t) groups.V.push(w);
        else if (!horiz && Math.abs(mx - b.minX) < w.t) groups.Z.push(w);
      }
    }
    return groups[face] || [];
  }

  function renderChrome() {
    host.querySelector("#planFloors").innerHTML = plan.floors.map(f => `<button type="button" class="chip ${f.id === plan.activeFloor ? "on" : ""}" data-pact="floor" data-id="${f.id}">${f.name}</button>`).join("");
    host.querySelector('[data-pact="ghost"]').classList.toggle("on", plan.ghost);
    host.querySelector("#planGroups").innerHTML = Object.entries({ risba: "Risanje", oprema: "Oprema", pogled: "Pogled", vec: "Več" }).map(([id, label]) => `<button type="button" class="chip ${plan.group === id ? "on" : ""}" data-pact="group" data-id="${id}">${label}</button>`).join("");
    host.querySelector("#planTools").innerHTML = (TOOLS[plan.group] || []).map(([id, label]) => {
      const on = (plan.group === "risba" || plan.group === "oprema") ? plan.tool === id : (id === "v2d" && plan.mode === "2d") || (id === "v3d" && plan.mode === "3d") || (id === "vsec" && plan.mode === "prerez") || (id === "vfac" && plan.mode === "fasada") || (id === "walk" && plan.walk) || (id === "sun" && plan.sun) || (plan.panel === id);
      return `<button type="button" class="plan-tool ${on ? "on" : ""}" data-pact="tool" data-id="${id}" title="${label}" aria-label="${label}"><b>${glyph(id)}</b></button>`;
    }).join("");
    const net = floorNet(plan, plan.activeFloor);
    const gross = extensionGross(plan) / 10000;
    host.querySelector("#planSum").textContent = `Približen · neto ${slNum(net / 10000)} m² · prizidek ${slNum(gross)} m²`;
    const show = wide() || selected || plan.panel || plan.mode === "prerez" || plan.mode === "fasada";
    side.hidden = !show;
    side.innerHTML = panelHtml();
    bindPanel();
    const tour = host.querySelector("#planTour");
    if (!localStorage.getItem("gradnja.plan.tour")) {
      tour.hidden = false;
      tour.innerHTML = `<div class="plan-card"><b>Približen načrt je že narisan.</b><p>Levo je obstoječa hiša, desno prizidek 10 × 8 m. Mere so približne in jih lahko popraviš. Meja parcele je samo označena, ni izmera.</p><div class="row"><button type="button" class="btn primary" data-pact="tour">Razumem</button></div></div>`;
    } else tour.hidden = true;
    threeHost.hidden = plan.mode !== "3d";
    canvas.hidden = plan.mode === "3d";
  }
  function glyph(id) {
    const map = { select: "↖", wall: "╱", room: "▢", door: "⌂", window: "⊞", stair: "≣", dim: "↔", erase: "⌫", furn: "▢", socket: "V", switch: "S", light: "L", drain: "O", pin: "•", text: "T", v2d: "2D", v3d: "3D", vsec: "✂", vfac: "▣", walk: "☺", sun: "☀", layers: "≡", templates: "⧉", versions: "◷", estimate: "€", export: "↓", help: "?", theme: "◐" };
    return map[id] || "•";
  }
  function panelHtml() {
    if (plan.panel === "layers") return layerPanel();
    if (plan.panel === "estimate") return estimatePanel();
    if (plan.panel === "export") return exportPanel();
    if (plan.panel === "versions") return versionPanel();
    if (plan.panel === "templates") return templatePanel();
    if (plan.panel === "help") return helpPanel();
    if (plan.mode === "fasada") return `<div class="plan-card"><b>Fasada</b><div class="chips">${FACES.map(([id, name]) => `<button type="button" class="chip ${plan.face === id ? "on" : ""}" data-pact="face" data-id="${id}">${name}</button>`).join("")}</div></div>` + heightsPanel();
    if (plan.mode === "prerez") return `<div class="plan-card"><b>Prerez</b><p class="muted small">Rez gre skozi stopnice, da se vidijo višine in atika.</p><label class="field">Položaj reza (cm)<input data-field="section" type="number" step="10" value="${plan.sectionAt}"></label><p class="muted small">${calcLabelSafe()}</p></div>` + heightsPanel();
    if (selected) return selectionPanel();
    return heightsPanel();
  }
  function calcLabelSafe() {
    const s = plan.stairs[0];
    if (!s) return "";
    const c = stairMath(activeStairRise(plan), s.run || 27);
    return `${c.steps} stopnic × ${slNum(c.rise, 1)} cm, nastop ${s.run} cm. 2v+n = ${slNum(c.rule, 1)} cm. ${c.ok ? "Ustreza običajnemu pravilu." : "Izven običajnega pravila 60–65 cm."}`;
  }
  function heightsPanel() {
    const s = setbacks(plan);
    return `<div class="plan-card"><b>Višine</b>
      ${plan.floors.map(f => `<label class="field">${f.name}, višina sten (cm)<input data-field="fh" data-id="${f.id}" type="number" step="5" value="${f.height}"></label><label class="field">Kota etaže (cm)<input data-field="fe" data-id="${f.id}" type="number" step="5" value="${f.elev}"></label>`).join("")}
      <div class="grid2"><label class="field">Plošča (cm)<input data-field="slab" type="number" value="${plan.slab}"></label><label class="field">Atika (cm)<input data-field="attika" type="number" value="${plan.attika}"></label></div>
      <p class="muted small">Ravna streha ima atiko in dva odtoka na južni strani. Naklon je 2 %.</p>
    </div>
    <div class="plan-card"><b>Parcela in odmik</b>
      <div class="grid2"><label class="field">Širina (cm)<input data-field="pw" type="number" step="10" value="${plan.parcel.w}"></label><label class="field">Globina (cm)<input data-field="pd" type="number" step="10" value="${plan.parcel.d}"></label></div>
      <p>Sever ${meters(s.sever)} · jug ${meters(s.jug)}</p>
      <p>Vzhod ${meters(s.vzhod)} · zahod ${meters(s.zahod)}</p>
      <p class="muted small">Odmiki so približni. Mejo premakni, ko imaš izmero. Številka parcele ni vpisana.</p>
      <label class="field">Sever, zasuk (°)<input data-field="north" type="number" value="${plan.north}"></label>
    </div>`;
  }
  function selectionPanel() {
    const item = find(selected.type, selected.id);
    if (!item) return heightsPanel();
    if (selected.type === "wall") {
      return `<div class="plan-card"><b>Stena</b>
        <label class="field">Dolžina (cm)<input data-field="wlen" type="number" step="1" value="${Math.round(wallLen(item))}"></label>
        <p class="muted small">Debelina</p>
        <div class="chips">${[10, 15, 20, 25, 30, 40, 50].map(t => `<button type="button" class="chip ${item.t === t ? "on" : ""}" data-pact="thick" data-id="${t}">${t}</button>`).join("")}</div>
        <label class="field">Vrsta<select data-field="wkind"><option value="opeka" ${item.kind === "opeka" ? "selected" : ""}>Opeka</option><option value="pregrada" ${item.kind === "pregrada" ? "selected" : ""}>Pregrada</option><option value="obstojece" ${item.kind === "obstojece" ? "selected" : ""}>Obstoječa</option></select></label>
      </div>`;
    }
    if (selected.type === "opening") {
      return `<div class="plan-card"><b>${item.kind === "okno" ? "Okno" : "Vrata"}</b>
        <label class="field">Širina (cm)<input data-field="ow" type="number" value="${item.width}"></label>
        <label class="field">Višina (cm)<input data-field="oh" type="number" value="${item.height}"></label>
        <label class="field">Parapet (cm)<input data-field="osill" type="number" value="${item.sill}"></label>
        <label class="field">Od začetka stene (cm)<input data-field="ooff" type="number" value="${Math.round(item.offset)}"></label>
        <p class="muted small">Knjižnica</p>
        <div class="chips">${(item.kind === "okno" ? WINDOWS : DOORS).map(row => `<button type="button" class="chip" data-pact="libopen" data-id="${row[0]}">${row[1]}</button>`).join("")}</div>
      </div>`;
    }
    if (selected.type === "room") {
      return `<div class="plan-card"><b>Prostor</b>
        <p>${areaM(roomArea(item))} · obseg ${meters(2 * (Math.abs(item.w) + Math.abs(item.d)))}</p>
        <label class="field">Ime<input data-field="rname" value="${escapeAttr(item.name)}"></label>
        <label class="field">Vrsta<select data-field="rtype">${ROOM_TYPES.map(([id, name]) => `<option value="${id}" ${item.type === id ? "selected" : ""}>${name}</option>`).join("")}</select></label>
        <label class="field">Tla<select data-field="rfin">${FINISHES.map(([id, name]) => `<option value="${id}" ${item.finish === id ? "selected" : ""}>${name}</option>`).join("")}</select></label>
        <div class="grid2"><label class="field">Širina<input data-field="rw" type="number" value="${Math.round(item.w)}"></label><label class="field">Globina<input data-field="rd" type="number" value="${Math.round(item.d)}"></label></div>
      </div>`;
    }
    if (selected.type === "stair") {
      const c = stairMath(activeStairRise(plan), item.run || 27);
      return `<div class="plan-card"><b>Stopnice</b>
        <p>${c.steps} dvižnih stopnic po ${slNum(c.rise, 1)} cm. Nastopov je ${c.goings}. Dolžina ${meters(c.length)}.</p>
        <p class="${c.ok ? "okline" : "badline"}">2 × višina + nastop = ${slNum(c.rule, 1)} cm. ${c.ok ? "V običajnem območju." : "Premakni nastop, da pade med 60 in 65 cm."}</p>
        <label class="field">Širina (cm)<input data-field="sw" type="number" value="${item.w}"></label>
        <label class="field">Nastop (cm)<input data-field="srun" type="number" value="${item.run}"></label>
      </div>`;
    }
    if (selected.type === "furn") {
      return `<div class="plan-card"><b>Pohištvo</b>
        <label class="field">Kos<select data-field="fkind">${FURN.map(([id, name]) => `<option value="${id}" ${item.kind === id ? "selected" : ""}>${name}</option>`).join("")}</select></label>
        <div class="grid2"><label class="field">Širina<input data-field="fw" type="number" value="${item.w}"></label><label class="field">Globina<input data-field="fd" type="number" value="${item.d}"></label></div>
      </div>`;
    }
    if (selected.type === "pin" || selected.type === "text") {
      return `<div class="plan-card"><b>${selected.type === "pin" ? "Zaznamek" : "Besedilo"}</b><label class="field">Besedilo<input data-field="note" value="${escapeAttr(item.text || "")}"></label></div>`;
    }
    if (selected.type === "mep") {
      return `<div class="plan-card"><b>Inštalacija</b><label class="field">Vrsta<select data-field="mkind">${[["vticnica", "Vtičnica"], ["stikalo", "Stikalo"], ["luc", "Luč"], ["odtok", "Odtok"]].map(([id, name]) => `<option value="${id}" ${item.kind === id ? "selected" : ""}>${name}</option>`).join("")}</select></label></div>`;
    }
    return heightsPanel();
  }
  function layerPanel() {
    const names = [["stene", "Stene"], ["odprtine", "Odprtine"], ["prostori", "Prostori"], ["pohistvo", "Pohištvo"], ["instalacije", "Inštalacije"], ["stopnice", "Stopnice"], ["mere", "Mere"], ["odmiki", "Odmiki"], ["parcela", "Parcela"], ["obstojece", "Obstoječe"]];
    return `<div class="plan-card"><b>Plasti</b><div class="stack">${names.map(([id, name]) => `<label class="check"><input type="checkbox" data-pact="layer" data-id="${id}" ${plan.layers[id] !== false ? "checked" : ""}><span>${name}</span></label>`).join("")}</div></div>`;
  }
  function estimatePanel() {
    const e = estimatePlan(plan);
    const p = plan.prices;
    return `<div class="plan-card" id="estimateCard"><b>Predračun količin</b>
      <p>Beton plošče ${slNum(e.slabM3)} m³</p>
      <p>Opečni zidovi ${slNum(e.wallM2)} m², odprtine odšteje</p>
      <p>Bloki ${plan.block} cm: ${slNum(e.blocks, 0)} kosov (${plan.perM2}/m²)</p>
      <p>Ravna streha in izolacija ${slNum(e.roof)} m²</p>
      <div class="grid2">
        <label class="field">Beton €/m³<input data-field="pbeton" type="number" step="1" value="${p.beton}"></label>
        <label class="field">Blok €/kos<input data-field="pblok" type="number" step="0.1" value="${p.blok}"></label>
        <label class="field">Malta €/m²<input data-field="pmalta" type="number" step="1" value="${p.malta}"></label>
        <label class="field">Streha €/m²<input data-field="pstreha" type="number" step="1" value="${p.streha}"></label>
        <label class="field">Izolacija €/m²<input data-field="pizo" type="number" step="1" value="${p.izolacija}"></label>
        <label class="field">Kosov/m²<input data-field="per" type="number" value="${plan.perM2}"></label>
      </div>
      <p class="plan-total">Skupaj ${slNum(e.total)} €</p>
      <button type="button" class="btn primary block" data-pact="budget">Vpiši v proračun faz</button>
      <p class="muted small">Znesek gre na temelj, stene pritličja, stene nadstropja in ravno streho. Cene so brez dela, če jih tako bereš. Popravi jih.</p>
    </div>`;
  }
  function exportPanel() {
    return `<div class="plan-card"><b>Izvoz</b>
      <div class="grid2"><label class="field">List<select id="paper"><option>A3</option><option>A4</option></select></label>
      <label class="field">Merilo<select id="pscale"><option value="50">1 : 50</option><option value="100">1 : 100</option></select></label></div>
      <canvas id="sheetPreview" class="sheet-preview"></canvas>
      <div class="stack">
        <button type="button" class="btn primary block" data-pact="pdf">Prenesi PDF</button>
        <button type="button" class="btn block" data-pact="png">Prenesi PNG</button>
        <button type="button" class="btn block" data-pact="json">Prenesi JSON</button>
      </div>
    </div>`;
  }
  function versionPanel() {
    const list = plan.versions || [];
    return `<div class="plan-card"><b>Različice</b>
      <div class="row"><input id="verName" placeholder="Ime, npr. pred stopnicami"><button type="button" class="btn" data-pact="versave">Shrani</button></div>
      <div class="stack">${list.map(v => `<div class="ver"><b>${escapeHtml(v.name)}</b><span class="muted small">${new Date(v.at).toLocaleString("sl-SI")}</span><div class="row"><button type="button" class="chip" data-pact="vercmp" data-id="${v.id}">${plan.compareId === v.id ? "Končaj" : "Primerjaj"}</button><button type="button" class="chip" data-pact="verres" data-id="${v.id}">Obnovi</button></div></div>`).join("") || `<p class="muted">Še ni shranjenih različic. Shrani jih pred večjo spremembo.</p>`}</div>
    </div>`;
  }
  function templatePanel() {
    return `<div class="plan-card"><b>Predloge</b>
      <button type="button" class="btn block" data-pact="tpl" data-id="ext">Približen načrt hiše in prizidka</button>
      <button type="button" class="btn block" data-pact="tpl" data-id="garage">Samo garaža</button>
      <button type="button" class="btn block" data-pact="tpl" data-id="empty">Prazen list</button>
      <p class="muted small">Predloga zamenja trenutni načrt. Prejšnje stanje ostane v razveljavitvi.</p>
    </div>`;
  }
  function helpPanel() {
    return `<div class="plan-card"><b>Kako rišeš</b>
      <p>Steno in mero postaviš z dvema dotikoma. Prostor povlečeš. Vrata in okno se usedejo na najbližjo steno.</p>
      <p>Dva prsta povečata in premikata. Na računalniku kolešček poveča, srednji gumb premika.</p>
      <p>Dolžino stene, širino vrat in stopnice vpišeš s številko. Enote so centimetri.</p>
      <p>3D, prerez in fasade se zgradijo iz istega načrta. V 3D tap na steno jo izbere.</p>
      <p>Predračun zna količine vpisati v proračun faz. PDF je list A4 ali A3 z glavo.</p>
    </div>`;
  }

  function bindPanel() {
    side.querySelectorAll("[data-field]").forEach(el => {
      el.addEventListener("focus", () => { if (!el.dataset.armed) { pushUndo(); el.dataset.armed = "1"; } });
      el.addEventListener("input", () => { applyField(el); refreshAfterEdit(); });
      el.addEventListener("change", () => { applyField(el); refreshAfterEdit(el.tagName === "SELECT"); });
    });
    side.querySelectorAll("#paper, #pscale").forEach(el => el.addEventListener("change", previewSheet));
    if (plan.panel === "export") requestAnimationFrame(previewSheet);
  }
  function applyField(el) {
    const item = selected ? find(selected.type, selected.id) : null;
    const v = el.type === "number" ? Number(el.value) : el.value;
    if (el.dataset.field === "wlen" && item) setLen(item, v);
    if (el.dataset.field === "wkind" && item) item.kind = v;
    if (el.dataset.field === "ow" && item) item.width = v;
    if (el.dataset.field === "oh" && item) item.height = v;
    if (el.dataset.field === "osill" && item) item.sill = v;
    if (el.dataset.field === "ooff" && item) item.offset = v;
    if (el.dataset.field === "rname" && item) item.name = v;
    if (el.dataset.field === "rtype" && item) { item.type = v; item.name = typeName(v); }
    if (el.dataset.field === "rfin" && item) item.finish = v;
    if (el.dataset.field === "rw" && item) item.w = v;
    if (el.dataset.field === "rd" && item) item.d = v;
    if (el.dataset.field === "sw" && item) item.w = v;
    if (el.dataset.field === "srun" && item) item.run = v;
    if (el.dataset.field === "fw" && item) item.w = v;
    if (el.dataset.field === "fd" && item) item.d = v;
    if (el.dataset.field === "fkind" && item) { const spec = FURN.find(f => f[0] === v); item.kind = v; if (spec) { item.w = spec[2]; item.d = spec[3]; } }
    if (el.dataset.field === "note" && item) item.text = v;
    if (el.dataset.field === "mkind" && item) item.kind = v;
    if (el.dataset.field === "fh") floorOf(plan, el.dataset.id).height = v;
    if (el.dataset.field === "fe") floorOf(plan, el.dataset.id).elev = v;
    if (el.dataset.field === "slab") plan.slab = v;
    if (el.dataset.field === "attika") plan.attika = v;
    if (el.dataset.field === "pw") plan.parcel.w = v;
    if (el.dataset.field === "pd") plan.parcel.d = v;
    if (el.dataset.field === "north") plan.north = v;
    if (el.dataset.field === "section") plan.sectionAt = v;
    if (el.dataset.field === "pbeton") plan.prices.beton = v;
    if (el.dataset.field === "pblok") plan.prices.blok = v;
    if (el.dataset.field === "pmalta") plan.prices.malta = v;
    if (el.dataset.field === "pstreha") plan.prices.streha = v;
    if (el.dataset.field === "pizo") plan.prices.izolacija = v;
    if (el.dataset.field === "per") plan.perM2 = v;
  }
  function setLen(w, cm) {
    const len = wallLen(w) || 1;
    w.x2 = snap(w.x1 + (w.x2 - w.x1) / len * cm);
    w.y2 = snap(w.y1 + (w.y2 - w.y1) / len * cm);
  }
  function refreshAfterEdit(rebuildPanel) {
    persist();
    draw();
    if (plan.mode === "3d") schedule3d();
    if (rebuildPanel) renderChrome();
  }

  function renderChromeAndDraw() { renderChrome(); draw(); }

  host.addEventListener("click", async (ev) => {
    const btn = ev.target.closest("[data-pact]");
    if (!btn) return;
    const act = btn.dataset.pact;
    const id = btn.dataset.id;
    if (act === "floor") { plan.activeFloor = id; selected = null; renderChromeAndDraw(); persist(); }
    if (act === "ghost") { plan.ghost = !plan.ghost; renderChromeAndDraw(); persist(); }
    if (act === "undo" && undo.length) { redo.push(JSON.stringify(cloneGeom(plan))); applyGeom(undo.pop()); renderChromeAndDraw(); persist(); }
    if (act === "redo" && redo.length) { undo.push(JSON.stringify(cloneGeom(plan))); applyGeom(redo.pop()); renderChromeAndDraw(); persist(); }
    if (act === "group") { plan.group = id; if (id === "risba" || id === "oprema") plan.panel = ""; renderChrome(); }
    if (act === "tool") onTool(id);
    if (act === "tour") { localStorage.setItem("gradnja.plan.tour", "1"); renderChrome(); }
    if (act === "face") { plan.face = id; draw(); renderChrome(); }
    if (act === "thick" && selected?.type === "wall") { pushUndo(); find("wall", selected.id).t = Number(id); refreshAfterEdit(true); }
    if (act === "libopen" && selected?.type === "opening") applyLibrary(id);
    if (act === "layer") { plan.layers[id] = btn.checked || btn.querySelector?.("input")?.checked; }
    if (act === "budget") api.applyBudget(estimatePlan(plan));
    if (act === "pdf") downloadSheet("pdf");
    if (act === "png") downloadSheet("png");
    if (act === "json") downloadJson();
    if (act === "versave") saveVersion();
    if (act === "vercmp") { plan.compareId = plan.compareId === id ? "" : id; plan.mode = "2d"; renderChromeAndDraw(); persist(); }
    if (act === "verres") restoreVersion(id);
    if (act === "tpl") applyTemplate(id);
  });
  host.addEventListener("change", (ev) => {
    const input = ev.target.closest("[data-pact=layer]");
    if (!input) return;
    plan.layers[input.dataset.id] = input.checked;
    persist();
    draw();
  });

  function onTool(id) {
    const viewTools = { v2d: "2d", v3d: "3d", vsec: "prerez", vfac: "fasada" };
    if (viewTools[id]) {
      plan.mode = viewTools[id];
      plan.walk = false;
      plan.panel = "";
      plan.group = "pogled";
      if (plan.mode === "3d") start3d();
      else stop3d();
      renderChromeAndDraw();
      return;
    }
    if (id === "walk") { plan.mode = "3d"; plan.walk = !plan.walk; start3d(); renderChrome(); return; }
    if (id === "sun") { plan.sun = !plan.sun; if (plan.mode === "3d") schedule3d(); renderChrome(); persist(); return; }
    if (["layers", "templates", "versions", "estimate", "export", "help"].includes(id)) {
      plan.panel = plan.panel === id ? "" : id;
      renderChrome();
      return;
    }
    if (id === "theme") {
      plan.theme = plan.theme === "dark" ? "light" : "dark";
      document.body.dataset.theme = plan.theme;
      persist();
      renderChromeAndDraw();
      return;
    }
    plan.tool = id;
    plan.panel = "";
    plan.mode = "2d";
    stop3d();
    draft = null;
    renderChromeAndDraw();
  }
  function applyLibrary(id) {
    const item = find("opening", selected.id);
    const row = (item.kind === "okno" ? WINDOWS : DOORS).find(r => r[0] === id);
    if (!row) return;
    pushUndo();
    item.width = row[2];
    item.height = row[3];
    if (item.kind === "okno") item.sill = row[4];
    refreshAfterEdit(true);
  }
  function saveVersion() {
    const name = (host.querySelector("#verName")?.value || "").trim() || "Različica " + ((plan.versions || []).length + 1);
    pushUndo();
    plan.versions = plan.versions || [];
    plan.versions.unshift({ id: uid(), name, at: new Date().toISOString(), data: cloneGeom(plan) });
    plan.versions = plan.versions.slice(0, 12);
    persist();
    renderChrome();
  }
  function restoreVersion(id) {
    const v = (plan.versions || []).find(item => item.id === id);
    if (!v) return;
    pushUndo();
    const keep = plan.versions;
    Object.assign(plan, JSON.parse(JSON.stringify(v.data)));
    plan.versions = keep;
    plan.compareId = "";
    persist();
    renderChromeAndDraw();
    schedule3d();
  }
  function applyTemplate(id) {
    pushUndo();
    const fresh = createDefaultPlan();
    if (id === "empty") { fresh.walls = []; fresh.openings = []; fresh.rooms = []; fresh.furniture = []; fresh.stairs = []; fresh.mep = []; fresh.pins = []; fresh.texts = []; fresh.outline = null; fresh.existing = null; }
    if (id === "garage") { fresh.floors = [fresh.floors[0]]; fresh.walls = fresh.walls.filter(w => w.floorId === "p"); fresh.openings = fresh.openings.filter(o => o.wallId.startsWith("p")); fresh.rooms = fresh.rooms.filter(r => r.floorId === "p"); fresh.furniture = fresh.furniture.filter(f => f.floorId === "p"); fresh.mep = fresh.mep.filter(m => m.floorId === "p"); }
    const versions = plan.versions;
    const planId = plan.id;
    Object.keys(plan).forEach(k => delete plan[k]);
    Object.assign(plan, fresh, { id: planId, versions });
    selected = null;
    persist();
    fit();
    renderChromeAndDraw();
  }

  function place(x, y) {
    const fl = plan.activeFloor;
    if (plan.tool === "door" || plan.tool === "window") return placeOpening(x, y);
    if (plan.tool === "furn") {
      const spec = FURN.find(f => f[0] === plan.furn) || FURN[0];
      const item = { id: uid(), floorId: fl, kind: spec[0], x, y, w: spec[2], d: spec[3], rot: 0 };
      plan.furniture.push(item); selected = { type: "furn", id: item.id };
    } else if (["socket", "switch", "light", "drain"].includes(plan.tool)) {
      const kind = { socket: "vticnica", switch: "stikalo", light: "luc", drain: "odtok" }[plan.tool];
      const item = { id: uid(), floorId: fl, kind, x, y };
      plan.mep.push(item); selected = { type: "mep", id: item.id };
    } else if (plan.tool === "pin" || plan.tool === "text") {
      const item = { id: uid(), floorId: fl, x, y, text: "Opomba" };
      (plan.tool === "pin" ? plan.pins : plan.texts).push(item);
      selected = { type: plan.tool === "pin" ? "pin" : "text", id: item.id };
    } else if (plan.tool === "stair") {
      const run = 27;
      const length = stairMath(activeStairRise(plan), run).length;
      const item = { id: uid(), floors: plan.floors.map(f => f.id), x, y, w: 100, d: length, run };
      plan.stairs.push(item); selected = { type: "stair", id: item.id };
    }
  }
  function placeOpening(x, y) {
    let best = null, bestD = 1e9;
    for (const w of plan.walls.filter(w => w.floorId === plan.activeFloor)) {
      const d = wallDist(w, x, y);
      if (d < bestD) { best = w; bestD = d; }
    }
    if (!best || bestD > 40) return;
    const isWin = plan.tool === "window";
    const row = (isWin ? WINDOWS : DOORS).find(r => r[0] === (isWin ? plan.winLib : plan.doorLib)) || (isWin ? WINDOWS[2] : DOORS[1]);
    const offset = Math.max(0, along(best, x, y) - row[2] / 2);
    const item = { id: uid(), wallId: best.id, kind: isWin ? "okno" : "vrata", width: row[2], height: row[3], sill: isWin ? row[4] : 0, offset, lib: row[0] };
    plan.openings.push(item);
    selected = { type: "opening", id: item.id };
  }
  function eraseAt(x, y) {
    const h = hit(x, y);
    if (!h) return;
    const lists = { wall: "walls", opening: "openings", room: "rooms", furn: "furniture", stair: "stairs", mep: "mep", pin: "pins", text: "texts" };
    const key = lists[h.type];
    if (!key) return;
    plan[key] = plan[key].filter(i => i.id !== h.id);
    if (h.type === "wall") plan.openings = plan.openings.filter(o => o.wallId !== h.id);
    selected = null;
  }

  canvas.addEventListener("pointerdown", (ev) => {
    if (plan.mode === "3d") return;
    canvas.setPointerCapture(ev.pointerId);
    const p = localPoint(ev);
    pointers.set(ev.pointerId, p);
    if (pointers.size === 2) { pinch = pinchInfo(); drag = null; return; }
    if (ev.button === 1 || ev.button === 2 || ev.shiftKey) { drag = { kind: "pan", sx: p.sx, sy: p.sy, ox: view.ox, oy: view.oy }; return; }
    const wpt = worldFrom(p.sx, p.sy);
    if (plan.tool === "wall" || plan.tool === "dim") {
      if (!draft) draft = { x1: wpt.x, y1: wpt.y, x2: wpt.x, y2: wpt.y };
      else finishDraft(wpt);
      draw();
      return;
    }
    if (plan.tool === "room") { drag = { kind: "room", x: wpt.x, y: wpt.y }; return; }
    if (plan.tool === "erase") { pushUndo(); eraseAt(wpt.x, wpt.y); persist(); renderChromeAndDraw(); return; }
    if (plan.tool !== "select") { pushUndo(); place(wpt.x, wpt.y); persist(); renderChromeAndDraw(); return; }
    const h = hit(wpt.x, wpt.y);
    selected = h ? { type: h.type, id: h.id } : null;
    if (h) {
      pushUndo();
      drag = { kind: "move", hit: h, x: wpt.x, y: wpt.y, item: snapshotItem(h) };
    } else drag = { kind: "pan", sx: p.sx, sy: p.sy, ox: view.ox, oy: view.oy };
    renderChromeAndDraw();
  });
  canvas.addEventListener("pointermove", (ev) => {
    const p = localPoint(ev);
    if (pointers.has(ev.pointerId)) pointers.set(ev.pointerId, p);
    if (pointers.size >= 2 && pinch) { applyPinch(); return; }
    if (!drag) {
      if (draft) { const wpt = worldFrom(p.sx, p.sy); draft.x2 = wpt.x; draft.y2 = wpt.y; draw(); }
      return;
    }
    if (drag.kind === "pan") { view.ox = drag.ox + (p.sx - drag.sx); view.oy = drag.oy + (p.sy - drag.sy); draw(); return; }
    const wpt = worldFrom(p.sx, p.sy);
    if (drag.kind === "room") { draft = { rect: true, x: drag.x, y: drag.y, w: wpt.x - drag.x, d: wpt.y - drag.y }; draw(); return; }
    if (drag.kind === "move") moveItem(drag, wpt);
    draw();
  });
  canvas.addEventListener("pointerup", (ev) => {
    pointers.delete(ev.pointerId);
    if (pointers.size < 2) pinch = null;
    if (drag?.kind === "room") {
      const wpt = worldFrom(localPoint(ev).sx, localPoint(ev).sy);
      const w = wpt.x - drag.x, d = wpt.y - drag.y;
      if (Math.abs(w) > 40 && Math.abs(d) > 40) {
        pushUndo();
        const item = { id: uid(), floorId: plan.activeFloor, name: "Soba", type: "soba", finish: "laminat", x: Math.min(drag.x, wpt.x), y: Math.min(drag.y, wpt.y), w: Math.abs(w), d: Math.abs(d) };
        plan.rooms.push(item);
        selected = { type: "room", id: item.id };
        persist();
      }
      draft = null;
    }
    if (drag?.kind === "move") persist();
    drag = null;
    renderChromeAndDraw();
  });
  canvas.addEventListener("wheel", (ev) => { ev.preventDefault(); const p = localPoint(ev); zoomAt(p.sx, p.sy, ev.deltaY < 0 ? 1.08 : 0.92); draw(); }, { passive: false });
  canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());
  window.addEventListener("keydown", onKey);

  function onKey(ev) {
    if (host.hidden || !host.isConnected) return;
    const meta = ev.metaKey || ev.ctrlKey;
    if (meta && ev.key.toLowerCase() === "z") { ev.preventDefault(); host.querySelector('[data-pact="undo"]').click(); }
    if (meta && ev.key.toLowerCase() === "y") { ev.preventDefault(); host.querySelector('[data-pact="redo"]').click(); }
    if (ev.key === "Delete" && selected) { pushUndo(); eraseAt(centerOf(selected).x, centerOf(selected).y); persist(); renderChromeAndDraw(); }
    if (selected && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(ev.key)) {
      const step = plan.snap || 10;
      const dx = ev.key === "ArrowLeft" ? -step : ev.key === "ArrowRight" ? step : 0;
      const dy = ev.key === "ArrowUp" ? -step : ev.key === "ArrowDown" ? step : 0;
      if (dx || dy) { pushUndo(); nudge(dx, dy); persist(); draw(); }
    }
  }
  function centerOf(sel) {
    const item = find(sel.type, sel.id);
    if (!item) return { x: 0, y: 0 };
    if (item.x1 != null) return { x: (item.x1 + item.x2) / 2, y: (item.y1 + item.y2) / 2 };
    return { x: item.x + (item.w || 0) / 2, y: item.y + (item.d || 0) / 2 };
  }
  function nudge(dx, dy) {
    const item = find(selected.type, selected.id);
    if (!item) return;
    if (item.x1 != null) { item.x1 += dx; item.y1 += dy; item.x2 += dx; item.y2 += dy; }
    else { item.x += dx; item.y += dy; }
  }
  function finishDraft(wpt) {
    pushUndo();
    if (plan.tool === "wall") {
      const item = { id: uid(), floorId: plan.activeFloor, x1: draft.x1, y1: draft.y1, x2: wpt.x, y2: wpt.y, t: 30, kind: "opeka" };
      if (wallLen(item) > 20) { plan.walls.push(item); selected = { type: "wall", id: item.id }; }
    }
    if (plan.tool === "dim") plan.dims.push({ id: uid(), floorId: plan.activeFloor, x1: draft.x1, y1: draft.y1, x2: wpt.x, y2: wpt.y });
    draft = null;
    persist();
    renderChrome();
  }
  function snapshotItem(h) {
    const item = find(h.type, h.id);
    return item ? JSON.parse(JSON.stringify(item)) : null;
  }
  function moveItem(d, wpt) {
    const item = find(d.hit.type, d.hit.id);
    if (!item || !d.item) return;
    const dx = wpt.x - d.x, dy = wpt.y - d.y;
    if (d.hit.type === "wall" && d.hit.end) {
      const end = dist(d.x, d.y, d.item.x1, d.item.y1) < dist(d.x, d.y, d.item.x2, d.item.y2);
      if (end) { item.x1 = snap(d.item.x1 + dx); item.y1 = snap(d.item.y1 + dy); }
      else { item.x2 = snap(d.item.x2 + dx); item.y2 = snap(d.item.y2 + dy); }
      return;
    }
    if (item.x1 != null) {
      item.x1 = snap(d.item.x1 + dx); item.y1 = snap(d.item.y1 + dy);
      item.x2 = snap(d.item.x2 + dx); item.y2 = snap(d.item.y2 + dy);
    } else {
      item.x = snap(d.item.x + dx); item.y = snap(d.item.y + dy);
    }
  }
  function pinchInfo() {
    const pts = [...pointers.values()];
    const dx = pts[0].sx - pts[1].sx, dy = pts[0].sy - pts[1].sy;
    return { dist: hypot(dx, dy), mx: (pts[0].sx + pts[1].sx) / 2, my: (pts[0].sy + pts[1].sy) / 2, k: view.k, ox: view.ox, oy: view.oy };
  }
  function applyPinch() {
    const now = pinchInfo();
    const factor = now.dist / (pinch.dist || now.dist);
    view.k = Math.min(1.6, Math.max(0.03, pinch.k * factor));
    const wx = (pinch.mx - pinch.ox) / pinch.k;
    const wy = (pinch.my - pinch.oy) / pinch.k;
    view.ox = now.mx - wx * view.k + (now.mx - pinch.mx);
    view.oy = now.my - wy * view.k + (now.my - pinch.my);
    draw();
  }

  let threeTimer = 0;
  function schedule3d() {
    clearTimeout(threeTimer);
    threeTimer = setTimeout(() => { if (plan.mode === "3d") start3d(); }, 120);
  }
  async function start3d() {
    if (!threeApi) {
      const mod = await import("./vendor/three.js");
      threeApi = create3d(mod.THREE, mod.OrbitControls);
    }
    threeHost.hidden = false;
    canvas.hidden = true;
    threeApi.rebuild();
  }
  function stop3d() {
    if (threeApi) threeApi.stop();
    threeHost.hidden = true;
    canvas.hidden = false;
  }
  function create3d(THREE, OrbitControls) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    threeHost.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(plan.theme === "dark" ? 0x1c1c1e : 0xe9e9ee);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 200);
    camera.position.set(30, 20, 34);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(9, 2.4, 6.5);
    controls.maxPolarAngle = Math.PI / 2.05;
    const amb = new THREE.HemisphereLight(0xf4f7ff, 0x8a8075, 0.85);
    const sunL = new THREE.DirectionalLight(0xfff2dd, 1.15);
    sunL.position.set(-8, 14, 6);
    sunL.castShadow = true;
    sunL.shadow.mapSize.set(1024, 1024);
    scene.add(amb, sunL);
    const root = new THREE.Group();
    scene.add(root);
    const brick = new THREE.MeshStandardMaterial({ color: 0xc4654a, roughness: 0.82 });
    const plaster = new THREE.MeshStandardMaterial({ color: 0xe7e1d6, roughness: 0.9 });
    const oldMat = new THREE.MeshStandardMaterial({ color: 0xb7b1a8, roughness: 0.95 });
    const concrete = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 1 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x3e4348, roughness: 0.7 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x9fd4ff, transparent: true, opacity: 0.35, roughness: 0.05 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x8d9399, metalness: 0.4, roughness: 0.4 });
    let walk = { x: 5, z: 4, yaw: 0, pitch: 0 };
    const keys = {};
    let running = true;
    let last = performance.now();
    function resize() {
      const w = stage.clientWidth || 300, h = stage.clientHeight || 300;
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    }
    function rebuild() {
      root.clear();
      scene.background = new THREE.Color(plan.theme === "dark" ? 0x1c1c1e : 0xdfe3e8);
      renderer.shadowMap.enabled = !!plan.sun;
      sunL.castShadow = !!plan.sun;
      const ground = new THREE.Mesh(new THREE.BoxGeometry(40, 0.2, 40), new THREE.MeshStandardMaterial({ color: 0xcfc8bc }));
      ground.position.set(9, -plan.slab / 100 - 0.1, 7);
      ground.receiveShadow = true;
      root.add(ground);
      const ext = extensionBox(plan);
      const hasOld = plan.walls.some(w => w.kind === "obstojece");
      if (plan.existing && !hasOld) {
        const e = plan.existing;
        root.add(box((e.x + e.w / 2) / 100, 1.4, (e.y + e.d / 2) / 100, e.w / 100, 2.8, e.d / 100, oldMat));
      }
      const slab = box((ext.minX + ext.maxX) / 200, -plan.slab / 200, (ext.minY + ext.maxY) / 200, (ext.maxX - ext.minX) / 100, plan.slab / 100, (ext.maxY - ext.minY) / 100, concrete);
      slab.receiveShadow = true;
      root.add(slab);
      for (const f of plan.floors) {
        for (const w of plan.walls.filter(w => w.floorId === f.id)) addWallMesh(w, f);
      }
      const top = plan.floors[plan.floors.length - 1];
      const mid = plan.floors[0];
      const deckY = (mid.elev + mid.height) / 100;
      root.add(box((ext.minX + ext.maxX) / 200, deckY + 0.1, (ext.minY + ext.maxY) / 200, (ext.maxX - ext.minX) / 100, 0.2, (ext.maxY - ext.minY) / 100, concrete));
      if (plan.existing) {
        const e = plan.existing;
        root.add(box((e.x + e.w / 2) / 100, deckY + 0.08, (e.y + e.d / 2) / 100, e.w / 100, 0.16, e.d / 100, oldMat));
      }
      const roofY = (top.elev + top.height) / 100;
      const rw = (ext.maxX - ext.minX) / 100, rd = (ext.maxY - ext.minY) / 100;
      const roof = box((ext.minX + ext.maxX) / 200, roofY + plan.roofT / 200, (ext.minY + ext.maxY) / 200, rw, plan.roofT / 100, rd, roofMat);
      roof.castShadow = true;
      root.add(roof);
      if (plan.existing) {
        const e = plan.existing;
        root.add(box((e.x + e.w / 2) / 100, roofY + 0.08, (e.y + e.d / 2) / 100, e.w / 100, 0.16, e.d / 100, oldMat));
      }
      const ah = plan.attika / 100, at = 0.15;
      const ay = roofY + plan.roofT / 100 + ah / 2;
      root.add(box((ext.minX + ext.maxX) / 200, ay, ext.minY / 100 + at / 2, rw, ah, at, plaster));
      root.add(box(ext.minX / 100 + rw * 0.18, ay, ext.maxY / 100 - at / 2, rw * 0.3, ah, at, plaster));
      root.add(box(ext.maxX / 100 - rw * 0.18, ay, ext.maxY / 100 - at / 2, rw * 0.3, ah, at, plaster));
      root.add(box(ext.minX / 100 + at / 2, ay, (ext.minY + ext.maxY) / 200, at, ah, rd, plaster));
      root.add(box(ext.maxX / 100 - at / 2, ay, (ext.minY + ext.maxY) / 200, at, ah, rd, plaster));
      for (const t of [0.33, 0.66]) root.add(box((ext.minX + (ext.maxX - ext.minX) * t) / 100, ay, ext.maxY / 100, 0.18, 0.12, 0.25, metal));
      for (const r of plan.rooms.filter(r => r.type === "terasa")) {
        const fl = floorOf(plan, r.floorId);
        root.add(box((r.x + r.w / 2) / 100, fl.elev / 100 + 0.08, (r.y + r.d / 2) / 100, Math.abs(r.w) / 100, 0.12, Math.abs(r.d) / 100, concrete));
      }
      for (const s of plan.stairs) {
        const calc = stairMath(activeStairRise(plan), s.run || 27);
        const alongX = s.along === "x";
        for (let i = 0; i < calc.goings; i++) {
          const h = (i + 1) * calc.rise / 100;
          const pos = (i + 0.5) * (s.run || 27) / 100;
          const width = s.w / 100;
          const tread = (s.run || 27) / 100;
          if (alongX) root.add(box(s.x / 100 + pos, h / 2, (s.y + s.w / 2) / 100, tread, h, width, concrete));
          else root.add(box((s.x + s.w / 2) / 100, h / 2, s.y / 100 + pos, width, h, tread, concrete));
        }
      }
      controls.enabled = !plan.walk;
      resize();
    }
    function box(x, y, z, w, h, d, mat, data) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.02, w), Math.max(0.02, h), Math.max(0.02, d)), data ? mat.clone() : mat);
      if (data) mesh.userData = data;
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    }
    function addWallMesh(w, f) {
      const len = wallLen(w) / 100;
      const ang = Math.atan2((w.y2 - w.y1) / 100, (w.x2 - w.x1) / 100);
      const mat = w.kind === "obstojece" ? oldMat : w.kind === "pregrada" ? plaster : brick;
      const y0 = f.elev / 100;
      const h = f.height / 100;
      const holes = plan.openings.filter(o => o.wallId === w.id).sort((a, b) => a.offset - b.offset);
      let cursor = 0;
      const total = wallLen(w);
      const segs = [];
      for (const o of holes) {
        segs.push([cursor, o.offset, null]);
        segs.push([o.offset, o.offset + o.width, o]);
        cursor = o.offset + o.width;
      }
      segs.push([cursor, total, null]);
      for (const [a, b, opening] of segs) {
        const span = (b - a) / 100;
        if (span <= 0.02) continue;
        const mid = (a + b) / 2;
        const px = (w.x1 + (w.x2 - w.x1) * (mid / total)) / 100;
        const pz = (w.y1 + (w.y2 - w.y1) * (mid / total)) / 100;
        if (!opening) {
          const mesh = box(0, 0, 0, span, h, w.t / 100, mat, { type: "wall", id: w.id });
          mesh.position.set(px, y0 + h / 2, pz);
          mesh.rotation.y = -ang;
          root.add(mesh);
        } else {
          const sill = opening.sill / 100;
          const oh = opening.height / 100;
          if (sill > 0.02) {
            const m = box(0, 0, 0, span, sill, w.t / 100, mat, { type: "wall", id: w.id });
            m.position.set(px, y0 + sill / 2, pz); m.rotation.y = -ang; root.add(m);
          }
          const lintel = h - sill - oh;
          if (lintel > 0.02) {
            const m = box(0, 0, 0, span, lintel, w.t / 100, mat, { type: "wall", id: w.id });
            m.position.set(px, y0 + sill + oh + lintel / 2, pz); m.rotation.y = -ang; root.add(m);
          }
          if (opening.kind === "okno") {
            const g = box(0, 0, 0, span * 0.92, oh * 0.9, 0.02, glass, { type: "opening", id: opening.id });
            g.position.set(px, y0 + sill + oh / 2, pz); g.rotation.y = -ang; root.add(g);
          }
        }
      }
    }
    renderer.domElement.addEventListener("pointerdown", (ev) => {
      if (plan.walk) { walk.drag = { x: ev.clientX, y: ev.clientY }; return; }
      const rect = renderer.domElement.getBoundingClientRect();
      const mouse = new THREE.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
      const ray = new THREE.Raycaster();
      ray.setFromCamera(mouse, camera);
      const hits = ray.intersectObjects(root.children, true);
      const found = hits.find(h => h.object.userData && h.object.userData.id);
      if (found) {
        selected = { type: found.object.userData.type, id: found.object.userData.id };
        plan.mode = "3d";
        renderChrome();
        draw();
      }
    });
    renderer.domElement.addEventListener("pointermove", (ev) => {
      if (!plan.walk || !walk.drag) return;
      walk.yaw -= (ev.clientX - walk.drag.x) * 0.008;
      walk.pitch = Math.max(-1, Math.min(1, walk.pitch - (ev.clientY - walk.drag.y) * 0.006));
      walk.drag = { x: ev.clientX, y: ev.clientY };
    });
    renderer.domElement.addEventListener("pointerup", () => { walk.drag = null; });
    function onKey(ev) { keys[ev.key.toLowerCase()] = ev.type === "keydown"; }
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);
    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (plan.walk) {
        const sp = 1.6 * dt;
        if (keys["w"] || keys["arrowup"]) { walk.x += Math.sin(walk.yaw) * sp; walk.z += Math.cos(walk.yaw) * sp; }
        if (keys["s"] || keys["arrowdown"]) { walk.x -= Math.sin(walk.yaw) * sp; walk.z -= Math.cos(walk.yaw) * sp; }
        if (keys["a"]) { walk.x += Math.cos(walk.yaw) * sp; walk.z -= Math.sin(walk.yaw) * sp; }
        if (keys["d"]) { walk.x -= Math.cos(walk.yaw) * sp; walk.z += Math.sin(walk.yaw) * sp; }
        camera.position.set(walk.x, 1.6, walk.z);
        camera.lookAt(walk.x + Math.sin(walk.yaw) * Math.cos(walk.pitch), 1.6 + Math.sin(walk.pitch), walk.z + Math.cos(walk.yaw) * Math.cos(walk.pitch));
      } else controls.update();
      renderer.render(scene, camera);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    function syncSelection() {
      root.traverse(obj => {
        if (!obj.material || !obj.userData) return;
        const on = selected && obj.userData.id === selected.id;
        obj.material.emissive = obj.material.emissive || new THREE.Color();
        if (obj.material.emissive) obj.material.emissive.set(on ? 0x224488 : 0x000000);
      });
    }
    return {
      resize, rebuild, syncSelection,
      stop() { running = false; renderer.dispose(); threeHost.innerHTML = ""; window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", onKey); threeApi = null; }
    };
  }

  function sheetCanvas(paper, scale, dpi) {
    const sizes = { A4: [297, 210], A3: [420, 297] };
    const [mmW, mmH] = sizes[paper] || sizes.A3;
    const ppm = dpi / 25.4;
    const c = document.createElement("canvas");
    c.width = Math.round(mmW * ppm);
    c.height = Math.round(mmH * ppm);
    const g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = "#1d1d1f";
    g.lineWidth = 2;
    g.strokeRect(8, 8, c.width - 16, c.height - 16);
    const titleH = 34 * ppm;
    const frame = { x: 16 * ppm, y: 14 * ppm, w: c.width - 32 * ppm, h: c.height - titleH - 28 * ppm };
    const pxPerCm = (10 / Number(scale)) * ppm;
    const b = outerBox(plan);
    const dw = (b.maxX - b.minX) * pxPerCm;
    const dh = (b.maxY - b.minY) * pxPerCm;
    const fits = dw < frame.w - 40 && dh < frame.h - 40;
    const k = fits ? pxPerCm : Math.min((frame.w - 50) / (b.maxX - b.minX), (frame.h - 50) / (b.maxY - b.minY));
    const ox = frame.x + (frame.w - (b.maxX - b.minX) * k) / 2 - b.minX * k;
    const oy = frame.y + (frame.h - (b.maxY - b.minY) * k) / 2 - b.minY * k;
    const prev = { ...view, floor: plan.activeFloor };
    view = { k, ox, oy };
    g.save();
    g.beginPath(); g.rect(frame.x, frame.y, frame.w, frame.h); g.clip();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.translate(ox, oy); g.scale(k, k);
    if (plan.existing) { g.fillStyle = "#eceae4"; g.fillRect(plan.existing.x, plan.existing.y, plan.existing.w, plan.existing.d); }
    plan.rooms.filter(r => r.floorId === plan.activeFloor).forEach(r => { g.fillStyle = "#f7f7f8"; g.fillRect(r.x, r.y, r.w, r.d); });
    plan.walls.filter(w => w.floorId === plan.activeFloor).forEach(w => { g.fillStyle = w.kind === "obstojece" ? "#9a958c" : "#c4654a"; fillPoly.call({ }, wallPoly(w)); });
    function fillPoly(poly) { g.beginPath(); poly.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }
    plan.stairs.filter(onFloor).forEach(s => { const b = stairBox(plan, s); g.strokeStyle = "#222"; g.strokeRect(b.x, b.y, b.w, b.d); });
    g.restore();
    view = { k: prev.k, ox: prev.ox, oy: prev.oy };
    g.strokeStyle = "#1d1d1f";
    g.strokeRect(frame.x, frame.y, frame.w, frame.h);
    const ty = c.height - titleH;
    g.fillStyle = "#f7f7f8";
    g.fillRect(10, ty, c.width - 20, titleH - 10);
    g.strokeRect(10, ty, c.width - 20, titleH - 10);
    g.fillStyle = "#1d1d1f";
    g.font = "700 18px Inter, sans-serif";
    const project = api.project || {};
    g.fillText(plan.title || project.name || "Približen načrt", 22, ty + 24);
    g.font = "14px Inter, sans-serif";
    g.fillText("Parcela: približek", 22, ty + 46);
    g.fillText(floorOf(plan, plan.activeFloor).name + (fits ? "" : " · list je premajhen, merilo je prilagojeno"), 22, ty + 66);
    g.textAlign = "right";
    g.fillText((fits ? "1 : " + scale : "prilagojeno") + "   " + paper, c.width - 22, ty + 24);
    g.fillText(new Date().toLocaleDateString("sl-SI"), c.width - 22, ty + 46);
    g.fillText(project.designer || "Geokelenc d.o.o.", c.width - 22, ty + 66);
    g.textAlign = "left";
    return { canvas: c, fits };
  }
  function previewSheet() {
    const preview = host.querySelector("#sheetPreview");
    if (!preview) return;
    const paper = host.querySelector("#paper")?.value || "A3";
    const scale = host.querySelector("#pscale")?.value || "50";
    const sheet = sheetCanvas(paper, scale, 40);
    preview.width = sheet.canvas.width;
    preview.height = sheet.canvas.height;
    preview.getContext("2d").drawImage(sheet.canvas, 0, 0);
  }
  async function downloadSheet(kind) {
    const paper = host.querySelector("#paper")?.value || "A3";
    const scale = host.querySelector("#pscale")?.value || "50";
    const sheet = sheetCanvas(paper, scale, kind === "pdf" ? 120 : 110);
    if (kind === "png") {
      const blob = await new Promise(r => sheet.canvas.toBlob(r, "image/png"));
      saveBlob(blob, "nacrt-" + plan.activeFloor + ".png");
      return;
    }
    const jpeg = await new Promise(r => sheet.canvas.toBlob(r, "image/jpeg", 0.86));
    const bytes = new Uint8Array(await jpeg.arrayBuffer());
    const sizes = { A4: [841.89, 595.28], A3: [1190.55, 841.89] };
    const [pw, ph] = sizes[paper] || sizes.A3;
    saveBlob(new Blob([pdfBytes(bytes, sheet.canvas.width, sheet.canvas.height, pw, ph)], { type: "application/pdf" }), "nacrt-" + paper + ".pdf");
  }
  function downloadJson() {
    const copy = cloneGeom(plan);
    copy.versions = plan.versions;
    saveBlob(new Blob([JSON.stringify(copy, null, 2)], { type: "application/json" }), "nacrt.json");
  }
  function saveBlob(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  const ro = new ResizeObserver(() => resize());
  ro.observe(stage);
  renderChrome();
  requestAnimationFrame(() => { resize(); fit(); draw(); });

  return {
    destroy() {
      runningGuard = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("keydown", onKey);
      if (threeApi) threeApi.stop();
      clearTimeout(saveT);
    }
  };
  var runningGuard = true;
}

function pdfBytes(jpeg, iw, ih, pw, ph) {
  const enc = new TextEncoder();
  const parts = [];
  let len = 0;
  const push = (s) => { const b = typeof s === "string" ? enc.encode(s) : s; parts.push(b); len += b.length; };
  push("%PDF-1.4\n");
  const offsets = [0];
  function obj(n, body) {
    offsets[n] = len;
    push(n + " 0 obj\n");
    push(body);
    push("\nendobj\n");
  }
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Count 1 /Kids [3 0 R] >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw.toFixed(2)} ${ph.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  const header = `<< /Type /XObject /Subtype /Image /Width ${iw} /Height ${ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`;
  offsets[4] = len;
  push("4 0 obj\n");
  push(header);
  push(jpeg);
  push("\nendstream\nendobj\n");
  const content = `q ${pw.toFixed(2)} 0 0 ${ph.toFixed(2)} 0 0 cm /Im0 Do Q`;
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = len;
  let table = "xref\n0 6\n0000000000 65535 f \n";
  for (let i = 1; i <= 5; i++) table += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
  push(table);
  push(`trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const out = new Uint8Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

function escapeAttr(value) { return String(value ?? "").replace(/[&"]/g, ch => ch === "&" ? "&amp;" : "&quot;"); }
function escapeHtml(value) { return String(value ?? "").replace(/[&<>]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[ch])); }
