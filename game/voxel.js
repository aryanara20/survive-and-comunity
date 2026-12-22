/* ═══════════ STEINBACH — VIEW ISOMETRIK 3D VOXEL ═══════════
 * Desa dibangun dari kubus voxel 1×1×1 (proyeksi 2:1, Z=16px),
 * diurutkan kedalaman x+y+z (painter), ground di-bake sekali.
 * Bootstrap browser hanya jalan jika ada `document` (test headless aman).
 */

const VX = {
  HW: 16, HH: 8, ZH: 16,          /* setengah lebar, setengah tinggi, tinggi voxel */
  speedWalk: 2.8, speedRun: 4.6,
  MAP: [-8, -6, 33, 22],           /* rect ground: x0,y0,x1,y1 (inklusif) */
};

/* ── warna & shading ── */
function hexRGB(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function shade(hex, f) {
  const [r, g, b] = hexRGB(hex);
  const m = (c) => Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f));
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
function ihash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/* ── proyeksi isometrik (z dalam satuan voxel) ── */
function proj(x, y, z) {
  return [(x - y) * VX.HW, (x + y) * VX.HH - (z || 0) * VX.ZH];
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

/* ═══════════ GROUND (di-bake sekali) ═══════════ */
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

function makeCanvas(w, h) {
  if (typeof createCanvas === "function") { const c = createCanvas(w, h); return c; }
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

function bakeGround() {
  const [gx0, gy0, gx1, gy1] = VX.MAP;
  /* batas dunia pada proyeksi */
  let minSx = 1e9, maxSx = -1e9, minSy = 1e9, maxSy = -1e9;
  for (const [cx, cy] of [[gx0, gy0], [gx1 + 1, gy0], [gx0, gy1 + 1], [gx1 + 1, gy1 + 1]]) {
    const p = proj(cx, cy, 0);
    minSx = Math.min(minSx, p[0]); maxSx = Math.max(maxSx, p[0]);
    minSy = Math.min(minSy, p[1]); maxSy = Math.max(maxSy, p[1]);
  }
  minSx -= 16; maxSx += 16; minSy -= 8; maxSy += 16 + 2 * VX.ZH;
  const M = 6;
  const w = maxSx - minSx + M * 2, h = maxSy - minSy + M * 2;
  const ox = -minSx + M, oy = -minSy + M;
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;

  const P = (x, y) => { const p = proj(x, y, 0); return [p[0] + ox, p[1] + oy]; };
  const topFace = (i, j, col) => {
    const a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1);
    fillPoly(g, [a, b, d, e], col);
  };
  const band = (p0, p1, col) =>   /* muka tegak 1 tinggi dari tepi p0→p1 */
    fillPoly(g, [p0, p1, [p1[0], p1[1] + VX.ZH], [p0[0], p0[1] + VX.ZH]], col);

  for (let j = gy0; j <= gy1; j++)
    for (let i = gx0; i <= gx1; i++)
      topFace(i, j, groundColor(i, j));

  /* tepi chunk: lapisan tanah + batu (sisi +x & +y yang tampak) */
  for (let j = gy0; j <= gy1; j++) {
    if (true) { /* sisi +x hanya di batas timur */
      const a = P(gx1 + 1, j), b = P(gx1 + 1, j + 1);
      band(a, b, "#6e5238");
      fillPoly(g, [[a[0], a[1] + VX.ZH], [b[0], b[1] + VX.ZH],
                   [b[0], b[1] + 2 * VX.ZH], [a[0], a[1] + 2 * VX.ZH]], "#57575c");
    }
  }
  for (let i = gx0; i <= gx1; i++) {
    const a = P(i, gy1 + 1), b = P(i + 1, gy1 + 1);
    band(a, b, "#6e5238");
    fillPoly(g, [[a[0], a[1] + VX.ZH], [b[0], b[1] + VX.ZH],
                 [b[0], b[1] + 2 * VX.ZH], [a[0], a[1] + 2 * VX.ZH]], "#57575c");
  }
  return { c, ox, oy };
}

/* ═══════════ LIST VOXEL (urut kedalaman, pra-kalkulasi warna) ═══════════ */
const VOX_LIST = [];
{
  for (const [key, base] of vox) {
    const [x, y, z] = key.split(",").map(Number);
    let f = 0;
    if (!hasV(x, y, z + 1)) f |= 1;        /* atas */
    if (!hasV(x, y + 1, z)) f |= 2;        /* sisi kiri (+y) */
    if (!hasV(x + 1, y, z)) f |= 4;        /* sisi kanan (+x) */
    if (!f) continue;                       /* tersembunyi penuh */
    /* variasi warna halus per voxel → tekstur blok (dari HEX, bukan string rgb) */
    const jit = (ihash(x * 7.3 + y * 13.1 + z * 3.7) - 0.5) * 0.13;
    const [r0, g0, b0] = hexRGB(base).map((c) => Math.max(0, Math.min(255, c * (1 + jit))));
    const mx = (f) => {
      const t = (c) => Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f));
      return `rgb(${t(r0)},${t(g0)},${t(b0)})`;
    };
    const p = proj(x, y, z + 1);
    VOX_LIST.push({
      k: x + y + z, x, y, z, f,
      sx: p[0], sy: p[1],
      ct: mx(0.15), cl: mx(-0.30), cr: mx(0),
    });
  }
  VOX_LIST.sort((a, b) => a.k - b.k || a.x - b.x || a.y - b.y);
}

/* poligon dengan perluasan 0.7px dari centroid — menutup celah AA antar-bidang */
function fillPoly(ctx, pts, fill) {
  let cx = 0, cy = 0;
  for (const p of pts) { cx += p[0]; cy += p[1]; }
  cx /= pts.length; cy /= pts.length;
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < pts.length; i++) {
    const dx = pts[i][0] - cx, dy = pts[i][1] - cy;
    const len = Math.hypot(dx, dy) || 1;
    const ex = pts[i][0] + (dx / len) * 0.7, ey = pts[i][1] + (dy / len) * 0.7;
    if (i === 0) ctx.moveTo(ex, ey); else ctx.lineTo(ex, ey);
  }
  ctx.closePath(); ctx.fill();
}

/* ── gambar 1 voxel (offset muka tetap dari pojok atas) ── */
function drawVx(ctx, sx, sy, v) {
  if (v.f & 1)   /* atas */
    fillPoly(ctx, [[sx, sy], [sx + 16, sy + 8], [sx, sy + 16], [sx - 16, sy + 8]], v.ct);
  if (v.f & 2)   /* kiri (+y) */
    fillPoly(ctx, [[sx - 16, sy + 8], [sx, sy + 16], [sx, sy + 32], [sx - 16, sy + 24]], v.cl);
  if (v.f & 4)   /* kanan (+x) */
    fillPoly(ctx, [[sx + 16, sy + 8], [sx, sy + 16], [sx, sy + 32], [sx + 16, sy + 24]], v.cr);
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

/* ═══════════ MANUSIA VOXEL + SISTEM EQUIPMENT ═══════════
 * Tubuh dasar: telanjang (kulit + kain penutup). Equipment ditambahkan
 * sebagai kotak overlay yang muncul di tubuh saat di-equip.
 */
const H = {
  SKIN: "#e0ac69", HAIR: "#4a3524", CLOTH: "#6b4a2f", EYE: "#26262e",
  STEEL: "#b8b8c8", STEEL_L: "#dfe4ee", STEEL_D: "#767686",
  BOOT: "#4a3524", GRIP: "#4a3524", WOOD: "#7a5c3e", GOLD: "#d4a03c",
  ROYAL: "#566eb0",
};

const shCache = new Map();
function sh3(hex) {
  let v = shCache.get(hex);
  if (!v) {
    const [r, g, b] = hexRGB(hex);
    const m = (f) => {
      const t = (c) => Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f));
      return `rgb(${t(r)},${t(g)},${t(b)})`;
    };
    v = { ct: m(0.15), cl: m(-0.30), cr: m(0) };
    shCache.set(hex, v);
  }
  return v;
}

/* kubus dunia-nyata (bisa pecahan) → 3 muka tampak */
function drawBox3(ctx, O, b) {
  const P = (x, y, z) => { const q = proj(x, y, z); return [O[0] + q[0], O[1] + q[1]]; };
  const s = sh3(b.c);
  const { x0, y0, z0, x1, y1, z1 } = b;
  fillPoly(ctx, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], s.ct);
  fillPoly(ctx, [P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0)], s.cl);
  fillPoly(ctx, [P(x1, y0, z1), P(x1, y1, z1), P(x1, y1, z0), P(x1, y0, z0)], s.cr);
}

/* lokal (dx arah hadap) → dunia; k = kedalaman titik tengah */
function hb(e, bob, dx0, dx1, dy0, dy1, z0, z1, c, k, o) {
  const f = e.facing >= 0 ? 1 : -1;
  let x0 = e.x + f * dx0, x1 = e.x + f * dx1;
  if (x0 > x1) { const t = x0; x0 = x1; x1 = t; }
  const y0 = e.y + dy0, y1 = e.y + dy1;
  const kk = k !== undefined ? k
    : (x0 + x1) / 2 + (y0 + y1) / 2 + (z0 + z1) / 2 + bob;
  return { x0, y0, z0: z0 + bob, x1, y1, z1: z1 + bob, c, k: kk, o: o || 0 };
}

function humanParts(e, out) {
  const eq = e.equip || {};
  const idle = !e.anim || e.anim === "idle";
  const maxF = idle ? 4 : 6;
  const ph = (((e.frame || 0) % maxF) / maxF) * Math.PI * 2;
  const run = e.anim === "run";
  const walking = e.anim === "walk" || run;
  const swing = walking ? Math.sin(ph) * (run ? 0.26 : 0.17) : 0;
  const bob = idle ? Math.sin(ph) * 0.015
    : Math.abs(Math.sin(ph)) * (run ? 0.09 : 0.045);

  /* bayangan di tanah */
  out.push({ k: e.x + e.y - 0.05, o: 0, shadow: true, sx: e.x, sy: e.y });

  const B = (dx0, dx1, dy0, dy1, z0, z1, c, k, o) => {
    const p = hb(e, bob, dx0, dx1, dy0, dy1, z0, z1, c, k, o);
    out.push(p);
    return p;
  };

  /* ── kaki telanjang ── */
  const legF = B(swing - 0.17, swing + 0.17, 0.06, 0.36, 0, 0.92, H.SKIN);
  const legB = B(-swing - 0.17, -swing + 0.17, -0.36, -0.06, 0, 0.92, H.SKIN);
  /* kain penutup (bagian dasar tubuh) */
  const hips = B(-0.26, 0.26, -0.42, 0.42, 0.92, 1.24, H.CLOTH);
  /* dada telanjang */
  const torso = B(-0.25, 0.25, -0.39, 0.39, 1.24, 2.02, H.SKIN);
  /* lengan: depan (y+) memegang senjata, belakang (y−) di balik tubuh */
  const armF = B(-0.15 - swing * 0.7, 0.15 - swing * 0.7, 0.40, 0.66, 1.15, 1.92, H.SKIN);
  const armB = B(-0.15 + swing * 0.7, 0.15 + swing * 0.7, -0.66, -0.40, 1.15, 1.92, H.SKIN);
  /* kepala, rambut, mata (mata hanya bila tak ada helm) */
  const head = B(-0.31, 0.31, -0.31, 0.31, 2.02, 2.66, H.SKIN);
  B(-0.32, 0.32, -0.32, 0.32, 2.54, 2.68, H.HAIR, head.k, 1);
  if (!eq.armor) {
    B(0.30, 0.33, -0.16, -0.04, 2.28, 2.40, H.EYE);
    B(0.30, 0.33, 0.04, 0.16, 2.28, 2.40, H.EYE);
  }

  /* ── EQUIPMENT (overlay muncul saat di-equip) ── */
  if (eq.tunic) {
    /* baju/kemeja menutupi dada + pinggul + lengan atas */
    B(-0.27, 0.27, -0.41, 0.41, 0.92, 2.04, eq.tunic, Math.max(hips.k, torso.k), 1);
    B(-0.17 - swing * 0.7, 0.17 - swing * 0.7, 0.38, 0.68, 1.68, 1.94, eq.tunic, armF.k, 1);
    B(-0.17 + swing * 0.7, 0.17 + swing * 0.7, -0.68, -0.38, 1.68, 1.94, eq.tunic, armB.k, 1);
  }
  if (eq.armor) {
    /* zirah dada + tanduk bahu + helm + bot */
    B(-0.29, 0.29, -0.44, 0.44, 1.18, 2.06, H.STEEL, torso.k, 1);
    B(-0.22, 0.22, 0.38, 0.72, 1.94, 2.22, H.STEEL);
    B(-0.22, 0.22, -0.72, -0.38, 1.94, 2.22, H.STEEL);
    B(-0.35, 0.35, -0.35, 0.35, 2.10, 2.74, H.STEEL);
    B(0.34, 0.37, -0.22, 0.22, 2.28, 2.44, H.STEEL_D);   /* visor */
    B(swing - 0.19, swing + 0.19, 0.04, 0.38, 0, 0.34, H.BOOT, legF.k, 1);
    B(-swing - 0.19, -swing + 0.19, -0.38, -0.04, 0, 0.34, H.BOOT, legB.k, 1);
  }
  if (eq.weapon) {
    /* pedang tegak di tangan depan (y+) */
    const kMin = armF.k + 0.01;
    const sw = (dx0, dx1, dy0, dy1, z0, z1, c) => {
      const q = hb(e, bob, dx0, dx1, dy0, dy1, z0, z1, c);
      q.k = Math.max(q.k, kMin);
      out.push(q);
    };
    sw(0.06, 0.16, 0.49, 0.59, 1.02, 1.14, H.GOLD);        /* pommel */
    sw(0.06, 0.16, 0.47, 0.61, 1.14, 1.42, H.GRIP);        /* gagang */
    sw(0.05, 0.17, 0.34, 0.72, 1.42, 1.54, H.STEEL_D);     /* pelindung */
    sw(0.06, 0.16, 0.49, 0.59, 1.54, 2.62, H.STEEL_L);     /* bilah */
    sw(0.08, 0.14, 0.51, 0.57, 2.62, 2.74, H.STEEL);       /* ujung */
  }
  if (eq.shield) {
    /* perisai dipegang di depan (menonjol ke arah +x) */
    const kMin = armF.k + 0.01;
    const sh = (dx0, dx1, dy0, dy1, z0, z1, c, o) => {
      const q = hb(e, bob, dx0, dx1, dy0, dy1, z0, z1, c);
      q.k = Math.max(q.k, kMin);
      q.o = o || 0;
      out.push(q);
    };
    sh(0.26, 0.40, -0.16, 0.44, 0.96, 1.86, H.WOOD);       /* papan kayu */
    sh(0.40, 0.46, 0.08, 0.24, 1.30, 1.56, H.STEEL, 1);    /* boss besi */
    sh(0.40, 0.45, -0.10, 0.40, 1.02, 1.14, H.GOLD, 1);    /* list emas */
  }
}

function drawHumanItem(ctx, O, it) {
  if (it.shadow) {
    const p = proj(it.sx, it.sy, 0);
    const sx = O[0] + p[0], sy = O[1] + p[1];
    ctx.fillStyle = "rgba(20,14,8,0.32)";
    ctx.beginPath();
    ctx.moveTo(sx, sy - 5.5); ctx.lineTo(sx + 11, sy);
    ctx.lineTo(sx, sy + 5.5); ctx.lineTo(sx - 11, sy);
    ctx.closePath(); ctx.fill();
    return;
  }
  drawBox3(ctx, O, it);
}

function drawVxMarker(ctx, O, e, t) {
  const p = proj(e.x, e.y, 0);
  const sx = O[0] + p[0], sy = O[1] + p[1] - 52 + Math.sin(t * 0.006) * 2;
  ctx.fillStyle = "#241a12";
  ctx.fillRect(sx - 2, sy - 1, 5, 12);
  ctx.fillRect(sx - 2, sy + 12, 5, 5);
  ctx.fillStyle = "#ffd94a";
  ctx.fillRect(sx - 1, sy, 3, 10);
  ctx.fillRect(sx - 1, sy + 13, 3, 3);
}

/* ── asap cerobong ── */
const SMOKE_ANCHORS = [
  [4.5, 3.5, 8], [10.5, 2.5, 10], [14.5, 3.5, 8], [6.5, 10.5, 8], [18.5, 10.5, 8],
];
function drawVxSmoke(ctx, O, t) {
  for (let i = 0; i < SMOKE_ANCHORS.length; i++) {
    const [ax, ay, az] = SMOKE_ANCHORS[i];
    for (let k = 0; k < 4; k++) {
      const ph = (t * 0.001 + k * 0.25 + i * 0.17) % 1;
      const p = proj(ax + Math.sin(ph * 6 + i) * 0.15, ay, az + ph * 6);
      ctx.fillStyle = `rgba(214,212,208,${(0.5 * (1 - ph)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(O[0] + p[0], O[1] + p[1], 1.5 + ph * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/* ── cahaya (forge + obor) ── */
function drawVxGlow(ctx, O, t) {
  const f = Math.sin(t * 0.013) * 0.5 + 0.5;
  const spots = [
    [14.5, 5.05, 1, 11, 0.16 + f * 0.08],
    [6.5, 6.5, 2, 7, 0.14],
    [22.5, 8.5, 2, 7, 0.14],
  ];
  for (const [gx, gy, gz, r, a] of spots) {
    const p = proj(gx, gy, gz);
    ctx.fillStyle = `rgba(255,160,60,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(O[0] + p[0], O[1] + p[1], r, 0, Math.PI * 2);
    ctx.fill();
  }
  /* bara forge berkedip */
  const p = proj(14.5, 5.02, 1);
  ctx.fillStyle = f > 0.5 ? "#ffd98a" : "#ff9a3c";
  ctx.fillRect(O[0] + p[0] - 5, O[1] + p[1] - 4, 10, 7);
}

/* ═══════════ ORKESTRASI SCENE ═══════════ */
let groundBake = null;

function drawVoxelScene(ctx, O, t, state) {
  if (!groundBake) groundBake = bakeGround();
  ctx.drawImage(groundBake.c, O[0] - groundBake.ox, O[1] - groundBake.oy);

  const items = [];
  for (const e of state.entities) humanParts(e, items);
  items.sort((a, b) => (a.k - b.k) || (a.o - b.o));
  let ii = 0;
  const VW = 512, VH = 288;
  for (const v of VOX_LIST) {
    while (ii < items.length && items[ii].k <= v.k) {
      drawHumanItem(ctx, O, items[ii]);
      ii++;
    }
    const sx = O[0] + v.sx, sy = O[1] + v.sy;
    if (sx < -40 || sx > VW + 40 || sy > VH + 40 || sy < -90) continue;
    drawVx(ctx, sx, sy, v);
  }
  while (ii < items.length) { drawHumanItem(ctx, O, items[ii]); ii++; }

  for (const e of state.entities)
    if (e.marker === "quest" && state.showMarkers !== false) drawVxMarker(ctx, O, e, t);
  drawVxSmoke(ctx, O, t);
  drawVxGlow(ctx, O, t);
}

/* ═══════════ BOOTSTRAP BROWSER ═══════════ */
if (typeof document !== "undefined") {
  (function bootstrap() {
    const VW = 512, VH = 288;
    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const stage = document.getElementById("stage");

    /* PLAYER MULAI TELANJANG — equipment muncul saat di-equip (tombol 1-4) */
    const player = {
      x: 4.5, y: 7.6, facing: 1,
      anim: "idle", frame: 0, at: 0, moving: false, equip: {},
    };
    const npcs = VOX_NPCS.map((n) => ({
      ...n, anim: "idle", frame: 0, at: 0, facing: -1,
      tx: n.x, ty: n.y, pause: Math.random() * 2 + 0.5,
    }));
    const state = { entities: [player, ...npcs], showMarkers: true };

    /* ── panel equipment ── */
    const EQ_SLOTS = ["tunic", "armor", "weapon", "shield"];
    const eqBtns = {};
    for (const slot of EQ_SLOTS) eqBtns[slot] = document.getElementById("eq-" + slot);
    function toggleEq(slot) {
      if (slot === "tunic") player.equip.tunic = player.equip.tunic ? null : H.ROYAL;
      else player.equip[slot] = !player.equip[slot];
      const on = slot === "tunic" ? !!player.equip.tunic : !!player.equip[slot];
      const b = eqBtns[slot];
      if (b) { if (on) b.classList.add("on"); else b.classList.remove("on"); }
    }
    for (const slot of EQ_SLOTS) {
      const b = eqBtns[slot];
      if (b) b.addEventListener("click", () => toggleEq(slot));
    }

    const keys = new Set();
    let cam = null;
    let mode = "world";
    let dlg = null;

    function blocked(x, y) {
      if (x < -4 || x > 30 || y < -4 || y > 20) return true;
      for (const [a, b, c, d] of VOX_SOLIDS)
        if (x > a && x < c && y > b && y < d) return true;
      return false;
    }

    const el = (id) => document.getElementById(id);
    function openDlg(name, role, lines) {
      dlg = { name, role, lines, i: 0 };
      mode = "dialogue";
      el("dlg").classList.remove("hidden");
      showLine();
    }
    function showLine() {
      el("dlgName").innerHTML = `${dlg.name}<span class="role">${dlg.role || ""}</span>`;
      el("dlgText").textContent = dlg.lines[dlg.i];
    }
    function advDlg() {
      dlg.i++;
      if (dlg.i < dlg.lines.length) { showLine(); return; }
      el("dlg").classList.add("hidden");
      dlg = null; mode = "world";
    }

    function nearestNpc() {
      let best = null, bd = 1.1;
      for (const n of npcs) {
        const d = Math.hypot(n.x - player.x, n.y - player.y);
        if (d < bd) { bd = d; best = n; }
      }
      return best;
    }

    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      if (mode === "dialogue") {
        if (k === "e" || k === " " || k === "enter") advDlg();
        return;
      }
      keys.add(k);
      if (mode === "world") {
        if (k === "1") toggleEq("tunic");
        else if (k === "2") toggleEq("armor");
        else if (k === "3") toggleEq("weapon");
        else if (k === "4") toggleEq("shield");
      }
      if (k === "e") {
        const n = nearestNpc();
        if (n) openDlg(n.name, n.role, n.lines);
      }
    });
    window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => keys.clear());

    const ANIM_FPS = { idle: 6, walk: 10, run: 14 };
    let last = performance.now();

    function stepAnim(e, dt) {
      const fps = ANIM_FPS[e.anim] || 6;
      e.at += dt;
      if (e.at >= 1 / fps) {
        e.at -= 1 / fps;
        e.frame = ((e.frame || 0) + 1) % (e.anim === "idle" ? 4 : 6);
      }
    }

    function update(dt) {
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
        if (mx !== 0) player.facing = mx > 0 ? 1 : -1;
        else player.facing = my > 0 ? -1 : 1;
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
            n.facing = dx > 0 ? 1 : -1;
          } else if (Math.abs(dy) > 0.04) {
            n.y += Math.sign(dy) * Math.min(sp, Math.abs(dy));
            n.facing = dy > 0 ? -1 : 1;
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

      const p = proj(player.x, player.y, 0);
      const target = [VW / 2 - p[0], 150 - p[1]];
      if (!cam) cam = target;
      cam[0] += (target[0] - cam[0]) * Math.min(1, dt * 7);
      cam[1] += (target[1] - cam[1]) * Math.min(1, dt * 7);

      const near = mode === "world" ? nearestNpc() : null;
      const lab = el("label");
      if (near) {
        lab.innerHTML = `${near.name}<span class="sub">${near.role}</span>`;
        lab.classList.remove("hidden");
        const pp = proj(near.x, near.y, 0);
        const rect = stage.getBoundingClientRect();
        lab.style.left = ((cam[0] + pp[0]) / VW * rect.width) + "px";
        lab.style.top = ((cam[1] + pp[1] - 42) / VH * rect.height) + "px";
      } else lab.classList.add("hidden");

      const pr = el("prompt");
      if (near) {
        pr.innerHTML = `<kbd>E</kbd>Bicara — ${near.name}`;
        pr.classList.remove("hidden");
      } else pr.classList.add("hidden");
    }

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      update(dt);
      ctx.fillStyle = "#141c12";
      ctx.fillRect(0, 0, VW, VH);
      drawVoxelScene(ctx, cam, now, state);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();
}
