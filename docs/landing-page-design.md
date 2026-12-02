# Aturan Desain Landing Page ASTRA VERSA

Dokumen ini menjadi batasan desain untuk landing page digital twin di `web/`.
Baca sebelum mengubah `LandingPage.tsx`, `landing.css`, atau komponen di
`web/src/pages/landing/`.

## Status keputusan

### Sudah disepakati

- Landing page berfokus pada dua world visual: **Overview** dan **Misi**.
  Keduanya dirender dalam **satu Canvas utama** yang sama, tetapi sebagai
  world/scene terpisah agar mudah dirapikan tanpa saling memengaruhi.
- Perpindahan Overview↔Misi menggunakan mode switch (sidebar/tombol), bukan
  scroll travel kontinu. Jangan menambahkan scroll vertikal antar world atau
  navigasi horizontal.
- Laboratorium adalah Canvas terpisah yang tampil full screen di `/home` saat
  mode Tim dipilih; bukan halaman dashboard, bukan route `/lab`, bukan bay kecil
  di pinggir, dan bukan bagian dari Canvas utama.
- Gaya low-poly Overview menjadi acuan visual bagi Misi.
- Perpindahan kamera oleh pengguna bukan bagian dari pengalaman: tidak ada
  drag untuk memutar, pan, atau zoom manual.
- Kamera isometrik fixed **K1**: yaw `PI / 4`, pitch `PI / 5`, dan zoom `34`
  dikunci. Hanya target/framing yang berubah per world.
- Drone **D1**: setiap world punya drone/perilaku lokal sendiri.
- Transisi **T1**: saat pindah Overview↔Misi, drone transisi terbang mendekat
  ke arah kamera dengan scale cue kecil sementara + trail, lalu world tujuan
  masuk. `prefers-reduced-motion` melewati animasi (swap/fade singkat, tanpa
  scale cue). Input mode dikunci selama transisi.

### Tinjauan visual lanjutan

- Periksa hasil transisi T1, framing Overview/Misi, dan lab pada browser,
  termasuk ukuran layar kecil dan reduced motion.
- Penyesuaian pose kamera, skala objek sementara transisi, atau warna setelah
  implementasi ini harus dibahas dan disepakati sebelum diubah.

## Arah visual

- Gunakan bentuk, tingkat detail, dan pencahayaan low-poly Overview sebagai
  master. Misi harus terlihat berasal dari lingkungan yang sama, bukan produk
  atau game dengan gaya berbeda.
- Selaraskan palet berdasarkan Overview: hijau sage untuk vegetasi, krem/cokelat
  muda untuk tanah dan jalan, biru-teal untuk air, serta oranye sebagai aksen
  drone dan penanda misi. Ambil nilai warna dari implementasi Overview; jangan
  memperkenalkan palet baru tanpa persetujuan.
- Jaga skala pohon, tanaman, bangunan, dan drone agar sebanding saat berpindah
  scene. Detail tambahan harus membantu membaca sawah, kanal, dan fasilitas lab,
  bukan memenuhi setiap bidang kosong.
- Pertahankan suasana terang dan alami serta kontras yang nyaman. Hindari
  perbedaan mendadak pada warna langit, fog, bayangan, atau material di batas
  scene.
- HUD dan card tetap terbaca, tetapi tidak boleh menutupi drone atau ruas jalan
  yang sedang menjadi fokus perpindahan.

## Kamera dan interaksi

- Pertahankan yaw, pitch, dan zoom isometrik HOME yang sama pada Overview dan
  Misi; framing boleh bergeser lewat target dunia, bukan angle kamera yang
  berbeda.
- Jangan menambahkan kembali kontrol drag, pan, zoom, atau rotasi kamera.
  Jangan mengubah perilaku ini tanpa persetujuan pengguna.
- Navigasi Overview/Misi memakai mode switch. Transisi T1 menampilkan drone
  transisi mendekat ke kamera; hormati `prefers-reduced-motion` dengan swap/fade
  singkat tanpa animasi terbang/scale cue.

## World dan transisi drone

- Overview dan Misi adalah world terpisah dengan komposisi lokal masing-masing.
  Jalan/elemen lokal boleh ada di tiap world, tetapi tidak harus membentuk satu
  ruas kontinu lintas world.
- Saat pindah mode, drone transisi T1 terbang ke arah kamera (scale cue kecil
  sementara + trail), scene swap ke world tujuan, lalu drone world tujuan masuk.
  Hindari teleportasi keras saat animasi aktif.
- Input pindah mode dikunci selama transisi. Pada `prefers-reduced-motion`,
  lakukan swap langsung/fade singkat tanpa scale cue.

## Laboratorium full screen di landing page

- Mode **Tim** di `/home` membuka laboratorium full screen sebagai Canvas
  terpisah. Jangan membuat route `/lab`, memakai `AppLayout`, atau menambah item
  laboratorium ke sidebar dashboard.
- Sidebar landing tetap menempel di pinggir kiri layar dan tetap bisa dipakai di
  atas laboratorium: Overview, Misi, Tim, Kontrol, dan Legenda. Hero landing,
  panel mode, dan kartu pekerja utama disembunyikan selama lab aktif.
- Canvas utama tetap satu Canvas dengan rute jalan/drone yang tidak diubah;
  selama lab aktif, Canvas utama dipause dan scroll body dikunci.
- Dari lab, klik **Overview** atau **Misi** menutup lab dan memicu transisi ke
  world tujuan. Klik **Kontrol** atau **Legenda** menutup lab dan menampilkan
  panel mode itu.
- Tidak ada tombol “Kembali ke Lahan” atau tombol tutup lab tambahan. Satu-satunya
  aksi keluar ke dashboard adalah tombol **Masuk Dashboard** di tengah bawah.
- Lab memakai scene bengkel cutaway isometrik: atap terbuka, lantai keramik
  bersih, dua dinding berjendela kisi, pilar abu-abu, peti, gulungan kabel,
  papan proyek, rak, lemari alat, tanaman, penanda lantai, lampu gantung, jam,
  kipas dinding, rak baterai, dan enam teknisi.
- Tata letak lab mengikuti empat stasiun yang disepakati: meja perakitan bersama
  di kiri-belakang dengan drone di gantry, pojok UI/UX dan 3D printer di
  kiri-depan, dinding empat monitor developer di kanan-belakang, dan meja
  diagnostik di tengah. Drone uji ditempatkan di kanan-belakang, bukan di tengah
  ruangan.
- Teknisi perakit memimpin perakitan di meja bersama; avionik mengambil modul
  dari side tray dan memasangnya; payload mengetik di laptop sambil memantau 3D
  printer; telemetri dan backend bekerja di dinding monitor developer; pimpinan
  diagnostik memeriksa tablet, layar, dan log.
- Animasi lab memakai siklus kecil yang terkoordinasi: layar monitor, LED server,
  drone uji, jam dinding, kipas, rak baterai, dan pose teknisi. Semua animasi
  berhenti saat `paused` atau `prefers-reduced-motion` aktif.
- Kamera lab tidak memakai drag, pan, zoom, atau rotasi manual. Transisi masuk
  memakai fly-over drone dan lerp kamera; klik teknisi fokus ke meja kerja, tutup
  detail kembali ke overview lab.
- Gunakan geometry prosedural; jangan menambah asset baru tanpa persetujuan.

## Batas ruang lingkup

- Batasi pekerjaan pada landing page dan komponen yang langsung mendukung
  visual, kamera, navigasi, serta perjalanan drone.
- Jangan mengubah dashboard operasional, API/backend, autentikasi, data misi,
  maupun fitur halaman lain untuk memenuhi pekerjaan desain landing.
- Jangan menambahkan section 3D, kontrol baru, efek, dependensi, atau perubahan
  arsitektur yang tidak diminta.
- Jika satu keputusan mengubah struktur halaman, sudut kamera, atau pengalaman
  scroll, berhenti dan minta persetujuan sebelum menerapkannya.

## Checklist sebelum perubahan dianggap selesai

- [ ] Satu Canvas utama dengan dua world terpisah (Overview/Misi); lab adalah
      Canvas full screen terpisah di landing page, bukan route atau dashboard.
- [ ] Yaw, pitch, dan zoom HOME tetap; hanya target/framing yang bergeser per world.
- [ ] Bentuk low-poly, palet, pencahayaan, dan skala Misi selaras dengan
      Overview.
- [ ] Transisi T1 Overview↔Misi berjalan bersih; reduced motion memakai swap/fade
      singkat tanpa scale cue.
- [ ] HUD tidak menutupi fokus transisi/scene.
- [ ] Laboratorium memakai empat stasiun yang disepakati dan animasi teknisi
      sesuai peran tanpa menggeser kamera utama landing.
- [ ] Tampilan tetap berfungsi pada layar kecil, fallback tanpa WebGL, dan
      pengaturan reduced motion; animasi lab berhenti saat dipause.
- [ ] Perubahan tidak meluas ke dashboard operasional atau fitur lain.
