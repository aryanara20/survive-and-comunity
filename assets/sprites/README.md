# Sprite Sheet — Mercenary (pixel art 32×32)

Aset karakter lengkap bergaya pixel-art medieval, terinspirasi dari devlog
*The Black Muster* (Hatmat Studio): prajurit bayaran bertopi baja + buckler,
siap dipakai untuk game side-view.

Semua frame **transparan (RGBA)**, menghadap **kanan** (balik horizontal untuk
hadap kiri), garis tanah di y=29.

## File

| File | Isi |
|---|---|
| `mercenary_sheet.png` | Sheet utama 192×320 (6 kolom × 10 baris), 1x |
| `mercenary_sheet_4x.png` | Preview 4× nearest-neighbour |
| `mercenary_sheet_labeled.png` | Preview 4× + label baris & nomor frame |
| `mercenary_sheet_crimson.png` | Varian seragam merah (pasukan) |
| `mercenary_sheet_olive.png` | Varian seragam olive (pasukan) |
| `preview.gif` | Animasi semua aksi (preview) |
| `actions/*.png` | Strip per aksi (dipotong dari sheet) |
| `mercenary.json` | Metadata: ukuran frame, baris, jumlah frame, fps, loop |

## Aksi (baris 0–9)

| Baris | Aksi | Frame | FPS | Loop | Keterangan |
|---|---|---|---|---|---|
| 0 | `idle` | 4 | 6 | ✓ | diam, napas |
| 1 | `walk` | 6 | 10 | ✓ | jalan maju |
| 2 | `run` | 6 | 14 | ✓ | lari (badan condong) |
| 3 | `backward` | 6 | 10 | ✓ | mundur |
| 4 | `swing` | 5 | 12 | — | ayunan pedang: windup → sapuan → follow-through |
| 5 | `thrust` | 4 | 12 | — | tusukan lunge |
| 6 | `parry` | 4 | 8 | — | buckler terangkat + kilau blok |
| 7 | `jump` | 4 | 8 | — | jongkok → lepas → apex → turun |
| 8 | `hurt` | 3 | 8 | — | terkena pukul |
| 9 | `death` | 6 | 8 | — | terhuyung, lalu jatuh ke belakang |

## Cara pakai

**Phaser 3**

```js
this.load.spritesheet('merc', 'assets/sprites/mercenary_sheet.png',
  { frameWidth: 32, frameHeight: 32 });

this.anims.create({
  key: 'walk',
  frames: this.anims.generateFrameNumbers('merc', { start: 0, end: 5, zeroPad: 0 }),
  frameRate: 10, repeat: -1,
  // frame = row * 6 + i   →  baris walk = 1  →  mulai dari 6
});
```

Karena sheet di-*packing* per baris (kolom = 6), index frame global =
`baris × 6 + nomor_frame_di_baris`. Contoh: `swing` baris 4 → frame 24–28.

**Godot 4** — SpriteFrames: tambah animation, "Add Frame(s) from Sprite Sheet",
pilih 6 kolom × 10 baris, blok baris yang diinginkan, atur FPS & loop sesuai
tabel di atas.

**Unity** — Sprite Mode: Multiple, Grid 32×32, slice, lalu pakai
`SpriteRenderer` + `Animator` (urutkan sprite per baris).

Pivot/origin ada di **(13, 29)** = titik kaki, supaya karakter tidak melayang
saat diposisikan di tanah.

## Regenerasi

```bash
python3 -m venv .venv && .venv/bin/pip install Pillow
.venv/bin/python tools/generate_mercenary_sprites.py
```

Semua pose diatur di `build_actions()` (sudut lengan, bob, langkah kaki,
rotasi jatuh) — ubah angka di situ lalu jalankan ulang script untuk
menghasilkan sheet baru. Varian warna ada di dict `VARIANTS`.
