# Enigma I · Simulator Kriptografi 3D Interaktif (Lengkap: Tahap 1, 2 & 3)

Simulasi 3D mekanis dan kriptografis akurat dari mesin **Enigma I (Wehrmacht / Heer WWII)** terinspirasi dari gaya *technical cutaway* 3D, dibangun dengan **React + TypeScript + Vite + Tailwind CSS + Three.js (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, GSAP) + Web Audio API**.

## Fitur Lengkap
1. **Mode 1 – Mainkan Mesin & Live 3D Circuit (`Play Mode`):**
   - Ketik menggunakan keyboard fisik komputer (`A–Z`) atau klik tombol 3D.
   - Kertas Operator pengelompokan 5 huruf (*5-Gruppen*) & pemancar radio **Kode Morse** (audio + lampu sinyal).
   - **X-Ray & Animasi Aliran Listrik 3D (Slow-Motion / Step-by-Step):** Bola cahaya & jalur konduktor menyala berurutan melewati `Baterai (+) → Saklar 3-Tab → Plugboard (masuk) → ETW → 3 Rotor → Reflector UKW-B → 3 Rotor → Plugboard (keluar) → Saklar Huruf Baru → Bohlam Lampu → Baterai (−)`.
2. **Mode 2 – Bongkar & Pasang (`Teardown & Assembly Mode`):**
   - **Exploded View Slider (`0% – 100%`)** menguraikan 7 lapisan mekanis ke udara secara mulus.
   - **Manual Assembly & Rak 5 Rotor (`Rotor I–V`):** Lepas tutup, pelat penutup rotor, panel lampboard, cabut/tukar rotor di poros dengan area *snap-target* 3D berpendar, serta setel *Ring Setting* pada rotor yang sedang dilepas di meja kerja 3D.
   - **Inspect Mode:** Klik komponen 3D untuk membaca spesifikasi material, nama asli Jerman, dan fungsi mekanisnya.
3. **Mode 3 – Edukasi & Simulasi Pengirim–Penerima (`Education & Dual-Role Sim`):**
   - **Bab 1:** Perbandingan interaktif *Caesar Cipher* vs Polialfabetik Enigma & mengapa huruf tidak pernah terenkripsi menjadi dirinya sendiri (*Reflector UKW-B*).
   - **Bab 2:** Panduan interaktif menyetel 4 Kunci Harian (*Schlüsseltafel*: *Walzenlage*, *Ringstellung*, *Grundstellung*, *Steckerverbindungen*) dengan verifikasi langsung.
   - **Bab 3:** Simulasi Stasiun Pengirim (enkripsi + transmisi radio Morse) & Stasiun Penerima (dekripsi dengan kunci identik) beserta bukti visual simetri jalur listrik resiprokal.

## Cara Menjalankan di Komputer Lokal / Antigravity IDE

```bash
# 1. Masuk ke folder proyek
cd enigma-3d

# 2. Instal dependensi
npm install

# 3. (Opsional) Uji akurasi kriptografi historis (Node 22+)
npm run verify:engine

# 4. Jalankan server development
npm run dev
```

## Membuat File HTML Mandiri (Tanpa Server)

```bash
npm run build:standalone
# Menghasilkan dist/enigma-standalone.html
```
