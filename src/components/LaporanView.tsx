import React, { useState, useMemo } from 'react';
import { Transaction, Debt, DebtPayment, Product, User } from '../types';
import { formatRupiah } from '../utils/formatters';
import {
  TrendingUp,
  DollarSign,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  PieChart as PieIcon,
  BarChart3,
  LineChart as LineIcon,
  Sparkles,
  Percent,
  Store,
  Clock,
  ArrowRightLeft,
  ShoppingBag,
  CheckCircle2,
  ShieldCheck,
  ChevronLeft,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

interface LaporanViewProps {
  user?: User;
  transactions: Transaction[];
  debts: Debt[];
  payments: DebtPayment[];
  products: Product[];
  onBack?: () => void;
}

export const LaporanView: React.FC<LaporanViewProps> = ({
  user,
  transactions,
  debts,
  payments,
  products,
  onBack,
}) => {
  const [timeframe, setTimeframe] = useState<'today' | 'week' | 'month'>('month');

  const storeName = user?.shopName?.trim() || 'Warung Maris';
  const ownerName = user?.name?.trim() || 'Pemilik Warung';

  const now = new Date();

  // Filter Data based on selected timeframe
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

    const totalCashIn = totalSales + totalPaymentsReceived;

    // Calculate Estimated Profit = Sum of (SellPrice - BuyPrice) * Qty
    let estProfit = 0;
    let totalHPP = 0;
    trxs.forEach((t) => {
      t.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId);
        const buyPrice = prod ? prod.buyPrice : item.price * 0.8; // fallback 20% margin
        const profitPerItem = item.price - buyPrice;
        estProfit += profitPerItem * item.qty;
        totalHPP += buyPrice * item.qty;
      });
    });

    const totalGrossRevenue = totalSales + totalNewDebt;
    const profitMargin = totalGrossRevenue > 0 ? Math.round((estProfit / totalGrossRevenue) * 100) : 0;

    return {
      totalSales,
      totalNewDebt,
      totalPaymentsReceived,
      totalOutstandingDebt,
      totalCashIn,
      estProfit,
      totalHPP,
      totalGrossRevenue,
      profitMargin,
      trxCount: trxs.length,
      trxs,
      pmts,
    };
  }, [timeframe, transactions, debts, payments, products]);

  // 1. Time Series Trend Data for Line/Area Chart
  const trendChartData = useMemo(() => {
    const dataMap: {
      [key: string]: {
        label: string;
        PenjualanCash: number;
        PelunasanHutang: number;
        HutangBaru: number;
        Keuntungan: number;
      };
    } = {};

    const formatKey = (dateStr: string) => {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return 'Lainnya';

      if (timeframe === 'today') {
        const hour = d.getHours();
        return `${String(hour).padStart(2, '0')}:00`;
      } else if (timeframe === 'week') {
        const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        return `${days[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
      } else {
        return `${d.getDate()} ${d.toLocaleString('id-ID', { month: 'short' })}`;
      }
    };

    // Pre-fill slots
    if (timeframe === 'today') {
      [6, 9, 12, 15, 18, 21].forEach((h) => {
        const key = `${String(h).padStart(2, '0')}:00`;
        dataMap[key] = { label: key, PenjualanCash: 0, PelunasanHutang: 0, HutangBaru: 0, Keuntungan: 0 };
      });
    } else if (timeframe === 'week') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
        const key = `${days[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
        dataMap[key] = { label: key, PenjualanCash: 0, PelunasanHutang: 0, HutangBaru: 0, Keuntungan: 0 };
      }
    } else {
      for (let i = 13; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i * 2);
        const key = `${d.getDate()} ${d.toLocaleString('id-ID', { month: 'short' })}`;
        dataMap[key] = { label: key, PenjualanCash: 0, PelunasanHutang: 0, HutangBaru: 0, Keuntungan: 0 };
      }
    }

    filteredData.trxs.forEach((t) => {
      const key = formatKey(t.date);
      if (!dataMap[key]) {
        dataMap[key] = { label: key, PenjualanCash: 0, PelunasanHutang: 0, HutangBaru: 0, Keuntungan: 0 };
      }

      if (t.paymentType === 'LUNAS') {
        dataMap[key].PenjualanCash += t.total;
      } else {
        dataMap[key].HutangBaru += t.total;
      }

      t.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId);
        const buyPrice = prod ? prod.buyPrice : item.price * 0.8;
        dataMap[key].Keuntungan += (item.price - buyPrice) * item.qty;
      });
    });

    filteredData.pmts.forEach((p) => {
      const key = formatKey(p.date);
      if (!dataMap[key]) {
        dataMap[key] = { label: key, PenjualanCash: 0, PelunasanHutang: 0, HutangBaru: 0, Keuntungan: 0 };
      }
      dataMap[key].PelunasanHutang += p.amountPaid;
    });

    return Object.values(dataMap);
  }, [filteredData, timeframe, products]);

  // Quick Stats for Weekly Trend Chart Highlights
  const weeklyPerformanceStats = useMemo(() => {
    let highestDay = { label: '-', amount: 0 };
    let totalOmzetPeriod = 0;

    trendChartData.forEach((d) => {
      const dayTotal = d.PenjualanCash + d.HutangBaru;
      totalOmzetPeriod += dayTotal;
      if (dayTotal >= highestDay.amount && dayTotal > 0) {
        highestDay = { label: d.label, amount: dayTotal };
      }
    });

    const avgDaily = trendChartData.length > 0 ? Math.round(totalOmzetPeriod / trendChartData.length) : 0;

    return { highestDay, totalOmzetPeriod, avgDaily };
  }, [trendChartData]);

  // 2. Kas Masuk vs Hutang Comparison Bar Chart
  const comparisonChartData = [
    {
      category: 'Arus Kas Real-Time',
      'Kas Masuk (Cash + Pelunasan)': filteredData.totalCashIn,
      'Hutang Baru Terbuat': filteredData.totalNewDebt,
      'Sisa Piutang Pending': filteredData.totalOutstandingDebt,
    },
  ];

  // 3. Category Sales Breakdown Data for Donut Chart
  const categoryChartData = useMemo(() => {
    const catMap: { [catName: string]: number } = {};

    filteredData.trxs.forEach((t) => {
      t.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId);
        let catName = 'Lainnya';
        const nameLower = (item.productName || (prod ? prod.name : '')).toLowerCase();

        if (nameLower.includes('talangan') || nameLower.includes('pinjam')) {
          catName = 'Dana Talangan (10%)';
        } else if (nameLower.includes('wifi') || nameLower.includes('wi-fi')) {
          catName = 'Langganan Wi-Fi';
        } else if (
          nameLower.includes('rokok') ||
          nameLower.includes('sampoerna') ||
          nameLower.includes('garam') ||
          nameLower.includes('surya')
        ) {
          catName = 'Rokok';
        } else if (
          nameLower.includes('kopi') ||
          nameLower.includes('kapal api') ||
          nameLower.includes('good day')
        ) {
          catName = 'Kopi & Minuman';
        } else if (
          nameLower.includes('mie') ||
          nameLower.includes('indomie') ||
          nameLower.includes('makanan') ||
          nameLower.includes('snack')
        ) {
          catName = 'Makanan & Mie';
        } else if (prod) {
          catName = prod.name.split(' ')[0];
        } else {
          catName = item.productName.split(' ')[0] || 'Lainnya';
        }

        catMap[catName] = (catMap[catName] || 0) + item.subtotal;
      });
    });

    const colors = ['#059669', '#7c3aed', '#d97706', '#db2777', '#2563eb', '#ea580c', '#475569'];
    const list = Object.entries(catMap)
      .map(([name, value], idx) => ({
        name,
        value,
        color: colors[idx % colors.length],
      }))
      .sort((a, b) => b.value - a.value);

    return list.length > 0 ? list : [{ name: 'Belum Ada Transaksi', value: 1, color: '#cbd5e1' }];
  }, [filteredData, products]);

  // 4. Dana Talangan Stats (10% Interest Category)
  const danaTalanganStats = useMemo(() => {
    let totalTalanganAmount = 0;
    let totalInterestProfit = 0;
    let count = 0;

    filteredData.trxs.forEach((t) => {
      t.items.forEach((item) => {
        const isTalangan =
          item.productName.toLowerCase().includes('talangan') ||
          item.productName.toLowerCase().includes('pinjam');
        if (isTalangan) {
          totalTalanganAmount += item.subtotal;
          const prod = products.find((p) => p.id === item.productId);
          const buy = prod ? prod.buyPrice : item.price / 1.1;
          totalInterestProfit += Math.max(0, (item.price - buy) * item.qty);
          count += item.qty;
        }
      });
    });

    return { totalTalanganAmount, totalInterestProfit, count };
  }, [filteredData, products]);

  return (
    <div className="space-y-4 pb-24 max-w-md mx-auto px-4 pt-3">
      {/* Dynamic Header & Headline linked to Shop Name */}
      <div className="bg-white/80 backdrop-blur-md p-4 rounded-3xl border border-slate-200/90 shadow-sm shadow-slate-200/50 flex items-center justify-between gap-3 transition-all">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors shrink-0"
              title="Kembali"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <div className="p-3 bg-gradient-to-br from-emerald-500 to-emerald-700 text-white rounded-2xl shadow-sm shadow-emerald-200 font-black shrink-0">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-lg font-black text-slate-900 tracking-tight leading-tight">
                {storeName}
              </h2>
              <span className="bg-emerald-100/80 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full border border-emerald-200/80 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                Real-Time
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Laporan Keuangan & Performa Penjualan
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Pemilik</div>
          <div className="text-xs font-bold text-slate-800 truncate max-w-[90px]">{ownerName}</div>
        </div>
      </div>

      {/* Timeframe Selector Glass Pills */}
      <div className="flex bg-slate-200/60 p-1 rounded-2xl gap-1 backdrop-blur-md border border-slate-200/80 shadow-inner">
        <button
          onClick={() => setTimeframe('today')}
          className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all ${
            timeframe === 'today'
              ? 'bg-white text-slate-900 shadow-sm shadow-slate-200/80 border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Hari Ini
        </button>
        <button
          onClick={() => setTimeframe('week')}
          className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all ${
            timeframe === 'week'
              ? 'bg-white text-slate-900 shadow-sm shadow-slate-200/80 border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          7 Hari
        </button>
        <button
          onClick={() => setTimeframe('month')}
          className={`flex-1 py-2 text-xs font-extrabold rounded-xl transition-all ${
            timeframe === 'month'
              ? 'bg-white text-slate-900 shadow-sm shadow-slate-200/80 border border-slate-200'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          30 Hari
        </button>
      </div>

      {/* Glass Card 1: Executive Performance Overview (White & Slate Theme) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-white via-slate-50/90 to-slate-100/70 backdrop-blur-xl p-5 rounded-3xl border border-slate-200/90 shadow-md shadow-slate-200/60 space-y-3">
        {/* Top subtle background decoration glow */}
        <div className="absolute -top-10 -right-10 w-32 h-32 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-100 text-emerald-800 rounded-2xl font-black">
              <TrendingUp className="w-4 h-4 text-emerald-700" />
            </div>
            <div>
              <div className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Keuntungan Bersih (Profit)
              </div>
              <div className="text-[10px] text-slate-500 font-medium">
                Omzet Penjualan dikurangi Biaya Modal Barang
              </div>
            </div>
          </div>
          <div className="text-right">
            <span className="bg-emerald-100 text-emerald-900 text-[10px] font-black px-2.5 py-1 rounded-full border border-emerald-300/80 shadow-2xs">
              Margin {filteredData.profitMargin}%
            </span>
          </div>
        </div>

        <div>
          <div className="text-3xl font-black text-emerald-700 tracking-tight">
            {formatRupiah(filteredData.estProfit)}
          </div>
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 mt-1">
            <span>Omzet Kotor: <strong className="text-slate-800">{formatRupiah(filteredData.totalGrossRevenue)}</strong></span>
            <span>HPP/Modal: <strong className="text-slate-800">{formatRupiah(filteredData.totalHPP)}</strong></span>
          </div>
        </div>

        {/* Real-Time Total Cash In Banner inside Glass Card */}
        <div className="bg-white/80 border border-slate-200/80 p-2.5 rounded-2xl flex items-center justify-between text-xs text-slate-700 backdrop-blur-md shadow-2xs">
          <div className="flex items-center gap-1.5 font-bold">
            <ArrowRightLeft className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Total Arus Kas Masuk Real-Time:</span>
          </div>
          <span className="font-black text-emerald-800 text-sm">
            {formatRupiah(filteredData.totalCashIn)}
          </span>
        </div>
      </div>

      {/* Glass Card 2: Dana Talangan 10% Interest Highlight */}
      <div className="bg-white/80 backdrop-blur-md p-4 rounded-3xl border border-purple-200/90 shadow-sm shadow-purple-100/50 space-y-2.5">
        <div className="flex items-center justify-between border-b border-purple-100 pb-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-purple-100 text-purple-900 rounded-xl font-black">
              <Percent className="w-4 h-4 text-purple-700" />
            </div>
            <div>
              <div className="text-xs font-black text-purple-950 uppercase tracking-wider">
                Dana Talangan (Bunga 10%/Minggu)
              </div>
              <div className="text-[10px] text-purple-600 font-medium">
                Pinjaman tunai cepat dengan imbal hasil 10%
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-purple-50/70 p-2.5 rounded-2xl border border-purple-200/60">
            <div className="text-[10px] text-purple-700 font-bold uppercase">Modal Disalurkan</div>
            <div className="text-xs font-black text-purple-950 mt-0.5">
              {formatRupiah(danaTalanganStats.totalTalanganAmount)}
            </div>
          </div>
          <div className="bg-purple-50/70 p-2.5 rounded-2xl border border-purple-200/60">
            <div className="text-[10px] text-purple-700 font-bold uppercase">Estimasi Laba Bunga</div>
            <div className="text-xs font-black text-emerald-700 mt-0.5">
              +{formatRupiah(danaTalanganStats.totalInterestProfit)}
            </div>
          </div>
        </div>
      </div>

      {/* 2x2 Performance Metrics Grid (Glass Style & Soft Shadows) */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="bg-white/80 backdrop-blur-md p-3.5 rounded-3xl border border-slate-200/80 shadow-xs shadow-slate-200/50 space-y-1">
          <div className="text-[10px] font-extrabold text-slate-500 uppercase flex items-center justify-between">
            <span className="flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600" /> Penjualan Cash
            </span>
          </div>
          <div className="text-base font-black text-slate-900">
            {formatRupiah(filteredData.totalSales)}
          </div>
          <div className="text-[10px] text-slate-400 font-medium">Transaksi Lunas</div>
        </div>

        <div className="bg-white/80 backdrop-blur-md p-3.5 rounded-3xl border border-slate-200/80 shadow-xs shadow-slate-200/50 space-y-1">
          <div className="text-[10px] font-extrabold text-slate-500 uppercase flex items-center justify-between">
            <span className="flex items-center gap-1">
              <ArrowDownLeft className="w-3.5 h-3.5 text-amber-600" /> Pelunasan Masuk
            </span>
          </div>
          <div className="text-base font-black text-slate-900">
            {formatRupiah(filteredData.totalPaymentsReceived)}
          </div>
          <div className="text-[10px] text-slate-400 font-medium">Uang Terbayarkan</div>
        </div>

        <div className="bg-white/80 backdrop-blur-md p-3.5 rounded-3xl border border-slate-200/80 shadow-xs shadow-slate-200/50 space-y-1">
          <div className="text-[10px] font-extrabold text-slate-500 uppercase flex items-center justify-between">
            <span className="flex items-center gap-1">
              <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" /> Hutang Baru
            </span>
          </div>
          <div className="text-base font-black text-rose-600">
            {formatRupiah(filteredData.totalNewDebt)}
          </div>
          <div className="text-[10px] text-slate-400 font-medium">Bon Diberikan</div>
        </div>

        <div className="bg-white/80 backdrop-blur-md p-3.5 rounded-3xl border border-slate-200/80 shadow-xs shadow-slate-200/50 space-y-1">
          <div className="text-[10px] font-extrabold text-slate-500 uppercase flex items-center justify-between">
            <span className="flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-rose-600" /> Total Sisa Piutang
            </span>
          </div>
          <div className="text-base font-black text-slate-900">
            {formatRupiah(filteredData.totalOutstandingDebt)}
          </div>
          <div className="text-[10px] text-slate-400 font-medium">Belum Dilunasi</div>
        </div>
      </div>

      {/* Recharts Chart 1: Grafik Tren Penjualan Mingguan & Laba (Area Chart) */}
      <div className="bg-white/90 backdrop-blur-md p-4 rounded-3xl border border-slate-200/90 shadow-sm shadow-slate-200/50 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div className="flex items-center gap-2 text-xs font-black text-slate-900 uppercase tracking-tight">
            <LineIcon className="w-4 h-4 text-emerald-600" />
            Grafik Tren Penjualan Mingguan ({timeframe === 'today' ? 'Hari Ini' : timeframe === 'week' ? '7 Hari Terakhir' : '30 Hari'})
          </div>
          <span className="text-[10px] text-emerald-800 font-extrabold bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 self-start sm:self-auto">
            Recharts Visualizer
          </span>
        </div>

        {/* Weekly Trend Quick Highlights */}
        <div className="grid grid-cols-3 gap-2 pt-1 pb-1">
          <div className="bg-emerald-50/70 p-2 rounded-2xl border border-emerald-100/80">
            <div className="text-[9px] text-emerald-700 font-bold uppercase">Total Omzet</div>
            <div className="text-xs font-black text-emerald-900 truncate">{formatRupiah(weeklyPerformanceStats.totalOmzetPeriod)}</div>
          </div>
          <div className="bg-amber-50/70 p-2 rounded-2xl border border-amber-100/80">
            <div className="text-[9px] text-amber-700 font-bold uppercase">Hari Terlaris</div>
            <div className="text-xs font-black text-amber-900 truncate">
              {weeklyPerformanceStats.highestDay.amount > 0 ? weeklyPerformanceStats.highestDay.label : '-'}
            </div>
          </div>
          <div className="bg-sky-50/70 p-2 rounded-2xl border border-sky-100/80">
            <div className="text-[9px] text-sky-700 font-bold uppercase">Rata-rata/Hari</div>
            <div className="text-xs font-black text-sky-900 truncate">{formatRupiah(weeklyPerformanceStats.avgDaily)}</div>
          </div>
        </div>

        <div className="h-60 w-full pt-1">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorCash" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="colorHutang" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.8} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 9, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 9, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => `Rp${val >= 1000 ? `${Math.round(val / 1000)}k` : val}`}
              />
              <Tooltip
                formatter={(val: any, name: any) => [formatRupiah(Number(val)), name]}
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(8px)',
                  borderRadius: '16px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  border: '1px solid #e2e8f0',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '8px' }} />
              <Area
                type="monotone"
                dataKey="PenjualanCash"
                name="Penjualan Cash"
                stroke="#10b981"
                fillOpacity={1}
                fill="url(#colorCash)"
              />
              <Area
                type="monotone"
                dataKey="HutangBaru"
                name="Hutang Baru"
                stroke="#f43f5e"
                fillOpacity={1}
                fill="url(#colorHutang)"
              />
              <Area
                type="monotone"
                dataKey="Keuntungan"
                name="Est. Laba"
                stroke="#8b5cf6"
                fillOpacity={1}
                fill="url(#colorProfit)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recharts Chart 2: Perbandingan Kas Masuk vs Hutang (Bar Chart) */}
      <div className="bg-white/90 backdrop-blur-md p-4 rounded-3xl border border-slate-200/90 shadow-sm shadow-slate-200/50 space-y-3">
        <div className="flex items-center gap-2 text-xs font-black text-slate-900 uppercase tracking-tight">
          <BarChart3 className="w-4 h-4 text-emerald-600" />
          Perbandingan Arus Kas Masuk vs Hutang
        </div>

        <div className="h-56 w-full pt-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={comparisonChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#475569', fontWeight: 'bold' }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 9, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => `Rp${val >= 1000 ? `${Math.round(val / 1000)}k` : val}`}
              />
              <Tooltip
                formatter={(val: any) => [formatRupiah(Number(val)), 'Jumlah']}
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  borderRadius: '16px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  border: '1px solid #e2e8f0',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '8px' }} />
              <Bar dataKey="Kas Masuk (Cash + Pelunasan)" fill="#10b981" radius={[8, 8, 0, 0]} />
              <Bar dataKey="Hutang Baru Terbuat" fill="#f43f5e" radius={[8, 8, 0, 0]} />
              <Bar dataKey="Sisa Piutang Pending" fill="#f59e0b" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recharts Chart 3: Proporsi Penjualan Per Kategori (Donut Pie Chart) */}
      <div className="bg-white/90 backdrop-blur-md p-4 rounded-3xl border border-slate-200/90 shadow-sm shadow-slate-200/50 space-y-3">
        <div className="flex items-center gap-2 text-xs font-black text-slate-900 uppercase tracking-tight">
          <PieIcon className="w-4 h-4 text-purple-600" />
          Proporsi Penjualan Per Kategori
        </div>

        <div className="h-56 w-full flex items-center justify-center pt-1">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryChartData}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={4}
                dataKey="value"
              >
                {categoryChartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(val: any) => [formatRupiah(Number(val)), 'Omzet']}
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  borderRadius: '14px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  border: '1px solid #e2e8f0',
                }}
              />
              <Legend
                layout="horizontal"
                verticalAlign="bottom"
                align="center"
                wrapperStyle={{ fontSize: '10px', paddingTop: '10px' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
