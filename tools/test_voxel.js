/* Test logika demo voxel three.js — node tools/test_voxel.js
 * Headless: membangun scene three.js tanpa WebGL (tak ada PNG — render
 * diserahkan ke preview browser). Geometri, equipment, gerak, dialog,
 * dan orientasi kamera diuji lewat angka. */
const path = require("path");
const { pathToFileURL } = require("url");

async function main() {
  const m = await import(pathToFileURL(path.join(__dirname, "..", "game", "voxel.js")).href);
  const THREE = m.THREE;
  let n = 0, fail = 0;
  const ok = (cond, msg) => {
    n++;
    if (cond) console.log("  ✓", msg);
    else { fail++; console.log("  ✗ GAGAL:", msg); }
  };

  console.log("─ sel desa ─");
  const cells = m.shellCells();
  ok(cells.length >= 800, `sel tampak ${cells.length} (≥800)`);
  ok(cells.some((c) => c.x === 9 && c.y === 5 && c.z === 4 && c.c === "#d4a03c"), "papan nama tavern");
  ok(cells.some((c) => c.x === 10 && c.y === 10 && c.z === 0 && c.c === "#3a6a8f"), "air sumur");
  ok(cells.some((c) => c.x === 19 && c.y === 3 && c.z === 11), "salib kapel");
  ok(cells.some((c) => c.x === 24 && c.y === 7 && c.z === 1), "palang gerbang");
  ok(m.VOX_SOLIDS.length >= 80, `solid tabrakan ${m.VOX_SOLIDS.length}`);

  console.log("─ karakter + equipment ─");
  const ch = m.createCharacter({});
  ok(ch.group && ch.group.children.length >= 8, `bagian tubuh ${ch.group.children.length}`);
  ok(ch.equipG.weapon.visible === false, "awal telanjang (pedang tersembunyi)");
  ok(ch.equipG.tunic.visible === false && ch.equipG.armor.visible === false &&
     ch.equipG.shield.visible === false, "semua equipment tersembunyi");
  ok(ch.eyes.visible === true, "mata terlihat tanpa helm");
  ok(ch.toggle !== undefined || typeof ch.setEquip === "function", "setEquip ada");

  ch.setEquip({ weapon: true });
  ok(ch.equipG.weapon.visible === true, "tombol pedang → pedang muncul");
  ch.setEquip({ tunic: "#566eb0" });
  ok(ch.equipG.tunic.visible === true && ch.sleeveF.visible === true, "baju muncul + lengan baju");
  ok(ch.tunicMat.color.getHexString() === "566eb0", "warna baju sesuai");
  ch.setEquip({ armor: true });
  ok(ch.equipG.armor.visible === true && ch.eyes.visible === false, "zirah muncul, mata tertutup helm");
  ok(ch.bootF.visible === true, "bot zirah di kaki");
  ch.setEquip({ shield: true });
  ok(ch.equipG.shield.visible === true, "perisai muncul");
  ch.setEquip({});
  ok(ch.equipG.weapon.visible === false && ch.equipG.armor.visible === false &&
     ch.eyes.visible === true, "lepas semua → telanjang lagi");

  const npcCh = m.createCharacter({ equip: { tunic: "#68343c" } });
  ok(npcCh.equipG.tunic.visible === true &&
     npcCh.tunicMat.color.getHexString() === "68343c", "NPC berbaju klan");

  console.log("─ game: gerak & tabrakan ─");
  const g = m.createGame();
  ok(g.npcs.length === 6, `NPC ${g.npcs.length}`);
  ok(Object.keys(g.player.equip).length === 0, "player mulai telanjang");
  ok(g.voxCount >= 700, `voxel terpasang ${g.voxCount}`);

  const x0 = g.player.x;
  g.keys.add("d"); g.update(0.2); g.keys.delete("d");
  ok(g.player.x > x0, "WASD: D bergerak ke timur");
  const y0 = g.player.y;
  g.keys.add("w"); g.update(0.2); g.keys.delete("w");
  ok(g.player.y < y0, "W: bergerak ke utara");

  /* dorong ke palisade utara (x=14 bebas pohon & pandai besi) — harus terhalang */
  g.player.x = 14; g.player.y = 2.6;
  g.keys.add("w");
  for (let i = 0; i < 40; i++) g.update(0.05);
  g.keys.delete("w");
  ok(g.player.y > 1.1 && g.player.y < 1.5,
     `palisade menahan (y=${g.player.y.toFixed(2)}, stop di ±1.15)`);

  /* hadap mengikuti arah gerak */
  g.player.x = 4.5; g.player.y = 7.6;
  g.keys.add("s"); g.update(0.1); g.keys.delete("s");
  ok(Math.abs(g.player.dir[0]) < 0.5 && g.player.dir[1] > 0, "hadap ke arah gerak (selatan)");

  console.log("─ dialog ─");
  const n0 = g.npcs[0];
  g.player.x = n0.x - 0.5; g.player.y = n0.y;
  ok(g.talk() === true && g.mode === "dialogue", "E bicara → dialog terbuka");
  ok(g.dlg && g.dlg.name === n0.name && g.dlg.i === 0, "nama NPC terisi");
  g.advanceDlg();
  ok(g.dlg.i === 1, "lanjut ke baris 2");
  g.advanceDlg();
  ok(g.dlg === null && g.mode === "world", "dialog tertutup setelah selesai");
  g.player.x = 2; g.player.y = 14;
  ok(g.talk() === false, "jauh dari NPC → tak ada dialog");

  console.log("─ toggle equipment lewat API ─");
  ok(g.toggleEq("weapon") === true && g.player.equip.weapon === true, "nyalakan pedang");
  ok(g.player.char.equipG.weapon.visible === true, "mesh pedang ikut muncul");
  ok(g.toggleEq("weapon") === false, "matikan pedang");
  ok(g.toggleEq("tunic") === true && g.player.equip.tunic === "#566eb0", "baju royal");
  g.toggleEq("tunic");

  console.log("─ kamera isometrik (orientasi proyeksi) ─");
  const cam = m.createIsoCamera(512 / 288);
  m.placeCam(cam, 4.5, 0.4, 7.6);
  cam.updateMatrixWorld(true);
  const P = (x, y, z) => new THREE.Vector3(x, y, z).project(cam);
  const feet = P(4.5, 0, 7.6), head = P(4.5, 2.6, 7.6);
  ok(head.y > feet.y, "kepala di atas kaki di layar");
  const east = P(5.5, 0, 7.6);
  ok(east.x > feet.x, "timur → kanan");
  const south = P(4.5, 0, 8.6);
  ok(south.x < feet.x, "selatan → kiri");
  const up = P(4.5, 1, 7.6);
  ok(up.y > feet.y, "naik z → naik layar");
  ok(Math.abs(feet.x) < 0.6 && Math.abs(feet.y) < 0.8, "player dekat pusat layar");

  /* dua offset dunia → delta layar konsisten dengan proyeksi 2:1 */
  const dEast = P(5.5, 0, 7.6).x - feet.x;
  const dSouth = feet.x - P(4.5, 0, 8.6).x;
  ok(Math.abs(dEast - dSouth) < 0.02, "sumbu x & y skala layar simetris (2:1)");

  console.log("─ NPC berkeliaran dalam home ─");
  const nn = g.npcs[1];
  const [ha, hb, hc, hd] = nn.home;
  for (let i = 0; i < 400; i++) g.update(0.05);
  ok(nn.x >= ha - 0.3 && nn.x <= hc + 0.3 && nn.y >= hb - 0.3 && nn.y <= hd + 0.3,
     `NPC tetap di rumah (${nn.x.toFixed(1)},${nn.y.toFixed(1)})`);

  if (fail) { console.log(`\n${fail}/${n} TEST GAGAL`); process.exit(1); }
  console.log(`\nSEMUA TEST LULUS (${n} asersi)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
