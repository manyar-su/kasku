import React from 'react';
import { ActiveTab } from '../types';
import { Home, ShoppingCart, Users, Package, MoreHorizontal, Plus } from 'lucide-react';

interface NavigationProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onOpenQuickRecord: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  onOpenQuickRecord,
}) => {
  const tabs = [
    { id: 'beranda' as ActiveTab, label: 'Beranda', icon: Home },
    { id: 'transaksi' as ActiveTab, label: 'Transaksi', icon: ShoppingCart },
    { id: 'pelanggan' as ActiveTab, label: 'Pelanggan', icon: Users },
    { id: 'barang' as ActiveTab, label: 'Barang', icon: Package },
    { id: 'lainnya' as ActiveTab, label: 'Lainnya', icon: MoreHorizontal },
  ];

  return (
    <>
      {/* Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 bg-white/85 backdrop-blur-xl border-t border-white/60 shadow-lg px-2 pb-safe">
        <div className="max-w-md mx-auto flex justify-around items-center h-16">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center justify-center w-full h-full py-1 transition-all duration-200 hover:scale-105 active:scale-95 ${
                  isActive
                    ? 'text-emerald-800 font-extrabold'
                    : 'text-gray-500 hover:text-gray-900 font-medium'
                }`}
                id={`nav-tab-${tab.id}`}
              >
                <div
                  className={`p-1 rounded-xl transition-all duration-200 hover:shadow-xs ${
                    isActive ? 'bg-emerald-100/80 text-emerald-800 scale-105 shadow-2xs' : 'hover:bg-gray-100/70'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.75]'}`} />
                </div>
                <span className="text-[10px] mt-0.5 leading-tight tracking-tight">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
