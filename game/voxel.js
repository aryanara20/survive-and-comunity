/* ═══════════ STEINBACH — VOXEL 3D (three.js) ═══════════
 * Desa dari kubus voxel, dirender WebGL oleh three.js dengan kamera
 * ortografis isometrik (2:1). Tubuh char dasar telanjang; equipment
 * (baju/zirah/pedang/perisai) muncul sebagai kotak di tubuh saat di-equip.
 * Modul ESM: jalan di browser (importmap) dan node (test headless, tanpa WebGL).
 */
import * as THREE from "three";

const VX = {
  speedWalk: 2.8, speedRun: 4.6,
  MAP: [-8, -6, 33, 22],           /* rect ground: x0,y0,x1,y1 (inklusif) */
};

/* ── util warna ── */
function hexRGB(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function ihash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/* ═══════════ VOXEL STORE ═══════════ */
const vox = new Map();
const vk = (x, y, z) => x + "," + y + "," + z;
function setV(x, y, z, c) { vox.set(vk(x, y, z), c); }
function hasV(x, y, z) { return vox.has(vk(x, y, z)); }
function boxF(x0, y0, z0, x1, y1, z1, c) {
  for (let z = z0; z <= z1; z++)
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) setV(x, y, z, c);
}
/* dinding berongga (hanya perimeter) */
function wallB(x0, y0, x1, y1, z0, z1, c) {
  for (let z = z0; z <= z1; z++) {
    for (let x = x0; x <= x1; x++) { setV(x, y0, z, c); setV(x, y1, z, c); }
    for (let y = y0 + 1; y < y1; y++) { setV(x0, y, z, c); setV(x1, y, z, c); }
  }
}
/* atap bertingkat (piramida hip ala voxel) */
function roofS(x0, y0, x1, y1, zb, c, maxL) {
  let a = x0 - 1, b = y0 - 1, c1 = x1 + 1, d = y1 + 1;
  for (let L = 0; L < maxL; L++) {
    if (a > c1 || b > d) break;
    boxF(a, b, zb + L, c1, d, c);
    a++; b++; c1--; d--;
  }
}

const LIT = "#f2c66e";          /* jendela hangat */
const GLASS_B = "#8fb8e0";      /* kaca kapel */
const STONE = "#8a8375";
const CHIM = "#6e685c";
const WOOD = "#7a5c3e";
const WOOD2 = "#6e5238";
const WOODD = "#5a4230";
const BEAM = "#6b4a2f";
const PLASTER = "#e9e0c9";
const GOLD = "#d4a03c";
const REDROOF = "#8f4f3a";

/* ── tabrakan (kotak kontinu, sel ±0.15) ── */
const VOX_SOLIDS = [];
function addSolidBox(x0, y0, x1, y1) {   /* koordinat sel inklusif */
  VOX_SOLIDS.push([x0 - 0.15, y0 - 0.15, x1 + 1.15, y1 + 1.15]);
}
function addSolidCell(x, y) { VOX_SOLIDS.push([x - 0.15, y - 0.15, x + 1.15, y + 1.15]); }

/* ═══════════ PEMBANGUNAN DESA ═══════════ */
function buildVillage() {
  /* ── rumah A ── */
  wallB(2, 3, 5, 5, 0, 2, PLASTER);
  setV(3, 5, 0, "#4a3320"); setV(3, 5, 1, "#5a3d26");      /* pintu */
  setV(4, 5, 1, LIT); setV(5, 4, 1, LIT);                   /* jendela */
  roofS(2, 3, 5, 5, 3, "#cf9a35", 4);
  boxF(4, 3, 4, 4, 3, 7, CHIM);                            /* cerobong z4..7 */
  addSolidBox(2, 3, 5, 5);

  /* ── tavern (2 lantai) ── */
  wallB(7, 2, 11, 5, 0, 2, STONE);
  setV(8, 5, 0, "#4a3320"); setV(8, 5, 1, "#5a3d26");
  setV(7, 5, 1, LIT); setV(10, 5, 1, LIT); setV(11, 4, 1, LIT);
  wallB(7, 2, 11, 5, 3, 4, PLASTER);
  for (const [bx, by] of [[7, 2], [7, 5], [11, 2], [11, 5]]) {
    setV(bx, by, 3, BEAM); setV(bx, by, 4, BEAM);           /* balok sudut */
  }
  setV(9, 5, 3, LIT);                                       /* jendela atas */
  setV(9, 5, 4, GOLD);                                      /* papan nama */
  setV(11, 3, 3, LIT);
  roofS(7, 2, 11, 5, 5, REDROOF, 5);
  boxF(10, 2, 5, 10, 2, 9, CHIM);                          /* cerobong z5..9 */
  addSolidBox(7, 2, 11, 5);

  /* ── pandai besi ── */
  wallB(13, 3, 16, 5, 0, 2, "#6b5340");
  setV(13, 5, 0, "#2c2419"); setV(13, 5, 1, "#2c2419");     /* pintu gelap */
  setV(14, 5, 0, "#3a2f28"); setV(14, 5, 1, "#e8842c");     /* lubang forge + bara */
  setV(16, 4, 1, LIT);
  roofS(13, 3, 16, 5, 3, "#7a4230", 4);
  boxF(14, 3, 4, 14, 3, 7, CHIM);
  addSolidBox(13, 3, 16, 5);

  /* ── kapel + menara + salib ── */
  wallB(18, 3, 21, 5, 0, 3, "#9a948a");
  setV(19, 5, 0, "#3f3833"); setV(19, 5, 1, "#4a423c");
  setV(18, 5, 1, GLASS_B); setV(18, 5, 2, GLASS_B);
  setV(20, 5, 1, GLASS_B); setV(20, 5, 2, GLASS_B);
  roofS(18, 3, 21, 5, 4, "#5f6b7a", 4);
  boxF(18, 3, 4, 19, 4, 7, "#9a948a");                      /* badan menara */
  boxF(18, 3, 8, 19, 4, 8, "#5f6b7a");                      /* pangkal spire */
  setV(19, 3, 9, "#e8dcc8"); setV(19, 3, 10, "#e8dcc8"); setV(19, 3, 11, "#e8dcc8");
  setV(18, 3, 10, "#e8dcc8"); setV(20, 3, 10, "#e8dcc8");   /* lengan salib */
  addSolidBox(18, 3, 21, 5);

  /* ── rumah B ── */
  wallB(4, 10, 7, 12, 0, 2, "#c2b18d");
  setV(5, 12, 0, "#4a3320"); setV(5, 12, 1, "#5a3d26");
  setV(4, 12, 1, LIT); setV(6, 12, 1, LIT);
  roofS(4, 10, 7, 12, 3, "#bd8a30", 4);
  boxF(6, 10, 4, 6, 10, 7, CHIM);
  addSolidBox(4, 10, 7, 12);

  /* ── rumah C ── */
  wallB(16, 10, 19, 12, 0, 2, PLASTER);
  setV(17, 12, 0, "#4a3320"); setV(17, 12, 1, "#5a3d26");
  setV(16, 12, 1, LIT); setV(18, 12, 1, LIT);
  roofS(16, 10, 19, 12, 3, "#cf9a35", 4);
  boxF(18, 10, 4, 18, 10, 7, CHIM);
  addSolidBox(16, 10, 19, 12);

  /* ── sumur ── */
  for (const [wx, wy] of [[9, 9], [10, 9], [11, 9], [9, 10], [11, 10], [9, 11], [10, 11], [11, 11]]) {
    setV(wx, wy, 0, STONE); setV(wx, wy, 1, STONE);
  }
  setV(10, 10, 0, "#3a6a8f");                               /* air */
  setV(9, 9, 2, WOODD); setV(11, 11, 2, WOODD);             /* tiang */
  boxF(9, 9, 3, 11, 11, 3, REDROOF);                        /* atap rata */
  addSolidBox(9, 9, 11, 11);

  /* ── lapak pasar ── */
  for (const [px, py] of [[12, 10], [14, 10], [12, 11], [14, 11]]) {
    setV(px, py, 0, WOOD); setV(px, py, 1, WOOD);
  }
  boxF(12, 10, 2, 14, 11, 2, "#a8403c");                    /* kain peneduh */
  setV(13, 10, 0, "#8a6a45"); setV(13, 11, 0, "#d9b463");   /* peti + jerami */
  addSolidBox(12, 10, 14, 11);

  /* ── papan pengumuman (sisi utara, agar tak menutupi pemain di jalan) ── */
  setV(21, 6, 0, WOODD); setV(21, 6, 1, WOODD);
  setV(20, 6, 2, "#5c452c"); setV(21, 6, 2, "#e8dcc8");

  /* ── palisade ── */
  for (let x = 0; x <= 24; x++) {
    for (let z = 0; z <= 2; z++) setV(x, 0, z, WOOD);
    if (x % 2 === 0) setV(x, 0, 3, WOOD);                   /* ujung runcing */
    addSolidCell(x, 0);
  }
  for (let y = 1; y <= 15; y++) {
    for (let z = 0; z <= 2; z++) setV(0, y, z, WOOD2);
    if (y % 2 === 0) setV(0, y, 3, WOOD2);
    addSolidCell(0, y);
  }
  for (const [ya, yb] of [[1, 5], [11, 15]]) {
    for (let y = ya; y <= yb; y++) {
      for (let z = 0; z <= 2; z++) setV(24, y, z, WOOD);
      if (y % 2 === 0) setV(24, y, 3, WOOD);
      addSolidCell(24, y);
    }
  }
  /* menara gerbang */
  boxF(23, 5, 0, 24, 6, 4, STONE);
  boxF(23, 5, 5, 24, 6, 5, REDROOF);
  setV(23, 6, 6, REDROOF);
  addSolidBox(23, 5, 24, 6);
  boxF(23, 10, 0, 24, 11, 4, STONE);
  boxF(23, 10, 5, 24, 11, 5, REDROOF);
  setV(23, 10, 6, REDROOF);
  addSolidBox(23, 10, 24, 11);
  /* palang gerbang (celah y7..9) */
  boxF(24, 7, 0, 24, 9, 1, WOODD);
  addSolidBox(24, 7, 24, 9);

  /* ── pohon ── */
  const TREES = [
    [2, 13, "pine"], [6, 14, "birch"], [8, 1, "pine"],
    [12, 1, "birch"], [15, 14, "pine"], [17, 1, "pine"], [20, 13, "birch"],
    [22, 3, "pine"], [22, 13, "pine"], [1, 3, "birch"], [11, 13, "birch"],
    [-2, 4, "pine"], [-3, 10, "pine"], [-1, 14, "birch"], [5, -2, "pine"],
    [14, -3, "pine"], [20, -2, "birch"], [27, 3, "pine"], [28, 9, "pine"],
    [27, 14, "birch"], [4, 17, "pine"], [12, 18, "pine"], [19, 17, "birch"],
  ];
  for (const [tx, ty, tt] of TREES) {
    setV(tx, ty, 0, "#5a4230"); setV(tx, ty, 1, "#5a4230"); /* batang */
    if (tt === "pine") {
      const c0 = "#33543a", c1 = "#3f6644", c2 = "#4d7a50";
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        if (!hasV(tx + dx, ty + dy, 2)) setV(tx + dx, ty + dy, 2, c0);
        if (!hasV(tx + dx, ty + dy, 3)) setV(tx + dx, ty + dy, 3, c1);
      }
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]])
        if (!hasV(tx + dx, ty + dy, 4)) setV(tx + dx, ty + dy, 4, c2);
    } else {
      const c0 = "#4a6e41", c1 = "#5d8752", c2 = "#6a9660";
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        if (!hasV(tx + dx, ty + dy, 2)) setV(tx + dx, ty + dy, 2, c0);
        if (!hasV(tx + dx, ty + dy, 3)) setV(tx + dx, ty + dy, 3, c1);
      }
      if (!hasV(tx, ty, 4)) setV(tx, ty, 4, c2);
    }
    addSolidCell(tx, ty);
  }

  /* ── properti kecil ── */
  setV(6, 5, 0, WOOD);                                     /* barel */
  setV(12, 5, 0, "#8a6a45"); setV(17, 5, 0, "#8a6a45");    /* peti */
  setV(17, 4, 0, WOOD); setV(15, 12, 0, "#8a6a45");
  setV(8, 12, 0, "#d9b463");                               /* jerami */
  for (const [fx, fy] of [[3, 6], [4, 6], [17, 13], [18, 13]]) { /* pagar */
    setV(fx, fy, 0, WOOD); setV(fx, fy, 1, WOOD);
  }
  for (const [tx, ty] of [[6, 6], [22, 8]]) {              /* obor */
    setV(tx, ty, 0, "#4a3524"); setV(tx, ty, 1, "#4a3524");
    setV(tx, ty, 2, "#ff9a3c");
  }
}
buildVillage();

/* ── sel yang tampak (muka atas/+y/+x terbuka) → untuk test & debug ── */
let shellCache = null;
function shellCells() {
  if (!shellCache) {
    shellCache = [];
    for (const [key, c] of vox) {
      const [x, y, z] = key.split(",").map(Number);
      if (!hasV(x, y, z + 1) || !hasV(x, y + 1, z) || !hasV(x + 1, y, z))
        shellCache.push({ x, y, z, c });
    }
  }
  return shellCache;
}

/* ── warna tanah per sel ── */
function groundColor(i, j) {
  const h = ihash(i * 3.7 + j * 11.3);
  if (i >= 0 && i < 26 && j >= 0 && j < 16) {
    if (j >= 7 && j <= 9) return h < 0.33 ? "#96714c" : h < 0.66 ? "#8f6a47" : "#9d7954";
    if (h < 0.3) return "#5d7a46";
    if (h < 0.6) return "#587541";
    return h > 0.94 ? "#7a9660" : "#63814b";
  }
  if (h > 0.965) return "#8a9a5e";
  return h < 0.5 ? "#6a7f4a" : h < 0.8 ? "#718a4f" : "#637a45";
}

/* ═══════════ NPC ═══════════ */
const VOX_NPCS = [
  { id: "reinhardt", name: "Reinhardt Adlerstein", role: "Sahabat → Grand Commander",
    equip: { tunic: "#68343c" }, x: 11.6, y: 8.6, home: [10.6, 7.8, 12.6, 8.7], marker: "quest",
    lines: ["Steinbach terlihat lain dari ketinggian, ya?", "Suatu saat kita akan membangunnya seperti Ehrenthal dulu — percayalah."] },
  { id: "kunrad", name: "Wirt Kunrad", role: "Pemilik tavern",
    equip: { tunic: "#4a5436" }, x: 9.2, y: 6.4, home: [8.4, 6.2, 10.4, 6.9],
    lines: ["Wirtshaus sudah buka! Sayur hari ini segar dari ladang Uwe."] },
  { id: "uwe", name: "Uwe", role: "Petani tua",
    equip: { tunic: "#2e3038" }, x: 3.6, y: 6.4, home: [2.6, 6.3, 5.2, 6.9],
    lines: ["Tanah di lembah ini masih subur... sayang saja orangnya pergi."] },
  { id: "greta", name: "Greta", role: "Pedagang sayur",
    equip: { tunic: "#604260" }, x: 13.4, y: 12.3, home: [12.4, 12.2, 14.6, 12.8],
    lines: ["Wortel! Bawang! Untuk prajurit muda yang sedang membangun nama!"] },
  { id: "tomas", name: "Tomas Brandt", role: "Pandai besi muda",
    equip: { tunic: "#80643e" }, x: 14.8, y: 6.4, home: [13.8, 6.3, 15.8, 6.9],
    lines: ["Asap tungku tidak pernah padam di Steinbach. Butuh senjata? Nanti."] },
  { id: "berthold", name: "Wache Berthold", role: "Penjaga gerbang timur",
    equip: { tunic: "#604260" }, x: 23.0, y: 8.5, home: [22.8, 7.8, 23.4, 9.4],
    lines: ["Gerbang tertutup. Raider Grauzahn berkumpul di pass — Bab 2, kawan."] },
];

/* ═══════════ WARNA TUBUH & EQUIPMENT ═══════════ */
const H = {
  SKIN: "#e0ac69", HAIR: "#4a3524", CLOTH: "#6b4a2f", EYE: "#26262e",
  STEEL: "#b8b8c8", STEEL_L: "#dfe4ee", STEEL_D: "#767686",
  BOOT: "#4a3524", GRIP: "#4a3524", WOOD: "#7a5c3e", GOLD: "#d4a03c",
  ROYAL: "#566eb0",
};

/* ═══════════ MATERIAL & GEOMETRI (dipakai bersama) ═══════════ */
const matCache = new Map();
const GLOW = new Set([LIT, GLASS_B, "#e8842c", "#ff9a3c"]);   /* selalu terang */
function matFor(hex) {
  let m = matCache.get(hex);
  if (!m) {
    m = GLOW.has(hex)
      ? new THREE.MeshBasicMaterial({ color: hex })
      : new THREE.MeshLambertMaterial({ color: hex });
    matCache.set(hex, m);
  }
  return m;
}
const UNIT = new THREE.BoxGeometry(1, 1, 1);
function boxMesh(hex, sx, sy, sz, cx, cy, cz) {
  const mesh = new THREE.Mesh(UNIT, matFor(hex));
  mesh.scale.set(sx, sy, sz);
  mesh.position.set(cx, cy, cz);
  return mesh;
}

/* ═══════════ MANUSIA VOXEL + SISTEM EQUIPMENT ═══════════
 * Koordinat lokal: +Z = arah hadap (dx lama), +X = samping (dy lama),
 * +Y = atas (z lama). Tubuh dasar telanjang; equipment = grup overlay.
 */
function createCharacter(opts = {}) {
  const group = new THREE.Group();
  const tunicMat = new THREE.MeshLambertMaterial({ color: H.ROYAL });

  const B = (hex, dx0, dx1, dy0, dy1, z0, z1) =>
    boxMesh(hex, dy1 - dy0, z1 - z0, dx1 - dx0,
      (dy0 + dy1) / 2, (z0 + z1) / 2, (dx0 + dx1) / 2);

  /* anak kotak di dalam grup anggota badan: posisi relatif terhadap grup */
  const sub = (grp, hex, ...args) => {
    const m = B(hex, ...args);
    m.position.x -= grp.position.x;
    m.position.y -= grp.position.y;
    m.position.z -= grp.position.z;
    grp.add(m);
    return m;
  };

  /* ── kaki (berayun saat jalan) ── */
  const legF = new THREE.Group(); legF.position.set(0.21, 0, 0);
  sub(legF, H.SKIN, -0.17, 0.17, 0.06, 0.36, 0, 0.92);
  const bootF = sub(legF, H.BOOT, -0.19, 0.19, 0.04, 0.38, 0, 0.34);
  bootF.visible = false;
  const legB = new THREE.Group(); legB.position.set(-0.21, 0, 0);
  sub(legB, H.SKIN, -0.17, 0.17, -0.36, -0.06, 0, 0.92);
  const bootB = sub(legB, H.BOOT, -0.19, 0.19, -0.38, -0.04, 0, 0.34);
  bootB.visible = false;
  group.add(legF, legB);

  /* ── pinggul + dada telanjang ── */
  const hips = B(H.CLOTH, -0.26, 0.26, -0.42, 0.42, 0.92, 1.24);
  const torso = B(H.SKIN, -0.25, 0.25, -0.39, 0.39, 1.24, 2.02);
  group.add(hips, torso);

  /* ── lengan (berayun; lengan depan memegang senjata) ── */
  const armF = new THREE.Group(); armF.position.set(0.53, 1.535, 0);
  sub(armF, H.SKIN, -0.15, 0.15, 0.40, 0.66, 1.15, 1.92);
  const sleeveF = boxMesh(H.ROYAL, 0.30, 0.26, 0.34, 0, 0.275, 0);
  sleeveF.material = tunicMat; sleeveF.visible = false;
  armF.add(sleeveF);
  const armB = new THREE.Group(); armB.position.set(-0.53, 1.535, 0);
  sub(armB, H.SKIN, -0.15, 0.15, -0.66, -0.40, 1.15, 1.92);
  const sleeveB = boxMesh(H.ROYAL, 0.30, 0.26, 0.34, 0, 0.275, 0);
  sleeveB.material = tunicMat; sleeveB.visible = false;
  armB.add(sleeveB);
  group.add(armF, armB);

  /* ── kepala, rambut, mata ── */
  const head = B(H.SKIN, -0.31, 0.31, -0.31, 0.31, 2.02, 2.66);
  const hair = B(H.HAIR, -0.32, 0.32, -0.32, 0.32, 2.54, 2.68);
  group.add(head, hair);
  const eyes = new THREE.Group();
  eyes.add(B(H.EYE, 0.30, 0.33, -0.16, -0.04, 2.28, 2.40));
  eyes.add(B(H.EYE, 0.30, 0.33, 0.04, 0.16, 2.28, 2.40));
  group.add(eyes);

  /* ── EQUIPMENT: grup overlay yang muncul saat di-equip ── */
  const equipTunic = new THREE.Group();
  {
    const m = boxMesh(H.ROYAL, 0.82, 1.12, 0.54, 0, 1.48, 0);
    m.material = tunicMat;
    equipTunic.add(m);
  }
  const equipArmor = new THREE.Group();
  equipArmor.add(B(H.STEEL, -0.29, 0.29, -0.44, 0.44, 1.18, 2.06));     /* dada */
  equipArmor.add(B(H.STEEL, -0.22, 0.22, 0.38, 0.72, 1.94, 2.22));      /* bahu depan */
  equipArmor.add(B(H.STEEL, -0.22, 0.22, -0.72, -0.38, 1.94, 2.22));    /* bahu belakang */
  equipArmor.add(B(H.STEEL, -0.35, 0.35, -0.35, 0.35, 2.10, 2.74));     /* helm */
  equipArmor.add(B(H.STEEL_D, 0.34, 0.37, -0.22, 0.22, 2.28, 2.44));    /* visor */
  const equipWeapon = new THREE.Group();
  equipWeapon.add(B(H.GOLD, 0.06, 0.16, 0.49, 0.59, 1.02, 1.14));       /* pommel */
  equipWeapon.add(B(H.GRIP, 0.06, 0.16, 0.47, 0.61, 1.14, 1.42));       /* gagang */
  equipWeapon.add(B(H.STEEL_D, 0.05, 0.17, 0.34, 0.72, 1.42, 1.54));    /* pelindung */
  equipWeapon.add(B(H.STEEL_L, 0.06, 0.16, 0.49, 0.59, 1.54, 2.62));    /* bilah */
  equipWeapon.add(B(H.STEEL, 0.08, 0.14, 0.51, 0.57, 2.62, 2.74));      /* ujung */
  const equipShield = new THREE.Group();
  equipShield.add(B(H.WOOD, 0.26, 0.40, -0.16, 0.44, 0.96, 1.86));      /* papan */
  equipShield.add(B(H.STEEL, 0.40, 0.46, 0.08, 0.24, 1.30, 1.56));      /* boss */
  equipShield.add(B(H.GOLD, 0.40, 0.45, -0.10, 0.40, 1.02, 1.14));      /* list */
  equipTunic.visible = equipArmor.visible = equipWeapon.visible = equipShield.visible = false;
  group.add(equipTunic, equipArmor, equipWeapon, equipShield);

  const ch = {
    group, eyes, tunicMat,
    equipG: { tunic: equipTunic, armor: equipArmor, weapon: equipWeapon, shield: equipShield },
    sleeveF, sleeveB, bootF, bootB,
    equip: {},

    setEquip(eq) {
      eq = eq || {};
      ch.equip = { ...eq };
      const tOn = !!eq.tunic;
      equipTunic.visible = tOn;
      sleeveF.visible = sleeveB.visible = tOn;
      if (tOn) tunicMat.color.set(eq.tunic);
      const aOn = !!eq.armor;
      equipArmor.visible = aOn;
      bootF.visible = bootB.visible = aOn;
      eyes.visible = !aOn;                    /* helm menutup mata */
      equipWeapon.visible = !!eq.weapon;
      equipShield.visible = !!eq.shield;
      return ch;
    },
    setFacing(fx, fy) { group.rotation.y = Math.atan2(fx, fy); },
    setPosition(x, y) { group.position.x = x; group.position.z = y; },
    applyPose(swing, bob) {
      legF.position.z = swing;
      legB.position.z = -swing;
      armF.position.z = -swing * 0.7;
      armB.position.z = swing * 0.7;
      group.position.y = bob;
    },
    data: opts,
  };
  ch.setEquip(opts.equip || {});
  return ch;
}

/* ── bayangan datar di tanah ── */
function makeShadow() {
  const g = new THREE.CircleGeometry(0.4, 4);
  const m = new THREE.MeshBasicMaterial({
    color: "#140e08", transparent: true, opacity: 0.32,
    depthWrite: false,
  });
  const s = new THREE.Mesh(g, m);
  s.rotation.x = -Math.PI / 2;
  s.rotation.z = Math.PI / 4;               /* wajah diamond */
  s.position.y = 0.02;
  return s;
}

/* ═══════════ DUNIA → THREE ═══════════ */
const SKY = "#a9c8dd";

function buildGround() {
  const [x0, y0, x1, y1] = VX.MAP;
  const w = x1 - x0 + 1, d = y1 - y0 + 1;
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = d;
  const g = cv.getContext("2d");
  for (let j = y0; j <= y1; j++)
    for (let i = x0; i <= x1; i++) {
      g.fillStyle = groundColor(i, j);
      g.fillRect(i - x0, j - y0, 1, 1);
    }
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  const top = new THREE.MeshLambertMaterial({ map: tex });
  const dirt = new THREE.MeshLambertMaterial({ color: "#66513a" });
  const geo = new THREE.BoxGeometry(w, 0.8, d);
  const mats = [dirt, dirt, top, dirt, dirt, dirt];
  const mesh = new THREE.Mesh(geo, mats);
  mesh.position.set((x0 + x1 + 1) / 2, -0.4, (y0 + y1 + 1) / 2);
  return mesh;
}

/* node test tanpa DOM: pakai sel solid sebagai pengganti tekstur */
function buildGroundNode() {
  const [x0, y0, x1, y1] = VX.MAP;
  const w = x1 - x0 + 1, d = y1 - y0 + 1;
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, 0.8, d),
    new THREE.MeshLambertMaterial({ color: "#63814b" })
  );
  mesh.position.set((x0 + x1 + 1) / 2, -0.4, (y0 + y1 + 1) / 2);
  return mesh;
}

function buildVillageMeshes(scene) {
  const groups = new Map();               /* hex → [pos] */
  for (const { x, y, z, c } of shellCells()) {
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push([x, y, z]);
  }
  const m4 = new THREE.Matrix4();
  let total = 0;
  for (const [hex, list] of groups) {
    const im = new THREE.InstancedMesh(UNIT, matFor(hex), list.length);
    for (let i = 0; i < list.length; i++) {
      const [x, y, z] = list[i];
      m4.makeTranslation(x + 0.5, z + 0.5, y + 0.5);
      im.setMatrixAt(i, m4);
      const jit = 1 + (ihash(x * 7.3 + y * 13.1 + z * 3.7) - 0.5) * 0.13;
      im.setColorAt(i, new THREE.Color(jit, jit, jit));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    scene.add(im);
    total += list.length;
  }
  return total;
}

/* ═══════════ KAMERA ISOMETRIK ═══════════
 * Arah (1,1,1): azimuth 45°, elevasi 35.26° → proyeksi 2:1 persis
 * seperti renderer lama (sx ∝ x−y, sy ∝ (x+y)/2 − z).
 */
function createIsoCamera(aspect) {
  const FS = 16;   /* tinggi frustum dalam satuan dunia */
  const cam = new THREE.OrthographicCamera(
    -FS * aspect / 2, FS * aspect / 2, FS / 2, -FS / 2, 0.1, 220);
  return cam;
}
function placeCam(cam, tx, ty, tz, dist = 60) {
  const k = dist / Math.sqrt(3);
  cam.position.set(tx + k, ty + k, tz + k);
  cam.lookAt(tx, ty, tz);
}
function setCamAspect(cam, aspect) {
  const FS = 16;
  cam.left = -FS * aspect / 2; cam.right = FS * aspect / 2;
  cam.top = FS / 2; cam.bottom = -FS / 2;
  cam.updateProjectionMatrix();
}

/* ═══════════ ANIMASI ═══════════ */
const ANIM_FPS = { idle: 6, walk: 10, run: 14 };
function stepAnim(e, dt) {
  const fps = ANIM_FPS[e.anim] || 6;
  e.at += dt;
  if (e.at >= 1 / fps) {
    e.at -= 1 / fps;
    e.frame = ((e.frame || 0) + 1) % (e.anim === "idle" ? 4 : 6);
  }
}
function poseOf(e) {
  const idle = !e.anim || e.anim === "idle";
  const maxF = idle ? 4 : 6;
  const ph = (((e.frame || 0) % maxF) / maxF) * Math.PI * 2;
  const run = e.anim === "run";
  const walking = e.anim === "walk" || run;
  const swing = walking ? Math.sin(ph) * (run ? 0.26 : 0.17) : 0;
  const bob = idle ? Math.sin(ph) * 0.015
    : Math.abs(Math.sin(ph)) * (run ? 0.09 : 0.045);
  return { swing, bob };
}

/* ═══════════ GAME (murni three.js — bisa diuji headless) ═══════════ */
function createGame(opts = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 50, 130);

  scene.add(new THREE.HemisphereLight(0xdfeeff, 0x8a7a5a, 1.0));
  const sun = new THREE.DirectionalLight(0xfff2dd, 1.35);
  sun.position.set(18, 30, 10);
  scene.add(sun);
  const forge = new THREE.PointLight(0xff9a3c, 14, 6, 2);
  forge.position.set(14.5, 1.2, 5.05);
  scene.add(forge);

  scene.add(typeof document !== "undefined" ? buildGround() : buildGroundNode());
  const voxCount = buildVillageMeshes(scene);

  /* ── player: MULAI TELANJANG ── */
  const playerChar = createCharacter({ equip: {} });
  const playerShadow = makeShadow();
  scene.add(playerChar.group, playerShadow);
  const player = {
    x: 4.5, y: 7.6, dir: [1, 0],
    anim: "idle", frame: 0, at: 0, moving: false, equip: {},
    char: playerChar,
  };

  /* ── NPC berbaju (tunic warna klan) ── */
  const npcs = VOX_NPCS.map((n) => {
    const char = createCharacter({ ...n, equip: n.equip });
    const shadow = makeShadow();
    scene.add(char.group, shadow);
    return {
      ...n, char, shadow,
      anim: "idle", frame: 0, at: 0, dir: [-1, 0],
      tx: n.x, ty: n.y, pause: Math.random() * 2 + 0.5,
    };
  });

  /* ── penanda quest (inting kuning di atas Reinhardt) ── */
  const marker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.15),
    new THREE.MeshBasicMaterial({ color: "#ffd94a" })
  );
  scene.add(marker);
  const questNpc = npcs.find((n) => n.marker === "quest") || npcs[0];

  /* ── asap cerobong ── */
  const SMOKE_ANCHORS = [
    [4.5, 8, 3.5], [10.5, 10, 2.5], [14.5, 8, 3.5], [6.5, 8, 10.5], [18.5, 8, 10.5],
  ]; /* three(x, y=tinggi voxel, z=y voxel) */
  const smokes = [];
  for (let i = 0; i < SMOKE_ANCHORS.length; i++) {
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.22),
        new THREE.MeshBasicMaterial({
          color: "#d6d4d0", transparent: true, opacity: 0.5, depthWrite: false,
        })
      );
      m.userData = { a: SMOKE_ANCHORS[i], k, i };
      scene.add(m);
      smokes.push(m);
    }
  }

  const cam = createIsoCamera(opts.aspect || 16 / 9);
  const camT = new THREE.Vector3(player.x, 0.4, player.y);
  placeCam(cam, camT.x, camT.y, camT.z);

  /* ── state UI ── */
  const keys = new Set();
  let mode = "world";
  let dlg = null;
  let near = null;
  let time = 0;

  function blocked(x, y) {
    if (x < -4 || x > 30 || y < -4 || y > 20) return true;
    for (const [a, b, c, d] of VOX_SOLIDS)
      if (x > a && x < c && y > b && y < d) return true;
    return false;
  }
  function nearestNpc() {
    let best = null, bd = 1.1;
    for (const n of npcs) {
      const d = Math.hypot(n.x - player.x, n.y - player.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  const game = {
    scene, cam, player, npcs, keys, voxCount,
    get mode() { return mode; },
    get dlg() { return dlg; },
    get near() { return near; },
    blocked, nearestNpc,

    toggleEq(slot) {
      if (slot === "tunic") player.equip.tunic = player.equip.tunic ? null : H.ROYAL;
      else player.equip[slot] = !player.equip[slot];
      player.char.setEquip(player.equip);
      return slot === "tunic" ? !!player.equip.tunic : !!player.equip[slot];
    },
    talk() {
      if (mode !== "world") return false;
      const n = nearestNpc();
      if (!n) return false;
      dlg = { name: n.name, role: n.role, lines: n.lines, i: 0 };
      mode = "dialogue";
      return true;
    },
    advanceDlg() {
      if (!dlg) return false;
      dlg.i++;
      if (dlg.i < dlg.lines.length) return true;
      dlg = null; mode = "world";
      return false;
    },

    update(dt) {
      time += dt;
      let mx = 0, my = 0;
      if (keys.has("w") || keys.has("arrowup")) my -= 1;
      if (keys.has("s") || keys.has("arrowdown")) my += 1;
      if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
      if (keys.has("d") || keys.has("arrowright")) mx += 1;
      const run = keys.has("shift");
      player.moving = mode === "world" && (mx !== 0 || my !== 0);
      if (player.moving) {
        const len = Math.hypot(mx, my);
        const sp = (run ? VX.speedRun : VX.speedWalk) * dt;
        const nx = player.x + (mx / len) * sp;
        const ny = player.y + (my / len) * sp;
        if (!blocked(nx, player.y)) player.x = nx;
        if (!blocked(player.x, ny)) player.y = ny;
        player.dir = mx !== 0 ? [Math.sign(mx), 0] : [0, Math.sign(my)];
        player.anim = run ? "run" : "walk";
      } else {
        player.anim = "idle";
      }

      for (const n of npcs) {
        if (mode !== "world") { n.anim = "idle"; stepAnim(n, dt); continue; }
        n.pause -= dt;
        const dx = n.tx - n.x, dy = n.ty - n.y;
        if (Math.abs(dx) + Math.abs(dy) > 0.06) {
          const sp = 1.4 * dt;
          if (Math.abs(dx) > 0.04) {
            n.x += Math.sign(dx) * Math.min(sp, Math.abs(dx));
            n.dir = [Math.sign(dx), 0];
          } else if (Math.abs(dy) > 0.04) {
            n.y += Math.sign(dy) * Math.min(sp, Math.abs(dy));
            n.dir = [0, Math.sign(dy)];
          }
          n.anim = "walk";
        } else {
          n.anim = "idle";
          if (n.pause <= 0) {
            n.pause = Math.random() * 2.5 + 1;
            const [a, b, c, d] = n.home;
            n.tx = a + Math.random() * (c - a);
            n.ty = b + Math.random() * (d - b);
          }
        }
        stepAnim(n, dt);
      }
      stepAnim(player, dt);

      /* ── terapkan pose & posisi ke mesh ── */
      const pp = poseOf(player);
      player.char.setPosition(player.x, player.y);
      player.char.setFacing(player.dir[0], player.dir[1]);
      player.char.applyPose(pp.swing, pp.bob);
      playerShadow.position.x = player.x;
      playerShadow.position.z = player.y;
      for (const n of npcs) {
        const np = poseOf(n);
        n.char.setPosition(n.x, n.y);
        n.char.setFacing(n.dir[0], n.dir[1]);
        n.char.applyPose(np.swing, np.bob);
        n.shadow.position.x = n.x;
        n.shadow.position.z = n.y;
      }

      /* ── penanda quest ── */
      marker.position.set(questNpc.x, 3.05 + Math.sin(time * 2.4) * 0.09, questNpc.y);
      marker.rotation.y += dt * 2;

      /* ── asap ── */
      for (const m of smokes) {
        const { a, k, i } = m.userData;
        const ph = (time * 0.35 + k * 0.25 + i * 0.17) % 1;
        m.position.set(
          a[0] + Math.sin(ph * 6 + i) * 0.15,
          a[1] + ph * 6,
          a[2]
        );
        const s = 1 + ph * 2.2;
        m.scale.set(s, s, s);
        m.material.opacity = 0.5 * (1 - ph);
      }

      /* ── bara forge berkedip ── */
      forge.intensity = 12 + Math.sin(time * 13) * 5;

      /* ── kamera ikut player (lerp) ── */
      camT.x += (player.x - camT.x) * Math.min(1, dt * 7);
      camT.z += (player.y - camT.z) * Math.min(1, dt * 7);
      placeCam(cam, camT.x, 0.4, camT.z);

      near = mode === "world" ? nearestNpc() : null;
    },
  };
  return game;
}

/* ═══════════ BOOTSTRAP BROWSER ═══════════ */
if (typeof document !== "undefined") {
  (function bootstrap() {
    const canvas = document.getElementById("game");
    const stage = document.getElementById("stage");
    const el = (id) => document.getElementById(id);

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    } catch (err) {
      stage.insertAdjacentHTML("beforeend",
        '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#141c12;color:#ffd98a;font-size:13px;text-align:center;padding:20px">WebGL tidak tersedia di browser ini.</div>');
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const game = createGame();
    const { scene, cam, player, npcs } = game;

    function resize() {
      const w = stage.clientWidth || 512, h = stage.clientHeight || 288;
      renderer.setSize(w, h, false);
      setCamAspect(cam, w / h);
      placeCam(cam, player.x, 0.4, player.y);
    }
    resize();
    window.addEventListener("resize", resize);

    /* ── panel equipment ── */
    const EQ_SLOTS = ["tunic", "armor", "weapon", "shield"];
    function syncEq() {
      for (const slot of EQ_SLOTS) {
        const b = el("eq-" + slot);
        if (!b) continue;
        const on = slot === "tunic" ? !!player.equip.tunic : !!player.equip[slot];
        if (on) b.classList.add("on"); else b.classList.remove("on");
      }
    }
    for (const slot of EQ_SLOTS) {
      const b = el("eq-" + slot);
      if (b) b.addEventListener("click", () => { game.toggleEq(slot); syncEq(); });
    }

    /* ── dialog ── */
    function syncDlg() {
      const d = game.dlg;
      if (d) {
        el("dlgName").innerHTML = `${d.name}<span class="role">${d.role || ""}</span>`;
        el("dlgText").textContent = d.lines[d.i];
        el("dlg").classList.remove("hidden");
      } else {
        el("dlg").classList.add("hidden");
      }
    }

    /* ── keyboard ── */
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      if (game.mode === "dialogue") {
        if (k === "e" || k === " " || k === "enter") { game.advanceDlg(); syncDlg(); }
        return;
      }
      game.keys.add(k);
      if (k === "1" || k === "2" || k === "3" || k === "4") {
        game.toggleEq({ 1: "tunic", 2: "armor", 3: "weapon", 4: "shield" }[k]);
        syncEq();
      }
      if (k === "e") { game.talk(); syncDlg(); }
    });
    window.addEventListener("keyup", (e) => game.keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => game.keys.clear());

    /* ── loop ── */
    const label = el("label"), prompt = el("prompt");
    const v3 = new THREE.Vector3();
    let last = performance.now();

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      game.update(dt);
      renderer.render(scene, cam);

      /* label nama NPC (proyeksi kamera → piksel stage) */
      const near = game.near;
      if (near) {
        const rect = stage.getBoundingClientRect();
        v3.set(near.x, 3.0, near.y).project(cam);
        label.innerHTML = `${near.name}<span class="sub">${near.role}</span>`;
        label.classList.remove("hidden");
        label.style.left = ((v3.x * 0.5 + 0.5) * rect.width) + "px";
        label.style.top = ((-v3.y * 0.5 + 0.5) * rect.height - 6) + "px";
        prompt.innerHTML = `<kbd>E</kbd>Bicara — ${near.name}`;
        prompt.classList.remove("hidden");
      } else {
        label.classList.add("hidden");
        prompt.classList.add("hidden");
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();
}

export { THREE, VX, VOX_NPCS, VOX_SOLIDS, H, shellCells, groundColor,
  createCharacter, createGame, createIsoCamera, placeCam, setCamAspect };
