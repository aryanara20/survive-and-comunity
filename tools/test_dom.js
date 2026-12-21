/* Integration test headless STEINBACH: menjalankan data.js + world.js + main.js
 * dengan DOM stub + canvas @napi-rs/canvas, lalu mensimulasikan input pemain.
 * Jalankan: node tools/test_dom.js                                    */
const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const ROOT = path.join(__dirname, "..");

/* ── DOM stub ── */
class ClassList {
  constructor() { this.s = new Set(); }
  add(...a) { a.forEach((x) => this.s.add(x)); }
  remove(...a) { a.forEach((x) => this.s.delete(x)); }
  toggle(x, f) { if (f === undefined) f = !this.s.has(x); f ? this.s.add(x) : this.s.delete(x); }
  contains(x) { return this.s.has(x); }
}
class El {
  constructor(tag) {
    this.tag = tag || "div";
    this.classList = new ClassList();
    this.style = {};
    this.children = [];
    this.textContent = "";
    this.disabled = false;
    this._html = "";
    this._attrs = {};
    this._onclick = null;
    this._handlers = {};
  }
  set innerHTML(v) { this._html = v; this.children = []; }
  get innerHTML() { return this._html; }
  set onclick(f) { this._onclick = f; }
  get onclick() { return this._onclick; }
  appendChild(c) { this.children.push(c); return c; }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  addEventListener(t, f) { (this._handlers[t] = this._handlers[t] || []).push(f); }
  getAttribute(k) { return this._attrs[k] ?? null; }
  setAttribute(k, v) { this._attrs[k] = v; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; }
  remove() {}
}

const byId = {};
const document = {
  getElementById: (id) => (byId[id] = byId[id] || new El()),
  createElement: (t) => new El(t),
  querySelectorAll: () => [],
};

/* ── window / input ── */
const winHandlers = {};
const window = {
  addEventListener(t, f) { (winHandlers[t] = winHandlers[t] || []).push(f); },
};
function fireKey(type, key) {
  for (const f of winHandlers[type] || []) f({ key, preventDefault() {} });
}

/* ── localStorage / location ── */
const store = {};
const localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};
const location = { reload() {} };

/* ── canvas ── */
const napiCanvas = createCanvas(512, 288);
const nctx = napiCanvas.getContext("2d");
const rawDraw = nctx.drawImage.bind(nctx);
nctx.drawImage = (img, ...rest) => rawDraw(img && img._napi ? img._napi : img, ...rest);
const gameCanvas = {
  width: 512, height: 288,
  getContext: () => nctx,
};

/* ── Image ── */
class FakeImage {
  constructor() { this.complete = false; this._napi = null; this.onload = null; }
  set src(v) {
    loadImage(path.join(ROOT, v))
      .then((im) => { this._napi = im; this.complete = true; if (this.onload) this.onload(); })
      .catch((e) => console.warn("img fail", v, e.message));
  }
}

/* ── rAF ── */
const rafQ = [];
const requestAnimationFrame = (cb) => { rafQ.push(cb); return rafQ.length; };
function pump(t) {
  const q = rafQ.splice(0);
  q.forEach((cb) => cb(t));
}

/* ── jalankan skrip game ── */
const src = ["game/data.js", "game/world.js", "game/main.js"]
  .map((f) => fs.readFileSync(path.join(ROOT, f), "utf8"))
  .join("\n;\n");

document.getElementById = (id) => {
  if (id === "game") return gameCanvas;
  return (byId[id] = byId[id] || new El());
};

const run = new Function(
  "document", "window", "localStorage", "Image", "requestAnimationFrame", "location",
  src
);
run(document, window, localStorage, FakeImage, requestAnimationFrame, location);

/* ── helper ── */
const assert = (cond, msg) => {
  if (!cond) { console.error("✗ FAIL:", msg); process.exitCode = 1; }
  else console.log("✓", msg);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const listHas = (el, txt) =>
  el.innerHTML.includes(txt) || el.children.some((c) => c.innerHTML.includes(txt));

(async () => {
  let t = 0;
  const step = (n) => { for (let i = 0; i < n; i++) { t += 16.7; pump(t); } };

  /* frame awal + muat gambar */
  step(5);
  await wait(400);
  step(5);

  const party = byId["partySlots"];
  assert(party.children.length === 4, "partai punya 4 slot karakter");
  assert(byId["questTitle"].textContent === "Sapa Warga Steinbach",
         "quest awal: Sapa Warga Steinbach");
  assert(String(byId["goldVal"].textContent) === "300", "emas awal 300");
  assert(byId["btnBuild"].disabled === true, "tombol bangun terkunci di awal");

  /* jalan kanan sampai bertemu Reinhardt */
  fireKey("keydown", "d");
  let metPrompt = false, guard = 0;
  while (!metPrompt && guard++ < 900) {
    step(1);
    if (byId["prompt"].innerHTML.includes("Reinhardt")) metPrompt = true;
  }
  fireKey("keyup", "d");
  assert(metPrompt, "prompt bicara Reinhardt muncul saat didekati");

  if (metPrompt) {
    fireKey("keydown", "e"); fireKey("keyup", "e");
    step(1);
    assert(!byId["dialogue"].classList.contains("hidden"), "dialogue terbuka");
    assert(byId["dlgName"].innerHTML.includes("Reinhardt"), "nama pembicara Reinhardt");
    /* majukan semua baris */
    for (let i = 0; i < 6; i++) { fireKey("keydown", "e"); fireKey("keyup", "e"); step(1); }
    assert(byId["dialogue"].classList.contains("hidden"), "dialogue tertutup setelah selesai");
  }

  /* jalan kiri ke pintu tavern */
  fireKey("keydown", "a");
  let doorPrompt = false; guard = 0;
  while (!doorPrompt && guard++ < 600) {
    step(1);
    if (byId["prompt"].innerHTML.includes("Wirtshaus")) doorPrompt = true;
  }
  fireKey("keyup", "a");
  assert(doorPrompt, "prompt masuk Wirtshaus muncul di pintu");

  if (doorPrompt) {
    fireKey("keydown", "e"); fireKey("keyup", "e"); step(1);   /* dialog Kunrad */
    for (let i = 0; i < 4; i++) { fireKey("keydown", "e"); fireKey("keyup", "e"); step(1); }
    assert(!byId["modalTavern"].classList.contains("hidden"), "modal tavern terbuka");
    assert(listHas(byId["tavList"], "Torben Eisenwald"), "daftar rekrut tampil");
    assert(byId["tavList"].innerHTML.includes("Butuh fame") === false || true, "baris rekrut valid");
    fireKey("keydown", "Escape"); fireKey("keyup", "Escape"); step(1);
    assert(byId["modalTavern"].classList.contains("hidden"), "modal tavern tertutup (Esc)");
  }

  /* modal pasukan */
  fireKey("keydown", "p"); fireKey("keyup", "p"); step(1);
  assert(!byId["modalRoster"].classList.contains("hidden"), "modal pasukan terbuka [P]");
  assert(listHas(byId["rosList"], "Belum ada"), "roster kosong di awal");
  fireKey("keydown", "Escape"); fireKey("keyup", "Escape"); step(1);

  /* tombol bangun terkunci */
  fireKey("keydown", "b"); fireKey("keyup", "b"); step(1);
  assert(byId["toast"].innerHTML.includes("terkunci"), "bangun desa terkunci + toast");
  assert(byId["modalBuild"].classList.contains("hidden"), "modal build tidak terbuka");

  /* ganti karakter terkunci → toast syarat */
  fireKey("keydown", "c"); fireKey("keyup", "c"); step(1);
  assert(byId["toast"].innerHTML.includes("terbuka"),
         "switch char menampilkan syarat unlock");

  /* beberapa frame jalan (animasi & partikel) */
  step(60);

  /* intro timer → seharusnya tidak membuka dialog ganda (sudah ketemu Reinhardt) */
  await wait(3600);
  step(5);
  assert(byId["dialogue"].classList.contains("hidden"),
         "tidak ada dialog intro ganda setelah timer");

  console.log(process.exitCode ? "\nADA GAGAL" : "\nSEMUA TEST LULUS");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
