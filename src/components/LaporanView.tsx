import React, { useState, useMemo } from 'react';
import { Transaction, Debt, DebtPayment, Product } from '../types';
import { formatRupiah, formatDateIndonesian } from '../utils/formatters';
import { TrendingUp, DollarSign, Wallet, ArrowUpRight, ArrowDownLeft, PieChart, Calendar, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

interface LaporanViewProps {
  transactions: Transaction[];
  debts: Debt[];
  payments: DebtPayment[];
  products: Product[];
}

export const LaporanView: React.FC<LaporanViewProps> = ({
  transactions,
  debts,
  payments,
  products,
}) => {
  const [timeframe, setTimeframe] = useState<'today' | 'week' | 'month'>('today');

  const now = new Date();

  // Filter Data based on timeframe
  const filteredData = useMemo(() => {
    let startDate = new Date();
    if (timeframe === 'today') {
      startDate.setHours(0, 0, 0, 0);
    } else if (timeframe === 'week') {
      startDate.setDate(now.getDate() - 7);
    } else if (timeframe === 'month') {
      startDate.setMonth(now.getMonth() - 1);
    }

    const startISO = startDate.toISOString();

    const trxs = transactions.filter((t) => t.date >= startISO);
    const pmts = payments.filter((p) => p.date >= startISO);
    const dbts = debts.filter((d) => d.date >= startISO);

    // Totals
    const totalSales = trxs
      .filter((t) => t.paymentType === 'LUNAS')
      .reduce((sum, t) => sum + t.total, 0);

    const totalNewDebt = trxs
      .filter((t) => t.paymentType === 'HUTANG')
      .reduce((sum, t) => sum + t.total, 0);

    const totalPaymentsReceived = pmts.reduce((sum, p) => sum + p.amountPaid, 0);

    const totalOutstandingDebt = debts
      .filter((d) => d.status !== 'LUNAS')
      .reduce((sum, d) => sum + d.remainingAmount, 0);

    // Calculate Estimated Profit = Sum of (SellPrice - BuyPrice) * Qty for all sold items
    let estProfit = 0;
    trxs.forEach((t) => {
      t.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId);
        const buyPrice = prod ? prod.buyPrice : item.price * 0.8; // fallback 20% margin
        const profitPerItem = item.price - buyPrice;
        estProfit += profitPerItem * item.qty;
      });
    });

    return {
      totalSales,
      totalNewDebt,
      totalPaymentsReceived,
      totalOutstandingDebt,
      estProfit,
      trxs,
      pmts,
    };
  }, [timeframe, transactions, debts, payments, products]);

  // Chart Data
  const chartData = [
    { name: 'Penjualan Lunas', amount: filteredData.totalSales, fill: '#15803d' },
    { name: 'Bayar Hutang', amount: filteredData.totalPaymentsReceived, fill: '#f59e0b' },
    { name: 'Hutang Baru', amount: filteredData.totalNewDebt, fill: '#e11d48' },
    { name: 'Est. Keuntungan', amount: filteredData.estProfit, fill: '#047857' },
  ];

  return (
    <div className="space-y-4 pb-24 max-w-md mx-auto px-4 pt-3">
      {/* Title */}
      <div>
        <h2 className="text-xl font-black text-gray-900 tracking-tight">Laporan Keuangan Warung</h2>
        <p className="text-xs text-gray-500 font-medium">Ringkasan penjualan, keutungan & hutang</p>
      </div>

      {/* Timeframe Selector Pills */}
      <div className="flex bg-gray-100 p-1 rounded-2xl gap-1">
        <button
          onClick={() => setTimeframe('today')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
            timeframe === 'today' ? 'bg-emerald-800 text-white shadow-sm' : 'text-gray-600'
          }`}
        >
          Hari Ini
        </button>
        <button
          onClick={() => setTimeframe('week')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
            timeframe === 'week' ? 'bg-emerald-800 text-white shadow-sm' : 'text-gray-600'
          }`}
        >
          Minggu Ini
        </button>
        <button
          onClick={() => setTimeframe('month')}
          className={`flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
            timeframe === 'month' ? 'bg-emerald-800 text-white shadow-sm' : 'text-gray-600'
          }`}
        >
          Bulan Ini
        </button>
      </div>

      {/* Hero Stat: Estimated Profit */}
      <div className="bg-gradient-to-br from-emerald-900 via-emerald-800 to-emerald-950 text-white p-5 rounded-3xl shadow-lg border border-emerald-700/50 space-y-1">
        <div className="text-xs text-amber-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
          <TrendingUp className="w-4 h-4 text-amber-400" />
          Estimasi Keuntungan Bersih
        </div>
        <div className="text-3xl font-black text-white">{formatRupiah(filteredData.estProfit)}</div>
        <div className="text-xs text-emerald-200 mt-1 font-medium">
          Dihitung dari margin harga jual dikurangi harga modal barang.
        </div>
      </div>

      {/* 2x2 Metrics Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* Total Sales */}
        <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-gray-500 uppercase flex items-center gap-1">
            <DollarSign className="w-3.5 h-3.5 text-emerald-700" /> Penjualan Lunas
          </div>
          <div className="text-base font-black text-emerald-800">
            {formatRupiah(filteredData.totalSales)}
          </div>
        </div>

        {/* Debt Payments Received */}
        <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-gray-500 uppercase flex items-center gap-1">
            <ArrowDownLeft className="w-3.5 h-3.5 text-amber-600" /> Pelunasan Masuk
          </div>
          <div className="text-base font-black text-amber-700">
            {formatRupiah(filteredData.totalPaymentsReceived)}
          </div>
        </div>

        {/* New Debt */}
        <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-gray-500 uppercase flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" /> Hutang Baru
          </div>
          <div className="text-base font-black text-rose-600">
            {formatRupiah(filteredData.totalNewDebt)}
          </div>
        </div>

        {/* Total Outstanding Debt */}
        <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-sm space-y-1">
          <div className="text-[11px] font-bold text-gray-500 uppercase flex items-center gap-1">
            <Wallet className="w-3.5 h-3.5 text-rose-600" /> Total Hutang Pending
          </div>
          <div className="text-base font-black text-gray-900">
            {formatRupiah(filteredData.totalOutstandingDebt)}
          </div>
        </div>
      </div>

      {/* Visual Chart Card */}
      <div className="bg-white p-4 rounded-3xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-xs font-extrabold text-gray-900 uppercase">
          <BarChart3 className="w-4 h-4 text-emerald-700" />
          Grafik Arus Kas
        </div>

        <div className="h-52 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} tickFormatter={(val) => `Rp${val/1000}k`} />
              <Tooltip
                formatter={(val: any) => [formatRupiah(Number(val)), 'Jumlah']}
                contentStyle={{ borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}
              />
              <Bar dataKey="amount" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
