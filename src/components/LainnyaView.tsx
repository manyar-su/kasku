import React, { useState, useRef } from 'react';
import { User, SubView } from '../types';
import {
  BarChart3,
  Bell,
  MessageSquare,
  Store,
  RefreshCw,
  Smartphone,
  Trash2,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  FileSpreadsheet,
  BookOpen,
  Sparkles,
  Calculator,
  HardDrive,
  Download,
  Upload,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { getAutoBackupInfo, downloadBackupJSON, restoreFromBackupJSON } from '../utils/storage';

interface LainnyaViewProps {
  user: User;
  onNavigateSubView: (subView: SubView) => void;
  onUpdateUser: (user: User) => void;
  onResetDemoData: () => void;
  onClearAllData: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const LainnyaView: React.FC<LainnyaViewProps> = ({
  user,
  onNavigateSubView,
  onUpdateUser,
  onResetDemoData,
  onClearAllData,
  showToast,
}) => {
  const [shopName, setShopName] = useState(user.shopName);
  const [userName, setUserName] = useState(user.name);
  const [userWa, setUserWa] = useState(user.whatsapp || '');
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isConfirmClearOpen, setIsConfirmClearOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const backupInfo = getAutoBackupInfo();

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser({
      ...user,
      shopName: shopName.trim() || 'Warung Maris',
      name: userName.trim() || 'Maris',
      whatsapp: userWa.trim() || '081298765432',
    });
    setIsEditProfileOpen(false);
    showToast('✓ Profil warung berhasil diperbarui', 'success');
  };

  const handleFileRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        const success = restoreFromBackupJSON(content);
        if (success) {
          showToast('✓ Data berhasil dipulihkan dari file backup!', 'success');
          setTimeout(() => {
            window.location.reload();
          }, 1200);
        } else {
          showToast('File backup tidak valid atau rusak', 'error');
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4 pb-24 max-w-md mx-auto px-4 pt-3">
      {/* Profile Card Header */}
      <div className="bg-white p-4 rounded-3xl border border-gray-200 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-100 text-emerald-800 p-3 rounded-2xl font-black text-lg">
            <Store className="w-6 h-6 text-emerald-700" />
          </div>
          <div>
            <div className="font-black text-gray-900 text-base">{user.shopName || 'Warung Maris'}</div>
            <div className="text-xs text-gray-500 font-medium">{user.name} • {user.email}</div>
          </div>
        </div>

        <button
          onClick={() => setIsEditProfileOpen(true)}
          className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200 hover:bg-emerald-100"
        >
          Edit
        </button>
      </div>

      {/* Main Menu Items */}
      <div className="bg-white rounded-3xl border border-gray-200 divide-y divide-gray-100 overflow-hidden shadow-sm">
        {/* Kalkulator Daftar Belanjaan (Kulakan Modal) */}
        <div
          onClick={() => onNavigateSubView('kalkulator-belanja')}
          className="group p-4 hover:bg-amber-50/80 active:bg-amber-100/60 transition-all duration-200 cursor-pointer flex items-center justify-between bg-amber-50/20"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-100 text-amber-900 rounded-2xl group-hover:bg-amber-200 group-hover:scale-105 transition-all duration-200">
              <Calculator className="w-5 h-5 text-amber-800" />
            </div>
            <div>
              <div className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5 group-hover:text-amber-900 transition-colors">
                <span>Kalkulator Daftar Belanjaan</span>
                <span className="bg-amber-100 text-amber-900 text-[9px] font-black px-2 py-0.5 rounded-full border border-amber-300">
                  Kulakan Modal
                </span>
              </div>
              <div className="text-xs text-gray-500 font-medium">Hitung total modal grosir dari stok terdaftar</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-amber-700 group-hover:translate-x-0.5 transition-all duration-200" />
        </div>

        {/* Database Spreadsheet & Google Sheets */}
        <div
          onClick={() => onNavigateSubView('spreadsheet')}
          className="group p-4 hover:bg-emerald-50/80 active:bg-emerald-100/60 transition-all duration-200 cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-2xl group-hover:bg-emerald-200 group-hover:scale-105 transition-all duration-200">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5 group-hover:text-emerald-900 transition-colors">
                <span>Database Spreadsheet</span>
                <span className="bg-emerald-100 group-hover:bg-emerald-200 text-emerald-800 text-[9px] font-black px-2 py-0.5 rounded-full border border-emerald-300 transition-colors">
                  Google Sheets
                </span>
              </div>
              <div className="text-xs text-gray-500 font-medium">Penautan Google Sheets & download .CSV</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all duration-200" />
        </div>

        {/* Laporan Keuangan */}
        <div
          onClick={() => onNavigateSubView('laporan')}
          className="group p-4 hover:bg-emerald-50/80 active:bg-emerald-100/60 transition-all duration-200 cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-700 rounded-2xl group-hover:bg-emerald-200 group-hover:scale-105 transition-all duration-200">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-gray-900 text-sm group-hover:text-emerald-900 transition-colors">Laporan Keuangan & Grafik</div>
              <div className="text-xs text-gray-500 font-medium">Tren penjualan mingguan & analisa margin</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all duration-200" />
        </div>

        {/* Tagihan Sabtu */}
        <div
          onClick={() => onNavigateSubView('tagihan-sabtu')}
          className="group p-4 hover:bg-amber-50/80 active:bg-amber-100/60 transition-all duration-200 cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-100 text-amber-800 rounded-2xl group-hover:bg-amber-200 group-hover:scale-105 transition-all duration-200">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-gray-900 text-sm group-hover:text-amber-900 transition-colors">Tagihan Sabtu (Kirim WA)</div>
              <div className="text-xs text-gray-500 font-medium">Pengingat hutang pelanggan massal</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-amber-700 group-hover:translate-x-0.5 transition-all duration-200" />
        </div>

        {/* Template Pesan WA */}
        <div
          onClick={() => onNavigateSubView('template-wa')}
          className="group p-4 hover:bg-emerald-50/80 active:bg-emerald-100/60 transition-all duration-200 cursor-pointer flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-2xl group-hover:bg-emerald-200 group-hover:scale-105 transition-all duration-200">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-gray-900 text-sm group-hover:text-emerald-900 transition-colors">Template Pesan WhatsApp</div>
              <div className="text-xs text-gray-500 font-medium">Format teks tagihan otomatis</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-emerald-700 group-hover:translate-x-0.5 transition-all duration-200" />
        </div>

        {/* Panduan Singkat Penggunaan */}
        <div
          onClick={() => onNavigateSubView('panduan')}
          className="group p-4 hover:bg-amber-50/80 active:bg-amber-100/60 transition-all duration-200 cursor-pointer flex items-center justify-between bg-amber-50/30"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-100 text-amber-900 rounded-2xl group-hover:bg-amber-200 group-hover:scale-105 transition-all duration-200">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5 group-hover:text-amber-900 transition-colors">
                <span>Panduan Singkat Penggunaan</span>
                <span className="bg-amber-100 group-hover:bg-amber-200 text-amber-900 text-[9px] font-black px-2 py-0.5 rounded-full border border-amber-300 transition-colors flex items-center gap-0.5">
                  <Sparkles className="w-2.5 h-2.5 text-amber-600" /> Tutorial
                </span>
              </div>
              <div className="text-xs text-gray-500 font-medium">Cara tambah pelanggan, catat transaksi & fitur WA</div>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-amber-700 group-hover:translate-x-0.5 transition-all duration-200" />
        </div>
      </div>

      {/* Auto Backup & Keamanan Card */}
      <div className="bg-white p-4 rounded-3xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2">
          <div className="flex items-center gap-2 text-xs font-black text-gray-900 uppercase">
            <HardDrive className="w-4 h-4 text-emerald-700" />
            <span>Backup Data Otomatis & Keamanan</span>
          </div>
          <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2.5 py-0.5 rounded-full border border-emerald-200 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Active Auto-Save
          </span>
        </div>

        <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded-2xl border border-gray-100 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-bold text-gray-700">
            <span>Status Backup Otomatis:</span>
            <span className="text-emerald-700 font-extrabold">● Selalu Aktif</span>
          </div>
          <p className="text-gray-500 text-[11px] leading-relaxed">
            Sistem secara otomatis mengamankan seluruh transaksi, stok, dan catatan hutang warung Anda secara real-time ke penyimpanan terenkripsi perangkat.
          </p>

          <div className="pt-1 flex items-center justify-between text-[10px] text-gray-400 font-mono">
            <span>Terakhir tersimpan: {backupInfo.lastBackupDate ? new Date(backupInfo.lastBackupDate).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : 'Baru saja'}</span>
            <span>Ukuran: {backupInfo.sizeKB} KB</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={downloadBackupJSON}
            className="py-2.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>Unduh File Backup</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 rounded-2xl text-xs font-bold transition-all flex items-center justify-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5 text-slate-600" />
            <span>Pulihkan Data</span>
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileRestore}
            accept=".json"
            className="hidden"
          />
        </div>
      </div>

      {/* PWA & System info */}
      <div className="bg-white p-4 rounded-3xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-800 uppercase">
          <Smartphone className="w-4 h-4 text-emerald-700" />
          Aplikasi PWA Mobile Warung
        </div>
        <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded-2xl border border-gray-100 space-y-1">
          <div className="font-bold text-emerald-800 flex items-center gap-1">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> Siap Digunakan Offline
          </div>
          <p className="text-gray-500 text-[11px]">
            KASKU dapat dipasang ke layar utama smartphone (Add to Home Screen) dan tetap dapat mencatat hutang tanpa jaringan internet.
          </p>
        </div>
      </div>

      {/* Reset & Clear Data Buttons */}
      <div className="pt-2 space-y-2">
        <button
          onClick={() => setIsConfirmClearOpen(true)}
          className="w-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold py-3.5 px-4 rounded-2xl shadow-sm text-xs flex items-center justify-center gap-2 transition-colors uppercase tracking-wider"
        >
          <Trash2 className="w-4 h-4 text-amber-300" />
          <span>Hapus & Kosongkan Seluruh Data Warung</span>
        </button>

        <button
          onClick={() => {
            if (window.confirm('Apakah Anda yakin ingin mengembalikan seluruh data contoh warung ke posisi awal?')) {
              onResetDemoData();
              showToast('Data berhasil dikembalikan ke data awal warung!', 'success');
            }
          }}
          className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-3 px-4 rounded-2xl border border-gray-200 text-xs flex items-center justify-center gap-2 transition-colors"
        >
          <RefreshCw className="w-4 h-4 text-gray-500" />
          <span>Reset Ke Data Contoh Warung Initial</span>
        </button>
      </div>

      {/* Clear Data Confirmation Modal */}
      {isConfirmClearOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl border border-gray-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 bg-rose-100 rounded-2xl">
                <AlertTriangle className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <h3 className="font-black text-gray-900 text-base">Hapus Semua Data?</h3>
                <p className="text-xs text-rose-600 font-bold">Tindakan ini tidak dapat dibatalkan!</p>
              </div>
            </div>

            <p className="text-xs text-gray-600 leading-relaxed bg-rose-50 p-3 rounded-2xl border border-rose-100">
              Seluruh data pelanggan, transaksi, barang, dan catatan hutang akan <strong>dihapus total</strong> dari aplikasi. Warung Anda akan menjadi bersih dari awal.
            </p>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setIsConfirmClearOpen(false)}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAllData();
                  setIsConfirmClearOpen(false);
                  showToast('✓ Semua data warung telah berhasil dihapus bersih!', 'info');
                }}
                className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-2xl text-xs uppercase shadow"
              >
                Ya, Hapus Semua
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl border border-gray-100">
            <h3 className="font-black text-gray-900 text-base border-b pb-2">Ubah Profil Warung</h3>
            <form onSubmit={handleSaveProfile} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nama Warung</label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nama Pemilik Warung</label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">No. WhatsApp Warung</label>
                <input
                  type="tel"
                  value={userWa}
                  onChange={(e) => setUserWa(e.target.value)}
                  placeholder="Contoh: 081298765432"
                  className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(false)}
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl text-xs uppercase shadow"
                >
                  Simpan Profil
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
