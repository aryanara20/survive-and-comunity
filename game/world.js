/* ═══════════ STEINBACH — world build: desa & environment ═══════════
 * Semua fungsi murni menggambar ke context 2D (browser / node-canvas).
 * Koordinat dunia: lebar 2600px, garis tanah y=246, base bangunan y=247.
 * Layer: langit → pegunungan → hutan → palisade → jalan → pohon →
 *        bangunan → properti → partikel → (entitas) → tanaman depan.
 */

const WORLD = {
  width: 2600,
  groundY: 246,
  baseY: 247,
  spawn: 380,
  gateBlock: 2232,
  tavernDoor: 476,
};

/* flag yang dikontrol main.js (build desa dsb.) */
const WORLD_FLAGS = { fence: false };

const PAL = {
  outline: "#241a12",
  stone: "#8a8375", stoneD: "#736c5c", stoneL: "#9a9385",
  plaster: "#d8c9a8", plasterD: "#c2b18d",
  beam: "#6b4a2f", beamD: "#543a24",
  thatch: "#c9a24b", thatchD: "#b08a3a", thatchL: "#d9b463",
  shingle: "#8f4f3a", shingleD: "#7a4230", shingleL: "#a35c44",
  wood: "#7a5c3e", woodD: "#5a4230", woodDD: "#453121",
  road: "#96714c", roadD: "#85633f", roadL: "#a58b66",
  grass: "#5d7a46", grassD: "#4f6b3b", grassDD: "#425c31",
  win: "#f2c66e", winD: "#d9a94f",
  forest: "#33513c", forestD: "#2a4533",
  mount1: "#7c8cab", mount2: "#66799c",
  fire: "#ff9a3c", fireL: "#ffd98a",
  gold: "#d4a03c",
  roofBlue: "#5f6b7a", roofBlueD: "#4e5a68",
  white: "#e8dcc8",
};

/* ── util ─────────────────────────────────────────────── */
function whash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function bx(ctx, x, y, w, h, fill, line) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  if (line) {
    ctx.fillStyle = line;
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y + h - 1, w, 1);
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 1, y, 1, h);
  }
}

function tri(ctx, pts, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();
}

function circ(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function lerp(a, b, t) { return a + (b - a) * t; }

/* ── elemen kecil ─────────────────────────────────────── */
function drawWindow(ctx, x, y, w, h) {
  bx(ctx, x, y, w, h, PAL.win, PAL.beam);
  ctx.fillStyle = PAL.beam;
  ctx.fillRect(x + ((w / 2) | 0), y, 1, h);
  ctx.fillRect(x, y + ((h / 2) | 0), w, 1);
  ctx.fillStyle = PAL.winD;
  ctx.fillRect(x + 1, y + h - 3, 3, 2);
}

function drawDoor(ctx, x, h, arch) {
  bx(ctx, x, 247 - h, 14, h, "#5a3d26", PAL.beam);
  if (arch) {
    ctx.fillStyle = PAL.beam;
    ctx.fillRect(x + 2, 247 - h, 10, 1);
  }
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(x + 11, 247 - h + 7, 2, 2);
  ctx.fillStyle = PAL.stoneD;
  ctx.fillRect(x - 2, 247, 18, 2); /* anak tangga */
}

function drawSign(ctx, x, y, w, h) {
  /* papan gantung rusa emas — Wirtshaus */
  ctx.fillStyle = PAL.beam;
  ctx.fillRect(x, y - 6, 10, 2);
  bx(ctx, x + 8, y - 4, 2, 4, PAL.beamD);
  bx(ctx, x + 8, y, w, h, "#4e3826", PAL.beamD);
  /* plakat emas + rusa */
  bx(ctx, x + 11, y + 2, w - 6, h - 4, PAL.gold, PAL.beamD);
  const gx = x + 13, gy = y + 4;
  ctx.fillStyle = "#7a4a26";
  ctx.fillRect(gx, gy + 3, 5, 2);          /* badan */
  ctx.fillRect(gx + 1, gy + 5, 1, 1);      /* kaki */
  ctx.fillRect(gx + 4, gy + 5, 1, 1);
  ctx.fillRect(gx + 5, gy + 1, 2, 2);      /* kepala */
  ctx.fillRect(gx + 5, gy, 1, 1);          /* tanduk */
  ctx.fillRect(gx + 7, gy, 1, 1);
}

function drawTorch(ctx, x, t, i) {
  bx(ctx, x, 224, 2, 22, PAL.woodD);
  bx(ctx, x - 1, 222, 4, 3, "#3a2f28");
  const f = Math.sin(t * 0.012 + i * 2.1);
  const h = 5 + Math.round(f * 1.5);
  ctx.fillStyle = PAL.fire;
  ctx.fillRect(x - 1, 222 - h, 4, h);
  ctx.fillStyle = PAL.fireL;
  ctx.fillRect(x, 222 - h + 1, 2, Math.max(2, h - 3));
  ctx.fillStyle = "rgba(255,170,70,0.18)";
  ctx.beginPath();
  ctx.arc(x + 1, 220 - h, 9 + f, 0, Math.PI * 2);
  ctx.fill();
}

function dBeam(ctx, x0, y0, x1, y1, color, th) {
  /* balok diagonal tangga (pixel) */
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  ctx.fillStyle = color;
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(lerp(x0, x1, i / steps));
    const y = Math.round(lerp(y0, y1, i / steps));
    ctx.fillRect(x, y, th, th);
  }
}

/* ── atap ─────────────────────────────────────────────── */
function thatchRoof(ctx, x, w, wallTop, roofH, dark) {
  const eaveY = wallTop + 3;
  const ridgeY = wallTop - roofH + 3;
  const over = 7, inset = 16;
  const edgeL = (y) => lerp(x - over, x + inset, (eaveY - y) / roofH);
  const edgeR = (y) => lerp(x + w + over, x + w - inset, (eaveY - y) / roofH);
  /* badan atap */
  tri(ctx, [
    [x - over, eaveY], [x + w + over, eaveY],
    [x + w - inset, ridgeY], [x + inset, ridgeY],
  ], dark ? PAL.thatchD : PAL.thatch);
  /* tekstur baris */
  for (let y = eaveY - 4; y > ridgeY + 2; y -= 5) {
    ctx.fillStyle = dark ? "#9c7a33" : PAL.thatchD;
    ctx.fillRect(Math.round(edgeL(y)), y, Math.round(edgeR(y) - edgeL(y)), 2);
  }
  /* punggungan + bayangan eave */
  ctx.fillStyle = dark ? "#8a6a2c" : PAL.thatchD;
  ctx.fillRect(x + inset - 2, ridgeY - 2, w - inset * 2 + 4, 3);
  ctx.fillStyle = "rgba(60,40,20,0.45)";
  ctx.fillRect(x - over, eaveY - 1, w + over * 2, 3);
}

function shingleRoof(ctx, x, w, wallTop, roofH) {
  const eaveY = wallTop + 3;
  const ridgeY = wallTop - roofH + 3;
  const over = 7, inset = 14;
  const edgeL = (y) => lerp(x - over, x + inset, (eaveY - y) / roofH);
  const edgeR = (y) => lerp(x + w + over, x + w - inset, (eaveY - y) / roofH);
  tri(ctx, [
    [x - over, eaveY], [x + w + over, eaveY],
    [x + w - inset, ridgeY], [x + inset, ridgeY],
  ], PAL.shingle);
  for (let y = eaveY - 3; y > ridgeY + 2; y -= 4) {
    ctx.fillStyle = PAL.shingleD;
    ctx.fillRect(Math.round(edgeL(y)), y, Math.round(edgeR(y) - edgeL(y)), 1);
  }
  ctx.fillStyle = PAL.shingleL;
  ctx.fillRect(x + inset - 2, ridgeY - 2, w - inset * 2 + 4, 3);
  ctx.fillStyle = "rgba(40,20,14,0.5)";
  ctx.fillRect(x - over, eaveY - 1, w + over * 2, 3);
}

/* ═══════════ LAYER BELAKANG (screen space) ═══════════ */
function drawWorldBack(ctx, cam, t) {
  /* langit golden hour */
  const g = ctx.createLinearGradient(0, 0, 0, 200);
  g.addColorStop(0, "#5d82b5");
  g.addColorStop(0.55, "#93a8c4");
  g.addColorStop(1, "#e8c895");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 230);

  /* matahari */
  const sx = 430 - cam * 0.04;
  ctx.fillStyle = "rgba(255,233,184,0.28)";
  ctx.beginPath(); ctx.arc(sx, 56, 24, 0, Math.PI * 2); ctx.fill();
  circ(ctx, sx, 56, 13, "#ffe9b8");

  /* burung */
  for (let i = 0; i < 3; i++) {
    const bx0 = ((t * (4 + i) * 0.01 + i * 170 - cam * 0.06) % 640 + 640) % 640 - 60;
    const by = 62 + i * 14 + Math.sin(t * 0.002 + i) * 4;
    ctx.fillStyle = "#3a4256";
    ctx.fillRect(bx0, by, 4, 1);
    ctx.fillRect(bx0 - 2, by - 1, 2, 1);
    ctx.fillRect(bx0 + 4, by - 1, 2, 1);
  }

  /* awan pixel */
  const clouds = [[90, 40, 1], [310, 26, 1.3], [480, 52, 0.8]];
  for (const [cx0, cy, s] of clouds) {
    const x = ((cx0 + t * 1.6 * s - cam * 0.09) % 700 + 700) % 700 - 90;
    const y = cy;
    ctx.fillStyle = "#efe6d2";
    ctx.fillRect(x, y, 34 * s, 7 * s);
    ctx.fillRect(x + 8 * s, y - 5 * s, 18 * s, 6 * s);
    ctx.fillRect(x + 20 * s, y - 2 * s, 12 * s, 4 * s);
    ctx.fillStyle = "#d9cfba";
    ctx.fillRect(x, y + 7 * s, 34 * s, 2 * s);
  }

  /* padang kering di kejauhan (terlihat lewat gerbang) */
  ctx.fillStyle = "#b0a675";
  ctx.fillRect(0, 199, 512, 41);
  ctx.fillStyle = "#a29a6a";
  ctx.fillRect(0, 228, 512, 3);

  /* pegunungan jauh */
  drawRidge(ctx, cam * 0.25, 199, 44, 0.0045, 0.013, 1.7, PAL.mount1, 123);
  /* pegunungan dekat */
  drawRidge(ctx, cam * 0.35, 199, 34, 0.006, 0.017, 3.1, PAL.mount2, 77);

  /* garis hutan */
  drawForest(ctx, cam * 0.5, 200, PAL.forest, 41, 13);
  drawForest(ctx, cam * 0.56, 206, PAL.forestD, 89, 10);
}

function drawRidge(ctx, off, base, amp, f1, f2, ph, color, seed) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, base);
  for (let x = 0; x <= 512; x += 3) {
    const wx = x + off;
    const h = amp * (0.55 + 0.45 * Math.sin(wx * f1 + ph)) +
              amp * 0.4 * Math.sin(wx * f2 + ph * 2) +
              whash(Math.floor(wx / 40) + seed) * 8;
    ctx.lineTo(x, base - Math.max(6, h));
  }
  ctx.lineTo(512, base);
  ctx.closePath();
  ctx.fill();
}

function drawForest(ctx, off, base, color, seed, amp) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, base + 8);
  for (let x = 0; x <= 512; x += 6) {
    const wx = x + off;
    const h = 8 + whash(Math.floor(wx / 7) + seed) * amp +
              4 * Math.sin(wx * 0.03 + seed);
    ctx.lineTo(x, base - h);
  }
  ctx.lineTo(512, base + 8);
  ctx.closePath();
  ctx.fill();
}

/* ═══════════ PALISADE + GERBANG ═══════════ */
function drawPalisade(ctx) {
  const gapA = 2266, gapB = 2404;
  for (let wx = 0; wx < WORLD.width; wx += 10) {
    if (wx > gapA - 12 && wx < gapB) continue;
    const alt = ((wx / 10) | 0) % 2 === 0;
    const top = 198 + Math.round(whash(wx) * 3);
    bx(ctx, wx, top, 9, 247 - top, alt ? PAL.wood : "#6e5238", PAL.woodDD);
    tri(ctx, [[wx, top], [wx + 4.5, top - 6], [wx + 9, top]],
        alt ? PAL.wood : "#6e5238");
  }
  /* balok horizontal */
  ctx.fillStyle = PAL.woodD;
  ctx.fillRect(0, 214, gapA - 12, 4);
  ctx.fillRect(gapB, 214, WORLD.width - gapB, 4);

  /* menara jaga kiri & kanan */
  drawTower(ctx, 2240);
  drawTower(ctx, 2400);

  /* palang gerbang (tertutup — Bab 2) */
  dBeam(ctx, 2290, 246, 2352, 204, PAL.woodD, 4);
  dBeam(ctx, 2380, 246, 2318, 204, "#6b5133", 4);
  ctx.fillStyle = PAL.woodDD;
  ctx.fillRect(2330, 222, 8, 8); /* ikatan tengah */
}

function drawTower(ctx, x) {
  bx(ctx, x, 168, 30, 79, PAL.stone, PAL.stoneD);
  ctx.fillStyle = PAL.stoneL;
  ctx.fillRect(x + 2, 170, 4, 74);
  ctx.fillStyle = PAL.stoneD;
  for (let y = 178; y < 244; y += 10) ctx.fillRect(x + 1, y, 28, 1);
  /* jendela anak panah */
  bx(ctx, x + 13, 186, 4, 12, "#2c2419");
  /* atap */
  tri(ctx, [[x - 4, 170], [x + 34, 170], [x + 15, 146]], PAL.shingle);
  ctx.fillStyle = PAL.shingleD;
  ctx.fillRect(x - 4, 169, 38, 2);
  tri(ctx, [[x + 13, 148], [x + 17, 148], [x + 15, 140]], PAL.gold);
}

/* ═══════════ JALAN & RUMPUT ═══════════ */
function drawGround(ctx) {
  /* rumput belakang */
  ctx.fillStyle = PAL.grass;
  ctx.fillRect(0, 238, WORLD.width, 9);
  ctx.fillStyle = PAL.grassD;
  ctx.fillRect(0, 244, WORLD.width, 3);
  /* jalan tanah */
  ctx.fillStyle = PAL.road;
  ctx.fillRect(0, 247, WORLD.width, 41);
  ctx.fillStyle = PAL.roadD;
  ctx.fillRect(0, 247, WORLD.width, 2);
  /* bercak tanah */
  for (let wx = 0; wx < WORLD.width; wx += 24) {
    const h1 = whash(wx);
    if (h1 > 0.45) {
      ctx.fillStyle = h1 > 0.75 ? PAL.roadD : "#8f6c48";
      ctx.fillRect(wx + ((h1 * 17) | 0), 253 + ((h1 * 25) | 0),
                   10 + ((h1 * 14) | 0), 5);
    }
    if (h1 < 0.3) {
      ctx.fillStyle = PAL.roadL;
      ctx.fillRect(wx + 7, 262 + ((h1 * 60) | 0), 3, 2);
    }
  }
  /* semak di tepi jalan */
  for (let wx = 4; wx < WORLD.width; wx += 17) {
    if (whash(wx * 3) > 0.5) {
      ctx.fillStyle = PAL.grassD;
      ctx.fillRect(wx, 245, 1, 3);
      ctx.fillRect(wx + 2, 246, 1, 2);
    }
  }
}

/* ═══════════ POHON ═══════════ */
const TREES = [
  { x: 60, t: "pine" }, { x: 345, t: "birch" }, { x: 645, t: "pine" },
  { x: 893, t: "birch" }, { x: 1145, t: "pine" }, { x: 1335, t: "birch" },
  { x: 1625, t: "pine" }, { x: 1848, t: "birch" }, { x: 1985, t: "pine" },
  { x: 2155, t: "birch" }, { x: 2505, t: "pine" }, { x: 2565, t: "birch" },
];

function drawTree(ctx, tr) {
  const x = tr.x;
  if (tr.t === "pine") {
    bx(ctx, x - 2, 224, 5, 23, "#4a3524");
    tri(ctx, [[x - 14, 228], [x + 15, 228], [x + 1, 196]], "#3a5c3c");
    tri(ctx, [[x - 11, 212], [x + 12, 212], [x + 1, 184]], "#446944");
    tri(ctx, [[x - 8, 198], [x + 9, 198], [x + 1, 172]], "#4d754d");
    ctx.fillStyle = "#2e4a31";
    ctx.fillRect(x - 14, 227, 29, 2);
  } else {
    /* betina putih */
    bx(ctx, x - 2, 210, 5, 37, "#d8d4c8", "#8f8a7c");
    ctx.fillStyle = "#5a544a";
    ctx.fillRect(x - 1, 218, 3, 2);
    ctx.fillRect(x - 1, 230, 3, 2);
    ctx.fillRect(x + 1, 240, 2, 2);
    /* mahkota */
    circ(ctx, x, 202, 13, "#547a48");
    circ(ctx, x - 9, 208, 8, "#4a6e41");
    circ(ctx, x + 9, 208, 8, "#5d8752");
    circ(ctx, x + 3, 194, 8, "#5d8752");
    circ(ctx, x - 4, 197, 6, "#6a9660");
  }
}

/* ═══════════ BANGUNAN ═══════════ */
function drawHouseA(ctx, t) {          /* rumah petani kiri */
  const x = 140, w = 96, h = 74, top = 247 - h;
  bx(ctx, x, top, w, h, PAL.plaster, PAL.beamD);
  bx(ctx, x, 237, w, 10, PAL.stone, PAL.stoneD);      /* fondasi */
  ctx.fillStyle = PAL.beam;
  ctx.fillRect(x + 20, top, 4, h - 10);
  ctx.fillRect(x + 62, top, 4, h - 10);
  ctx.fillRect(x, top, w, 4);
  thatchRoof(ctx, x, w, top, 20);
  /* cerobong */
  bx(ctx, x + 66, top - 22, 12, 24, PAL.stone, PAL.stoneD);
  bx(ctx, x + 64, top - 24, 16, 4, PAL.stoneD);
  drawWindow(ctx, x + 8, top + 16, 11, 12);
  drawDoor(ctx, x + 42, 26, true);
  drawWindow(ctx, x + 74, top + 16, 11, 12);
}

function drawTavern(ctx, t) {          /* Wirtshaus Zum Goldenen Hirsch */
  const x = 430, w = 176;
  const lowerTop = 183, upperTop = 131;
  /* lantai bawah: batu */
  bx(ctx, x, lowerTop, w, 64, PAL.stone, PAL.stoneD);
  for (let y = lowerTop + 8; y < 247; y += 9)
    ctx.fillRect(x + 1, y, w - 2, 1);
  ctx.fillStyle = PAL.stoneL;
  ctx.fillRect(x + 3, lowerTop + 2, 5, 60);
  /* lantai atas: bilik kayu */
  bx(ctx, x + 4, upperTop, w - 8, lowerTop - upperTop, PAL.plaster, PAL.beamD);
  ctx.fillStyle = PAL.beam;
  ctx.fillRect(x + 4, upperTop, w - 8, 4);
  ctx.fillRect(x + 4, lowerTop - 4, w - 8, 4);
  for (let i = 0; i < 4; i++) ctx.fillRect(x + 20 + i * 40, upperTop, 4, lowerTop - upperTop);
  /* balok silang sederhana */
  ctx.fillRect(x + 24, upperTop + 12, 4, 14);
  ctx.fillRect(x + 104, upperTop + 12, 4, 14);
  /* atap */
  shingleRoof(ctx, x + 4, w - 8, upperTop, 26);
  /* cerobong */
  bx(ctx, x + 146, upperTop - 26, 14, 30, PAL.stone, PAL.stoneD);
  bx(ctx, x + 144, upperTop - 29, 18, 5, PAL.stoneD);
  /* jendela */
  drawWindow(ctx, x + 14, upperTop + 16, 13, 13);
  drawWindow(ctx, x + 74, upperTop + 16, 13, 13);
  drawWindow(ctx, x + 134, upperTop + 16, 13, 13);
  drawWindow(ctx, x + 14, lowerTop + 18, 13, 14);
  drawWindow(ctx, x + 134, lowerTop + 18, 13, 14);
  /* pintu utama */
  drawDoor(ctx, x + 46, 34, true);
  /* papan nama rusa emas */
  drawSign(ctx, x + 96, lowerTop - 2, 34, 16);
  /* lentera pintu */
  const fl = Math.sin(t * 0.01) > 0;
  bx(ctx, x + 68, lowerTop + 8, 5, 7, "#3a2f28");
  ctx.fillStyle = fl ? PAL.fireL : PAL.fire;
  ctx.fillRect(x + 69, lowerTop + 10, 3, 4);
  drawTorch(ctx, x + 4, t, 0);
}

function drawWell(ctx, t) {            /* sumur desa */
  const cx = 712;
  bx(ctx, cx - 12, 232, 24, 15, PAL.stone, PAL.stoneD);
  ctx.fillStyle = PAL.stoneD;
  ctx.fillRect(cx - 12, 238, 24, 1);
  ctx.fillStyle = "#2c3540";
  ctx.fillRect(cx - 9, 233, 18, 5);    /* air */
  ctx.fillStyle = PAL.stoneL;
  ctx.fillRect(cx - 11, 232, 4, 14);
  /* tiang + atap */
  bx(ctx, cx - 11, 204, 3, 28, PAL.woodD);
  bx(ctx, cx + 8, 204, 3, 28, PAL.woodD);
  tri(ctx, [[cx - 16, 207], [cx + 16, 207], [cx, 192]], PAL.shingle);
  ctx.fillStyle = PAL.shingleD;
  ctx.fillRect(cx - 16, 206, 32, 2);
  /* ember */
  ctx.fillStyle = PAL.woodDD;
  ctx.fillRect(cx - 1, 210, 1, 8);
  bx(ctx, cx - 3, 218, 6, 5, PAL.wood, PAL.woodDD);
}

function drawStall(ctx, t) {           /* pasar */
  const x = 758, w = 76;
  bx(ctx, x, 224, 3, 23, PAL.woodD);
  bx(ctx, x + w - 3, 224, 3, 23, PAL.woodD);
  bx(ctx, x + 8, 232, w - 16, 15, "#8a6a45", PAL.woodDD); /* meja */
  /* kain peneduh garis */
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? "#e8dcc8" : "#a8403c";
    ctx.fillRect(x - 3 + i * 10, 214, 10, 9);
  }
  ctx.fillStyle = "#8a3530";
  ctx.fillRect(x - 3, 222, w + 6, 2);
  /* sayuran */
  const veg = ["#c04030", "#4f8a3a", "#e0a030", "#c04030", "#4f8a3a"];
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = veg[i];
    ctx.fillRect(x + 12 + i * 10, 227, 5, 4);
  }
  /* peti */
  bx(ctx, x - 12, 235, 12, 12, PAL.wood, PAL.woodDD);
  bx(ctx, x + w + 2, 237, 10, 10, PAL.wood, PAL.woodDD);
}

function drawSmithy(ctx, t) {          /* Schmiede Brandt */
  const x = 950, w = 116, top = 175;
  /* dinding belakang gelap (tampak terbuka) */
  bx(ctx, x, top, w, 72, "#3a2f28");
  ctx.fillStyle = "#4a3d31";
  ctx.fillRect(x + 2, top + 2, w - 4, 4);
  /* tiang depan */
  bx(ctx, x, top, 5, 72, PAL.wood, PAL.woodDD);
  bx(ctx, x + w - 5, top, 5, 72, PAL.wood, PAL.woodDD);
  bx(ctx, x + w / 2 - 2, top, 4, 72, PAL.woodD);
  /* atap genteng */
  shingleRoof(ctx, x, w, top, 18);
  /* tungku pembakar */
  bx(ctx, x + 66, 214, 34, 33, PAL.stone, PAL.stoneD);
  const f = Math.sin(t * 0.013) * 0.5 + 0.5;
  ctx.fillStyle = PAL.fire;
  ctx.fillRect(x + 72, 226, 20, 14 + Math.round(f * 3));
  ctx.fillStyle = PAL.fireL;
  ctx.fillRect(x + 76, 230, 11, 8 + Math.round(f * 3));
  ctx.fillStyle = "rgba(255,150,50,0.22)";
  ctx.beginPath(); ctx.arc(x + 82, 232, 22, 0, Math.PI * 2); ctx.fill();
  /* parang/bilah di dinding */
  ctx.fillStyle = "#9aa2b0";
  ctx.fillRect(x + 16, top + 16, 3, 18);
  ctx.fillRect(x + 26, top + 18, 3, 14);
  /* landasan di luar */
  bx(ctx, x + 24, 238, 9, 9, "#5a4632", PAL.woodDD);
  bx(ctx, x + 18, 233, 22, 6, "#4a4a55", "#33333c");
  ctx.fillStyle = "#4a4a55";
  ctx.fillRect(x + 36, 234, 6, 3);
  /* ember */
  bx(ctx, x + 96, 238, 9, 9, "#4a5560", "#333c44");
}

function drawHouseB(ctx, t) {          /* rumah tengah */
  const x = 1200, w = 88, h = 66, top = 247 - h;
  bx(ctx, x, top, w, h, PAL.plasterD, PAL.beamD);
  bx(ctx, x, 239, w, 8, PAL.stone, PAL.stoneD);
  ctx.fillStyle = PAL.beam;
  ctx.fillRect(x, top, w, 4);
  ctx.fillRect(x + 42, top, 4, h - 8);
  thatchRoof(ctx, x, w, top, 18, true);
  bx(ctx, x + 12, top - 20, 11, 22, PAL.stone, PAL.stoneD);
  drawWindow(ctx, x + 10, top + 14, 11, 12);
  drawDoor(ctx, x + 56, 25, true);
}

function drawChapel(ctx, t) {          /* Kapelle */
  const x = 1450, w = 72, h = 86, top = 247 - h;
  bx(ctx, x, top, w, h, "#9a948a", PAL.stoneD);
  ctx.fillStyle = PAL.stoneD;
  for (let y = top + 8; y < 247; y += 9) ctx.fillRect(x + 1, y, w - 2, 1);
  /* atap segitiga */
  tri(ctx, [[x - 5, top + 3], [x + w + 5, top + 3], [x + w / 2, top - 24]], PAL.roofBlue);
  ctx.fillStyle = PAL.roofBlueD;
  ctx.fillRect(x - 5, top + 2, w + 10, 3);
  /* lonceng */
  bx(ctx, x + w / 2 - 7, top - 12, 14, 12, "#8a8478", PAL.stoneD);
  bx(ctx, x + w / 2 - 3, top - 8, 6, 6, PAL.gold, "#8a6a2c");
  /* salib */
  ctx.fillStyle = PAL.white;
  ctx.fillRect(x + w / 2 - 1, top - 36, 3, 14);
  ctx.fillRect(x + w / 2 - 5, top - 32, 11, 3);
  /* pintu & jendela */
  drawDoor(ctx, x + w / 2 - 7, 30, true);
  bx(ctx, x + 12, top + 22, 8, 18, "#8fb8e0", PAL.stoneD);
  bx(ctx, x + w - 20, top + 22, 8, 18, "#8fb8e0", PAL.stoneD);
  ctx.fillStyle = PAL.stoneD;
  ctx.fillRect(x + 15, top + 22, 2, 18);
  ctx.fillRect(x + w - 17, top + 22, 2, 18);
  drawTorch(ctx, x - 10, t, 1);
}

function drawHouseC(ctx, t) {          /* rumah kanan */
  const x = 1700, w = 96, h = 72, top = 247 - h;
  bx(ctx, x, top, w, h, PAL.plaster, PAL.beamD);
  bx(ctx, x, 237, w, 10, PAL.stone, PAL.stoneD);
  ctx.fillStyle = PAL.beam;
  ctx.fillRect(x, top, w, 4);
  ctx.fillRect(x + 30, top, 4, h - 10);
  ctx.fillRect(x + 66, top, 4, h - 10);
  thatchRoof(ctx, x, w, top, 20);
  bx(ctx, x + 56, top - 22, 12, 24, PAL.stone, PAL.stoneD);
  bx(ctx, x + 54, top - 24, 16, 4, PAL.stoneD);
  drawWindow(ctx, x + 8, top + 16, 11, 12);
  drawWindow(ctx, x + 76, top + 16, 11, 12);
  drawDoor(ctx, x + 42, 26, true);
}

function drawNotice(ctx, t) {          /* papan pengumuman */
  const x = 1900;
  bx(ctx, x, 210, 4, 37, PAL.woodD);
  bx(ctx, x + 34, 210, 4, 37, PAL.woodD);
  bx(ctx, x - 4, 208, 46, 28, "#5c452c", PAL.woodDD);
  bx(ctx, x + 2, 213, 16, 18, PAL.white);
  bx(ctx, x + 22, 215, 14, 14, "#e0d4b8");
  ctx.fillStyle = "#6a6252";
  ctx.fillRect(x + 4, 217, 12, 1);
  ctx.fillRect(x + 4, 220, 12, 1);
  ctx.fillRect(x + 4, 223, 9, 1);
  ctx.fillRect(x + 24, 219, 10, 1);
  ctx.fillRect(x + 24, 222, 10, 1);
}

/* ═══════════ PROPERTI ═══════════ */
function drawFence(ctx, x, w) {
  for (let fx = x; fx <= x + w; fx += 16) bx(ctx, fx, 228, 3, 19, PAL.wood, PAL.woodDD);
  ctx.fillStyle = PAL.woodD;
  ctx.fillRect(x, 232, w + 3, 3);
  ctx.fillRect(x, 240, w + 3, 3);
}

function drawBarrel(ctx, x, y) {
  bx(ctx, x, y, 11, 15, PAL.wood, PAL.woodDD);
  ctx.fillStyle = PAL.woodDD;
  ctx.fillRect(x, y + 4, 11, 2);
  ctx.fillRect(x, y + 10, 11, 2);
  ctx.fillStyle = "#9a7a52";
  ctx.fillRect(x + 2, y + 1, 3, 12);
}

function drawCrate(ctx, x, y, s) {
  bx(ctx, x, y, s, s, PAL.wood, PAL.woodDD);
  ctx.fillStyle = PAL.woodDD;
  ctx.fillRect(x + 2, y + 2, s - 4, 1);
  ctx.fillRect(x + 2, y + s - 3, s - 4, 1);
}

function drawHay(ctx, x) {
  bx(ctx, x, 234, 18, 13, PAL.thatchL, "#a08038");
  ctx.fillStyle = "#b89444";
  ctx.fillRect(x + 3, 237, 12, 1);
  ctx.fillRect(x + 2, 241, 14, 1);
  ctx.fillRect(x + 5, 244, 9, 1);
}

function drawWoodpile(ctx, x) {
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 5 - (row > 1 ? 2 : 0); i++) {
      const lx = x + i * 9 + (row % 2) * 4, ly = 241 - row * 6;
      bx(ctx, lx, ly, 8, 6, PAL.wood, PAL.woodDD);
      ctx.fillStyle = "#c9a06a";
      ctx.fillRect(lx + 5, ly + 1, 3, 4);
    }
  }
}

function drawCart(ctx, x) {
  bx(ctx, x, 224, 34, 12, "#8a6a45", PAL.woodDD);
  ctx.fillStyle = PAL.woodDD;
  ctx.fillRect(x + 2, 227, 30, 1);
  /* roda */
  circ(ctx, x + 8, 240, 7, PAL.woodDD);
  circ(ctx, x + 8, 240, 3, "#9a7a52");
  circ(ctx, x + 27, 240, 7, PAL.woodDD);
  circ(ctx, x + 27, 240, 3, "#9a7a52");
  /* gagang */
  dBeam(ctx, x + 34, 228, x + 48, 236, PAL.woodD, 3);
  /* muatan */
  drawCrate(ctx, x + 6, 214, 10);
  ctx.fillStyle = "#4f8a3a";
  ctx.fillRect(x + 20, 218, 9, 6);
}

function drawProps(ctx, t) {
  drawFence(ctx, 40, 78);
  drawFence(ctx, 1636, 44);
  drawFence(ctx, 2178, 52);
  drawFence(ctx, 2452, 70);
  drawHay(ctx, 296);
  drawBarrel(ctx, 614, 232);
  drawBarrel(ctx, 628, 234);
  drawCrate(ctx, 644, 236, 11);
  drawCart(ctx, 856);
  drawBarrel(ctx, 1074, 233);
  drawCrate(ctx, 1088, 236, 11);
  drawWoodpile(ctx, 1786);
  drawBarrel(ctx, 2096, 233);
  drawTorch(ctx, 466, t, 2);
  drawTorch(ctx, 2226, t, 3);
  drawTorch(ctx, 1442, t, 4);
  /* slot bangunan: pagar (Mode Bangun Desa) */
  if (WORLD_FLAGS.fence) drawFence(ctx, 2050, 66);
}

/* ═══════════ PARTIKEL (asap cerobong, bara tempa) ═══════════ */
const SMOKE_ANCHORS = [[214, 146], [583, 98], [1217, 158], [1762, 150]];
const FORGE_ANCHOR = [1032, 224];
const PART = { smoke: [], sparks: [], acc: 0, sacc: 0 };

function updateWorldParticles(dt) {
  PART.acc += dt;
  if (PART.acc > 0.45) {
    PART.acc = 0;
    for (const [ax, ay] of SMOKE_ANCHORS) {
      PART.smoke.push({
        x: ax + (Math.random() * 4 - 2), y: ay,
        vx: -3 + Math.random() * 2, vy: -11 - Math.random() * 4,
        r: 2 + Math.random() * 1.5, a: 0.5, life: 0,
      });
    }
  }
  PART.sacc += dt;
  if (PART.sacc > 0.18) {
    PART.sacc = 0;
    PART.sparks.push({
      x: FORGE_ANCHOR[0] + (Math.random() * 14 - 7),
      y: FORGE_ANCHOR[1],
      vx: (Math.random() * 10 - 5), vy: -26 - Math.random() * 22,
      a: 0.95, life: 0,
    });
  }
  for (const p of PART.smoke) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.r += dt * 1.6; p.a -= dt * 0.16;
    p.vx += Math.sin(p.life * 3) * dt * 3;
  }
  PART.smoke = PART.smoke.filter((p) => p.a > 0.01);
  for (const p of PART.sparks) {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += 40 * dt; p.a -= dt * 1.1;
  }
  PART.sparks = PART.sparks.filter((p) => p.a > 0.02);
  if (PART.smoke.length > 60) PART.smoke.splice(0, PART.smoke.length - 60);
}

function drawWorldParticles(ctx) {
  for (const p of PART.smoke) {
    ctx.fillStyle = `rgba(214,212,208,${p.a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of PART.sparks) {
    ctx.fillStyle = `rgba(255,190,90,${p.a.toFixed(3)})`;
    ctx.fillRect(p.x, p.y, 2, 2);
  }
}

/* ═══════════ TANAMAN DEPAN ═══════════ */
function drawWorldFront(ctx, cam) {
  ctx.save();
  ctx.translate(-Math.round(cam), 0);
  for (let wx = 8; wx < WORLD.width; wx += 23) {
    const h = whash(wx * 7);
    if (h > 0.4) {
      ctx.fillStyle = PAL.grassDD;
      const y = 280 + ((h * 8) | 0);
      ctx.fillRect(wx, y, 2, 8);
      ctx.fillRect(wx + 3, y + 2, 2, 6);
      ctx.fillRect(wx - 2, y + 3, 2, 5);
    }
    if (h < 0.16) {
      ctx.fillStyle = "#6e5238";
      ctx.fillRect(wx + 6, 272, 4, 3);
    }
  }
  ctx.restore();
}

/* ═══════════ ORKESTRASI ═══════════ */
function drawWorldMid(ctx, cam, t) {
  ctx.save();
  ctx.translate(-Math.round(cam), 0);
  drawPalisade(ctx);
  drawGround(ctx);
  for (const tr of TREES) drawTree(ctx, tr);
  drawHouseA(ctx, t);
  drawTavern(ctx, t);
  drawWell(ctx, t);
  drawStall(ctx, t);
  drawSmithy(ctx, t);
  drawHouseB(ctx, t);
  drawChapel(ctx, t);
  drawHouseC(ctx, t);
  drawNotice(ctx, t);
  drawProps(ctx, t);
  drawWorldParticles(ctx);
  ctx.restore();
}
