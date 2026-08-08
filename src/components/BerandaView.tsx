import React from 'react';
import { Customer, Product, Transaction, Debt, DebtPayment } from '../types';
import { formatRupiah, formatDateIndonesian } from '../utils/formatters';
import { Plus, ArrowUpRight, AlertTriangle, Wallet, ShoppingBag, ArrowDownLeft, ChevronRight, Users } from 'lucide-react';

interface BerandaViewProps {
  customers: Customer[];
  products: Product[];
  transactions: Transaction[];
  debts: Debt[];
  payments: DebtPayment[];
  onOpenQuickRecord: () => void;
  onSelectCustomer: (customer: Customer) => void;
  onNavigateTab: (tab: 'pelanggan' | 'barang' | 'transaksi' | 'lainnya') => void;
}

export const BerandaView: React.FC<BerandaViewProps> = ({
  customers,
  products,
  transactions,
  debts,
  payments,
  onOpenQuickRecord,
  onSelectCustomer,
  onNavigateTab,
}) => {
  // Calculate total active debt
  const activeDebts = debts.filter((d) => d.status !== 'LUNAS');
  const totalDebt = customers.reduce((sum, c) => sum + (c.totalDebt || 0), 0);

  // Low stock products
  const lowStockProducts = products.filter((p) => p.stock <= p.minStock);

  // Today's stats calculation
  const todayISO = new Date().toISOString().split('T')[0];
  
  const todayTransactions = transactions.filter((t) => t.date.startsWith(todayISO));
  
  const todaySales = todayTransactions
    .filter((t) => t.paymentType === 'LUNAS')
    .reduce((sum, t) => sum + t.total, 0);

  const todayNewDebt = todayTransactions
    .filter((t) => t.paymentType === 'HUTANG')
    .reduce((sum, t) => sum + t.total, 0);

  const todayPayments = payments
    .filter((p) => p.date.startsWith(todayISO))
    .reduce((sum, p) => sum + p.amountPaid, 0);

  // Top/Recent Debtors (Customers with active debt > 0)
  const debtorsList = customers
    .filter((c) => c.totalDebt > 0)
    .map((c) => {
      const cDebts = debts.filter((d) => d.customerId === c.id && d.status !== 'LUNAS');
      return {
        customer: c,
        trxCount: cDebts.length,
      };
    })
    .sort((a, b) => b.customer.totalDebt - a.customer.totalDebt);

  return (
    <div className="space-y-5 pb-24 max-w-md mx-auto px-4 pt-3">
      {/* Date Header */}
      <div className="flex items-center justify-between text-xs text-gray-500 font-semibold px-1">
        <span>RINGKASAN HARI INI</span>
        <span>{formatDateIndonesian(new Date(), true)}</span>
      </div>

      {/* Main Card: Total Hutang */}
      <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 text-white p-5 rounded-3xl shadow-xl border border-emerald-700/50 relative overflow-hidden">
        {/* Background Accent Glow */}
        <div className="absolute -right-8 -bottom-8 w-32 h-32 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300/90 flex items-center gap-1.5">
              <Wallet className="w-4 h-4 text-amber-400" />
              Total Hutang Pelanggan
            </span>
            <button
              onClick={() => onNavigateTab('pelanggan')}
              className="text-xs text-emerald-200 hover:text-white flex items-center gap-0.5 bg-emerald-950/50 px-2.5 py-1 rounded-full border border-emerald-700/60"
            >
              Lihat Semua <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="text-3xl font-black tracking-tight text-white mt-1">
            {formatRupiah(totalDebt)}
          </div>

          <div className="text-xs text-emerald-200/90 mt-1 font-medium">
            Tercatat pada <span className="font-bold text-amber-300">{debtorsList.length} pelanggan</span> berhutang
          </div>
        </div>
      </div>

      {/* Prominent Action Button: + CATAT TRANSAKSI */}
      <button
        onClick={onOpenQuickRecord}
        className="w-full bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white font-extrabold py-4 px-6 rounded-2xl shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-3 transition-all border-2 border-emerald-600"
        id="btn-main-catat-transaksi"
      >
        <div className="bg-amber-400 text-emerald-950 p-1.5 rounded-xl">
          <Plus className="w-5 h-5 stroke-[3]" />
        </div>
        <span className="text-lg tracking-wide uppercase font-black">+ CATAT TRANSAKSI</span>
      </button>

      {/* Grid Cards Stats */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* Penjualan Hari Ini */}
        <div className="glass-card p-3 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider">Penjualan Hari Ini</span>
            <div className="p-1.5 bg-emerald-100 text-emerald-700 rounded-xl">
              <ShoppingBag className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-sm font-black text-emerald-900 mt-2">
            {formatRupiah(todaySales)}
          </div>
          <div className="text-[10px] text-emerald-700/80 font-bold mt-0.5">Lunas Tunai</div>
        </div>

        {/* Hutang Hari Ini */}
        <div className="glass-card p-3 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider">Hutang Hari Ini</span>
            <div className="p-1.5 bg-rose-100 text-rose-700 rounded-xl">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-sm font-black text-rose-600 mt-2">
            {formatRupiah(todayNewDebt)}
          </div>
          <div className="text-[10px] text-rose-600/80 font-bold mt-0.5">Bayar Nanti</div>
        </div>

        {/* Pembayaran Masuk */}
        <div className="glass-card p-3 rounded-2xl flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider">Bayar Masuk</span>
            <div className="p-1.5 bg-amber-100 text-amber-800 rounded-xl">
              <ArrowDownLeft className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-sm font-black text-emerald-800 mt-2">
            {formatRupiah(todayPayments)}
          </div>
          <div className="text-[10px] text-gray-500 font-bold mt-0.5">Hutang Dibayar</div>
        </div>

        {/* Stok Menipis */}
        <div
          onClick={() => onNavigateTab('barang')}
          className="glass-card p-3 rounded-2xl flex flex-col justify-between cursor-pointer hover:border-amber-400 transition-all active:scale-[0.98]"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-gray-500 uppercase tracking-wider">Stok Menipis</span>
            <div className={`p-1.5 rounded-xl ${lowStockProducts.length > 0 ? 'bg-amber-100 text-amber-800' : 'bg-gray-100 text-gray-600'}`}>
              <AlertTriangle className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-sm font-black text-gray-900 mt-2">
            {lowStockProducts.length} barang
          </div>
          <div className="text-[10px] text-amber-600 font-extrabold mt-0.5">
            {lowStockProducts.length > 0 ? 'Perlu Restok' : 'Stok Aman'}
          </div>
        </div>
      </div>

      {/* Section: Hutang Terbaru */}
      <div className="glass-card p-4 rounded-3xl space-y-3">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-700" />
            <h2 className="font-extrabold text-gray-900 text-xs uppercase tracking-wider">Hutang Terbaru</h2>
          </div>
          <button
            onClick={() => onNavigateTab('pelanggan')}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800"
          >
            Semua Pelanggan →
          </button>
        </div>

        {debtorsList.length === 0 ? (
          <div className="text-center py-6 text-gray-500 text-xs font-medium">
            🎉 Semua hutang sudah lunas! Tidak ada tagihan pending.
          </div>
        ) : (
          <div className="space-y-1.5">
            {debtorsList.slice(0, 5).map(({ customer, trxCount }) => (
              <div
                key={customer.id}
                onClick={() => onSelectCustomer(customer)}
                className="flex items-center justify-between p-2.5 bg-white/60 hover:bg-emerald-50/80 rounded-2xl border border-white/60 transition-all cursor-pointer active:scale-[0.99]"
              >
                <div>
                  <div className="font-extrabold text-gray-900 text-sm">{customer.name}</div>
                  <div className="text-[11px] text-gray-500 font-medium mt-0.5">
                    {trxCount} transaksi hutang
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="font-black text-rose-600 text-sm">
                      {formatRupiah(customer.totalDebt)}
                    </div>
                    <div className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                      Belum Lunas
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
