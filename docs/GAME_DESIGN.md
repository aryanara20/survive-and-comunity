# GAME DESIGN — "STEINBACH" (survive-and-comunity)

> Konsep inti: **survive & community** di dunia yang dilanda perang — **bukan zombie**.
> Ancaman utama: **raider, bandit, dan serangan penguasa baru**.
> Pemain adalah **mantan anak raja** yang tersingkir ke daerah terpencil,
> membangun reputasi (fame), merekrut penyintas/kompanion, dan perlahan
> membangun kembali desa & kekuasaan.

---

## 1. Ringkasan Konsep

| Elemen | Isi |
|---|---|
| Protagonis | **Sigmund von Ehrenthal** — bekas putera kerajaan Ehrenthal yang runtuh |
| Sahabat / Grand Commander | **Reinhardt Adlerstein** — sahabat masa kecil, keluarga ksatria Adlerstein |
| Dunia | Kerajaan **Ehrenthal** yang ditaklukkan **Regent Moritz Eisenfaust** |
| Lokasi awal | Desa **Steinbach**, lembah terpencil bekas wilayah Ehrenthal |
| Ancaman | Raider pegunungan (Clan Grauzahn), bandit hutan (Rabenbande), Legion penakluk (Eisenfaust), perusahaan bayaran hitam |
| Sistem utama | Fame/reputasi → unlock; Recruit companion (spec + tier); Switch 4 karakter; Mode bangun desa; Clan favor |
| Struktur konten | **Chapter per chapter** (Bab 1 s/d Bab 5) |

---

## 2. Empat Karakter Utama (switch char)

Tombol switch: **[C]** atau klik slot di HUD (kiri bawah). Hanya karakter yang
sudah terbuka yang bisa dipilih; tiap karakter punya stats & senjata berbeda.

| # | Nama | Peran | Sheet | Buka di |
|---|---|---|---|---|
| 1 | **Sigmund von Ehrenthal** | All-rounder: pedang + perisai (pewaris) | `royal` | Awal game |
| 2 | **Reinhardt Adlerstein** | Lanze/kavaleri darat — Komandan | `crimson` | Bab 1 selesai (fame ≥ 50) |
| 3 | **Elara Rothbach** | Pemanah & pengintai (clan Rothbach) | `olive` | Bab 3 — chain quest Clan Rothbach |
| 4 | **Wulf Hartenstein** | Kapak perang, penyerbu berat | `night` | Bab 4 — Clan Hartenstein bersekutu |

> Karakter yang tidak dipilih tetap hidup di cerita (mis. Reinhardt sebagai NPC
> Grand Commander di desa, Elara sebagai mata-mata di chapter 3).

---

## 3. Sistem Kunci

### 3.1 Fame (Reputasi)
Bar0–100+ dengan gelar:

| Fame | Gelar | Contoh unlock |
|---|---|---|
| 0–19 | Orang Asing | — |
| 20–49 | Dikenal Warga | Recruit Tier I di tavern |
| 50–74 | Disegani | **⚠ Trigger: diketahui sebagai keturunan raja → Mode Bangun Desa**, recruit Tier II |
| 75–99 | Dilayani Bangsawan | Clan favor naik, quest klans Bab 3+ |
| 100+ | Legenda Lembah | Recruit Tier III/IV, chapter akhir |

Sumber fame: quest, menang serangan, menyelesaikan chain quest klans,
membangun fasilitas desa, event desa.

### 3.2 Recruit Companion — Wirtshaus "Zum Goldenen Hirsch"
Setiap NPC punya **spesialisasi (spec)** dan **tier yang bisa dinaikkan**:

| Tier | Gelar | Syarat umum | Biaya upgrade berikutnya |
|---|---|---|---|
| I | Kader / Rekrut | gold, fame ≥ 20 | 200 emas + fame 30 |
| II | Veteran | gold + fame | 500 emas + fame 60 + quest klans |
| III | Ritter (Master) | gold + fame + favor klans | 1000 emas + fame 90 + chain quest klans |
| IV | Legenda | unik, maks 1 per spesialisasi | — (tidak bisa dibeli, hanya via cerita) |

- Tavern menampilkan rekrut **rotasi** dari member Tier I–II klans netral/sekutu.
- Spesialisasi contoh: `Schildwache`, `Bogenschütz/in`, `Speerträger`,
  `Feldscher` (medic), `Zweihänder`, `Ritterliche Lanze`, `Ingenieur Pengepung`.
- Setiap rekrut membawa **clan badge** → membuka jalur chain quest klans.

### 3.3 Mode Bangun Desa (trigger)
1. Syarat: **fame ≥ 50**.
2. Event: warga/Reinhardt mengenali **cap/tanda kerajaan** pada diri Sigmund
   ("masih 1 daerah kerajaan yang runtuh") → dipublikasikan ke seluruh desa.
3. Unlock tombol **[B] Bangun Desa**: panel rencana pembangunan
   (dinding, menara jaga, menara pasar, ladang, rumah penyintas, gerbang besi).
4. Tiap bangunan butuh material (kayu/batu/emas) + syarat chapter; membangun
   menaikkan fame, kapasitas penduduk, dan slot rekrut.

### 3.4 Sistem Clan
10+ clan/kelompok dengan **spesialisasi masing-masing** (lihat `CLANS.md`):
klan ksatria bekas Ehrenthal, ordo, raider, bandit, legion penakluk, dan
perusahaan bayaran. Sistem **clan favor (0–100)** mempengaruhi harga tavern,
quest, dan aliansi di Bab 5.

### 3.5 Serangan (Bab 2+)
- **Raiders/Bandit**: serangan ke desa → mini-defense (benteng sederhana),
  menang = fame + rampasan; kalah = rugi material/penduduk.
- **Legion Eisenfaust**: pengepungan besar di Bab 4–5 → butuh menara & dinding
  hasil Mode Bangun Desa + knight ber-tier tinggi.

---

## 4. Chapter (Bab) — Rantai Cerita

| Bab | Judul | Isi utama | Unlock di akhir bab |
|---|---|---|---|
| **1** | **Bangun Nama** | Tiba di Steinbach, sapa warga, kenalan tavern, rekrut pertama, naikkan fame | 🔓 Mode Bangun Desa + slot switch #2 (Reinhardt) |
| **2** | **Gerbang & Penjarah** | Serangan pertama Clan Grauzahn, benteng desa, warga mulai percaya | 🔓 Menara jaga, rekrut Tier II, slot switch #3 mulai terbuka via quest |
| **3** | **Jejak Darah Raja** | Chain quest klans (Rothbach, Eisenwald, Bergstahl) — bukti keturunan raja | 🔓 Slot switch #3 (Elara), favor klans, tavern ekspansi |
| **4** | **Serangan Penguasa** | Legion Eisenfaust menyerang; perlu dinding, menara, knight ber-tier | 🔓 Slot switch #4 (Wulf), bangunan militer |
| **5** | **Mengembalikan Panji** | Aliansi klans → serangan balik ke Festung Graustein; akhir rantai | — (finale) |

Tiap bab punya **quest utama (chain)** + quest sampingan desa/klan.

---

## 5. WORLD BUILD — Desa Steinbach (1 desa, Bab 1)

### 5.1 Lingkungan (environment)
- **Waktu**: sore keemasan (golden hour) — hangat, damai tapi tegang.
- **Layer parallax** (belakang → depan):
  1. Langit gradien + matahari + awan pixel bergerak lambat.
  2. Pegunungan biru abu (2 punggungan, parallax 0.2–0.35).
  3. Garis hutan gelap (fir/pinus) di kaki pegunungan (parallax 0.5).
  4. **Palisade kayu** desa + menara jaga + gerbang (parallax 0.75).
  5. Jalur desa (tanah) + rumput — lapisan jalan yang dilewati player.
- **Dekorasi hidup**: asap cerobong, bara api tempa, kilau lentera, awan,
  rumput/tanaman, ember, peti, jerami, kayu bakar.

### 5.2 Elemen desa (layout baris, dunia ± 2600 px)

| # | Elemen | Fungsi gameplay |
|---|---|---|
| 1 | **Rumah petani** (2–3, atap jerami) | Rumah warga, quest sampingan, tempat berlindung saat serangan |
| 2 | **Wirtshaus „Zum Goldenen Hirsch“** (2 lantai, papan nama rusa emas) | **Rekrut companion**, info berita, minum → buff sementara |
| 3 | **Schmiede „Schmiede Brandt“** (tempa + apung bara) | Upgrade senjata/tier, beli perisai |
| 4 | **Sumur desa** + lapangan pasar | Titik temu warga, event desa, air (material) |
| 5 | **Kapelle** kecil (lonceng) | Penyembuh (Feldscher), doa → buff, ritual bab 3 |
| 6 | **Palisade + Gerbang + menara jaga** | Pertahanan serangan; gerbang terkunci di Bab 1 → teaser Bab 2 |
| 7 | **Ladang + kandang** di pinggir | Sumber pangan/material, target bangun bab 2+ |
| 8 | **Papan pengumuman (Aushang)** | Papan quest/klan |
| 9 | Pohon cemara/birch, pagar, peti, jerami, lentera | Dekorasi + peneduh jalan |

### 5.3 NPC desa (Bab 1)

| NPC | Peran | Catatan |
|---|---|---|
| **Reinhardt Adlerstein** | Sahabat → Grand Commander | Pemberi quest utama Bab 1, penanda `!` |
| **Uwe** | Petani tua | Target quest "sapa warga", cerita latar Ehrenthal |
| **Greta** | Pedagang sayur | Target quest, rumor tavern |
| **Tomas Brandt** | Pandai besi muda | Target quest, teaser upgrade |
| **Wirt Kunrad** | Pemilik tavern | Buka modal rekrut |
| **Wache Berthold** | Penjaga gerbang | Penjaga gerbang terkunci, teaser Bab 2 |
| Rekrut tavern | Companion spec+tier | Rotasi dari roster klans (lihat `CLANS.md`) |

### 5.4 Struktur file implementasi

```
index.html          — canvas + HUD + modal
game/style.css      — UI pixel medieval
game/data.js        — karakter, rekrut, quest, NPC, rencana bangun
game/world.js       — peta desa, layer parallax, gambar bangunan/dekorasi
game/main.js        — loop, input, player, NPC, quest, switch char, UI
assets/sprites/     — sheet karakter (royal/crimson/olive/night + aksi)
docs/GAME_DESIGN.md — dokumen ini
docs/CLANS.md       — breakdown clan & NPC knight
tools/              — generator sprite sheet
```
