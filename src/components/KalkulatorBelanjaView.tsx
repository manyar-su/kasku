import React, { useState, useMemo } from 'react';
import { Product, Category } from '../types';
import { formatRupiah } from '../utils/formatters';
import {
  Calculator,
  ShoppingCart,
  Search,
  Plus,
  Minus,
  Trash2,
  ChevronLeft,
  Copy,
  Check,
  AlertTriangle,
  Send,
  Package,
  Sparkles,
  RefreshCw,
  DollarSign,
  Tag,
} from 'lucide-react';

interface KalkulatorBelanjaViewProps {
  products: Product[];
  categories: Category[];
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export interface ShoppingListItem {
  product: Product;
  qty: number;
}

export const KalkulatorBelanjaView: React.FC<KalkulatorBelanjaViewProps> = ({
  products,
  categories,
  onBack,
  showToast,
}) => {
  const [selectedItemsMap, setSelectedItemsMap] = useState<{ [productId: string]: number }>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [filterLowStockOnly, setFilterLowStockOnly] = useState(false);
  const [copiedWA, setCopiedWA] = useState(false);

  // Filter products previously inputted in stock
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (categories.find((c) => c.id === p.categoryId)?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'ALL' || p.categoryId === selectedCategory;
      const matchesLowStock = !filterLowStockOnly || p.stock <= p.minStock;
      return matchesSearch && matchesCategory && matchesLowStock;
    });
  }, [products, categories, searchQuery, selectedCategory, filterLowStockOnly]);

  // Selected Items List
  const shoppingList = useMemo(() => {
    const list: ShoppingListItem[] = [];
    Object.entries(selectedItemsMap).forEach(([prodId, qty]) => {
      const numQty = Number(qty);
      if (numQty > 0) {
        const prod = products.find((p) => p.id === prodId);
        if (prod) {
          list.push({ product: prod, qty: numQty });
        }
      }
    });
    return list;
  }, [selectedItemsMap, products]);

  // Total Modal Calculation (sum of buyPrice * qty)
  const totalModalCalculated = useMemo(() => {
    return shoppingList.reduce((sum, item) => sum + item.product.buyPrice * item.qty, 0);
  }, [shoppingList]);

  const totalItemsCount = shoppingList.length;
  const totalQtyUnits = shoppingList.reduce((sum, item) => sum + item.qty, 0);

  // Handle Qty Changes
  const handleSetQty = (productId: string, newQty: number) => {
    setSelectedItemsMap((prev) => {
      const updated = { ...prev };
      if (newQty <= 0) {
        delete updated[productId];
      } else {
        updated[productId] = newQty;
      }
      return updated;
    });
  };

  const handleToggleItem = (product: Product) => {
    setSelectedItemsMap((prev) => {
      const currentQty = prev[product.id] || 0;
      if (currentQty > 0) {
        const updated = { ...prev };
        delete updated[product.id];
        return updated;
      } else {
        return { ...prev, [product.id]: 1 };
      }
    });
  };

  const handleSelectAllLowStock = () => {
    const lowStockProducts = products.filter((p) => p.stock <= p.minStock);
    if (lowStockProducts.length === 0) {
      showToast('Tidak ada stok barang yang menipis', 'info');
      return;
    }
    const updated = { ...selectedItemsMap };
    lowStockProducts.forEach((p) => {
      if (!updated[p.id]) {
        updated[p.id] = Math.max(1, p.minStock * 2 - p.stock);
      }
    });
    setSelectedItemsMap(updated);
    showToast(`✓ Auto-pilih ${lowStockProducts.length} barang stok menipis`, 'success');
  };

  const handleClearAll = () => {
    setSelectedItemsMap({});
    showToast('Daftar belanjaan dikosongkan', 'info');
  };

  // Generate WhatsApp / Copy Text for Shopping List
  const generateShoppingListText = () => {
    if (shoppingList.length === 0) return '';
    let text = `🛒 *DAFTAR BELANJA MODAL WARUNG*\n`;
    text += `Tanggal: ${new Date().toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}\n`;
    text += `------------------------------------\n\n`;

    shoppingList.forEach((item, index) => {
      const modalItemTotal = item.product.buyPrice * item.qty;
      text += `${index + 1}. *${item.product.name}*\n`;
      text += `   Jumlah: ${item.qty} pcs\n`;
      text += `   Harga Modal: ${formatRupiah(item.product.buyPrice)}/pcs\n`;
      text += `   Subtotal Modal: ${formatRupiah(modalItemTotal)}\n\n`;
    });

    text += `------------------------------------\n`;
    text += `📦 Total Jenis Barang: ${totalItemsCount} varian\n`;
    text += `🔢 Total Unit: ${totalQtyUnits} pcs\n`;
    text += `💰 *TOTAL EST. HARGA MODAL: ${formatRupiah(totalModalCalculated)}*\n`;
    text += `\n_Dicatat otomatis via Aplikasi KASKU_`;

    return text;
  };

  const handleCopyText = () => {
    const text = generateShoppingListText();
    if (!text) {
      showToast('Pilih barang terlebih dahulu', 'error');
      return;
    }
    navigator.clipboard.writeText(text);
    setCopiedWA(true);
    showToast('✓ Rincian belanja modal berhasil disalin!', 'success');
    setTimeout(() => setCopiedWA(false), 2500);
  };

  const handleSendWA = () => {
    const text = generateShoppingListText();
    if (!text) {
      showToast('Pilih barang terlebih dahulu', 'error');
      return;
    }
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, '_blank');
  };

  return (
    <div className="space-y-4 pb-28 max-w-md mx-auto px-4 pt-3">
      {/* Header Bar */}
      <div className="bg-white/90 backdrop-blur-md p-4 rounded-3xl border border-slate-200/90 shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors shrink-0"
            title="Kembali"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="p-2.5 bg-gradient-to-br from-amber-500 to-amber-700 text-white rounded-2xl shadow-sm font-black">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900 tracking-tight leading-tight">
              Kalkulator Belanja Modal
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              Hitung estimasi modal kulakan barang warung
            </p>
          </div>
        </div>

        {shoppingList.length > 0 && (
          <button
            onClick={handleClearAll}
            className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold transition-colors flex items-center gap-1"
            title="Kosongkan"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Floating Summary Banner */}
      <div className="bg-gradient-to-br from-amber-500 via-amber-600 to-amber-800 text-white p-4.5 rounded-3xl shadow-md space-y-3">
        <div className="flex items-center justify-between border-b border-amber-400/40 pb-2">
          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-100">
            <DollarSign className="w-4 h-4 text-amber-200" />
            <span>Estimasi Modal Pembelian</span>
          </div>
          <span className="bg-amber-900/50 text-amber-100 text-[10px] font-black px-2.5 py-0.5 rounded-full border border-amber-400/40">
            {totalItemsCount} Barang ({totalQtyUnits} Pcs)
          </span>
        </div>

        <div>
          <div className="text-xs text-amber-100 font-medium">Total Harga Modal Pembelian:</div>
          <div className="text-3xl font-black tracking-tight text-white mt-0.5">
            {formatRupiah(totalModalCalculated)}
          </div>
        </div>

        <div className="bg-amber-900/30 border border-amber-400/30 p-2.5 rounded-2xl flex items-center justify-between text-xs gap-2 backdrop-blur-sm">
          <div className="text-[11px] text-amber-100 flex items-center gap-1.5 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Dihitung otomatis berdasarkan harga modal produk</span>
          </div>
          {shoppingList.length > 0 && (
            <button
              onClick={handleSendWA}
              className="bg-emerald-500 hover:bg-emerald-600 text-white px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim WA</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Quick Filter Controls */}
      <div className="bg-white p-3.5 rounded-3xl border border-slate-200 shadow-xs space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari barang stok yang mau dibeli..."
            className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-10 pr-4 py-2.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold hover:text-slate-600"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            onClick={() => setFilterLowStockOnly(!filterLowStockOnly)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border ${
              filterLowStockOnly
                ? 'bg-amber-100 text-amber-900 border-amber-300 shadow-2xs'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Stok Menipis</span>
          </button>

          <button
            onClick={handleSelectAllLowStock}
            className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5 text-amber-700" />
            <span>Pilih Semua Stok Habis</span>
          </button>
        </div>
      </div>

      {/* Rincian Barang yang Dipilih (Selected Shopping List) */}
      {shoppingList.length > 0 && (
        <div className="bg-white p-4 rounded-3xl border border-amber-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2 text-xs font-black text-slate-900 uppercase">
              <ShoppingCart className="w-4 h-4 text-amber-600" />
              <span>Rincian Belanjaan Modal ({shoppingList.length})</span>
            </div>
            <button
              onClick={handleCopyText}
              className="text-xs font-extrabold text-amber-700 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded-xl border border-amber-200 transition-colors flex items-center gap-1"
            >
              {copiedWA ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedWA ? 'Tersalin' : 'Salin Teks'}</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-60 overflow-y-auto pr-1 space-y-1">
            {shoppingList.map((item) => {
              const itemTotalModal = item.product.buyPrice * item.qty;
              return (
                <div key={item.product.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-black text-slate-900 truncate">
                      {item.product.name}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium flex items-center gap-2">
                      <span>Modal: <strong className="text-slate-800">{formatRupiah(item.product.buyPrice)}</strong>/pcs</span>
                      <span>•</span>
                      <span className="text-amber-800 font-extrabold">Subtotal: {formatRupiah(itemTotalModal)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-200 shrink-0">
                    <button
                      onClick={() => handleSetQty(item.product.id, item.qty - 1)}
                      className="w-7 h-7 rounded-xl bg-white text-slate-700 hover:bg-slate-200 font-black flex items-center justify-center text-xs shadow-2xs transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center text-xs font-black text-slate-900">
                      {item.qty}
                    </span>
                    <button
                      onClick={() => handleSetQty(item.product.id, item.qty + 1)}
                      className="w-7 h-7 rounded-xl bg-amber-500 text-white font-black hover:bg-amber-600 flex items-center justify-center text-xs shadow-2xs transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Available Products List (Select From Existing Inputted Products) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-black text-slate-700 uppercase px-1">
          <div className="flex items-center gap-1.5">
            <Package className="w-4 h-4 text-slate-500" />
            <span>Pilih Dari Daftar Stok ({filteredProducts.length})</span>
          </div>
          <span className="text-[10px] text-slate-400 font-normal">
            Gunakan harga pembelian modal
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="bg-white p-6 rounded-3xl border border-slate-200 text-center space-y-2">
            <Package className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs text-slate-500 font-medium">
              Tidak ada produk yang sesuai dengan pencarian
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredProducts.map((p) => {
              const isSelected = (selectedItemsMap[p.id] || 0) > 0;
              const currentQtyInList = selectedItemsMap[p.id] || 0;
              const isLowStock = p.stock <= p.minStock;

              return (
                <div
                  key={p.id}
                  className={`p-3.5 rounded-3xl border transition-all flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-amber-50/90 border-amber-300 shadow-xs'
                      : 'bg-white border-slate-200/90 hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handleToggleItem(p)}>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-slate-900 truncate">
                        {p.name}
                      </span>
                      {isLowStock && (
                        <span className="bg-rose-100 text-rose-800 text-[9px] font-black px-2 py-0.5 rounded-full border border-rose-200 shrink-0 flex items-center gap-0.5">
                          Stok: {p.stock}
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-500 font-medium mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>Stok Sekarang: <strong className="text-slate-800">{p.stock} pcs</strong></span>
                      <span>•</span>
                      <span className="text-amber-900 font-black">
                        Harga Modal: {formatRupiah(p.buyPrice)}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 flex items-center gap-1">
                    {isSelected ? (
                      <div className="flex items-center gap-1 bg-white p-1 rounded-2xl border border-amber-300 shadow-2xs">
                        <button
                          onClick={() => handleSetQty(p.id, currentQtyInList - 1)}
                          className="w-7 h-7 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 font-black flex items-center justify-center text-xs"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-black text-amber-900">
                          {currentQtyInList}
                        </span>
                        <button
                          onClick={() => handleSetQty(p.id, currentQtyInList + 1)}
                          className="w-7 h-7 rounded-xl bg-amber-500 text-white font-black hover:bg-amber-600 flex items-center justify-center text-xs"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleToggleItem(p)}
                        className="py-1.5 px-3 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs rounded-xl border border-amber-200/80 transition-colors flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Pilih</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
