/* Test render headless: menggambar desa Steinbach dengan @napi-rs/canvas
 * Jalankan: node tools/test_world.js   (output ke .scratch/)            */
const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("@napi-rs/canvas");

const ROOT = path.join(__dirname, "..");
const VW = 512, VH = 288;

function loadModule(file, ret) {
  const src = fs.readFileSync(path.join(ROOT, file), "utf8");
  return new Function(src + "\nreturn {" + ret + "};")();
}

async function main() {
  const { DATA } = loadModule("game/data.js", "DATA");
  const W = loadModule(
    "game/world.js",
    "WORLD, WORLD_FLAGS, drawWorldBack, drawWorldMid, drawWorldFront, updateWorldParticles"
  );

  const sheets = {};
  for (const v of ["royal", "crimson", "olive", "night", "straw", "plum"]) {
    sheets[v] = await loadImage(
      path.join(ROOT, `assets/sprites/mercenary_sheet_${v}.png`)
    );
  }

  fs.mkdirSync(path.join(ROOT, ".scratch"), { recursive: true });

  function drawSpr(ctx, img, col, row, x, y, flip) {
    const sx = col * 32, sy = row * 32;
    if (flip) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, 32, 32, -13, -29, 32, 32);
      ctx.restore();
    } else {
      ctx.drawImage(img, sx, sy, 32, 32, x - 13, y - 29, 32, 32);
    }
  }

  const player = { x: 430, y: 246, facing: 1, sheet: "royal" };

  for (const cam of [250, 600, 0, 700, 1500, 2050]) {
    const canvas = createCanvas(VW, VH);
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;

    for (let i = 0; i < 10; i++) W.updateWorldParticles(0.35);
    W.drawWorldBack(ctx, cam, 1000);
    W.drawWorldMid(ctx, cam, 1000);

    ctx.save();
    ctx.translate(-Math.round(cam), 0);
    /* player */
    drawSpr(ctx, sheets[player.sheet], 1, 2, player.x, player.y, false);
    /* npcs */
    for (const n of DATA.npcs) {
      drawSpr(ctx, sheets[n.sheet], 0, 0, n.x, 246, false);
    }
    ctx.restore();

    W.drawWorldFront(ctx, cam);

    const out = path.join(ROOT, `.scratch/world_cam${cam}.png`);
    fs.writeFileSync(out, canvas.toBuffer("image/png"));
    console.log("saved", out);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
