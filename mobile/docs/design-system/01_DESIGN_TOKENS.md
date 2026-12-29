# 01. Astra Versa UI 2.0 — Design Tokens & Visual Language

Dokumen ini mendefinisikan identitas visual tunggal (*Single Source of Truth*) untuk ekosistem **Astra Versa** (Landing Page 3D, Web Dashboard React, dan Mobile Ground Station Flutter) dengan konsep **Spatial Floating HUD**.

## 1. Palet Warna Adaptif (2 Mode Lingkungan)

> Mobile Ground Station dikunci ke 2 mode: **Morning (Light)** dan **Night (Dark)**. Mode Sore diparkir dan tidak diimplementasikan di aplikasi mobile.

### A. Mode Pagi / Morning (Light)
- **Canvas Background:** `#DCE2DC` (Soft Sage-Mist)
- **Surface Glass (Card):** `rgba(255, 255, 255, 0.78)`
- **Surface Glass Elevated (Modal/Drawer):** `rgba(255, 255, 255, 0.88)`
- **Border Subtle:** `1px solid rgba(30, 41, 43, 0.08)`
- **Text Primary:** `#1E292B` (Deep Forest Slate)
- **Text Secondary:** `#526063` (Muted Slate)

### B. Mode Malam / Night (Low-Light Tactical)
- **Canvas Background:** `#141B22` (Deep Tactical Slate)
- **Surface Glass (Card):** `rgba(24, 32, 40, 0.82)`
- **Surface Glass Elevated:** `rgba(30, 40, 50, 0.92)`
- **Border Subtle:** `1px solid rgba(255, 255, 255, 0.08)`
- **Text Primary:** `#F1F5F9` (Crisp Off-White)
- **Text Secondary:** `#94A3B8` (Cool Slate Gray)

### C. Warna Aksen & Semantik (Konsisten di Semua Tema)
- **Brand Primary (Astra Emerald):** `#2E8B57` (Active menu, status `ONLINE`, tombol simpan)
- **Hardware Action (Seeder Orange):** `#E86A33` (Ikon drone, waypoint peta, slider `GESER UNTUK DROP`)
- **Alert & Warning (Amber Gold):** `#F59E0B` (Peringatan cuaca, status `Backend offline`, aksen border kiri)
- **Emergency Stop (Signal Crimson):** `#EF4444` (Khusus tombol `STOP` / `Stop darurat`)
- **Disarmed / Neutral Pill:** `#389894` (Teal lembut untuk status `DISARMED`)

## 2. Efek Kaca (*Frosted Glassmorphism*) & Elevasi
- **Backdrop Blur:** `16px` (Web: `backdrop-filter: blur(16px)`, Flutter: `ImageFilter.blur(sigmaX: 16, sigmaY: 16)`).
- **Soft Shadow:** `0 8px 24px rgba(15, 23, 26, 0.06)` (Mode Terang) / `0 8px 24px rgba(0, 0, 0, 0.32)` (Mode Gelap).
- **Aturan Anti-Kotak Kaku:** Dilarang menggunakan sudut siku tajam (`0px`) atau *tech corner brackets* dari desain lama.

## 3. Sudut Membulat (*Border Radius*)
- **Large Container / Drawer / Bottom Sheet:** `24px`
- **Standard Card / Map Frame:** `16px` – `20px`
- **Input Field / Inner Sub-Card:** `12px`
- **Pill Chips / Status Badge / Action Button:** `9999px` (Full Pill)

## 4. Tipografi & Skala Huruf
- **Primary UI Font:** `Plus Jakarta Sans` atau `Inter`
- **Telemetry & Numeric Font:** `JetBrains Mono` (Wajib mengaktifkan `tabular-nums` agar angka telemetri tidak bergeser saat berubah setiap detik).
- **Micro-Header (Label Kategori):** `11px`, `Weight: 700`, `UPPERCASE`, `Letter-spacing: +0.08em`.
- **Telemetry Hero Value:** `20px` – `24px`, `Weight: 700`, `JetBrains Mono`.
- **Body / Description:** `13px` – `14px`, `Weight: 400/500`.