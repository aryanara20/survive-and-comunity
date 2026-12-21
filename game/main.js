/* ═══════════ STEINBACH — main: loop, player, quest, UI ═══════════ */
(() => {
"use strict";

const VW = 512, VH = 288;
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;
const stage = document.getElementById("stage");

/* ── muat sheet karakter ── */
const SHEETS = {};
const VARIANTS = ["royal", "crimson", "olive", "night", "straw", "plum"];
let sheetsLeft = VARIANTS.length;
for (const v of VARIANTS) {
  const img = new Image();
  img.onload = () => { sheetsLeft--; };
  img.src = `assets/sprites/mercenary_sheet_${v}.png`;
  SHEETS[v] = img;
}

/* ── state ── */
const SAVE_KEY = "steinbach_v1";
const S = {
  gold: 300, fame: 0,
  quest: "q1", talked: [], recruited: false,
  recruits: [],            /* [{id, tier}] */
  charIdx: 0,
  buildUnlocked: false, fenceBuilt: false,
  metRein: false, introDone: false,
};
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) Object.assign(S, JSON.parse(raw));
} catch (e) { /* tanpa save */ }
function save() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {}
}

/* ── entitas ── */
const player = {
  x: DATA.world.spawn, y: DATA.world.groundY,
  vx: 0, vy: 0, facing: 1, onGround: true,
  anim: "idle", frame: 0, at: 0, airT: 0,
};
const npcs = DATA.npcs.map((n) => ({
  ...n, y: DATA.world.groundY, dir: Math.random() < 0.5 ? -1 : 1,
  frame: 0, at: 0, moving: false,
}));

let cam = 0;
let mode = "world";           /* world | dialogue | modal */
const keys = new Set();
let stageRect = { left: 0, top: 0, width: 1, height: 1 };
function refreshRect() { stageRect = stage.getBoundingClientRect(); }
window.addEventListener("resize", refreshRect);

/* ── dialog ── */
const dlg = { lines: [], i: 0, name: "", role: "", onEnd: null };
const el = (id) => document.getElementById(id);

function openDialogue(name, role, lines, onEnd) {
  dlg.lines = lines; dlg.i = 0; dlg.name = name; dlg.role = role || "";
  dlg.onEnd = onEnd || null;
  mode = "dialogue";
  el("dialogue").classList.remove("hidden");
  showDialogueLine();
}
function showDialogueLine() {
  el("dlgName").innerHTML =
    `${dlg.name}${dlg.role ? `<span class="role">${dlg.role}</span>` : ""}`;
  el("dlgText").textContent = dlg.lines[dlg.i];
}
function advanceDialogue() {
  dlg.i++;
  if (dlg.i < dlg.lines.length) { showDialogueLine(); return; }
  el("dialogue").classList.add("hidden");
  mode = "world";
  const cb = dlg.onEnd; dlg.onEnd = null;
  if (cb) cb();
}

/* ── toast ── */
let toastTimer = 0;
function toast(msg, sub) {
  const t = el("toast");
  t.innerHTML = msg + (sub ? `<span class="t-sub">${sub}</span>` : "");
  t.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.add("hidden"), 3400);
}

/* ── fame ── */
function fameTitle() {
  let title = DATA.fameTitles[0][1];
  for (const [min, t] of DATA.fameTitles) if (S.fame >= min) title = t;
  return title;
}
function addFame(n) {
  S.fame = Math.min(120, S.fame + n);
}

/* ═══════════ QUEST BAGIAN 1 ═══════════ */
function questTargetsDone() {
  return ["uwe", "greta", "tomas"].every((id) => S.talked.includes(id));
}
function completeQ1() {
  addFame(20); S.gold += 60; S.quest = "q2";
  toast("Quest selesai — Sapa Warga Steinbach", "+20 reputasi · +60 emas");
  save();
}

function talkReinhardt(npc) {
  const L = npc.questLines;
  if (S.quest === "q1") {
    openDialogue(npc.name, npc.role, S.metRein ? [L.q1[1]] : L.q1, () => {
      S.metRein = true; save();
    });
  } else if (S.quest === "q2") {
    openDialogue(npc.name, npc.role, L.q1done);
  } else if (S.quest === "q3") {
    openDialogue(npc.name, npc.role, L.q2done);
  } else if (S.quest === "q4") {
    openDialogue(npc.name, npc.role, L.q3done, () => {
      addFame(10);
      S.quest = "end";
      S.buildUnlocked = true;
      DATA.chars[1].unlocked = true;
      toast("★ Keturunan raja diketahui warga!",
            "Mode BANGUN DESA terbuka [B] · slot partai #2 terbuka [C]");
      el("btnBuild").disabled = false;
      save(); updateHUD();
    });
  } else {
    openDialogue(npc.name, npc.role, L.end);
  }
}

function talkNpc(npc) {
  if (npc.id === "reinhardt") { talkReinhardt(npc); return; }

  if (npc.id === "kunrad") {
    openDialogue(npc.name, npc.role, npc.lines);
    return;
  }

  /* target quest q1 */
  const isTarget = ["uwe", "greta", "tomas"].includes(npc.id);
  const firstTime = isTarget && S.quest === "q1" && !S.talked.includes(npc.id);
  const lines = [...npc.lines];
  if (isTarget && (firstTime || S.talked.includes(npc.id))) lines.push(npc.questLine);

  openDialogue(npc.name, npc.role, lines, () => {
    if (firstTime) {
      S.talked.push(npc.id);
      toast(`✓ ${npc.name} mengenalmu`, `Warga yang disapa: ${S.talked.length}/3`);
      if (questTargetsDone()) completeQ1();
      else save();
      updateHUD();
    }
  });
}

/* ═══════════ HOTSPOT ═══════════ */
const HOTSPOTS = [
  { id: "tavern", x: WORLD.tavernDoor, r: 26, label: "Masuk Wirtshaus „Zum Goldenen Hirsch“" },
  { id: "well", x: 712, r: 22, label: "Sumur Desa" },
  { id: "chapel", x: 1486, r: 24, label: "Kapelle St. Morgen" },
  { id: "notice", x: 1922, r: 24, label: "Papan Pengumuman" },
];

function useHotspot(h) {
  if (h.id === "tavern") {
    openDialogue("Wirt Kunrad", "Pemilik tavern",
      ["Selamat datang di „Zum Goldenen Hirsch“, Sigmund! Lihat para penyintas di sini..."],
      () => {
        if (S.quest === "q2") {
          addFame(10); S.quest = "q3";
          toast("Quest selesai — Kunjungi Wirtshaus", "+10 reputasi · sekarang rekrut 1 companion");
          if (S.recruited) {          /* sudah rekrut sebelum quest q3 */
            addFame(10); S.quest = "q4";
            toast("Quest selesai — Rekrut Penyintas Pertama",
                  "+10 reputasi · temui penanda ! pada Reinhardt");
          }
          save(); updateHUD();
        }
        openTavern();
      });
  } else if (h.id === "well") {
    openDialogue("Sumur Desa", "Steinbach",
      ["Airnya jernih. Dulu para ksatria Adlerstein menunggang kuda ke sini saat musim kering.",
       "Reinhardt bilang desa ini pernah jadi peristirahatan resmi raja... sebelum semuanya runtuh."]);
  } else if (h.id === "chapel") {
    openDialogue("Kapelle St. Morgen", "Kapel kecil",
      ["Loncengnya masih berbunyi setiap senja. Ordo Morgenstern menjaga lembah ini dari jauh.",
       "Doa di sini memberi ketenangan — mekanik buff akan hadir di chapter berikutnya."]);
  } else if (h.id === "notice") {
    openDialogue("Papan Pengumuman", "Aushang",
      ["• Dicari: pemburu untuk jalur utara (Grauzahn-Pass) — berbahaya!",
       "• Wirtshaus menerima prajurit bayaran berpengalaman.",
       "• Bab 2: serangan raider diperkirakan segera..."]);
  }
}

/* ═══════════ TAVERN / RECRUIT ═══════════ */
function openModal(id) {
  mode = "modal";
  el(id).classList.remove("hidden");
}
function closeModals() {
  el("modalTavern").classList.add("hidden");
  el("modalRoster").classList.add("hidden");
  el("modalBuild").classList.add("hidden");
  if (mode === "modal") mode = "world";
}

function tierBadge(t) { return `<span class="tier">${DATA.tiers[t]}</span>`; }

function openTavern() {
  el("tavGold").textContent = S.gold;
  renderTavern();
  openModal("modalTavern");
  if (S.quest === "q2") { /* quest sudah diproses di useHotspot */ }
}

function renderTavern() {
  const list = el("tavList");
  list.innerHTML = "";
  for (const r of DATA.recruits) {
    const owned = S.recruits.some((x) => x.id === r.id);
    const row = document.createElement("div");
    row.className = "row";
    let action;
    if (owned) action = `<button class="btn done" disabled>✓ Direkrut</button>`;
    else if (S.fame < r.reqFame)
      action = `<span class="row-req">Butuh fame ${r.reqFame}</span>`;
    else if (S.gold < r.cost)
      action = `<span class="row-req">◆ kurang ${r.cost - S.gold}</span>`;
    else
      action = `<button class="btn" data-recruit="${r.id}">Rekrut</button>`;
    row.innerHTML = `
      <span class="clan-dot" style="background:${r.clanColor}"></span>
      <span class="row-main">
        <span class="row-name">${r.name}<span class="clan">${r.clan}</span></span>
        <span class="row-desc">${r.spec} — ${r.desc}</span>
      </span>
      ${tierBadge(r.tier)}
      <span class="row-cost">◆ ${r.cost}</span>
      ${action}`;
    list.appendChild(row);
  }
  list.querySelectorAll("[data-recruit]").forEach((b) => {
    b.onclick = () => recruit(b.getAttribute("data-recruit"));
  });
}

function recruit(id) {
  const r = DATA.recruits.find((x) => x.id === id);
  if (!r || S.gold < r.cost || S.fame < r.reqFame) return;
  S.gold -= r.cost;
  S.recruits.push({ id: r.id, tier: r.tier });
  toast(`⚔ ${r.name} bergabung!`, `${r.spec} · ${DATA.tiers[r.tier]}`);
  if (S.quest === "q3") {
    addFame(10); S.quest = "q4";
    toast("Quest selesai — Rekrut Penyintas Pertama",
          "+10 reputasi · Reinhardt punya kabar besar, temui penanda !");
    save();
  }
  el("tavGold").textContent = S.gold;
  renderTavern();
  updateHUD();
  save();
}

/* ═══════════ PASUKAN (roster + upgrade tier) ═══════════ */
function openRoster() {
  el("rosGold").textContent = S.gold;
  renderRoster();
  openModal("modalRoster");
}

function renderRoster() {
  const list = el("rosList");
  list.innerHTML = "";
  if (!S.recruits.length) {
    list.innerHTML = `<div class="row"><span class="row-desc">
      Belum ada companion. Bicara ke pintu Wirtshaus [E] untuk merekrut.</span></div>`;
    return;
  }
  for (const rc of S.recruits) {
    const r = DATA.recruits.find((x) => x.id === rc.id);
    const nextCost = 200;
    let action;
    if (rc.tier >= 2) action = `<button class="btn done" disabled>✓ Veteran</button>`;
    else if (S.fame < 30) action = `<span class="row-req">Butuh fame 30</span>`;
    else if (S.gold < nextCost) action = `<span class="row-req">◆ kurang ${nextCost - S.gold}</span>`;
    else action = `<button class="btn" data-up="${r.id}">Naik Tier ◆${nextCost}</button>`;
    const st = r.stats;
    const mult = rc.tier === 1 ? 1 : 1.3;
    list.innerHTML += `
      <div class="row">
        <span class="clan-dot" style="background:${r.clanColor}"></span>
        <span class="row-main">
          <span class="row-name">${r.name}<span class="clan">${r.spec}</span></span>
          <span class="row-desc">HP ${Math.round(st.hp * mult)} · ATK ${Math.round(st.atk * mult)} · DEF ${Math.round(st.def * mult)}</span>
        </span>
        ${tierBadge(rc.tier)}
        ${action}
      </div>`;
  }
  list.querySelectorAll("[data-up]").forEach((b) => {
    b.onclick = () => upgradeTier(b.getAttribute("data-up"));
  });
}

function upgradeTier(id) {
  const rc = S.recruits.find((x) => x.id === id);
  if (!rc || rc.tier >= 2 || S.gold < 200 || S.fame < 30) return;
  S.gold -= 200; rc.tier += 1;
  const r = DATA.recruits.find((x) => x.id === id);
  toast(`★ ${r.name} naik tier!`, `${DATA.tiers[rc.tier]} — spesialisasi ${r.spec} dikuatkan`);
  el("rosGold").textContent = S.gold;
  renderRoster();
  updateHUD();
  save();
}

/* ═══════════ BANGUN DESA ═══════════ */
function openBuild() {
  el("bldGold").textContent = S.gold;
  renderBuild();
  openModal("modalBuild");
}

function renderBuild() {
  const list = el("bldList");
  list.innerHTML = "";
  for (const b of DATA.buildPlans) {
    const built = b.id === "fence" && S.fenceBuilt;
    let action;
    if (built) action = `<button class="btn done" disabled>✓ Terpasang</button>`;
    else if (b.id !== "fence") action = `<span class="row-req">Terbuka di ${b.chapter}</span>`;
    else if (S.gold < b.cost) action = `<span class="row-req">◆ kurang ${b.cost - S.gold}</span>`;
    else action = `<button class="btn" data-build="${b.id}">Bangun ◆${b.cost}</button>`;
    list.innerHTML += `
      <div class="row">
        <span class="row-main">
          <span class="row-name">${b.name}<span class="clan">${b.chapter}</span></span>
          <span class="row-desc">${b.desc} · +${b.fame} reputasi</span>
        </span>
        <span class="row-cost">◆ ${b.cost}</span>
        ${action}
      </div>`;
  }
  list.querySelectorAll("[data-build]").forEach((bt) => {
    bt.onclick = () => {
      const b = DATA.buildPlans.find((x) => x.id === bt.getAttribute("data-build"));
      if (!b || S.gold < b.cost || (b.id === "fence" && S.fenceBuilt)) return;
      S.gold -= b.cost;
      addFame(b.fame);
      if (b.id === "fence") { S.fenceBuilt = true; WORLD_FLAGS.fence = true; }
      toast(`🔨 ${b.name} dibangun!`, `+${b.fame} reputasi — desa makin hidup`);
      el("bldGold").textContent = S.gold;
      renderBuild();
      updateHUD();
      save();
    };
  });
}

/* ═══════════ SWITCH CHAR ═══════════ */
function switchChar(dir) {
  const n = DATA.chars.length;
  for (let step = 1; step <= n; step++) {
    const idx = (S.charIdx + (dir || 1) * step + n * 2) % n;
    if (idx !== S.charIdx && DATA.chars[idx].unlocked) {
      S.charIdx = idx;
      const c = DATA.chars[idx];
      toast(`⚔ ${c.name}`, `${c.title} · ${c.weapon} · HP ${c.stats.hp} ATK ${c.stats.atk} DEF ${c.stats.def}`);
      updateHUD();
      save();
      return;
    }
  }
  const next = DATA.chars.find((c) => !c.unlocked);
  if (next) toast(`🔒 ${next.name} belum terbuka`, `Terbuka: ${next.unlockReq}`);
}
function trySwitchTo(idx) {
  const c = DATA.chars[idx];
  if (!c.unlocked) { toast(`🔒 ${c.name}`, `Terbuka: ${c.unlockReq}`); return; }
  if (idx === S.charIdx) return;
  S.charIdx = idx;
  toast(`⚔ ${c.name}`, `${c.title} · ${c.weapon}`);
  updateHUD(); save();
}

/* ═══════════ HUD ═══════════ */
function buildPartySlots() {
  const wrap = el("partySlots");
  wrap.innerHTML = "";
  DATA.chars.forEach((c, i) => {
    const slot = document.createElement("div");
    slot.className = "pslot";
    slot.innerHTML = `
      <span class="num">${i + 1}</span>
      <span class="thumb" style="background-image:url(assets/sprites/mercenary_sheet_${c.sheet}.png)"></span>
      ${c.unlocked ? "" : '<span class="lock">🔒</span>'}`;
    slot.onclick = () => trySwitchTo(i);
    wrap.appendChild(slot);
  });
}

function updateHUD() {
  el("goldVal").textContent = S.gold;
  el("fameVal").textContent = S.fame;
  el("fameTitle").textContent = fameTitle();
  el("fameFill").style.width = Math.min(100, S.fame) + "%";

  const q = DATA.quests[S.quest];
  el("questTitle").textContent = q.title;
  el("questProg").innerHTML = q.prog(S);

  const c = DATA.chars[S.charIdx];
  el("partyName").textContent = `${c.name} — ${c.weapon}`;

  document.querySelectorAll(".pslot").forEach((slot, i) => {
    const ch = DATA.chars[i];
    slot.classList.toggle("active", i === S.charIdx);
    const lock = slot.querySelector(".lock");
    if (ch.unlocked && lock) lock.remove();
    if (!ch.unlocked && !lock) {
      const l = document.createElement("span");
      l.className = "lock"; l.textContent = "🔒";
      slot.appendChild(l);
    }
  });
  el("btnBuild").disabled = !S.buildUnlocked;
}

/* ═══════════ INTERAKSI ═══════════ */
function nearestInteract() {
  let best = null, bestD = 1e9;
  for (const n of npcs) {
    const d = Math.abs(n.x - player.x);
    if (d < 30 && d < bestD) { bestD = d; best = { type: "npc", npc: n }; }
  }
  for (const h of HOTSPOTS) {
    const d = Math.abs(h.x - player.x);
    if (d < h.r && d < bestD) { bestD = d; best = { type: "spot", spot: h }; }
  }
  return best;
}

function interact() {
  const t = nearestInteract();
  if (!t) return;
  if (t.type === "npc") talkNpc(t.npc);
  else useHotspot(t.spot);
}

/* ═══════════ INPUT ═══════════ */
window.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();

  if (mode === "dialogue") {
    if (k === "e" || k === " " || k === "enter") advanceDialogue();
    return;
  }
  if (mode === "modal") {
    if (k === "escape" || k === "e") closeModals();
    else if (k === "p") { closeModals(); openRoster(); }
    else if (k === "b" && S.buildUnlocked) { closeModals(); openBuild(); }
    return;
  }
  keys.add(k);
  if (k === "e") interact();
  else if (k === "c") switchChar(1);
  else if (k === "q") switchChar(-1);
  else if (k === "p") openRoster();
  else if (k === "b") {
    if (S.buildUnlocked) openBuild();
    else toast("🔒 Bangun Desa terkunci", "Selesaikan chain quest Bab 1 — naikkan reputasi dulu");
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());

el("btnRoster").onclick = openRoster;
el("btnBuild").onclick = () => (S.buildUnlocked ? openBuild() : toast("🔒 Bangun Desa terkunci", "Reputasi ≥ 50 + event keturunan raja"));
document.querySelectorAll("[data-close]").forEach((b) => (b.onclick = closeModals));
document.querySelectorAll(".modal").forEach((m) => {
  m.addEventListener("click", (e) => { if (e.target === m) closeModals(); });
});
el("btnReset").onclick = () => {
  try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
  location.reload();
};

/* ═══════════ UPDATE ═══════════ */
const ANIM_FPS = { idle: 6, walk: 10, run: 14, backward: 10 };

function update(dt, t) {
  /* partikel selalu hidup */
  updateWorldParticles(dt);

  /* kamera */
  const target = Math.max(0, Math.min(WORLD.width - VW, player.x - VW / 2));
  cam += (target - cam) * Math.min(1, dt * 8);

  if (mode !== "world") {
    player.anim = "idle";
    stepAnim(player, dt);
    for (const n of npcs) { n.moving = false; stepAnim(n, dt); }
    el("prompt").classList.add("hidden");
    el("npcLabel").classList.add("hidden");
    return;
  }

  /* ── player ── */
  const run = keys.has("shift");
  const speed = run ? 105 : 62;
  const back = keys.has("s") || keys.has("arrowdown");
  let moveDir = 0;
  if (keys.has("a") || keys.has("arrowleft")) moveDir = -1;
  if (keys.has("d") || keys.has("arrowright")) moveDir = 1;

  let vx;
  if (moveDir !== 0) {
    player.facing = moveDir;                 /* berjalan menghadap arah gerak */
    vx = moveDir * speed;
  } else if (back) {
    vx = -player.facing * 52;                /* langkah mundur relatif hadap */
  } else {
    vx = 0;
  }

  /* lompatan */
  if ((keys.has(" ")) && player.onGround) {
    player.vy = -172; player.onGround = false; player.airT = 0;
  }
  if (!player.onGround) {
    player.vy += 500 * dt;
    player.airT += dt;
  }

  player.x += vx * dt;
  player.y += player.vy * dt;
  if (player.y >= DATA.world.groundY) {
    player.y = DATA.world.groundY; player.vy = 0; player.onGround = true;
  }
  player.x = Math.max(30, Math.min(WORLD.gateBlock, player.x));

  /* animasi player */
  if (!player.onGround) player.anim = "jump";
  else if (vx !== 0 && moveDir === 0) player.anim = "backward";
  else if (vx !== 0) player.anim = run ? "run" : "walk";
  else player.anim = "idle";
  stepAnim(player, dt);

  /* ── NPC ── */
  for (const n of npcs) {
    if (n.range) {
      n.x += n.dir * n.speed * dt;
      if (n.x < n.range[0]) { n.x = n.range[0]; n.dir = 1; }
      if (n.x > n.range[1]) { n.x = n.range[1]; n.dir = -1; }
      n.moving = Math.abs(n.x - n.range[0]) > 0.5 && Math.abs(n.x - n.range[1]) > 0.5;
      n.facing = n.dir;
    } else n.moving = false;
    n.anim = n.moving ? "walk" : "idle";
    stepAnim(n, dt);
  }

  /* ── label & prompt ── */
  updateOverlays();
}

function stepAnim(e, dt) {
  const fps = ANIM_FPS[e.anim] || 6;
  e.at += dt;
  const frameDur = 1 / fps;
  if (e.at >= frameDur) {
    e.at -= frameDur;
    const max = e.anim === "idle" ? 4 : 6;
    e.frame = (e.frame + 1) % max;
  }
}

/* ═══════════ RENDER ═══════════ */
function drawSpr(img, col, row, x, y, flip) {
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

function shadowAt(x, y, w) {
  ctx.save();
  ctx.translate(x, y - 1);
  ctx.scale(1, 0.32);
  ctx.fillStyle = "rgba(20,14,8,0.35)";
  ctx.beginPath();
  ctx.arc(0, 0, w, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function charSheet() { return SHEETS[DATA.chars[S.charIdx].sheet]; }

function animFrame(e) {
  if (e.anim === "jump") {
    if (e.airT < 0.09) return [7, 0];
    if (e.vy < -30) return [7, 1];
    if (e.vy < 30) return [7, 2];
    return [7, 3];
  }
  const rowMap = { idle: 0, walk: 1, run: 2, backward: 3 };
  const row = rowMap[e.anim] ?? 0;
  const max = e.anim === "idle" ? 4 : 6;
  return [row, e.frame % max];
}

function drawEntity(e, sheet) {
  if (!sheet || !sheet.complete) return;
  shadowAt(e.x, e.y, 9);
  const [row, col] = animFrame(e);
  const flip = (e.facing || 1) < 0;
  drawSpr(sheet, col, row, e.x, e.y, flip);
}

function marker(x, y, kind, t) {
  const bob = Math.sin(t * 0.006) * 2;
  if (kind === "!") {
    const yy = y - 46 + bob;
    ctx.fillStyle = "#241a12";
    ctx.fillRect(x - 2, yy - 1, 5, 12);
    ctx.fillRect(x - 2, yy + 12, 5, 5);
    ctx.fillStyle = "#ffd94a";
    ctx.fillRect(x - 1, yy, 3, 10);
    ctx.fillRect(x - 1, yy + 13, 3, 3);
  } else {
    /*gelembung "…" untuk target quest */
    const yy = y - 46 + bob;
    ctx.fillStyle = "#241a12";
    ctx.fillRect(x - 8, yy - 1, 16, 11);
    ctx.fillStyle = "#f0e6d2";
    ctx.fillRect(x - 7, yy, 14, 9);
    ctx.fillStyle = "#241a12";
    ctx.fillRect(x - 5, yy + 3, 2, 3);
    ctx.fillRect(x - 1, yy + 3, 2, 3);
    ctx.fillRect(x + 3, yy + 3, 2, 3);
    ctx.fillStyle = "#f0e6d2";
    ctx.fillRect(x - 1, yy + 10, 3, 2);
  }
}

function render(t) {
  drawWorldBack(ctx, cam, t);
  drawWorldMid(ctx, cam, t);

  ctx.save();
  ctx.translate(-Math.round(cam), 0);

  /* NPC */
  for (const n of npcs) {
    const sheet = SHEETS[n.sheet];
    drawEntity(n, sheet);
    /* marker quest */
    if (n.id === "reinhardt") {
      const show = (!S.metRein && S.quest === "q1") || S.quest === "q4";
      if (show) marker(n.x, n.y, "!", t);
    } else if (S.quest === "q1" &&
               ["uwe", "greta", "tomas"].includes(n.id) &&
               !S.talked.includes(n.id)) {
      marker(n.x, n.y, "talk", t);
    }
  }

  /* player */
  drawEntity(player, charSheet());

  ctx.restore();

  drawWorldFront(ctx, cam);
  updateOverlayPos();
}

/* ═══════════ OVERLAY DOM ═══════════ */
const elNpcLabel = document.getElementById("npcLabel");
const elPrompt = document.getElementById("prompt");
let overlayNear = null;

function updateOverlays() {
  const t = nearestInteract();
  overlayNear = t;
  if (t && t.type === "npc") {
    elNpcLabel.innerHTML =
      `${t.npc.name}<span class="sub">${t.npc.role}</span>`;
    elNpcLabel.classList.remove("hidden");
  } else elNpcLabel.classList.add("hidden");

  if (t) {
    const label = t.type === "npc"
      ? `Bicara — ${t.npc.name}`
      : t.spot.label;
    elPrompt.innerHTML = `<kbd>E</kbd>${label}`;
    elPrompt.classList.remove("hidden");
  } else elPrompt.classList.add("hidden");
}

function updateOverlayPos() {
  if (!overlayNear || overlayNear.type !== "npc") return;
  const n = overlayNear.npc;
  const sx = (n.x - cam) / VW * stageRect.width;
  const sy = (n.y - 34) / VH * stageRect.height;
  elNpcLabel.style.left = sx + "px";
  elNpcLabel.style.top = sy + "px";
}

/* ═══════════ LOOP ═══════════ */
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  update(dt, now);
  render(now);
  requestAnimationFrame(frame);
}

/* ═══════════ INIT ═══════════ */
function init() {
  if (S.buildUnlocked) {
    DATA.chars[1].unlocked = true;
    WORLD_FLAGS.fence = S.fenceBuilt;
  }
  buildPartySlots();
  updateHUD();
  refreshRect();
  requestAnimationFrame(frame);

  /* intro → pembuka bab 1 */
  setTimeout(() => {
    if (!S.introDone) {
      S.introDone = true; save();
      const rein = npcs.find((n) => n.id === "reinhardt");
      if (mode === "world" && !S.metRein) talkReinhardt(rein);
    }
  }, 3400);
}

init();
})();
