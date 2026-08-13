import React, { useState, useEffect } from 'react';
import { Download, X, Smartphone, CheckCircle2, Zap, Share, PlusSquare } from 'lucide-react';

export const PwaInstallPrompt: React.FC<{ showToast: (msg: string, type?: 'success' | 'error' | 'info') => void }> = ({ showToast }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    // Check if running as standalone app already
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;

    if (isStandalone) {
      return;
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // Detect iOS Safari
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    if (isIos && !isStandalone) {
      setIsInstallable(true);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        showToast('🎉 KASKU berhasil diinstall ke HP Anda!', 'success');
        setIsInstallable(false);
      }
      setDeferredPrompt(null);
    } else {
      // Show guide for iOS / browsers without direct prompt
      setShowIosGuide(true);
    }
  };

  if (!isInstallable || isDismissed) return null;

  return (
    <>
      <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white px-3.5 py-2.5 rounded-2xl shadow-md border border-emerald-700/80 flex items-center justify-between gap-2.5 my-2 animate-in fade-in slide-in-from-top duration-300">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 bg-amber-400 text-emerald-950 rounded-xl font-black flex items-center justify-center shrink-0 shadow-xs border border-amber-300">
            <Smartphone className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-xs text-amber-300 flex items-center gap-1 leading-tight">
              <span>Install Aplikasi KASKU</span>
              <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            </div>
            <div className="text-[11px] text-emerald-100 font-medium truncate">
              Gunakan seperti aplikasi Android/iPhone tanpa kuota!
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleInstallClick}
            className="bg-amber-400 hover:bg-amber-500 active:scale-95 text-emerald-950 font-black px-3 py-1.5 rounded-xl text-xs flex items-center gap-1 shadow-sm transition-transform"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Install</span>
          </button>
          <button
            onClick={() => setIsDismissed(true)}
            className="p-1 text-emerald-300 hover:text-white rounded-lg hover:bg-emerald-800/60"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* iOS & Manual Installation Modal Guide */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-150">
            <div className="flex justify-between items-center border-b border-gray-100 pb-2">
              <div className="flex items-center gap-2 font-black text-gray-900 text-sm">
                <Smartphone className="w-5 h-5 text-emerald-700" />
                <span>Cara Download Aplikasi KASKU</span>
              </div>
              <button
                onClick={() => setShowIosGuide(false)}
                className="p-1 text-gray-400 hover:text-gray-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-gray-700 font-medium">
              <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200 flex items-start gap-2.5">
                <div className="p-1.5 bg-emerald-700 text-white rounded-xl shrink-0 font-bold">1</div>
                <div>
                  <div className="font-extrabold text-emerald-950">Untuk Pengguna Android / Chrome</div>
                  <div className="text-[11px] text-emerald-800 mt-0.5">
                    Klik tombol menu titik tiga <span className="font-bold">⋮</span> di pojok kanan atas browser Chrome, lalu pilih <span className="font-bold">"Tambahkan ke Layar Utama"</span> / <span className="font-bold">"Install Aplikasi"</span>.
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 p-3 rounded-2xl border border-amber-200 flex items-start gap-2.5">
                <div className="p-1.5 bg-amber-500 text-emerald-950 rounded-xl shrink-0 font-bold">2</div>
                <div>
                  <div className="font-extrabold text-amber-950">Untuk Pengguna iPhone / Safari</div>
                  <div className="text-[11px] text-amber-900 mt-0.5 flex items-center gap-1 flex-wrap">
                    Klik tombol Bagikan <Share className="w-3.5 h-3.5 inline text-amber-700" /> di bagian bawah, lalu pilih <PlusSquare className="w-3.5 h-3.5 inline text-amber-700" /> <span className="font-bold">"Tambah ke Layar Utama"</span>.
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowIosGuide(false)}
              className="w-full py-3 bg-emerald-800 hover:bg-emerald-900 text-white rounded-2xl text-xs font-black shadow-md"
            >
              Saya Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
