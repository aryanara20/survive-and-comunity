/* Test render headless view voxel — node tools/test_voxel.js */
const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

global.createCanvas = createCanvas;   /* dipakai bakeGround() di voxel.js */

const ROOT = path.join(__dirname, "..");
const VW = 512, VH = 288;

async function main() {
  const src = fs.readFileSync(path.join(ROOT, "game/voxel.js"), "utf8");
  const api = new Function(
    src + "\nreturn {proj, drawVoxelScene, VOX_NPCS, VOX_LIST, VOX_SOLIDS};"
  )();
  const { proj, drawVoxelScene, VOX_NPCS, VOX_LIST, VOX_SOLIDS } = api;
  console.log(`voxels : ${VOX_LIST.length} visible · solids: ${VOX_SOLIDS.length}`);

  const sheets = {};
  for (const v of ["royal", "crimson", "olive", "night", "straw", "plum"]) {
    sheets[v] = await loadImage(
      path.join(ROOT, `assets/sprites/mercenary_sheet_${v}.png`)
    );
  }
  fs.mkdirSync(path.join(ROOT, ".scratch"), { recursive: true });

  /* posisi terpilih lewat scan visibilitas (skin-pixel count tertinggi) */
  const shots = [
    { name: "street", px: 4.5, py: 7.6 },
    { name: "gate", px: 17.5, py: 7.5 },
    { name: "square", px: 13.5, py: 7.5 },
    { name: "north", px: 12.5, py: 6.5 },
  ];

  const t0 = Date.now();
  for (const s of shots) {
    const canvas = createCanvas(VW, VH);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#141c12";
    ctx.fillRect(0, 0, VW, VH);

    const p = proj(s.px, s.py, 0);
    const O = [VW / 2 - p[0], 150 - p[1]];

    /* street = telanjang · gate = pedang · square = full gear · north = baju */
    const EQUIP = {
      street: {}, gate: { weapon: true },
      square: { tunic: "#566eb0", armor: true, weapon: true, shield: true },
      north: { tunic: "#566eb0" },
    };
    const player = {
      x: s.px, y: s.py, facing: 1, anim: "walk", frame: 2,
      equip: EQUIP[s.name] || {},
    };
    const npcs = VOX_NPCS.map((n) => ({ ...n, anim: "idle", frame: 1 }));
    drawVoxelScene(ctx, O, 1200, { entities: [player, ...npcs], sheets, showMarkers: true });

    const out = path.join(ROOT, `.scratch/voxel_${s.name}.png`);
    fs.writeFileSync(out, canvas.toBuffer("image/png"));
    console.log("saved", out);
  }
  console.log(`render: ${((Date.now() - t0) / shots.length).toFixed(1)} ms/frame`);

  /* uji performa: 60 frame scene penuh */
  const canvas = createCanvas(VW, VH);
  const ctx = canvas.getContext("2d");
  const p = proj(12, 8, 0);
  const O = [VW / 2 - p[0], 150 - p[1]];
  const ents = [{ x: 8.5, y: 7.6, facing: 1, sheet: "royal", anim: "walk", frame: 1 }];
  const t1 = Date.now();
  for (let i = 0; i < 60; i++)
    drawVoxelScene(ctx, O, 1000 + i * 16, { entities: ents, sheets, showMarkers: true });
  console.log(`perf  : ${((Date.now() - t1) / 60).toFixed(2)} ms/frame (60 frame)`);
}


main().catch((e) => { console.error(e); process.exit(1); });
