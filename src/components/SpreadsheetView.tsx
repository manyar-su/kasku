import React, { useState } from 'react';
import { User, Product, Customer, Transaction, Debt } from '../types';
import { FileSpreadsheet, Download, Upload, Copy, Check, ExternalLink, RefreshCw, Sparkles, ArrowLeft, ShieldCheck, Database } from 'lucide-react';
import { formatRupiah } from '../utils/formatters';

interface SpreadsheetViewProps {
  user: User;
  products: Product[];
  customers: Customer[];
  transactions: Transaction[];
  debts: Debt[];
  onUpdateUser: (updated: User) => void;
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  refreshData: () => void;
}

export const SpreadsheetView: React.FC<SpreadsheetViewProps> = ({
  user,
  products,
  customers,
  transactions,
  debts,
  onUpdateUser,
  onBack,
  showToast,
  refreshData,
}) => {
  const [webhookUrl, setWebhookUrl] = useState(user.sheetsWebhookUrl || '');
  const [isCopied, setIsCopied] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  // Google Apps Script Template Code
  const appsScriptCode = `// ===== GOOGLE APPS SCRIPT DATABASE SINKRONISASI KASKU WARUNG =====
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    
    if (data.ping) {
      return ContentService.createTextOutput(JSON.stringify({ status: "OK", message: "KASKU Connected!" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    
    // 1. Sheet Barang
    if (data.products && Array.isArray(data.products)) {
      var sheetBarang = ss.getSheetByName("Barang") || ss.insertSheet("Barang");
      sheetBarang.clear();
      sheetBarang.appendRow(["ID Barang", "Nama Barang", "Kategori", "Harga Beli", "Harga Jual", "Stok"]);
      data.products.forEach(function(p) {
        sheetBarang.appendRow([p.id, p.name, p.categoryName || "-", p.buyPrice, p.sellPrice, p.stock]);
      });
    }

    // 2. Sheet Pelanggan & Hutang
    if (data.customers && Array.isArray(data.customers)) {
      var sheetPelanggan = ss.getSheetByName("Pelanggan") || ss.insertSheet("Pelanggan");
      sheetPelanggan.clear();
      sheetPelanggan.appendRow(["ID Pelanggan", "Nama Pelanggan", "No. WhatsApp", "Total Hutang (Rp)"]);
      data.customers.forEach(function(c) {
        sheetPelanggan.appendRow([c.id, c.name, c.whatsapp, c.totalDebt]);
      });
    }

    // 3. Sheet Transaksi
    if (data.transactions && Array.isArray(data.transactions)) {
      var sheetTrx = ss.getSheetByName("Transaksi") || ss.insertSheet("Transaksi");
      sheetTrx.clear();
      sheetTrx.appendRow(["ID Transaksi", "Tanggal", "Pelanggan", "Tipe Pembayaran", "Total Transaksi (Rp)"]);
      data.transactions.forEach(function(t) {
        sheetTrx.appendRow([t.id, t.date, t.customerName || "Umum", t.paymentType, t.total]);
      });
    }

    return ContentService.createTextOutput(JSON.stringify({ status: "SUCCESS", time: new Date().toISOString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch(err) {
    return ContentService.createTextOutput(JSON.stringify({ error: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

  const handleCopyScript = () => {
    navigator.clipboard.writeText(appsScriptCode);
    setIsCopied(true);
    showToast('✓ Kode Apps Script disalin ke clipboard!', 'success');
    setTimeout(() => setIsCopied(false), 3000);
  };

  const handleSaveAndSync = async () => {
    if (!webhookUrl.trim()) {
      showToast('Harap masukkan URL Web App Google Apps Script', 'info');
      return;
    }

    setIsTesting(true);
    try {
      const response = await fetch('/api/sheets-sync-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          webhookUrl: webhookUrl.trim(),
          payload: {
            shopName: user.shopName,
            products,
            customers,
            transactions,
          },
        }),
      });

      const resData = await response.json();
      if (!response.ok || !resData.success) {
        throw new Error(resData.error || 'Gagal tersambung ke Google Sheets');
      }

      const updatedUser = { ...user, sheetsWebhookUrl: webhookUrl.trim() };
      onUpdateUser(updatedUser);
      showToast('✓ Berhasil tersambung! Seluruh data warung disinkronkan ke Google Sheets.', 'success');
    } catch (err: any) {
      showToast(`Gagal koneksi: ${err.message}`, 'error');
    } finally {
      setIsTesting(false);
    }
  };

  // CSV Generator Helper
  const downloadCSV = (filename: string, headers: string[], rows: (string | number)[][]) => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`✓ File ${filename} berhasil di-download!`, 'success');
  };

  const handleExportProductsCSV = () => {
    const headers = ['ID Barang', 'Nama Barang', 'Harga Beli', 'Harga Jual', 'Stok', 'Batas Stok Minimum'];
    const rows = products.map((p) => [p.id, p.name, p.buyPrice, p.sellPrice, p.stock, p.minStock]);
    downloadCSV(`Data_Barang_Warung_${user.shopName.replace(/\s+/g, '_')}.csv`, headers, rows);
  };

  const handleExportCustomersCSV = () => {
    const headers = ['ID Pelanggan', 'Nama Pelanggan', 'No. WhatsApp', 'Total Hutang (Rp)'];
    const rows = customers.map((c) => [c.id, c.name, c.whatsapp, c.totalDebt]);
    downloadCSV(`Data_Pelanggan_Warung_${user.shopName.replace(/\s+/g, '_')}.csv`, headers, rows);
  };

  const handleExportTransactionsCSV = () => {
    const headers = ['ID Transaksi', 'Tanggal', 'Nama Pelanggan', 'Status Pembayaran', 'Total (Rp)'];
    const rows = transactions.map((t) => [
      t.id,
      t.date,
      t.customerName || 'Pelanggan Umum',
      t.paymentType,
      t.total,
    ]);
    downloadCSV(`Laporan_Transaksi_${user.shopName.replace(/\s+/g, '_')}.csv`, headers, rows);
  };

  return (
    <div className="space-y-4 pb-24 max-w-md mx-auto px-3.5 pt-3">
      {/* Top Header */}
      <div className="flex items-center gap-2">
        <button
          onClick={onBack}
          className="p-2 bg-white/80 hover:bg-white rounded-2xl border border-white/60 shadow-2xs text-gray-700"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-xl font-black text-emerald-950 flex items-center gap-1.5">
            <span>Database Spreadsheet</span>
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
          </h2>
          <p className="text-xs text-emerald-700 font-medium">
            Integrasi Google Sheets & Download Laporan Excel/CSV
          </p>
        </div>
      </div>

      {/* Google Sheets Live Sync Card */}
      <div className="glass-card p-4 rounded-3xl space-y-3.5 border-emerald-300">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-2xl">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-gray-900 text-sm">Penautan Google Sheets Live</h3>
              <p className="text-[11px] text-gray-500 font-medium">Sinkronkan data otomatis ke Google Spreadsheet Anda</p>
            </div>
          </div>
        </div>

        {/* URL Web App Input */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-gray-800">
            URL Google Apps Script Web App:
          </label>
          <input
            type="url"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            placeholder="https://script.google.com/macros/s/.../exec"
            className="w-full bg-white border border-gray-300 rounded-2xl p-3 text-xs font-mono text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />

          <button
            onClick={handleSaveAndSync}
            disabled={isTesting}
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3 rounded-2xl text-xs flex items-center justify-center gap-2 shadow-md uppercase tracking-wider"
          >
            {isTesting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-amber-300" />
            )}
            <span>{isTesting ? 'Mencoba Koneksi...' : 'Simpan & Sinkronkan ke Google Sheets'}</span>
          </button>
        </div>
      </div>

      {/* Step by Step Setup Guide */}
      <div className="glass-card p-4 rounded-3xl space-y-3">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
          <h3 className="font-black text-gray-900 text-xs uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>Cara Menautkan ke Google Sheets (3 Langkah Mudah)</span>
          </h3>
        </div>

        <ol className="space-y-3 text-xs text-gray-700 font-medium leading-relaxed">
          <li className="flex items-start gap-2.5 bg-emerald-50/80 p-2.5 rounded-2xl border border-emerald-100">
            <span className="bg-emerald-700 text-white font-extrabold text-[11px] w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              1
            </span>
            <div>
              <strong>Buat Spreadsheet Baru</strong> di Google Sheets (ketik <code className="bg-white px-1 rounded font-mono text-emerald-800">sheet.new</code> di browser).
            </div>
          </li>

          <li className="flex items-start gap-2.5 bg-emerald-50/80 p-2.5 rounded-2xl border border-emerald-100">
            <span className="bg-emerald-700 text-white font-extrabold text-[11px] w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              2
            </span>
            <div className="space-y-2 w-full">
              <div>
                Buka menu <strong>Ekstensi &gt; Apps Script</strong>, lalu salin kode otomatis KASKU di bawah ini:
              </div>
              <button
                type="button"
                onClick={handleCopyScript}
                className="w-full bg-white hover:bg-emerald-100/80 text-emerald-900 border border-emerald-300 font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs transition-colors shadow-2xs"
              >
                {isCopied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-emerald-700" />}
                <span>{isCopied ? 'Tersalin ke Clipboard!' : 'Salin Kode Google Apps Script'}</span>
              </button>
            </div>
          </li>

          <li className="flex items-start gap-2.5 bg-emerald-50/80 p-2.5 rounded-2xl border border-emerald-100">
            <span className="bg-emerald-700 text-white font-extrabold text-[11px] w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5">
              3
            </span>
            <div>
              Klik tombol <strong>Terapkan (Deploy) &gt; Aplikasi Web Baru</strong>. Atur akses ke <em>"Siapa Saja (Anyone)"</em>. Salin URL hasilnya dan tempelkan pada kolom URL di atas!
            </div>
          </li>
        </ol>
      </div>

      {/* Offline CSV Download Section */}
      <div className="glass-card p-4 rounded-3xl space-y-3">
        <h3 className="font-black text-gray-900 text-xs uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-100 pb-2">
          <Download className="w-4 h-4 text-emerald-600" />
          <span>Download File Spreadsheet (.CSV Excel)</span>
        </h3>

        <div className="grid grid-cols-1 gap-2 pt-1">
          <button
            onClick={handleExportProductsCSV}
            className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 font-extrabold py-2.5 px-3.5 rounded-2xl text-xs flex items-center justify-between transition-all"
          >
            <span className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export Data Barang & Stok (.CSV)</span>
            </span>
            <span className="text-[10px] text-gray-400 font-bold">{products.length} Barang</span>
          </button>

          <button
            onClick={handleExportCustomersCSV}
            className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 font-extrabold py-2.5 px-3.5 rounded-2xl text-xs flex items-center justify-between transition-all"
          >
            <span className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export Data Pelanggan & Hutang (.CSV)</span>
            </span>
            <span className="text-[10px] text-gray-400 font-bold">{customers.length} Pelanggan</span>
          </button>

          <button
            onClick={handleExportTransactionsCSV}
            className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 font-extrabold py-2.5 px-3.5 rounded-2xl text-xs flex items-center justify-between transition-all"
          >
            <span className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export Laporan Transaksi Warung (.CSV)</span>
            </span>
            <span className="text-[10px] text-gray-400 font-bold">{transactions.length} Transaksi</span>
          </button>
        </div>
      </div>
    </div>
  );
};
