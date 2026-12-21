/* Test render headless view isometrik — node tools/test_iso.js */
const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const ROOT = path.join(__dirname, "..");
const VW = 512, VH = 288;

async function main() {
  const src = fs.readFileSync(path.join(ROOT, "game/iso.js"), "utf8");
  const api = new Function(
    src + "\nreturn {ISO, proj, drawIsoScene, ISO_BUILDINGS, ISO_NPCS};"
  )();
  const { proj, drawIsoScene, ISO_NPCS } = api;

  const sheets = {};
  for (const v of ["royal", "crimson", "olive", "night", "straw", "plum"]) {
    sheets[v] = await loadImage(
      path.join(ROOT, `assets/sprites/mercenary_sheet_${v}.png`)
    );
  }
  fs.mkdirSync(path.join(ROOT, ".scratch"), { recursive: true });

  const shots = [
    { name: "street", px: 8.5, py: 7.6 },
    { name: "gate", px: 21.5, py: 8.4 },
    { name: "square", px: 12.5, py: 9.6 },
    { name: "north", px: 9.5, py: 4.0 },
  ];

  for (const s of shots) {
    const canvas = createCanvas(VW, VH);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#1a2416";
    ctx.fillRect(0, 0, VW, VH);

    const p = proj(s.px, s.py, 0);
    const O = [VW / 2 - p[0], 152 - p[1]];

    const player = {
      x: s.px, y: s.py, facing: 1, sheet: "royal", anim: "walk", frame: 2,
    };
    const npcs = ISO_NPCS.map((n) => ({ ...n, anim: "idle", frame: 1 }));
    drawIsoScene(ctx, O, 1200, { entities: [player, ...npcs], sheets, showMarkers: true });

    const out = path.join(ROOT, `.scratch/iso_${s.name}.png`);
    fs.writeFileSync(out, canvas.toBuffer("image/png"));
    console.log("saved", out);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
