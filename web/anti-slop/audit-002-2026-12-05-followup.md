# Tindak lanjut audit 002: Tahap 11B

Disetujui: nomor 1 sampai 7. Pengujian mode inspeksi 3D (bagian dari nomor 2) ditunda ke Tahap 11C atas permintaan.

| No | Status | Perbaikan |
|---|---|---|
| 1 | Selesai | "Sembunyikan" memindah fokus ke pegangan widget berikutnya, atau ke widget sebelumnya bila yang disembunyikan adalah yang terakhir. "Tambah" memfokuskan pegangan widget baru. Keduanya diumumkan lewat `aria-live`. Tab berikutnya tetap di dalam panel. |
| 2 | Selesai (kecuali 3D) | Menemukan bug nyata: saat urutan berubah, React memindah node widget dan pointer capture lepas, sehingga seretan berhenti di tengah jalan dan gulir otomatis tidak pernah jalan. Pendengar seret sekarang dipasang di `window`. Gulir otomatis per frame di zona 56 px tepi panel. Posisi tujuan dihitung `dropIndex` (urutan baca grid; setiap baris memakai pita setinggi item tertingginya, jadi aman untuk ukuran campuran), plus histeresis 12 px agar tidak bolak-balik. |
| 3 | Selesai | `droneStore.dropsStatus` (`idle`/`loading`/`ok`/`error`) diisi oleh `useDropHistory`; data dan pemanggil lama tidak berubah. Widget menampilkan "Riwayat drop gagal dimuat" (nada warn) dan tidak lagi menulis "0 drop tercatat" ketika fetch gagal. |
| 4 | Selesai | Tepi widget yang diseret memakai `--av-primary` (forest), bukan oranye. |
| 5 | Selesai | Alasan elevasi `--av-shadow-2` ditulis di CSS: item benar-benar melayang di atas widget lain selama diseret. |
| 6 | Selesai | Reset di Pengaturan memakai `ConfirmDialog` dengan judul dan teks yang sama dengan reset di Overview. |
| 7 | Selesai | Daya ukuran sedang: estimasi terbang dipindah ke bawah angka utama (keputusan berikutnya bagi operator); rincian listrik menjadi daftar instrumen tiga baris. Selisih tinggi kolom sekarang 4 px (sebelumnya sekitar 100 px). |

Tambahan dari review visual: di kolom sempit, tombol baris alat yang turun baris kini rata kanan.

Verifikasi: `tsc -b` dan eslint bersih; vitest 162/162 (ada tes baru: `dropIndex` ukuran campuran, fokus setelah sembunyikan/tambah, status error drop, konfirmasi reset di Pengaturan); build produksi berhasil; Chrome 71/71 cek 11B (termasuk gulir otomatis dan seret antarbaris di 1440x900 dan 1280x680, sentuh di 390 px, terang dan gelap) dan 66/66 regresi 11A (satu kali gagal karena tile peta belum selesai dimuat; lolos pada dua kali ulang).

Ditunda ke 11C: uji seret widget saat mode inspeksi 3D aktif.
