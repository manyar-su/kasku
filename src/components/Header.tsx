import React from 'react';
import { formatDateIndonesian } from '../utils/formatters';
import { User } from '../types';
import { Search, Bell, Store, Calendar, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  user: User;
  onOpenSearch: () => void;
  onOpenSaturdayReminders?: () => void;
  unpaidCustomerCount?: number;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onOpenSearch,
  onOpenSaturdayReminders,
  unpaidCustomerCount = 5,
}) => {
  const currentDate = new Date();
  const isSaturday = currentDate.getDay() === 6;

  return (
    <header className="glass-header text-white pt-4 pb-5 px-4 rounded-b-3xl shadow-lg">
      <div className="max-w-md mx-auto">
        {/* Top Row: Brand & Quick Search */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="bg-gradient-to-br from-amber-400 to-amber-500 text-emerald-950 font-black p-2 rounded-2xl shadow-md text-lg flex items-center justify-center w-10 h-10 border border-amber-300/80">
              M
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-xl font-black tracking-tight text-white leading-none">
                  WARUNG MARIS
                </h1>
                <span className="bg-emerald-800/80 backdrop-blur-sm text-amber-300 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-emerald-600/50">
                  KASKU
                </span>
              </div>
              <p className="text-[11px] text-emerald-200/90 font-semibold italic mt-0.5">
                "Catat Sekarang, Bayar Nanti"
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenSearch}
              className="p-2.5 bg-emerald-800/80 hover:bg-emerald-800 text-emerald-100 hover:text-white rounded-2xl transition-all border border-emerald-700/50 active:scale-95 flex items-center gap-1.5 text-xs font-semibold"
              title="Cari"
              id="header-search-btn"
            >
              <Search className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">Cari</span>
            </button>
          </div>
        </div>

        {/* Date & Shop Info */}
        <div className="mt-4 flex items-center justify-between text-xs text-emerald-200 bg-emerald-950/40 px-3.5 py-2 rounded-xl border border-emerald-800/60">
          <div className="flex items-center gap-1.5 font-medium">
            <Calendar className="w-3.5 h-3.5 text-amber-400" />
            <span>{formatDateIndonesian(currentDate)}</span>
          </div>
          <div className="flex items-center gap-1 font-semibold text-emerald-100">
            <Store className="w-3.5 h-3.5 text-amber-400" />
            <span>{user.shopName || 'Warung Maris'}</span>
          </div>
        </div>

        {/* Saturday / Debt Alert Notification Banner */}
        {unpaidCustomerCount > 0 && (
          <div className="mt-3 bg-gradient-to-r from-amber-500 to-amber-400 text-emerald-950 rounded-2xl p-3 shadow-md flex items-center justify-between border border-amber-300">
            <div className="flex items-center gap-2.5">
              <div className="bg-emerald-900 text-amber-300 p-2 rounded-xl shrink-0">
                <Bell className="w-4 h-4 animate-bounce" />
              </div>
              <div>
                <div className="text-xs font-bold leading-tight uppercase tracking-wider text-emerald-950">
                  {isSaturday ? '🔔 SABTU: WAKTUNYA CEK HUTANG' : '🔔 PENGINGAT HUTANG'}
                </div>
                <div className="text-xs font-medium text-emerald-900/90 mt-0.5">
                  {unpaidCustomerCount} pelanggan masih memiliki hutang.
                </div>
              </div>
            </div>
            {onOpenSaturdayReminders && (
              <button
                onClick={onOpenSaturdayReminders}
                className="bg-emerald-900 hover:bg-emerald-950 text-white text-xs font-bold px-3 py-2 rounded-xl shadow transition-transform active:scale-95 shrink-0"
                id="btn-cek-tagihan-sabtu"
              >
                Tagih WA
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
