/* Test struktur halaman voxel three.js — node tools/test_voxel_dom.js */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "voxel.html"), "utf8");
const js = fs.readFileSync(path.join(ROOT, "game", "voxel.js"), "utf8");

let fail = 0;
const ok = (cond, msg) => {
  if (cond) console.log("  ✓", msg);
  else { fail++; console.log("  ✗ GAGAL:", msg); }
};

console.log("─ voxel.html: three.js via importmap ─");
ok(html.includes('type="importmap"'), "importmap ada");
ok(html.includes('"three": "./node_modules/three/build/three.module.js"'),
   "importmap menunjuk build three");
ok(html.includes('<script type="module" src="game/voxel.js">'), "module script voxel.js");
ok(!html.includes('<script src="game/voxel.js">'), "script lama (non-module) sudah dilepas");

console.log("─ elemen UI ─");
for (const id of ["stage", "game", "hud", "hint", "equipBar", "back",
                  "eq-tunic", "eq-armor", "eq-weapon", "eq-shield",
                  "dlg", "dlgName", "dlgText", "prompt", "label"]) {
  ok(html.includes(`id="${id}"`), `#${id}`);
}
ok(html.includes("1-4 buka/tutup equipment"), "hint kontrol equipment");
ok(html.includes("three.js"), "subjudul menyebut three.js");

console.log("─ voxel.js: inti three.js & interaksi ─");
for (const needle of [
  'import * as THREE from "three"',
  "WebGLRenderer", "OrthographicCamera", "InstancedMesh",
  "CanvasTexture", "createGame", "toggleEq", "advanceDlg",
  'addEventListener("keydown"', '"dialogue"', "setEquip",
  "applyPose", "HemisphereLight", "PointLight",
]) {
  ok(js.includes(needle), `berisi: ${needle}`);
}
ok(js.includes("typeof document !== \"undefined\""), "bootstrap terjaga untuk headless");

if (fail) { console.log(`\n${fail} TEST GAGAL`); process.exit(1); }
console.log("\nSEMUA TEST LULUS");
