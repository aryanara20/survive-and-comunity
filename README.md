# survive-and-comunity — "STEINBACH"

Game RPG **survive & community** di dunia yang dilanda perang (bukan zombie):
kamu adalah **Sigmund von Ehrenthal**, mantan anak raja yang tersingkir ke desa
terpencil **Steinbach**, membangun reputasi, merekrut penyintas, dan perlahan
membangun kembali kekuasaan — Bab per Bab.

## Menjalankan game

```bash
python3 -m http.server 8000
# buka http://localhost:8000
```

Kontrol: **A/D** gerak · **S** langkah mundur · **SPASI** lompat · **SHIFT** lari
· **E** bicara/interaksi · **C** ganti karakter · **P** pasukan · **B** bangun desa

## Isi repo

| Path | Isi |
|---|---|
| `index.html` + `game/` | Game Bab 1 — desa Steinbach, quest fame, tavern rekrut, switch char |
| `iso.html` + `game/iso.js` | **Demo tampilan isometrik 2.5D** dari desa yang sama (proyeksi 2:1, atap piramida, NPC wander) — eksperimen view, terpisah dari peta samping utama |
| `voxel.html` + `game/voxel.js` | **Demo voxel 3D (three.js WebGL)** — desa dari kubus 1×1×1, kamera ortografis isometrik 2:1, tubuh char telanjang + equipment (tombol 1-4) muncul di badan saat di-equip |
| `docs/GAME_DESIGN.md` | Desain lengkap: konsep, sistem (fame/recruit/build/switch), peta dunia desa, outline Bab 1–5 |
| `docs/CLANS.md` | **Breakdown clan & NPC knight** — 10 faksi, spesialisasi, roster per tier, jalur rekrut |
| `assets/sprites/` | Sprite sheet pixel-art 32×32 (10 aksi + 6 varian warna) + metadata JSON |
| `tools/` | Generator sprite sheet + test render headless: samping (`test_world.js`), iso (`test_iso.js`), integrasi DOM (`test_dom.js`, `test_iso_dom.js`) |

## Sistem utama (Bab 1 sudah bisa dimainkan)

- **Reputasi/fame** → gelar → unlock (recruit Tier II, event keturunan raja)
- **Quest chain Bab 1**: sapa warga → tavern → rekrut → identitas anak raja
- **Wirtshaus „Zum Goldenen Hirsch“**: rekrut companion (spec + tier I/II, bisa di-upgrade)
- **Mode Bangun Desa** terbuka setelah diketahui sebagai keturunan raja
- **Switch 4 karakter** `[C]` — Sigmund (royal), Reinhardt Adlerstein (Grand
  Commander), Elara Rothbach, Wulf Hartenstein (terbuka per chapter)

## Regenerasi aset

```bash
python3 -m venv .venv && .venv/bin/pip install Pillow
.venv/bin/python tools/generate_mercenary_sprites.py
```
