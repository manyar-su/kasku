# KASKU — Catat Sekarang, Bayar Nanti

Aplikasi pencatatan kas & hutang warung sederhana, ringan, dan bisa dipasang di HP (PWA). Dibuat untuk warung-warung kecil yang butuh solusi cepat mencatat transaksi, stok barang, dan hutang pelanggan tanpa kerumitan.

---

## Fitur Utama

- **Catat Transaksi** — Lunas maupun bayar nanti (hutang)
- **Manajemen Pelanggan** — Data kontak dan riwayat hutang
- **Manajemen Stok Barang** — Harga beli, harga jual, kategori
- **Scan Struk Belanjaan** — OCR otomatis dengan Sumopod Gemini API
- **Scan Catatan Tangan** — Baca bon/buku hutang tulisan tangan
- **Tagihan Sabtu** — Kirim tagihan ke pelanggan via WhatsApp
- **Laporan** — Ringkasan transaksi dan keuntungan warung
- **Export Spreadsheet** — Download CSV atau sinkronkan ke Google Sheets
- **PWA** — Install di HP seperti aplikasi native, bekerja offline

---

## Teknologi

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4
- **Backend**: Node.js + Express (untuk API OCR proxy)
- **AI OCR**: Sumopod Gemini 3.1 Flash Lite
- **Storage**: LocalStorage (data tersimpan di perangkat)

---

## Menjalankan Secara Lokal

**Prasyarat:** Node.js 18+ atau Bun

1. Clone repo dan install dependencies:
   ```bash
   npm install
   # atau
   bun install
   ```

2. Salin file environment:
   ```bash
   cp .env.example .env.local
   ```

3. (Opsional) Isi `SUMOPOD_API_KEY` di `.env.local` untuk fitur scan struk/catatan tangan.

4. Jalankan server development:
   ```bash
   npm run dev
   ```

5. Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Deploy ke Vercel

Proyek ini siap di-deploy ke Vercel sebagai **Serverless Functions**.

1. Push ke GitHub
2. Import repo di [vercel.com](https://vercel.com)
3. Set environment variable `SUMOPOD_API_KEY` di Vercel Dashboard (opsional, untuk fitur scan)
4. Deploy!

---

## Struktur Direktori

```
src/
├── components/     # Semua komponen UI
├── types/          # TypeScript type definitions
├── utils/          # Helper functions (storage, formatters)
└── App.tsx         # Root component

server.ts           # Express server (API routes untuk OCR)
public/             # PWA assets (manifest, service worker)
```

---

## Lisensi

Apache-2.0
