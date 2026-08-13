import React, { useState, useEffect, useMemo } from 'react';
import { Customer, Product, Category, TransactionItem } from '../types';
import { formatRupiah } from '../utils/formatters';
import { Search, Plus, Minus, X, User, ShoppingCart, Banknote, Clock, Check, ChevronRight, AlertTriangle, Camera, ScanText } from 'lucide-react';
import { ScanLedgerModal } from './ScanLedgerModal';

interface TransaksiViewProps {
  isOpen: boolean;
  onClose: () => void;
  customers: Customer[];
  products: Product[];
  categories: Category[];
  preSelectedCustomer?: Customer | null;
  onSaveTransaction: (
    customerId: string | undefined,
    customerName: string | undefined,
    items: TransactionItem[],
    total: number,
    paymentType: 'LUNAS' | 'HUTANG'
  ) => void;
  onAddQuickCustomer: (name: string, whatsapp: string) => Customer;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const TransaksiView: React.FC<TransaksiViewProps> = ({
  isOpen,
  onClose,
  customers,
  products,
  categories,
  preSelectedCustomer,
  onSaveTransaction,
  onAddQuickCustomer,
  showToast,
}) => {
  const [step, setStep] = useState<1 | 2>(1); // Step 1: Customer & Items, Step 2: Checkout Payment
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(preSelectedCustomer || null);
  const [cart, setCart] = useState<{ [productId: string]: number }>({});
  
  // Quick Customer Create State
  const [isQuickCustOpen, setIsQuickCustOpen] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustWa, setNewCustWa] = useState('');

  // Scan Ledger / Bon Catatan Tangan State
  const [isScanLedgerOpen, setIsScanLedgerOpen] = useState(false);

  // Custom Item State (for items not in inventory)
  const [customItemName, setCustomItemName] = useState('');
  const [customItemPrice, setCustomItemPrice] = useState('');
  const [customItems, setCustomItems] = useState<TransactionItem[]>([]);

  // Search & Category Filters
  const [productSearch, setProductSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [customerSearch, setCustomerSearch] = useState('');

  // Sync state when modal opens or preSelectedCustomer changes
  useEffect(() => {
    if (isOpen) {
      setSelectedCustomer(preSelectedCustomer || null);
      setCart({});
      setCustomItems([]);
      setStep(1);
      setProductSearch('');
      setCustomerSearch('');
    }
  }, [isOpen, preSelectedCustomer]);

  // Convert cart state to TransactionItem list
  const cartItems = useMemo(() => {
    const items: TransactionItem[] = [];
    Object.entries(cart).forEach(([prodId, rawQty]) => {
      const qty = Number(rawQty);
      const p = products.find((prod) => prod.id === prodId);
      if (p && qty > 0) {
        const isRenceng =
          p.name.toLowerCase().includes('renceng') ||
          (p.unit && p.unit.toLowerCase().includes('renceng'));
        const unitPrice = isRenceng ? 2500 : p.sellPrice;
        const finalQty = isRenceng ? qty * 10 : qty;
        items.push({
          productId: p.id,
          productName: p.name,
          price: unitPrice,
          qty: finalQty,
          subtotal: unitPrice * finalQty,
        });
      }
    });
    return [...items, ...customItems];
  }, [cart, products, customItems]);

  if (!isOpen) return null;

  // Filtered Products
  const filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === 'all' || p.categoryId === selectedCategory;
    const query = productSearch.toLowerCase().trim();
    if (!query) return matchesCategory;

    // Check name match
    const nameMatch = p.name.toLowerCase().includes(query);

    // Check price nominal match (e.g. searching "17000", "17", "17k", "17rb")
    const numericQuery = query.replace(/[^0-9]/g, '');
    let priceMatch = false;
    if (numericQuery) {
      const parsedNum = parseInt(numericQuery, 10);
      if (parsedNum > 0) {
        const priceStr = p.sellPrice.toString();
        priceMatch =
          priceStr.includes(numericQuery) ||
          p.sellPrice === parsedNum ||
          (parsedNum < 1000 && p.sellPrice === parsedNum * 1000);
      }
    }

    return matchesCategory && (nameMatch || priceMatch);
  });

  // Cart item management
  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) => {
      const current = prev[productId] || 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const { [productId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [productId]: next };
    });
  };

  const grandTotal = cartItems.reduce((sum, item) => sum + item.subtotal, 0);

  // Add Custom Item
  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const name = customItemName.trim();
    if (!name) {
      showToast('Masukkan nama barang yang valid', 'error');
      return;
    }

    const isRenceng = name.toLowerCase().includes('renceng');
    let price = parseFloat(customItemPrice);
    let qty = 1;

    if (isRenceng) {
      price = 2500;
      qty = 10;
    } else if (isNaN(price) || price <= 0) {
      showToast('Masukkan harga barang yang valid', 'error');
      return;
    }

    const newItem: TransactionItem = {
      productId: 'custom_' + Date.now(),
      productName: name,
      price,
      qty,
      subtotal: price * qty,
    };

    setCustomItems((prev) => [...prev, newItem]);
    setCustomItemName('');
    setCustomItemPrice('');
    showToast(`✓ Ditambahkan: ${newItem.productName} (${qty} pcs @ ${formatRupiah(price)})`, 'success');
  };

  // Handle Quick Create Customer
  const handleCreateQuickCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim()) {
      showToast('Nama pelanggan wajib diisi', 'error');
      return;
    }
    const created = onAddQuickCustomer(newCustName.trim(), newCustWa.trim() || '081234567890');
    setSelectedCustomer(created);
    setNewCustName('');
    setNewCustWa('');
    setIsQuickCustOpen(false);
    showToast(`✓ Pelanggan ${created.name} dipilih`, 'success');
  };

  // Confirm Final Transaction
  const handleFinishTransaction = (paymentType: 'LUNAS' | 'HUTANG') => {
    if (cartItems.length === 0) {
      showToast('Pilih minimal 1 barang untuk transaksi', 'error');
      return;
    }

    if (paymentType === 'HUTANG' && !selectedCustomer) {
      showToast('Pilih pelanggan terlebih dahulu jika memilih Bayar Nanti', 'error');
      return;
    }

    onSaveTransaction(
      selectedCustomer?.id,
      selectedCustomer?.name,
      cartItems,
      grandTotal,
      paymentType
    );

    if (paymentType === 'HUTANG') {
      showToast(
        `✓ Hutang ${selectedCustomer?.name} ${formatRupiah(grandTotal)} berhasil dicatat`,
        'success'
      );
    } else {
      showToast(`✓ Transaksi ${formatRupiah(grandTotal)} berhasil disimpan`, 'success');
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-3">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[88vh] sm:max-h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-gray-100">
        {/* Header Modal */}
        <div className="bg-emerald-900 text-white px-3.5 py-2.5 flex items-center justify-between border-b border-emerald-800">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-amber-400 text-emerald-950 rounded-xl">
              <ShoppingCart className="w-4 h-4 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="font-black text-sm text-white">Catat Transaksi</h2>
              <p className="text-[10px] text-emerald-200">
                Pilih pelanggan & barang warung
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-emerald-800 rounded-xl text-emerald-200 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-3 overflow-y-auto flex-1 space-y-2.5 bg-gray-50/70 no-scrollbar">
          {/* AI Ledger OCR Banner */}
          <button
            type="button"
            onClick={() => setIsScanLedgerOpen(true)}
            className="w-full bg-linear-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white p-2.5 rounded-2xl shadow-sm border border-emerald-700 hover:brightness-110 transition-all flex items-center justify-between text-left group active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-1.5 bg-amber-400 text-emerald-950 rounded-xl font-black shadow-xs shrink-0 group-hover:scale-110 transition-transform">
                <Camera className="w-4 h-4" />
              </div>
              <div>
                <div className="font-extrabold text-xs text-amber-300 flex items-center gap-1">
                  <span>📸 Scan Catatan Tangan / Bon Pelanggan (AI)</span>
                  <ScanText className="w-3.5 h-3.5 text-amber-300" />
                </div>
                <div className="text-[10px] text-emerald-100 font-medium leading-tight">
                  Foto buku hutang (contoh AAN, 19.000) otomatis terdeteksi!
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-emerald-300 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Step 1: Customer Selection Box */}
          <div className="bg-white p-2.5 rounded-2xl border border-gray-200 shadow-2xs space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-gray-700 uppercase flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-emerald-700" />
                1. Pilih Pelanggan
              </label>
              <button
                onClick={() => setIsQuickCustOpen(true)}
                className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800"
              >
                + Pelanggan Baru
              </button>
            </div>

            {selectedCustomer ? (
              <div className="flex items-center justify-between bg-emerald-50 p-2 rounded-xl border border-emerald-200">
                <div>
                  <div className="font-extrabold text-emerald-900 text-xs">{selectedCustomer.name}</div>
                  <div className="text-[10px] text-emerald-700">WA: {selectedCustomer.whatsapp}</div>
                </div>
                <button
                  onClick={() => setSelectedCustomer(null)}
                  className="text-[10px] font-bold text-rose-600 hover:underline px-2 py-0.5"
                >
                  Ubah
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Cari pelanggan (atau kosongkan untuk Umum/Cash)..."
                  className="w-full bg-gray-50 text-xs p-2 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />

                <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  <button
                    onClick={() => setSelectedCustomer(null)}
                    className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 text-[11px] font-bold rounded-xl whitespace-nowrap shrink-0"
                  >
                    Umum / Non-Hutang
                  </button>
                  {customers
                    .filter((c) => c.name.toLowerCase().includes(customerSearch.toLowerCase()))
                    .slice(0, 8)
                    .map((c) => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedCustomer(c)}
                        className="px-2.5 py-1 bg-emerald-100 hover:bg-emerald-200 text-emerald-950 text-[11px] font-bold rounded-xl whitespace-nowrap border border-emerald-300 shrink-0"
                      >
                        {c.name}
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Create Customer Modal */}
          {isQuickCustOpen && (
            <div className="bg-amber-50 p-2.5 rounded-2xl border border-amber-200 space-y-1.5">
              <div className="flex justify-between items-center text-[11px] font-bold text-amber-900">
                <span>Tambah Pelanggan Baru</span>
                <button onClick={() => setIsQuickCustOpen(false)} className="text-gray-500">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <form onSubmit={handleCreateQuickCustomer} className="flex gap-1.5">
                <input
                  type="text"
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="Nama Pelanggan"
                  className="bg-white text-xs p-1.5 rounded-xl border border-amber-300 flex-1 focus:outline-none"
                  required
                />
                <input
                  type="tel"
                  value={newCustWa}
                  onChange={(e) => setNewCustWa(e.target.value)}
                  placeholder="No. WA"
                  className="bg-white text-xs p-1.5 rounded-xl border border-amber-300 w-24 focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-emerald-700 text-white text-xs font-bold px-2.5 py-1.5 rounded-xl"
                >
                  Simpan
                </button>
              </form>
            </div>
          )}

          {/* Step 2: Select Products */}
          <div className="bg-white p-2.5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-gray-700 uppercase flex items-center gap-1">
                <ShoppingCart className="w-3.5 h-3.5 text-emerald-700" />
                2. Pilih Barang Dagangan
              </label>
              <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-200">
                {cartItems.length} jenis dipilih
              </span>
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-1 overflow-x-auto pb-0.5 no-scrollbar">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${
                  selectedCategory === 'all'
                    ? 'bg-emerald-800 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                Semua
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold shrink-0 ${
                    selectedCategory === cat.id
                      ? 'bg-emerald-800 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Search Input for Products */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-gray-400" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="🔎 Cari barang (Rokok, Kopi, Indomie)..."
                className="w-full bg-gray-50 text-xs pl-7 pr-2.5 py-1.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            {/* Product Items Grid / List */}
            <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar pr-0.5">
              {filteredProducts.map((p) => {
                const qty = cart[p.id] || 0;
                const isRenceng =
                  p.name.toLowerCase().includes('renceng') ||
                  (p.unit && p.unit.toLowerCase().includes('renceng'));
                const displayPrice = isRenceng ? 2500 : p.sellPrice;
                const effectiveQty = isRenceng ? qty * 10 : qty;

                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2 bg-gray-50 rounded-xl border border-gray-100 hover:border-emerald-200 transition-colors"
                  >
                    <div>
                      <div className="font-bold text-gray-900 text-xs flex items-center gap-1.5 flex-wrap">
                        <span>{p.name}</span>
                        {isRenceng && (
                          <span className="bg-amber-100 text-amber-900 text-[9px] font-black px-1.5 py-0.5 rounded-md border border-amber-300">
                            Renceng (10 pcs @ 2.500)
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-emerald-800 font-extrabold">
                        {formatRupiah(displayPrice)}
                        {isRenceng ? '/pcs (10 pcs = Rp 25.000)' : ''}
                        <span className="text-[10px] text-gray-400 font-normal ml-2">
                          Stok: {p.stock}
                        </span>
                      </div>
                    </div>

                    {/* Quantity Controller [-] N [+] */}
                    <div className="flex items-center gap-1.5 bg-white rounded-xl p-0.5 border border-gray-200 shadow-2xs">
                      <button
                        onClick={() => updateQuantity(p.id, -1)}
                        className={`p-1 rounded-lg ${
                          qty > 0 ? 'bg-rose-100 text-rose-700' : 'bg-gray-100 text-gray-400'
                        }`}
                        disabled={qty === 0}
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-black px-1 min-w-5 text-center">
                        {isRenceng && qty > 0 ? `${effectiveQty} pcs` : qty}
                      </span>
                      <button
                        onClick={() => updateQuantity(p.id, 1)}
                        className="p-1 rounded-lg bg-emerald-700 text-white"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Custom Item Form */}
            <div className="pt-1.5 border-t border-gray-100">
              <form onSubmit={handleAddCustomItem} className="flex gap-1.5">
                <input
                  type="text"
                  value={customItemName}
                  onChange={(e) => setCustomItemName(e.target.value)}
                  placeholder="Barang manual lain..."
                  className="bg-gray-50 text-xs p-1.5 rounded-xl border border-gray-200 flex-1 focus:outline-none"
                />
                <input
                  type="number"
                  value={customItemPrice}
                  onChange={(e) => setCustomItemPrice(e.target.value)}
                  placeholder="Harga (Rp)"
                  className="bg-gray-50 text-xs p-1.5 rounded-xl border border-gray-200 w-20 focus:outline-none"
                />
                <button
                  type="submit"
                  className="bg-emerald-800 text-white text-xs font-bold px-2.5 py-1.5 rounded-xl shrink-0"
                >
                  + Tambah
                </button>
              </form>
            </div>
          </div>

          {/* Cart Summary List */}
          {cartItems.length > 0 && (
            <div className="bg-emerald-950 text-white p-3 rounded-2xl space-y-1.5 border border-emerald-800">
              <div className="text-[10px] font-bold text-amber-300 uppercase tracking-wider">
                Ringkasan Rincian Belanja
              </div>
              <div className="space-y-1 text-xs divide-y divide-emerald-800/60 max-h-24 overflow-y-auto no-scrollbar">
                {cartItems.map((item, idx) => (
                  <div key={idx} className="flex justify-between pt-1 text-[11px]">
                    <span>
                      {item.productName} x{item.qty}
                    </span>
                    <span className="font-bold text-amber-300">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center text-xs font-black pt-1.5 border-t border-emerald-700">
                <span>TOTAL BELANJA</span>
                <span className="text-base text-amber-400">{formatRupiah(grandTotal)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Payment Choice Buttons */}
        <div className="p-3 bg-white border-t border-gray-200 space-y-1.5">
          <div className="flex justify-between items-center text-xs font-bold text-gray-600">
            <span>PILIH CARA PEMBAYARAN:</span>
            <span className="text-sm font-black text-emerald-900">{formatRupiah(grandTotal)}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {/* BAYAR SEKARANG */}
            <button
              onClick={() => handleFinishTransaction('LUNAS')}
              className="bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white font-extrabold py-2.5 px-2 rounded-2xl shadow-sm flex flex-col items-center justify-center border border-emerald-500 transition-all"
              id="btn-bayar-sekarang"
            >
              <div className="flex items-center gap-1 text-xs tracking-wider uppercase font-black">
                <Banknote className="w-3.5 h-3.5 text-amber-300" />
                <span>BAYAR SEKARANG</span>
              </div>
              <span className="text-[9px] text-emerald-200 font-medium">Lunas Tunai Hari Ini</span>
            </button>

            {/* BAYAR NANTI */}
            <button
              onClick={() => handleFinishTransaction('HUTANG')}
              className="bg-amber-400 hover:bg-amber-500 active:scale-95 text-emerald-950 font-extrabold py-2.5 px-2 rounded-2xl shadow-sm flex flex-col items-center justify-center border border-amber-300 transition-all"
              id="btn-bayar-nanti"
            >
              <div className="flex items-center gap-1 text-xs tracking-wider uppercase font-black">
                <Clock className="w-3.5 h-3.5 text-emerald-950" />
                <span>BAYAR NANTI</span>
              </div>
              <span className="text-[9px] text-emerald-900 font-bold truncate max-w-full">
                {selectedCustomer ? `Hutang ${selectedCustomer.name}` : 'Catat Sebagai Hutang'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* AI Handwritten Ledger OCR Modal */}
      <ScanLedgerModal
        isOpen={isScanLedgerOpen}
        onClose={() => setIsScanLedgerOpen(false)}
        customers={customers}
        products={products}
        categories={categories}
        onApplyToCart={(custName, items) => {
          if (custName) {
            const found = customers.find(
              (c) => c.name.toLowerCase() === custName.toLowerCase()
            );
            if (found) {
              setSelectedCustomer(found);
            } else {
              const created = onAddQuickCustomer(custName, '081234567890');
              setSelectedCustomer(created);
            }
          }
          setCustomItems((prev) => [...prev, ...items]);
        }}
        onDirectRecordDebt={(custName, items, total) => {
          let cust = customers.find(
            (c) => c.name.toLowerCase() === custName.toLowerCase()
          );
          if (!cust) {
            cust = onAddQuickCustomer(custName, '081234567890');
          }
          onSaveTransaction(cust.id, cust.name, items, total, 'HUTANG');
          onClose();
        }}
        showToast={showToast}
      />
    </div>
  );
};
