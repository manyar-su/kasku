import React, { useState } from 'react';
import {
  X,
  UserPlus,
  Receipt,
  MessageSquare,
  ScanText,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Phone,
  Store,
  DollarSign,
  Send,
  HelpCircle,
  ShieldCheck,
  CreditCard,
  Users,
} from 'lucide-react';

interface PanduanSingkatModalProps {
  isOpen: boolean;
  onClose: () => void;
  isStandalonePage?: boolean;
  onBackToSettings?: () => void;
}

export const PanduanSingkatModal: React.FC<PanduanSingkatModalProps> = ({
  isOpen,
  onClose,
  isStandalonePage = false,
  onBackToSettings,
}) => {
  const [activeStep, setActiveStep] = useState<number>(1);

  if (!isOpen && !isStandalonePage) return null;

  const handleFinish = () => {
    localStorage.setItem('kasku_has_seen_guide', 'true');
    onClose();
    if (onBackToSettings) {
      onBackToSettings();
    }
  };

  const steps = [
    {
      id: 1,
      title: 'Menambah Pelanggan',
      icon: Users,
      badge: 'Langkah 1 dari 3',
      color: 'emerald',
      content: (
        <div className="space-y-3">
          <div className="bg-emerald-50 border border-emerald-200/80 p-3.5 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-black text-emerald-900">
              <UserPlus className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Dua Cara Mudah Menambah Pelanggan:</span>
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed font-medium">
              Simpan kontak pelanggan warung agar catatan bon & tagihan hutang tersusun rapi.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            {/* Step Item A */}
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <div className="flex items-center gap-2 font-black text-slate-900">
                <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px] shrink-0">
                  1
                </span>
                <span>Manual lewat Tab 'Pelanggan'</span>
              </div>
              <p className="text-slate-600 pl-7 text-[11px] leading-normal font-medium">
                Buka tab <strong>Pelanggan</strong> &rarr; Klik <strong>+ Pelanggan</strong> &rarr; Masukkan Nama dan Nomor WhatsApp (misal: <i>081298765432</i>).
              </p>
            </div>

            {/* Step Item B */}
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <div className="flex items-center gap-2 font-black text-slate-900">
                <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px] shrink-0">
                  2
                </span>
                <span className="flex items-center gap-1">
                  <ScanText className="w-3.5 h-3.5 text-amber-600" /> AI Camera Bon/Buku Hutang
                </span>
              </div>
              <p className="text-slate-600 pl-7 text-[11px] leading-normal font-medium">
                Punya catatan buku bon fisik? Klik <strong>Scan Catatan Bon (AI)</strong>, foto lembaran buku hutang Anda, dan AI akan otomatis membaca nama pelanggan & nominal hutang!
              </p>
            </div>
          </div>

          <div className="bg-amber-50 p-2.5 rounded-xl border border-amber-200 flex items-start gap-2 text-[11px] text-amber-900 font-medium">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <strong>Tips Warung:</strong> Mengisi nomor WA pelanggan memungkinkan Anda mengirim tagihan otomatis kapan saja dalam 1 kali klik.
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 2,
      title: 'Mencatatkan Transaksi',
      icon: Receipt,
      badge: 'Langkah 2 dari 3',
      color: 'blue',
      content: (
        <div className="space-y-3">
          <div className="bg-blue-50 border border-blue-200/80 p-3.5 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-black text-blue-900">
              <CreditCard className="w-4 h-4 text-blue-700 shrink-0" />
              <span>Pencatatan Penjualan Lunas vs Hutang (Bon):</span>
            </div>
            <p className="text-xs text-blue-800 leading-relaxed font-medium">
              Kelola kas masuk warung dan catat bon pelanggan tanpa ribet hitung manual.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <div className="flex items-center justify-between font-black text-slate-900">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  1. Transaksi LUNAS (Cash / QRIS)
                </span>
                <span className="bg-emerald-100 text-emerald-800 text-[10px] px-2 py-0.5 rounded-md">
                  Kas Masuk
                </span>
              </div>
              <p className="text-slate-600 text-[11px] leading-normal font-medium">
                Pilih produk dari catalog warung atau masukkan nominal kustom &rarr; Klik <strong>LUNAS</strong>. Stok barang otomatis berkurang dan laporan laba bertambah.
              </p>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <div className="flex items-center justify-between font-black text-slate-900">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                  2. Transaksi HUTANG (Bon Pelanggan)
                </span>
                <span className="bg-rose-100 text-rose-800 text-[10px] px-2 py-0.5 rounded-md">
                  Tambah Bon
                </span>
              </div>
              <p className="text-slate-600 text-[11px] leading-normal font-medium">
                Pilih barang &rarr; Klik <strong>HUTANG / BON</strong> &rarr; Pilih Nama Pelanggan. Catatan hutang otomatis tersimpan di profil pelanggan tersebut.
              </p>
            </div>
          </div>

          <div className="bg-purple-50 p-2.5 rounded-xl border border-purple-200 text-[11px] text-purple-900 font-medium flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-purple-700 shrink-0 mt-0.5" />
            <div>
              <strong>Fitur Khusus:</strong> Kategori <i>Dana Talangan (Bunga 10%/Minggu)</i> secara otomatis menghitung bunga 10% mingguannya saat Anda mengetik kata 'talangan' atau 'pinjam'.
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 3,
      title: 'Fitur WhatsApp Tagihan',
      icon: MessageSquare,
      badge: 'Langkah 3 dari 3',
      color: 'amber',
      content: (
        <div className="space-y-3">
          <div className="bg-emerald-50 border border-emerald-200/80 p-3.5 rounded-2xl space-y-2">
            <div className="flex items-center gap-2 text-xs font-black text-emerald-900">
              <Send className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Pengingat WhatsApp Otomatis & Tagihan Sabtu:</span>
            </div>
            <p className="text-xs text-emerald-800 leading-relaxed font-medium">
              Kirim rincian bon yang ramah & sopan langsung ke WhatsApp pelanggan hanya dengan 1 kali klik!
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <div className="flex items-center gap-2 font-black text-slate-900">
                <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px] shrink-0">
                  1
                </span>
                <span>Kirim WA Per Pelanggan</span>
              </div>
              <p className="text-slate-600 pl-7 text-[11px] leading-normal font-medium">
                Di halaman <strong>Pelanggan</strong>, klik tombol <strong>Kirim WA</strong> di samping nama pelanggan. Teks rincian bon siap dikirim tanpa perlu ketik ulang!
              </p>
            </div>

            <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs space-y-1">
              <div className="flex items-center gap-2 font-black text-slate-900">
                <span className="w-5 h-5 rounded-full bg-emerald-700 text-white flex items-center justify-center text-[10px] shrink-0">
                  2
                </span>
                <span>Tagihan Sabtu Massal</span>
              </div>
              <p className="text-slate-600 pl-7 text-[11px] leading-normal font-medium">
                Buka menu <strong>Lainnya &rarr; Tagihan Sabtu</strong> untuk melihat daftar seluruh pelanggan yang masih memiliki hutang dan kirim reminder massal dengan cepat.
              </p>
            </div>
          </div>

          <div className="bg-slate-100 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between text-[11px] text-slate-700 font-bold">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Format Pesan Bahasa Indonesia Sopan & Ramah</span>
            </div>
          </div>
        </div>
      ),
    },
  ];

  const currentStep = steps.find((s) => s.id === activeStep) || steps[0];

  return (
    <div
      className={
        isStandalonePage
          ? 'space-y-4 pb-24 max-w-md mx-auto px-4 pt-3'
          : 'fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200'
      }
    >
      <div
        className={
          isStandalonePage
            ? 'bg-white/90 backdrop-blur-xl rounded-3xl p-5 border border-slate-200/90 shadow-lg space-y-4'
            : 'bg-white rounded-3xl w-full max-w-md p-5 space-y-4 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150'
        }
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-gradient-to-br from-emerald-500 to-emerald-700 text-white rounded-2xl shadow-sm font-black">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="font-black text-slate-900 text-base tracking-tight">
                  Panduan Singkat Aplikasi
                </h3>
                <span className="bg-amber-100 text-amber-900 text-[10px] font-black px-2 py-0.5 rounded-full border border-amber-300">
                  {currentStep.badge}
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Petunjuk penggunaan Warung KASKU
              </p>
            </div>
          </div>

          {!isStandalonePage && (
            <button
              onClick={handleFinish}
              className="p-2 text-slate-400 hover:text-slate-700 rounded-full hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          {isStandalonePage && onBackToSettings && (
            <button
              onClick={onBackToSettings}
              className="text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" /> Kembali
            </button>
          )}
        </div>

        {/* Step Selector Pills */}
        <div className="flex bg-slate-100 p-1 rounded-2xl gap-1">
          {steps.map((step) => (
            <button
              key={step.id}
              onClick={() => setActiveStep(step.id)}
              className={`flex-1 py-2 text-[11px] font-black rounded-xl transition-all flex items-center justify-center gap-1 ${
                activeStep === step.id
                  ? 'bg-emerald-800 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{step.id}.</span>
              <span className="truncate">{step.title.split(' ')[0]}</span>
            </button>
          ))}
        </div>

        {/* Active Step Content */}
        <div className="pt-1">{currentStep.content}</div>

        {/* Step Navigation Controls */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          {activeStep > 1 ? (
            <button
              type="button"
              onClick={() => setActiveStep((prev) => prev - 1)}
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl flex items-center gap-1 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" /> Mundur
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="py-2.5 px-3 text-slate-400 hover:text-slate-600 font-bold text-xs"
            >
              Lewati Panduan
            </button>
          )}

          {activeStep < steps.length ? (
            <button
              type="button"
              onClick={() => setActiveStep((prev) => prev + 1)}
              className="py-2.5 px-5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-2xl flex items-center gap-1.5 shadow-sm transition-all"
            >
              <span>Lanjut ({activeStep + 1}/3)</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleFinish}
              className="py-2.5 px-5 bg-gradient-to-r from-emerald-700 to-emerald-900 hover:from-emerald-800 hover:to-emerald-950 text-white font-black text-xs rounded-2xl flex items-center gap-1.5 shadow-md transition-all uppercase tracking-wider"
            >
              <CheckCircle2 className="w-4 h-4 text-amber-300" />
              <span>Mulai Gunakan</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
