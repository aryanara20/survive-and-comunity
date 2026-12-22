/* Smoke test DOM halaman voxel — node tools/test_voxel_dom.js */
const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

global.createCanvas = createCanvas;   /* dipakai bakeGround() */

const ROOT = path.join(__dirname, "..");

class ClassList {
  constructor() { this.s = new Set(); }
  add(...a) { a.forEach((x) => this.s.add(x)); }
  remove(...a) { a.forEach((x) => this.s.delete(x)); }
  contains(x) { return this.s.has(x); }
}
class El {
  constructor() {
    this.classList = new ClassList(); this.style = {};
    this.children = []; this.textContent = ""; this._html = "";
    this._handlers = {};
  }
  set innerHTML(v) { this._html = v; }
  get innerHTML() { return this._html; }
  addEventListener(t, f) { (this._handlers[t] = this._handlers[t] || []).push(f); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 960, height: 540 }; }
  appendChild(c) { this.children.push(c); }
}

const byId = {};
const napiCanvas = createCanvas(512, 288);
const nctx = napiCanvas.getContext("2d");
const rawDraw = nctx.drawImage.bind(nctx);
nctx.drawImage = (img, ...rest) => rawDraw(img && img._napi ? img._napi : img, ...rest);

const document = {
  getElementById: (id) => {
    if (id === "game") return { width: 512, height: 288, getContext: () => nctx };
    return (byId[id] = byId[id] || new El());
  },
  createElement: () => new El(),
  querySelectorAll: () => [],
};
const winHandlers = {};
const window = {
  addEventListener(t, f) { (winHandlers[t] = winHandlers[t] || []).push(f); },
};
function fireKey(type, key) {
  for (const f of winHandlers[type] || []) f({ key, preventDefault() {} });
}
const rafQ = [];
const requestAnimationFrame = (cb) => rafQ.push(cb);
class FakeImage {
  constructor() { this.complete = false; this._napi = null; this.onload = null; }
  set src(v) {
    loadImage(path.join(ROOT, v)).then((im) => {
      this._napi = im; this.complete = true; if (this.onload) this.onload();
    });
  }
}

const src = fs.readFileSync(path.join(ROOT, "game/voxel.js"), "utf8");
new Function("document", "window", "requestAnimationFrame", "Image", src)(
  document, window, requestAnimationFrame, FakeImage
);

const assert = (c, m) => {
  if (!c) { console.error("✗ FAIL:", m); process.exitCode = 1; }
  else console.log("✓", m);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  let t = 0;
  const step = (n) => { for (let i = 0; i < n; i++) { t += 16.7; const q = rafQ.splice(0); q.forEach((cb) => cb(t)); } };

  step(5); await wait(300); step(5);

  /* equipment: awal telanjang, tombol 1-4 memunculkan item di tubuh */
  assert(!byId["eq-weapon"].classList.contains("on"), "awal telanjang (tanpa pedang)");
  fireKey("keydown", "3"); fireKey("keyup", "3"); step(1);
  assert(byId["eq-weapon"].classList.contains("on"), "tombol 3 → pedang muncul");
  fireKey("keydown", "2"); fireKey("keyup", "2"); step(1);
  assert(byId["eq-armor"].classList.contains("on"), "tombol 2 → zirah muncul");
  fireKey("keydown", "4"); fireKey("keyup", "4"); step(1);
  assert(byId["eq-shield"].classList.contains("on"), "tombol 4 → perisai muncul");
  fireKey("keydown", "1"); fireKey("keyup", "1"); step(1);
  assert(byId["eq-tunic"].classList.contains("on"), "tombol 1 → baju muncul");
  fireKey("keydown", "3"); fireKey("keyup", "3"); step(1);
  assert(!byId["eq-weapon"].classList.contains("on"), "tombol 3 lagi → pedang lepas");

  /* jalan ke kanan (D) sampai prompt bicara muncul */
  fireKey("keydown", "d");
  let got = false, g = 0;
  while (!got && g++ < 600) {
    step(1);
    if (byId["prompt"].innerHTML.includes("Bicara")) got = true;
  }
  fireKey("keyup", "d");
  assert(got, "prompt bicara muncul di dekat NPC");

  if (got) {
    fireKey("keydown", "e"); fireKey("keyup", "e"); step(1);
    assert(!byId["dlg"].classList.contains("hidden"), "dialog NPC terbuka");
    assert(byId["dlgName"].innerHTML.length > 0, "nama dialog terisi");
    for (let i = 0; i < 6 && !byId["dlg"].classList.contains("hidden"); i++) {
      fireKey("keydown", "e"); fireKey("keyup", "e"); step(1);
    }
    assert(byId["dlg"].classList.contains("hidden"), "dialog tertutup setelah selesai");
  }

  /* gerak bebas: tabrakan voxel + kamera + bake ground */
  fireKey("keydown", "w"); step(120); fireKey("keyup", "w");
  fireKey("keydown", "a"); step(120); fireKey("keyup", "a");
  fireKey("keydown", "s"); step(120); fireKey("keyup", "s");
  fireKey("keydown", "d"); step(120); fireKey("keyup", "d");
  step(30);
  assert(true, "loop jalan tanpa exception (gerak 4 arah + kamera + label)");

  console.log(process.exitCode ? "\nADA GAGAL" : "\nSEMUA TEST LULUS");
})().catch((e) => { console.error(e); process.exit(1); });
