import React, { useState, useMemo } from 'react';
import { Customer, Product, Debt, Transaction } from '../types';
import { formatRupiah, formatDateIndonesian } from '../utils/formatters';
import { Search, X, Users, Package, Receipt, ArrowRight, Phone } from 'lucide-react';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  customers: Customer[];
  products: Product[];
  debts: Debt[];
  transactions: Transaction[];
  onSelectCustomer: (customer: Customer) => void;
  onSelectProduct: (product: Product) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  customers,
  products,
  debts,
  transactions,
  onSelectCustomer,
  onSelectProduct,
}) => {
  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    if (!query.trim()) return { customers: [], products: [], debts: [], transactions: [] };
    const q = query.toLowerCase();

    const matchedCustomers = customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.whatsapp.includes(q)
    );

    const matchedProducts = products.filter(
      (p) => p.name.toLowerCase().includes(q)
    );

    const matchedDebts = debts.filter(
      (d) =>
        d.customerName.toLowerCase().includes(q) ||
        d.items.some((i) => i.productName.toLowerCase().includes(q))
    );

    const matchedTransactions = transactions.filter(
      (t) =>
        (t.customerName && t.customerName.toLowerCase().includes(q)) ||
        t.items.some((i) => i.productName.toLowerCase().includes(q))
    );

    return {
      customers: matchedCustomers,
      products: matchedProducts,
      debts: matchedDebts,
      transactions: matchedTransactions,
    };
  }, [query, customers, products, debts, transactions]);

  if (!isOpen) return null;

  const totalResults =
    searchResults.customers.length +
    searchResults.products.length +
    searchResults.debts.length +
    searchResults.transactions.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center p-4 pt-12 md:pt-20">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh] border border-gray-100">
        {/* Search Input Header */}
        <div className="p-4 bg-emerald-900 text-white flex items-center gap-3">
          <Search className="w-5 h-5 text-amber-300 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari pelanggan, barang, atau hutang..."
            className="w-full bg-emerald-950/60 text-white placeholder-emerald-300 text-sm px-3.5 py-2.5 rounded-xl border border-emerald-700/60 focus:outline-none focus:ring-2 focus:ring-amber-400"
            autoFocus
            id="global-search-input"
          />
          <button
            onClick={onClose}
            className="p-2 hover:bg-emerald-800 rounded-xl text-emerald-200 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results Body */}
        <div className="p-4 overflow-y-auto space-y-6 flex-1 bg-gray-50/50">
          {!query.trim() ? (
            <div className="text-center py-12 text-gray-400 text-sm">
              <Search className="w-12 h-12 mx-auto mb-3 text-emerald-200" />
              Tulis nama pelanggan, barang, atau transaksi untuk mencari dengan cepat.
            </div>
          ) : totalResults === 0 ? (
            <div className="text-center py-12 text-gray-500 text-sm">
              Tidak ditemukan hasil untuk "{query}"
            </div>
          ) : (
            <>
              {/* Customers Result */}
              {searchResults.customers.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">
                    <Users className="w-4 h-4 text-emerald-700" />
                    <span>Pelanggan ({searchResults.customers.length})</span>
                  </div>
                  <div className="space-y-2">
                    {searchResults.customers.map((c) => (
                      <div
                        key={c.id}
                        onClick={() => {
                          onSelectCustomer(c);
                          onClose();
                        }}
                        className="bg-white p-3.5 rounded-2xl border border-gray-200 hover:border-emerald-500 shadow-sm flex items-center justify-between cursor-pointer transition-all active:scale-[0.99]"
                      >
                        <div>
                          <div className="font-bold text-gray-900 text-sm">{c.name}</div>
                          <div className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-emerald-600" /> {c.whatsapp}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-extrabold ${c.totalDebt > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                            {formatRupiah(c.totalDebt)}
                          </div>
                          <div className="text-[10px] font-semibold text-gray-400 mt-0.5">
                            {c.totalDebt > 0 ? 'Hutang Aktif' : 'Lunas'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Products Result */}
              {searchResults.products.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">
                    <Package className="w-4 h-4 text-emerald-700" />
                    <span>Barang Dagangan ({searchResults.products.length})</span>
                  </div>
                  <div className="space-y-2">
                    {searchResults.products.map((p) => (
                      <div
                        key={p.id}
                        onClick={() => {
                          onSelectProduct(p);
                          onClose();
                        }}
                        className="bg-white p-3.5 rounded-2xl border border-gray-200 hover:border-emerald-500 shadow-sm flex items-center justify-between cursor-pointer transition-all"
                      >
                        <div>
                          <div className="font-bold text-gray-900 text-sm">{p.name}</div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            Stok: <span className={p.stock <= p.minStock ? 'text-amber-600 font-bold' : 'font-medium'}>{p.stock} pcs</span>
                            {p.stock <= p.minStock && ' ⚠️ Menipis'}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-bold text-emerald-800">
                            {formatRupiah(p.sellPrice)}
                          </div>
                          <div className="text-[10px] text-gray-400">Modal: {formatRupiah(p.buyPrice)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Debts Result */}
              {searchResults.debts.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-500 mb-2 uppercase tracking-wider">
                    <Receipt className="w-4 h-4 text-rose-600" />
                    <span>Catatan Hutang ({searchResults.debts.length})</span>
                  </div>
                  <div className="space-y-2">
                    {searchResults.debts.map((d) => (
                      <div
                        key={d.id}
                        onClick={() => {
                          const cust = customers.find((c) => c.id === d.customerId);
                          if (cust) {
                            onSelectCustomer(cust);
                            onClose();
                          }
                        }}
                        className="bg-white p-3 rounded-2xl border border-gray-200 hover:border-emerald-500 shadow-sm cursor-pointer transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-gray-900 text-sm">{d.customerName}</span>
                          <span className="text-xs font-bold text-rose-600">
                            {formatRupiah(d.remainingAmount)}
                          </span>
                        </div>
                        <div className="text-xs text-gray-500 mt-1 line-clamp-1">
                          {d.items.map((i) => `${i.productName} (${i.qty}x)`).join(', ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
