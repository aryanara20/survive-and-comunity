/* ═══════════ STEINBACH — data game ═══════════
 * Karakter, companion tavern, NPC desa, quest, rencana bangun.
 * Referensi clan: docs/CLANS.md
 */

const DATA = {
  world: { width: 2600, groundY: 246, spawn: 380, gateBlock: 2235 },

  /* ── 4 karakter utama (switch dengan [C]) ── */
  chars: [
    {
      id: "sigmund", name: "Sigmund von Ehrenthal", title: "Pewaris Ehrenthal",
      sheet: "royal", unlocked: true, unlockReq: "",
      weapon: "Pedang & Perisai",
      stats: { hp: 100, atk: 12, def: 10, spd: 60 },
    },
    {
      id: "reinhardt", name: "Reinhardt Adlerstein", title: "Grand Commander",
      sheet: "crimson", unlocked: false,
      unlockReq: "Selesaikan Bab 1 (reputasi ≥ 50)",
      weapon: "Lanze Adlerstein",
      stats: { hp: 120, atk: 16, def: 12, spd: 55 },
    },
    {
      id: "elara", name: "Elara Rothbach", title: "Pemanah Rimba",
      sheet: "olive", unlocked: false,
      unlockReq: "Bab 3 — chain quest Clan Rothbach",
      weapon: "Busur Panjang",
      stats: { hp: 80, atk: 14, def: 6, spd: 75 },
    },
    {
      id: "wulf", name: "Wulf Hartenstein", title: "Axtkämpfer",
      sheet: "night", unlocked: false,
      unlockReq: "Bab 4 — Clan Hartenstein bersekutu",
      weapon: "Kapak Perang",
      stats: { hp: 140, atk: 20, def: 8, spd: 50 },
    },
  ],

  /* ── Rekrut tavern (rotasi Bab 1, dari roster klans) ── */
  recruits: [
    {
      id: "torben", name: "Torben Eisenwald", clan: "Clan Eisenwald",
      clanColor: "#8a93a6", spec: "Schildwache", tier: 1, cost: 100, reqFame: 0,
      desc: "Dinding perisai dari hutan barat — spesialis pertahanan",
      stats: { hp: 90, atk: 8, def: 16, spd: 45 },
    },
    {
      id: "wenza", name: "Wenza Bergstahl", clan: "Clan Bergstahl",
      clanColor: "#6b5136", spec: "Penembak Silang", tier: 1, cost: 120, reqFame: 0,
      desc: "Crossbow pegunungan utara — jarak jauh & pengepung",
      stats: { hp: 75, atk: 14, def: 6, spd: 50 },
    },
    {
      id: "clemens", name: "Bruder Clemens", clan: "Orden Morgenstern",
      clanColor: "#d9d9cf", spec: "Feldscher", tier: 1, cost: 150, reqFame: 0,
      desc: "Pendeta-ksatria muda — penyembuh lapangan",
      stats: { hp: 85, atk: 6, def: 8, spd: 55 },
    },
    {
      id: "torvald", name: "Torvald Hartenstein", clan: "Clan Hartenstein",
      clanColor: "#7a4f2a", spec: "Speerträger", tier: 1, cost: 90, reqFame: 0,
      desc: "Tombak perbukitan — cepat & murah",
      stats: { hp: 80, atk: 11, def: 7, spd: 65 },
    },
    {
      id: "ulf", name: "„Silberpfeil“ Ulf", clan: "Clan Rothbach",
      clanColor: "#3f6b3a", spec: "Bogenschütze", tier: 2, cost: 300, reqFame: 50,
      desc: "Pemanah cepat hutan timur — Tier Veteran",
      stats: { hp: 95, atk: 18, def: 9, spd: 70 },
    },
    {
      id: "dietmar", name: "„Die Mauer“ Dietmar", clan: "Clan Eisenwald",
      clanColor: "#8a93a6", spec: "Tameng Veteran", tier: 2, cost: 320, reqFame: 50,
      desc: "Mengunci barisan pertahanan — Tier Veteran",
      stats: { hp: 120, atk: 12, def: 22, spd: 42 },
    },
  ],

  /* ── NPC desa ── */
  npcs: [
    {
      id: "reinhardt", name: "Reinhardt Adlerstein", role: "Sahabat → Grand Commander",
      x: 655, sheet: "crimson", range: [600, 745], speed: 16, marker: "quest",
      lines: [
        "Sigmund! Syukurlah kau selamat. Desa ini tempat kita berlari dulu waktu kecil.",
        "Lembah Ehrenthal sudah jatuh ke tangan Regent Eisenfaust... tapi di sini, di Steinbach, kita masih punya harapan.",
        "Dengar: bangun namamu dulu. Sapa warga, kenali mereka. Reputasi adalah mata uang sejati sebelum emas.",
      ],
      questLines: {
        q1: [
          "Mulai dari sana: sapa Uwe di ladang, Greta di pasar, dan Tomas anak Brandt di bengkelnya.",
          "Warga yang mengenalmu akan bicara. Anak raja yang menyamar pun butuh teman sebelum punya takhta.",
        ],
        q1done: [
          "Bagus! Nama Sigmund von Ehrenthal mulai terdengar di Steinbach.",
          "Sekarang ke Wirtshaus „Zum Goldenen Hirsch“ — Kunrad tahu banyak hal, dan di sana kamu bisa merekrut orang.",
        ],
        q2done: [
          "Kau sudah melihat para penyintas yang berkumpul di tavern.",
          "Rekrut satu orang untuk mulai membangun pasukanmu. Tidak ada raja tanpa pengikut.",
        ],
        q3done: [
          "...Tunggu. Cincin itu — cap elang di jari tanganmu. Aku tahu cap itu.",
          "Sigmund... kau anak raja. Pewaris Ehrenthal yang sebenarnya!",
          "Warga harus tahu ini. Steinbach akan bangun kembali — dan aku, Reinhardt Adlerstein, akan menjadi Grand Commandermu.",
          "★ Reputasi melonjak! Mode BANGUN DESA terbuka [B] · Karakter ke-2 terbuka [C]",
        ],
        end: [
          "Ambil waktumu bangun desa ini. Gerbang di ujung timur akan segera kita buka —",
          "...tapi dengar itu? Raider Grauzahn mencium bau kelemahan. Bab 2 segera datang.",
        ],
      },
    },
    {
      id: "kunrad", name: "Wirt Kunrad", role: "Pemilik Wirtshaus",
      x: 520, sheet: "olive", range: [505, 545], speed: 6, marker: "",
      lines: [
        "Masuk, masuk! Wirtshaus „Zum Goldenen Hirsch“ — tempat terbaik di seluruh lembah.",
        "Para penyintas dari banyak klans nongkrong di sini. Mau rekrut? Buka pintunya, tekan [E].",
      ],
    },
    {
      id: "uwe", name: "Uwe", role: "Petani tua",
      x: 215, sheet: "night", range: [140, 330], speed: 10, marker: "",
      lines: [
        "Hmph, orang baru. Aku Uwe, tanah ladang ini dulu milik ayahku.",
        "Waktu Ehrenthal masih utuh, pangeran kecil serang ke sini menunggang kuda poni. Sekarang... ya begini.",
      ],
      questLine: "Oh... pangeran kecil yang dulu? Mungkin bukan kebetulan kau kembali, nak. Aku doakan Steinbach.",
    },
    {
      id: "greta", name: "Greta", role: "Pedagang sayur",
      x: 810, sheet: "plum", range: [770, 870], speed: 12, marker: "",
      lines: [
        "Sayur segar! Wortel dari ladang barat, bawang dari...",
        "Oh, maaf — aku Greta. Kamu yang bersama Reinhardt, ya? Anak-anak muda itu selalu berdua sejak kecil.",
      ],
      questLine: "Steinbach mengenalmu sekarang. Aku akan cerita ke pembeli lain — nama baik itu menular, nak!",
    },
    {
      id: "tomas", name: "Tomas Brandt", role: "Pandai besi muda",
      x: 1085, sheet: "straw", range: [1055, 1115], speed: 6, marker: "",
      lines: [
        "Ayah sedang ke hutan ambil arang. Aku Tomas — yang menjaga tempa.",
        "Pedang itu kelihatan tajam... kalau perlu kota, atau upgrade tier senjata, nanti kita bicara. Itu bakal ada di Bab berikutnya.",
      ],
      questLine: "Bengkel terbuka untukmu, Sigmund. Namamu sudah kudengar dari semua orang di sini!",
    },
    {
      id: "berthold", name: "Wache Berthold", role: "Penjaga gerbang timur",
      x: 2195, sheet: "plum", range: [2185, 2210], speed: 5, marker: "",
      lines: [
        "Berhenti di sini. Gerbang timur ditutup atas perintah — jalur ke Festung Graustein terlalu berbahaya.",
        "Rumor: Raider Grauzahn berkumpul di pass. Itu urusan Bab 2, kawan. Sekarang bangun namamu dulu.",
      ],
    },
  ],

  /* ── Quest utama Bab 1 ── */
  quests: {
    q1: {
      title: "Sapa Warga Steinbach",
      prog: (s) =>
        `Bicara dengan warga: ${["uwe", "greta", "tomas"]
          .map((id) => {
            const n = DATA.npcs.find((n) => n.id === id).name;
            return `<span class="${s.talked.includes(id) ? "done" : ""}">${
              s.talked.includes(id) ? "✓" : "•"} ${n}</span>`;
          })
          .join("<br>")}`,
    },
    q2: {
      title: "Kunjungi Wirtshaus",
      prog: () => `Masuk ke <span class="done">Wirtshaus „Zum Goldenen Hirsch“</span> (pintu, tekan [E])`,
    },
    q3: {
      title: "Rekrut Penyintas Pertama",
      prog: (s) => `Rekrut 1 companion di tavern <b>(${s.recruited ? 1 : 0}/1)</b> — emas: cukup!`,
    },
    q4: {
      title: "Temui Reinhardt",
      prog: () => `Reinhardt punya kabar besar — cari penanda <span style="color:#ffd98a">!</span> di dekat sumur`,
    },
    end: {
      title: "Bab 1 Selesai ✓",
      prog: () =>
        `Bangun desa dengan <b>[B]</b> · ganti karakter dengan <b>[C]</b><br>Bab 2 — „Gerbang &amp; Penjarah“ menyusul`,
    },
  },

  /* ── Rencana bangun desa ── */
  buildPlans: [
    { id: "fence", name: "Pagar Desa", cost: 50, chapter: "Bab 1", placeable: true, slotX: 2055, fame: 5,
      desc: "Pagar kayu di lahan timur — simbol bahwa Steinbach hidup kembali" },
    { id: "tower", name: "Menara Jaga", cost: 250, chapter: "Bab 2", fame: 10,
      desc: "Pengintai serangan raider dari jauh (dibutuhkan Bab 2)" },
    { id: "wall", name: "Dinding Palisade Baru", cost: 400, chapter: "Bab 2", fame: 12,
      desc: "Memperkuat palisade menghadap Grauzahn-Pass" },
    { id: "farm", name: "Ladang & Kandang", cost: 150, chapter: "Bab 2", fame: 6,
      desc: "Kapasitas pangan desa +10 penduduk" },
    { id: "house", name: "Rumah Penyintas", cost: 300, chapter: "Bab 3", fame: 8,
      desc: "Slot hunian baru → slot rekrut bertambah" },
    { id: "market", name: "Menara Pasar", cost: 350, chapter: "Bab 3", fame: 9,
      desc: "Perdagangan antar desa — harga tavern lebih murah" },
  ],

  fameTitles: [
    [0, "Orang Asing"],
    [20, "Dikenal Warga"],
    [50, "Disegani"],
    [75, "Dilayani Bangsawan"],
    [100, "Legenda Lembah"],
  ],

  tiers: ["", "Tier I · Kader", "Tier II · Veteran", "Tier III · Ritter", "Tier IV · Legenda"],
};
