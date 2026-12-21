/* ═══════════ STEINBACH — VIEW ISOMETRIK (2.5D pixel) ═══════════
 * Tile32×16 (2:1), kubus dengan2 sisi tampak, atap piramida.
 * Bootstrap browser hanya jalan jika ada `document` (test headless aman).
 */

const ISO = {
  TW: 32, TH: 16, HW: 16, HH: 8,
  MAPX: 26, MAPY: 16,
  speedWalk: 2.8, speedRun: 4.6,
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

/* ── proyeksi isometrik ── */
function proj(x, y, z) {
  return [(x - y) * ISO.HW, (x + y) * ISO.HH - (z || 0)];
}

function diamond(ctx, cx, cy, hw, hh, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - hh);
  ctx.lineTo(cx + hw, cy);
  ctx.lineTo(cx, cy + hh);
  ctx.lineTo(cx - hw, cy);
  ctx.closePath();
  ctx.fill();
}

/* quad pada bidang y = Y (sisi kiri-kiri-bawah, tampak) */
function quadY(ctx, O, Y, a0, a1, z0, z1, fill) {
  const P = (a, z) => { const p = proj(a, Y, z); return [O[0] + p[0], O[1] + p[1]]; };
  ctx.fillStyle = fill;
  ctx.beginPath();
  let q = P(a0, z1); ctx.moveTo(q[0], q[1]);
  q = P(a1, z1); ctx.lineTo(q[0], q[1]);
  q = P(a1, z0); ctx.lineTo(q[0], q[1]);
  q = P(a0, z0); ctx.lineTo(q[0], q[1]);
  ctx.closePath(); ctx.fill();
}

/* quad pada bidang x = X (sisi kanan-bawah, tampak) */
function quadX(ctx, O, X, b0, b1, z0, z1, fill) {
  const P = (b, z) => { const p = proj(X, b, z); return [O[0] + p[0], O[1] + p[1]]; };
  ctx.fillStyle = fill;
  ctx.beginPath();
  let q = P(b0, z1); ctx.moveTo(q[0], q[1]);
  q = P(b1, z1); ctx.lineTo(q[0], q[1]);
  q = P(b1, z0); ctx.lineTo(q[0], q[1]);
  q = P(b0, z0); ctx.lineTo(q[0], q[1]);
  ctx.closePath(); ctx.fill();
}

/* kubus: sisi y1 (kiri) + sisi x1 (kanan) + atas */
function isoBox(ctx, O, x0, y0, x1, y1, z0, z1, base) {
  quadY(ctx, O, y1, x0, x1, z0, z1, shade(base, -0.24));   /* kiri  */
  quadX(ctx, O, x1, y0, y1, z0, z1, base);                 /* kanan */
  /* atas */
  const P = (x, y) => { const p = proj(x, y, z1); return [O[0] + p[0], O[1] + p[1]]; };
  ctx.fillStyle = shade(base, 0.2);
  ctx.beginPath();
  let q = P(x0, y0); ctx.moveTo(q[0], q[1]);
  q = P(x1, y0); ctx.lineTo(q[0], q[1]);
  q = P(x1, y1); ctx.lineTo(q[0], q[1]);
  q = P(x0, y1); ctx.lineTo(q[0], q[1]);
  ctx.closePath(); ctx.fill();
}

/* atap piramida (hip) —2 sisi tampak */
function isoHip(ctx, O, x0, y0, x1, y1, zB, zR, ov, col) {
  const xc = (x0 + x1) / 2, yc = (y0 + y1) / 2;
  const P = (x, y, z) => { const p = proj(x, y, z); return [O[0] + p[0], O[1] + p[1]]; };
  const A = P(xc, yc, zR);
  const L0 = P(x0 - ov, y1 + ov, zB), L1 = P(x1 + ov, y1 + ov, zB);
  const R0 = P(x1 + ov, y0 - ov, zB);
  /* sisi kiri-bawah */
  ctx.fillStyle = shade(col, 0.06);
  ctx.beginPath();
  ctx.moveTo(L0[0], L0[1]); ctx.lineTo(L1[0], L1[1]); ctx.lineTo(A[0], A[1]);
  ctx.closePath(); ctx.fill();
  /* sisi kanan-bawah */
  ctx.fillStyle = shade(col, -0.2);
  ctx.beginPath();
  ctx.moveTo(R0[0], R0[1]); ctx.lineTo(L1[0], L1[1]); ctx.lineTo(A[0], A[1]);
  ctx.closePath(); ctx.fill();
  /* tepi bawah atap (bayangan eave) */
  ctx.strokeStyle = shade(col, -0.45);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(L0[0], L0[1] + 1); ctx.lineTo(L1[0], L1[1] + 1);
  ctx.lineTo(R0[0], R0[1] + 1);
  ctx.stroke();
}

/* ── data desa ─────────────────────────────────────────── */
const ISO_COLLIDE = [];   /* kotak tabrakan (diisi saat bootstrap/test) */

const ISO_BUILDINGS = [
  {
    id: "houseA", x0: 2, y0: 3, x1: 5, y1: 5, h: 15, wall: "#d8c9a8",
    roof: "#c9a24b", rh: 9, chimney: [4.6, 3.4],
    door: { a: 3.3, w: 0.9 },
    wins: [{ f: "y", a: 2.3, w: 0.7, z: 7 }, { f: "x", a: 3.6, w: 0.7, z: 7 }],
  },
  {
    id: "tavern", x0: 7, y0: 2, x1: 11, y1: 5, h: 26, wall: "#8a8375",
    roof: "#8f4f3a", rh: 10, chimney: [10.4, 2.6], upper: true,
    door: { a: 8.6, w: 1.1 },
    wins: [
      { f: "y", a: 7.6, w: 0.8, z: 7 }, { f: "y", a: 9.9, w: 0.8, z: 7 },
      { f: "y", a: 7.9, w: 0.9, z: 19 }, { f: "y", a: 9.6, w: 0.9, z: 19 },
      { f: "x", a: 3.0, w: 0.9, z: 19 },
    ],
    sign: true,
  },
  {
    id: "smithy", x0: 13, y0: 3, x1: 16, y1: 5, h: 14, wall: "#6b5340",
    roof: "#7a4230", rh: 8, chimney: [14.2, 3.6], forge: { a: 14.6, w: 1.4 },
    door: { a: 13.6, w: 1.2, dark: true },
    wins: [{ f: "x", a: 3.8, w: 0.7, z: 6 }],
  },
  {
    id: "chapel", x0: 18, y0: 3, x1: 21, y1: 5, h: 16, wall: "#9a948a",
    roof: "#5f6b7a", rh: 9, tower: { x0: 18.3, y0: 3.3, x1: 19.3, y1: 4.3, h: 26 },
    door: { a: 19.6, w: 0.9, arch: true },
    wins: [{ f: "y", a: 18.6, w: 0.5, z: 8, tall: 4 }, { f: "y", a: 20.4, w: 0.5, z: 8, tall: 4 }],
  },
  {
    id: "houseB", x0: 4, y0: 10, x1: 7, y1: 12, h: 14, wall: "#c2b18d",
    roof: "#b08a3a", rh: 8, chimney: [6.4, 10.5],
    door: { a: 5.0, w: 0.9 },
    wins: [{ f: "y", a: 4.2, w: 0.7, z: 6 }, { f: "y", a: 6.2, w: 0.7, z: 6 }],
  },
  {
    id: "houseC", x0: 16, y0: 10, x1: 19, y1: 12, h: 15, wall: "#d8c9a8",
    roof: "#c9a24b", rh: 9, chimney: [18.4, 10.5],
    door: { a: 17.0, w: 0.9 },
    wins: [{ f: "y", a: 16.3, w: 0.7, z: 7 }, { f: "y", a: 18.3, w: 0.7, z: 7 }],
  },
  {
    id: "well", x0: 9.3, y0: 9.3, x1: 10.5, y1: 10.5, h: 7, wall: "#8a8375",
    roof: "#8f4f3a", rh: 7, well: true,
  },
  {
    id: "stall", x0: 12.2, y0: 10.2, x1: 14.2, y1: 11.4, h: 6, wall: "#8a6a45",
    roof: "#a8403c", rh: 5, awning: true,
  },
  {
    id: "notice", x0: 20.6, y0: 9.4, x1: 21.0, y1: 9.8, h: 8, wall: "#5c452c",
    roof: "#5c452c", rh: 1, board: true,
  },
];

/* dinding palisade + gerbang */
function isoWalls() {
  const out = [];
  for (let i = 0; i < 25; i++) out.push({ x0: i, y0: 0, x1: i + 1, y1: 1, h: 14, wall: "#7a5c3e" });
  for (let j = 1; j < 16; j++) out.push({ x0: 0, y0: j, x1: 1, y1: j + 1, h: 14, wall: "#6e5238" });
  for (let j = 1; j < 6; j++) out.push({ x0: 24, y0: j, x1: 25, y1: j + 1, h: 14, wall: "#7a5c3e" });
  for (let j = 11; j < 16; j++) out.push({ x0: 24, y0: j, x1: 25, y1: j + 1, h: 14, wall: "#7a5c3e" });
  /* menara gerbang + palang */
  out.push({ x0: 23, y0: 5.6, x1: 25, y1: 6.6, h: 20, wall: "#8a8375", tower: true });
  out.push({ x0: 23, y0: 10.4, x1: 25, y1: 11.4, h: 20, wall: "#8a8375", tower: true });
  out.push({ x0: 24, y0: 6, x1: 25, y1: 11, h: 7, wall: "#5a4230", gate: true });
  return out;
}

/* pohon & properti */
const ISO_TREES = [
  { x: 1.4, y: 7.5, t: "pine" }, { x: 2.2, y: 13.6, t: "pine" },
  { x: 6.5, y: 14.2, t: "birch" }, { x: 8.6, y: 1.6, t: "pine" },
  { x: 12.3, y: 1.4, t: "birch" }, { x: 15.4, y: 14.5, t: "pine" },
  { x: 17.5, y: 1.7, t: "pine" }, { x: 20.4, y: 13.8, t: "birch" },
  { x: 22.6, y: 3.4, t: "pine" }, { x: 22.8, y: 13.2, t: "pine" },
  { x: 1.6, y: 3.4, t: "birch" }, { x: 11.6, y: 13.6, t: "birch" },
  /* di luar pagar (ladang/hutan) */
  { x: -2.5, y: 4.0, t: "pine" }, { x: -3.5, y: 10.0, t: "pine" },
  { x: -1.5, y: 14.5, t: "birch" }, { x: 5.0, y: -2.4, t: "pine" },
  { x: 14.0, y: -3.2, t: "pine" }, { x: 20.0, y: -2.6, t: "birch" },
  { x: 27.5, y: 3.0, t: "pine" }, { x: 28.5, y: 9.0, t: "pine" },
  { x: 27.2, y: 14.0, t: "birch" }, { x: 4.5, y: 17.5, t: "pine" },
  { x: 12.0, y: 18.0, t: "pine" }, { x: 19.0, y: 17.6, t: "birch" },
];

const ISO_PROPS = [
  { x: 5.7, y: 5.5, s: 0.4, c: "#7a5c3e", k: "barrel" },
  { x: 6.2, y: 5.7, s: 0.4, c: "#8a6a45", k: "crate" },
  { x: 11.6, y: 5.4, s: 0.4, c: "#7a5c3e", k: "barrel" },
  { x: 16.6, y: 5.5, s: 0.45, c: "#8a6a45", k: "crate" },
  { x: 16.9, y: 5.1, s: 0.4, c: "#7a5c3e", k: "barrel" },
  { x: 19.6, y: 12.6, s: 0.5, c: "#8a6a45", k: "crate" },
  { x: 7.6, y: 12.7, s: 0.5, c: "#d9b463", k: "hay" },
  { x: 3.4, y: 6.3, s: 0.5, c: "#7a5c3e", k: "fence" },
  { x: 4.2, y: 6.3, s: 0.5, c: "#7a5c3e", k: "fence" },
  { x: 17.6, y: 13.0, s: 0.5, c: "#7a5c3e", k: "fence" },
  { x: 18.4, y: 13.0, s: 0.5, c: "#7a5c3e", k: "fence" },
  { x: 22.4, y: 8.4, s: 0.5, c: "#6b4a2f", k: "torch" },
  { x: 6.6, y: 6.6, s: 0.5, c: "#6b4a2f", k: "torch" },
];

/* ── NPC (posisi tile) ── */
const ISO_NPCS = [
  { id: "reinhardt", name: "Reinhardt Adlerstein", role: "Sahabat → Grand Commander",
    sheet: "crimson", x: 11.6, y: 8.6, home: [10.6, 7.8, 12.6, 9.4], marker: "quest",
    lines: ["Steinbach terlihat lain dari ketinggian, ya?", "Suatu saat kita akan membangunnya seperti Ehrenthal dulu — percayalah."] },
  { id: "kunrad", name: "Wirt Kunrad", role: "Pemilik tavern", sheet: "olive",
    x: 9.2, y: 5.9, home: [8.4, 5.7, 10.4, 6.4],
    lines: ["Wirtshaus sudah buka! Sayur hari ini segar dari ladang Uwe."] },
  { id: "uwe", name: "Uwe", role: "Petani tua", sheet: "night",
    x: 3.6, y: 6.4, home: [2.6, 6.1, 5.2, 6.9],
    lines: ["Tanah di lembah ini masih subur... sayang saja orangnya pergi."] },
  { id: "greta", name: "Greta", role: "Pedagang sayur", sheet: "plum",
    x: 13.4, y: 12.3, home: [12.4, 12.0, 14.6, 12.8],
    lines: ["Wortel! Bawang! Untuk prajurit muda yang sedang membangun nama!"] },
  { id: "tomas", name: "Tomas Brandt", role: "Pandai besi muda", sheet: "straw",
    x: 14.8, y: 5.9, home: [13.8, 5.7, 15.8, 6.4],
    lines: ["Asap tungku tidak pernah padam di Steinbach. Butuh senjata? Nanti."] },
  { id: "berthold", name: "Wache Berthold", role: "Penjaga gerbang timur", sheet: "plum",
    x: 23.0, y: 8.5, home: [22.8, 7.8, 23.4, 9.4],
    lines: ["Gerbang tertutup. Raider Grauzahn berkumpul di pass — Bab 2, kawan."] },
];

/* ── lapisan tanah ── */
function drawIsoGround(ctx, O) {
  for (let j = -6; j <= 22; j++) {
    for (let i = -8; i <= 33; i++) {
      const h = ihash(i * 3.7 + j * 11.3);
      let fill;
      if (i >= 0 && i < 26 && j >= 0 && j < 16) {
        /* dalam desa */
        if (j >= 7 && j <= 8) fill = h < 0.33 ? "#96714c" : h < 0.66 ? "#8f6a47" : "#9d7954";
        else if (h < 0.3) fill = "#5d7a46";
        else if (h < 0.6) fill = "#587541";
        else fill = "#63814b";
        if (j !== 7 && j !== 8 && h > 0.94) fill = "#7a9660"; /* bunga/semak terang */
      } else {
        /* ladang luar */
        fill = h < 0.5 ? "#6a7f4a" : h < 0.8 ? "#718a4f" : "#637a45";
        if (h > 0.965) fill = "#8a9a5e";
      }
      const p = proj(i + 0.5, j + 0.5, 0);
      diamond(ctx, O[0] + p[0], O[1] + p[1], ISO.HW, ISO.HH, fill);
    }
  }
}

/* ── pohon ── */
function drawIsoTree(ctx, O, tr) {
  const base = tr.t === "pine" ? "#3a5c3c" : "#547a48";
  isoBox(ctx, O, tr.x - 0.12, tr.y - 0.12, tr.x + 0.12, tr.y + 0.12, 0, 6, "#5a4230");
  if (tr.t === "pine") {
    const layers = [
      { r: 1.0, z: 4, c: shade(base, -0.15) },
      { r: 0.78, z: 9, c: base },
      { r: 0.55, z: 14, c: shade(base, 0.14) },
      { r: 0.32, z: 18, c: shade(base, 0.26) },
    ];
    for (const L of layers) {
      const p = proj(tr.x, tr.y, L.z);
      diamond(ctx, O[0] + p[0], O[1] + p[1], ISO.HW * L.r, ISO.HH * L.r, L.c);
    }
  } else {
    const layers = [
      { r: 0.9, z: 5, c: "#4a6e41" },
      { r: 0.75, z: 10, c: "#5d8752" },
      { r: 0.5, z: 14, c: "#6a9660" },
    ];
    for (const L of layers) {
      const p = proj(tr.x, tr.y, L.z);
      diamond(ctx, O[0] + p[0], O[1] + p[1], ISO.HW * L.r, ISO.HH * L.r, L.c);
    }
  }
}

/* ── properti kecil ── */
function drawIsoProp(ctx, O, pr, t) {
  const s = pr.s;
  if (pr.k === "barrel") {
    isoBox(ctx, O, pr.x - s / 2, pr.y - s / 2, pr.x + s / 2, pr.y + s / 2, 0, 7, pr.c);
  } else if (pr.k === "crate") {
    isoBox(ctx, O, pr.x - s / 2, pr.y - s / 2, pr.x + s / 2, pr.y + s / 2, 0, 6, pr.c);
  } else if (pr.k === "hay") {
    isoBox(ctx, O, pr.x - s, pr.y - s * 0.7, pr.x + s, pr.y + s * 0.7, 0, 6, pr.c);
  } else if (pr.k === "fence") {
    isoBox(ctx, O, pr.x - 0.4, pr.y - 0.08, pr.x + 0.4, pr.y + 0.08, 2, 6, pr.c);
    isoBox(ctx, O, pr.x - 0.06, pr.y - 0.1, pr.x + 0.06, pr.y + 0.1, 0, 7, "#5a4230");
  } else if (pr.k === "torch") {
    isoBox(ctx, O, pr.x - 0.07, pr.y - 0.07, pr.x + 0.07, pr.y + 0.07, 0, 10, "#4a3524");
    const f = Math.sin(t * 0.012 + pr.x) > 0;
    const p = proj(pr.x, pr.y, 11);
    diamond(ctx, O[0] + p[0], O[1] + p[1], 3, 2, f ? "#ffd98a" : "#ff9a3c");
    ctx.fillStyle = "rgba(255,170,70,0.16)";
    ctx.beginPath();
    ctx.arc(O[0] + p[0], O[1] + p[1], 8, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* ── bangunan ── */
function drawIsoBuilding(ctx, O, b, t) {
  const { x0, y0, x1, y1, h, wall, roof } = b;

  if (b.board) { /* papan pengumuman */
    isoBox(ctx, O, x0, y0, x1, y1, 0, h, wall);
    const p = proj((x0 + x1) / 2, y1, h - 1);
    ctx.fillStyle = "#e8dcc8";
    ctx.fillRect(p[0] - 4, p[1] - 4, 8, 7);
    return;
  }

  /* dinding utama */
  isoBox(ctx, O, x0, y0, x1, y1, 0, h, wall);

  /* pintu + jendela pada sisi tampak */
  if (b.door) {
    const d = b.door;
    const dc = d.dark ? "#2c2419" : "#5a3d26";
    quadY(ctx, O, y1 + 0.01, d.a, d.a + d.w, 0, d.arch ? h * 0.62 : 10, dc);
    quadY(ctx, O, y1 + 0.02, d.a - 0.08, d.a + d.w + 0.08, 0, d.arch ? h * 0.66 : 11, "#453121");
    quadY(ctx, O, y1 + 0.03, d.a, d.a + d.w, 0, d.arch ? h * 0.62 : 10, dc);
  }
  for (const w of b.wins || []) {
    const z1 = w.z + (w.tall || 3);
    if (w.f === "y") {
      quadY(ctx, O, y1 + 0.01, w.a, w.a + w.w, w.z, z1, "#6b4a2f");
      quadY(ctx, O, y1 + 0.02, w.a + 0.06, w.a + w.w - 0.06, w.z + 0.3, z1 - 0.3, "#f2c66e");
    } else {
      quadX(ctx, O, x1 + 0.01, w.a, w.a + w.w, w.z, z1, "#6b4a2f");
      quadX(ctx, O, x1 + 0.02, w.a + 0.06, w.a + w.w - 0.06, w.z + 0.3, z1 - 0.3, "#e8b95e");
    }
  }

  /* lantai atas (tavern) */
  if (b.upper) {
    const m = 0.18;
    isoBox(ctx, O, x0 + m, y0 + m, x1 - m, y1 - m, h, h + 9, "#d8c9a8");
    /* balok kayu vertikal pada sisi tampak */
    for (let k = 0.08; k < 0.95; k += 0.24) {
      const a = (x0 + m) + ((x1 - m) - (x0 + m)) * k;
      quadY(ctx, O, y1 - m + 0.01, a, a + 0.09, h, h + 9, "#6b4a2f");
    }
    quadY(ctx, O, y1 - m + 0.01, x0 + m, x1 - m, h + 8, h + 9, "#6b4a2f");
  }
  const zTop = b.upper ? h + 9 : h;

  /* forge (tempa) */
  if (b.forge) {
    const f = Math.sin(t * 0.013) * 0.5 + 0.5;
    quadY(ctx, O, y1 + 0.01, b.forge.a, b.forge.a + b.forge.w, 1, 8, "#3a2f28");
    quadY(ctx, O, y1 + 0.02, b.forge.a + 0.15, b.forge.a + b.forge.w - 0.15, 1.5, 6 + f * 1.5,
          f > 0.5 ? "#ffd98a" : "#ff9a3c");
    const p = proj((b.forge.a + b.forge.w / 2), y1, 5);
    ctx.fillStyle = "rgba(255,150,50,0.18)";
    ctx.beginPath(); ctx.arc(O[0] + p[0], O[1] + p[1], 12, 0, Math.PI * 2); ctx.fill();
  }

  /* papan nama tavern */
  if (b.sign) {
    const p = proj(9.4, y1 + 0.05, h - 4);
    ctx.fillStyle = "#4e3826";
    ctx.fillRect(O[0] + p[0] - 7, O[1] + p[1] - 4, 14, 9);
    ctx.fillStyle = "#d4a03c";
    ctx.fillRect(O[0] + p[0] - 5, O[1] + p[1] - 2, 10, 5);
    ctx.fillStyle = "#7a4a26";
    ctx.fillRect(O[0] + p[0] - 3, O[1] + p[1], 4, 2);
    ctx.fillRect(O[0] + p[0] + 1, O[1] + p[1] - 1, 2, 2);
  }

  /* atap */
  if (b.well) {
    /* sumur: tiang + atap kecil */
    isoBox(ctx, O, x0 + 0.1, y0 + 0.1, x0 + 0.25, y0 + 0.25, h, h + 8, "#5a4230");
    isoBox(ctx, O, x1 - 0.25, y1 - 0.25, x1 - 0.1, y1 - 0.1, h, h + 8, "#5a4230");
    isoHip(ctx, O, x0, y0, x1, y1, h + 8, h + 15, 0.15, roof);
  } else if (b.awning) {
    /* kain peneduh */
    isoBox(ctx, O, x0 - 0.1, y0 - 0.1, x1 + 0.1, y1 + 0.1, h, h + 2, roof);
    isoBox(ctx, O, x0 + 0.1, y0 + 0.1, x0 + 0.22, y0 + 0.22, 0, h, "#5a4230");
    isoBox(ctx, O, x1 - 0.22, y1 - 0.22, x1 - 0.1, y1 - 0.1, 0, h, "#5a4230");
  } else {
    isoHip(ctx, O, x0, y0, x1, y1, zTop - 1, zTop + b.rh, 0.28, roof);
  }

  /* menara kapel + salib */
  if (b.tower) {
    const tw = b.tower;
    isoBox(ctx, O, tw.x0, tw.y0, tw.x1, tw.y1, zTop - 4, tw.h, wall);
    isoHip(ctx, O, tw.x0, tw.y0, tw.x1, tw.y1, tw.h - 1, tw.h + 8, 0.2, roof);
    const cx = (tw.x0 + tw.x1) / 2, cy = (tw.y0 + tw.y1) / 2;
    isoBox(ctx, O, cx - 0.07, cy - 0.07, cx + 0.07, cy + 0.07, tw.h + 8, tw.h + 14, "#e8dcc8");
    isoBox(ctx, O, cx - 0.2, cy - 0.07, cx + 0.2, cy + 0.07, tw.h + 11, tw.h + 12.4, "#e8dcc8");
    /* lonceng */
    const p = proj(cx + 0.5, tw.y1, tw.h - 6);
    ctx.fillStyle = "#2c2419"; ctx.fillRect(O[0] + p[0] - 3, O[1] + p[1] - 3, 6, 6);
    ctx.fillStyle = "#d4a03c"; ctx.fillRect(O[0] + p[0] - 1, O[1] + p[1] - 1, 3, 3);
  }

  /* cerobong */
  if (b.chimney) {
    const [cx, cy] = b.chimney;
    isoBox(ctx, O, cx, cy, cx + 0.45, cy + 0.45, zTop - 6, zTop + 6, "#8a8375");
    isoBox(ctx, O, cx - 0.06, cy - 0.06, cx + 0.51, cy + 0.51, zTop + 6, zTop + 7, "#736c5c");
  }
}

/* ── asap cerobong (overlay) ── */
function drawIsoSmoke(ctx, O, t) {
  const anchors = [
    [4.6, 3.4, 27], [10.4, 2.6, 41], [14.2, 3.6, 20], [6.4, 10.5, 22], [18.4, 10.5, 24],
  ];
  for (let i = 0; i < anchors.length; i++) {
    const [ax, ay, az] = anchors[i];
    for (let k = 0; k < 4; k++) {
      const ph = ((t * 0.001 + k * 0.25 + i * 0.17) % 1);
      const p = proj(ax + 0.2 + Math.sin(ph * 6 + i) * 0.15, ay + 0.2, az + ph * 14);
      ctx.fillStyle = `rgba(214,212,208,${(0.5 * (1 - ph)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(O[0] + p[0], O[1] + p[1], 1.5 + ph * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/* ── entitas (sprite sheet) ── */
function drawIsoEntity(ctx, O, e, sheets, t) {
  const p = proj(e.x, e.y, 0);
  const sx = O[0] + p[0], sy = O[1] + p[1];
  /* bayangan belah ketupat */
  diamond(ctx, sx, sy, 9, 4.5, "rgba(20,14,8,0.32)");
  const img = sheets[e.sheet];
  if (!img || !img.complete) return;
  const row = e.anim === "walk" || e.anim === "run" ? (e.anim === "run" ? 2 : 1) : 0;
  const max = row === 0 ? 4 : 6;
  const col = (e.frame || 0) % max;
  const flip = (e.facing || 1) < 0;
  const dx = sx - 13, dy = sy - 29;
  if (flip) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(-1, 1);
    ctx.drawImage(img, col * 32, row * 32, 32, 32, -13, -29, 32, 32);
    ctx.restore();
  } else {
    ctx.drawImage(img, col * 32, row * 32, 32, 32, dx, dy, 32, 32);
  }
}

function drawIsoMarker(ctx, O, e, t) {
  const p = proj(e.x, e.y, 0);
  const sx = O[0] + p[0], sy = O[1] + p[1] - 44 + Math.sin(t * 0.006) * 2;
  ctx.fillStyle = "#241a12";
  ctx.fillRect(sx - 2, sy - 1, 5, 12);
  ctx.fillRect(sx - 2, sy + 12, 5, 5);
  ctx.fillStyle = "#ffd94a";
  ctx.fillRect(sx - 1, sy, 3, 10);
  ctx.fillRect(sx - 1, sy + 13, 3, 3);
}

/* ── daftar gambar (diurutkan kedalaman) ── */
const ISO_WALLS = isoWalls();

function buildIsoDrawList(state) {
  const list = [];
  for (const b of ISO_BUILDINGS)
    list.push({ k: b.x1 + b.y1, f: (c, O, t) => drawIsoBuilding(c, O, b, t) });
  for (const w of ISO_WALLS)
    list.push({ k: w.x1 + w.y1 + (w.gate ? 0.5 : 0), f: (c, O) => drawIsoBuilding2(c, O, w) });
  for (const tr of ISO_TREES)
    list.push({ k: tr.x + tr.y + 0.4, f: (c, O) => drawIsoTree(c, O, tr) });
  for (const pr of ISO_PROPS)
    list.push({ k: pr.x + pr.y + (pr.k === "torch" ? 0.3 : 0.2), f: (c, O, t) => drawIsoProp(c, O, pr, t) });
  for (const e of state.entities) {
    let k = e.x + e.y;
    /* entitas yang berdiri di depan sisi tampak bangunan/dinding → gambar sesudahnya */
    for (const b of [...ISO_BUILDINGS, ...ISO_WALLS]) {
      if (e.x >= b.x0 - 0.4 && e.x <= b.x1 + 0.4 &&
          e.y >= b.y1 - 0.15 && e.y <= b.y1 + 2.5)
        k = Math.max(k, b.x1 + b.y1 + 0.5);
    }
    list.push({ k, f: (c, O) => drawIsoEntity(c, O, e, state.sheets, 0) });
  }
  list.sort((a, b) => a.k - b.k);
  return list;
}

/* dinding palisade = kubus polos + pepohonan atas */
function drawIsoBuilding2(ctx, O, w) {
  isoBox(ctx, O, w.x0, w.y0, w.x1, w.y1, 0, w.h, w.wall);
  if (w.tower) {
    isoHip(ctx, O, w.x0 + 0.3, w.y0 + 0.3, w.x1 - 0.3, w.y1 - 0.3, w.h - 1, w.h + 8, 0.35, "#8f4f3a");
    /* jendela menara */
    const p = proj((w.x0 + w.x1) / 2 + 0.5, w.y1, w.h - 6);
    ctx.fillStyle = "#2c2419";
    ctx.fillRect(O[0] + p[0] - 2, O[1] + p[1] - 3, 4, 6);
  } else if (w.gate) {
    /* palang gerbang kayu */
    isoBox(ctx, O, w.x0 + 0.1, w.y0 + 0.3, w.x1 - 0.1, w.y0 + 0.55, 2, w.h - 1, "#6b5133");
    isoBox(ctx, O, w.x0 + 0.1, w.y1 - 0.55, w.x1 - 0.1, w.y1 - 0.3, 2, w.h - 1, "#6b5133");
  } else {
    /* garis kayu palisade (tiap satu petak) */
    const a = (w.x0 + w.x1) / 2;
    quadY(ctx, O, w.y1 + 0.01, a - 0.05, a + 0.05, 0, w.h, "rgba(45,30,18,0.4)");
    quadX(ctx, O, w.x1 + 0.01, (w.y0 + w.y1) / 2 - 0.05, (w.y0 + w.y1) / 2 + 0.05, 0, w.h,
          "rgba(45,30,18,0.32)");
    /* ujung runcing atas */
    const p = proj(a, w.y1, w.h);
    ctx.fillStyle = shade(w.wall, -0.35);
    ctx.beginPath();
    ctx.moveTo(O[0] + p[0] - 7, O[1] + p[1]);
    ctx.lineTo(O[0] + p[0], O[1] + p[1] + 4);
    ctx.lineTo(O[0] + p[0] + 7, O[1] + p[1]);
    ctx.closePath(); ctx.fill();
  }
}

/* ═══════════ ORKESTRASI SCENE ═══════════ */
function drawIsoScene(ctx, O, t, state) {
  drawIsoGround(ctx, O);
  const list = buildIsoDrawList(state);
  for (const item of list) item.f(ctx, O, t);
  /* penanda ! */
  for (const e of state.entities) {
    if (e.marker === "quest" && state.showMarkers !== false) drawIsoMarker(ctx, O, e, t);
  }
  drawIsoSmoke(ctx, O, t);
}

/* ═══════════ BOOTSTRAP BROWSER ═══════════ */
if (typeof document !== "undefined") {
  (function bootstrap() {
    const VW = 512, VH = 288;
    const canvas = document.getElementById("game");
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    const stage = document.getElementById("stage");

    const sheets = {};
    for (const v of ["royal", "crimson", "olive", "night", "straw", "plum"]) {
      const img = new Image();
      img.src = `assets/sprites/mercenary_sheet_${v}.png`;
      sheets[v] = img;
    }

    const player = {
      x: 8.5, y: 7.6, facing: 1, sheet: "royal",
      anim: "idle", frame: 0, at: 0, moving: false, vx: 0, vy: 0,
    };
    const npcs = ISO_NPCS.map((n) => ({
      ...n, anim: "idle", frame: 0, at: 0, facing: -1,
      tx: n.x, ty: n.y, pause: Math.random() * 2 + 0.5,
    }));
    const state = { entities: [player, ...npcs], sheets, showMarkers: true };

    const keys = new Set();
    let cam = null;
    let mode = "world";
    let dlg = null;

    /* collision */
    const solids = [
      ...ISO_BUILDINGS.filter((b) => !b.board).map((b) => [b.x0 - 0.2, b.y0 - 0.2, b.x1 + 0.2, b.y1 + 0.2]),
      ...ISO_WALLS.map((w) => [w.x0, w.y0, w.x1, w.y1]),
      [9.1, 9.1, 10.7, 10.7], /* sumur */
    ];
    function blocked(x, y) {
      if (x < -4 || x > 30 || y < -4 || y > 20) return true;
      for (const [a, b, c, d] of solids)
        if (x > a && x < c && y > b && y < d) return true;
      return false;
    }

    /* dialog DOM */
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

    let labelTarget = null;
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
      if (k === "e") {
        const n = nearestNpc();
        if (n) openDlg(n.name, n.role, n.lines);
      }
    });
    window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
    window.addEventListener("blur", () => keys.clear());

    /* ── loop ── */
    const ANIM_FPS = { idle: 6, walk: 10, run: 14 };
    let last = performance.now();

    function update(dt) {
      /* player */
      let mx = 0, my = 0;
      if (keys.has("w") || keys.has("arrowup")) my -= 1;
      if (keys.has("s") || keys.has("arrowdown")) my += 1;
      if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
      if (keys.has("d") || keys.has("arrowright")) mx += 1;
      const run = keys.has("shift");
      player.moving = mode === "world" && (mx !== 0 || my !== 0);
      if (player.moving) {
        const len = Math.hypot(mx, my);
        const sp = (run ? ISO.speedRun : ISO.speedWalk) * dt;
        const nx = player.x + (mx / len) * sp;
        const ny = player.y + (my / len) * sp;
        if (!blocked(nx, player.y)) player.x = nx;
        if (!blocked(player.x, ny)) player.y = ny;
        if (mx !== 0) player.facing = mx > 0 ? 1 : -1;
        else player.facing = my > 0 ? -1 : 1; /* kanan-atas=kanan, kiri-bawah=kiri */
        player.anim = run ? "run" : "walk";
      } else if (mode !== "world") player.anim = "idle";
      else player.anim = "idle";

      /* NPC wander */
      for (const n of npcs) {
        if (mode !== "world") { n.anim = "idle"; stepAnim(n, dt); continue; }
        n.pause -= dt;
        const dx = n.tx - n.x, dy = n.ty - n.y;
        if (Math.abs(dx) + Math.abs(dy) > 0.06) {
          const sp = 1.4 * dt;
          if (Math.abs(dx) > 0.04) { n.x += Math.sign(dx) * Math.min(sp, Math.abs(dx)); n.facing = dx > 0 ? 1 : -1; }
          else if (Math.abs(dy) > 0.04) { n.y += Math.sign(dy) * Math.min(sp, Math.abs(dy)); n.facing = dy > 0 ? -1 : 1; }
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

      /* kamera */
      const p = proj(player.x, player.y, 0);
      const target = [VW / 2 - p[0], 152 - p[1]];
      if (!cam) cam = target;
      cam[0] += (target[0] - cam[0]) * Math.min(1, dt * 7);
      cam[1] += (target[1] - cam[1]) * Math.min(1, dt * 7);

      /* label dekat NPC */
      const near = mode === "world" ? nearestNpc() : null;
      const lab = el("label");
      if (near) {
        labelTarget = near;
        lab.innerHTML = `${near.name}<span class="sub">${near.role}</span>`;
        lab.classList.remove("hidden");
        const pp = proj(near.x, near.y, 0);
        const rect = stage.getBoundingClientRect();
        lab.style.left = ((cam[0] + pp[0]) / VW * rect.width) + "px";
        lab.style.top = ((cam[1] + pp[1] - 34) / VH * rect.height) + "px";
      } else { lab.classList.add("hidden"); labelTarget = null; }

      const pr = el("prompt");
      if (near) {
        pr.innerHTML = `<kbd>E</kbd>Bicara — ${near.name}`;
        pr.classList.remove("hidden");
      } else pr.classList.add("hidden");
    }

    function stepAnim(e, dt) {
      const fps = ANIM_FPS[e.anim] || 6;
      e.at += dt;
      if (e.at >= 1 / fps) { e.at -= 1 / fps; e.frame = ((e.frame || 0) + 1) % (e.anim === "idle" ? 4 : 6); }
    }

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      update(dt);
      ctx.fillStyle = "#1a2416";
      ctx.fillRect(0, 0, VW, VH);
      drawIsoScene(ctx, cam, now, state);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();
}
