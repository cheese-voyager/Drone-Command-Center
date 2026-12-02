# Model Drone 3D Dashboard

Model prosedural drone seeder ASTRA VERSA untuk dashboard, di
`web/src/components/drone3d/`. Dibangun dengan three, @react-three/fiber, dan
@react-three/drei yang sudah terpasang. Model ini terpisah dari drone low-poly
landing page, yang tidak diubah.

**Penting**: model ini dibuat dari 5 render CAD di `Foto Drone.zip`, tanpa file
CAD asli (STEP atau STL). Bentuk mengikuti render, tetapi dimensi dan geometri
**tidak identik** dengan CAD. Semua angka di `geometry.ts` adalah estimasi.

---

## 1. Struktur

| File | Isi |
|---|---|
| `geometry.ts` | Dimensi (`DIM`, mm) dan builder geometri: lengan, pelat, lengkung gear, pipa, lantai dan flens magazine, cincin, rotor, slot seed |
| `materials.tsx` | Material, konteks sorotan, dan mode transparan (`DroneLookProvider`, `usePartMaterials`) |
| `parts/Frame.tsx` | Pelat tengah atas (tepi kuning) dan pelat mounting bawah |
| `parts/Arms.tsx` | Empat lengan bertruss |
| `parts/LandingGear.tsx` | Dua lengkung hitam, dua skid, dua batang atas, tutup krem |
| `parts/SeedMagazine.tsx` | Flens, magazine terbuka, dua pipa melengkung |
| `parts/RotaryChamber.tsx` | Housing, bibir, shroud atas, poros, rotor dua kantong |
| `parts/SeedBalls.tsx` | Seed bomb (instanced) |
| `parts/MotorAssumption.tsx` | Motor, asumsi visual, mati secara default |
| `SeederDrone.tsx` | Rakitan tanpa Canvas, bisa dipasang di scene mana pun |
| `DroneViewer.tsx` | Canvas siap pakai: kamera per mode, cahaya studio, fallback |
| `GroundShadow.tsx` | Bayangan tanah lembut (statis) |

Koordinat: 1 satuan dunia = 100 mm, skid menyentuh y = 0, +z = depan (muka
rotary chamber), +x = kanan penonton dari depan.

## 2. Pemakaian

```tsx
import { DroneViewer } from "../components/drone3d";

<DroneViewer
  mode="full"                       // full | top | front | seed | seed-transparent | highlight
  highlight="rotaryChamber"         // dipakai di mode highlight
  seedFill={seed ? seed.remaining / seed.loaded : null}
  attitude={{ pitch: status?.pitch, roll: status?.roll }}
/>
```

- `seedFill` bernilai `null` atau `undefined` bila tidak ada data. Magazine
  digambar kosong, tidak diisi angka palsu. Halaman pemakai tetap harus
  menuliskan status "tidak ada data".
- `attitude` dalam derajat, sesuai backend (`math.degrees`). Dibatasi ±45°.
  Nilai `null` digambar datar.
- Viewer bersifat dekoratif-informatif (`role="img"` dengan label tampilan).
  Data tetap harus tampil sebagai teks di halaman.
- Untuk halaman dashboard, impor dengan `React.lazy` agar three tidak masuk ke
  bundle awal.

## 3. Mode visual

| Mode | Kamera | Catatan |
|---|---|---|
| `full` | Ortografis three-quarter | Mengikuti bahasa isometrik landing |
| `top` | Atas, depan di bawah layar | Truss lengan dan lubang pelat terlihat |
| `front` | Depan | Dibandingkan dengan render tampak depan CAD |
| `seed` | Agak frontal, diperbesar ke seeder | Melihat lewat bukaan lengkung gear |
| `seed-transparent` | Sama dengan `seed` | Housing magazine, pipa, dan chamber menjadi bening |
| `highlight` | Three-quarter | Bagian lain menjadi bayangan tipis |

Kamera tetap tanpa animasi perpindahan. `interactive` (OrbitControls) hanya
untuk evaluasi di preview.

## 4. Rendering dan performa

- `frameloop="demand"`: hanya render saat ada perubahan, tanpa loop terus-menerus.
- DPR dibatasi `[1, 2]`, `powerPreference: "low-power"`.
- Geometri setiap lengan digabung menjadi satu mesh. Seed bomb memakai
  `InstancedMesh`.
- Lingkungan pantulan dibuat dari `Lightformer` lokal (`frames={1}`), tanpa
  memuat HDR dari internet.
- Tone mapping netral, latar transparan, tanpa outline hitam dan tanpa efek
  neon.
- Tidak ada animasi berjalan, sehingga `prefers-reduced-motion` terpenuhi.
  OrbitControls di preview mematikan damping saat reduced motion aktif.
- Fallback: deteksi WebGL sendiri, ditambah error boundary. Bila gagal, tampil
  teks "Tampilan 3D tidak tersedia". `hooks/useWebGLSupport` tidak dipakai
  karena selalu mengembalikan `true`. Hook itu dipakai landing, jadi dibiarkan.

## 5. Preview pengembangan

`npm run dev`, lalu buka `/drone-preview.html` (contoh:
`/drone-preview.html?mode=seed-transparent&theme=dark`). File:
`web/drone-preview.html`, `web/src/dev/dronePreview.tsx`. Preview tidak masuk
build produksi dan tidak terhubung ke router. Slider isi seed dan attitude di
sana adalah simulasi preview, bukan telemetri.

## 6. Apa yang diambil dari referensi dan apa yang diestimasi

| Bagian | Terlihat di render (diikuti) | Estimasi atau asumsi |
|---|---|---|
| Konfigurasi | X quad, sepasang lengan merah di kanan dan sepasang biru di kiri pada tampak depan | Skala total dari asumsi wheelbase F450 450 mm (spesifikasi umum F450, bukan dari CAD) |
| Lengan | Truss segitiga di permukaan atas dan samping, dudukan motor bundar berlubang, sirip ujung berlubang lonjong, braket pangkal dengan bukaan U | Lebar 27 mm, tinggi 14 mm, jumlah segmen truss, jumlah dan posisi lubang baut, bawah balok terbuka |
| Pelat tengah | Pelat putih bertepi kuning, lubang tengah, slot | Bentuk lobus, ukuran dan posisi slot |
| Pelat bawah | Pelat putih bercelah di bawah lengan | Ukuran 100 x 120 mm, posisi slot |
| Landing gear | Lengkung hitam tinggi, ruas miring dengan slot lalu melengkung turun, 2 skid karbon, 2 batang atas, tutup krem | Jarak lengkung depan-belakang (±50 mm), panjang skid 210 mm, tebal kaki 8 x 12 mm |
| Magazine | Kotak di atas dua pipa, flens abu-abu yang lebih lebar di atas | Kedalaman 70 mm. Sisi atas terbuka diambil dari render isometrik. Dua lubang lantai menafsirkan bentuk bundar di dalam tray pada render isometrik. Tonjolan kecil di tray tidak dimodelkan karena fungsinya tidak jelas. |
| Pipa | Dua pipa melengkung menyatu ke chamber dari kiri atas dan kanan atas | Diameter 26 mm, bentuk kurva Bezier |
| Rotary chamber | Housing bundar, muka depan dengan lubang poros, shroud setengah lingkaran di atas, rotor dengan sekat S dan dua kantong | Kedalaman 34 mm, tebal dinding, sudut shroud |
| Seed bomb | Bola, sekitar 5 per baris di magazine, 2 per pipa, 2 di rotor | Diameter 22 mm, 2 baris di magazine (kapasitas visual 16), warna tanah (render CAD memakai abu-abu default) |
| Motor | **Tidak ada di render** | `MotorAssumption`: silinder semi-transparan, mati secara default |
| Baling-baling, baterai, FC, elektronik | **Tidak ada di render** | Tidak dimodelkan |

## 7. Keterbatasan yang diketahui

- Bayangan tanah statis, tidak ikut pitch dan roll. `ContactShadows` drei tidak
  tergambar pada setup ini (diuji dengan frameloop demand dan always).
- Kapasitas visual 16 bola bukan kapasitas fisik magazine. `seedFill` hanya
  memetakan rasio.
- Rotor belum berputar saat drop. Bisa ditambahkan dari event `drop_event`
  bila dibutuhkan.
- Bila file STEP tersedia, ganti geometri prosedural dengan GLB hasil ekspor.
  API `SeederDrone` dan `DroneViewer` bisa dipertahankan.
