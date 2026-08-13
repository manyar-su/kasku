import React, { useState } from 'react';
import { Customer, Debt, DebtPayment, MessageTemplate, TransactionItem, Product } from '../types';
import { formatRupiah, formatDateIndonesian, generateWhatsAppLink } from '../utils/formatters';
import { X, Phone, DollarSign, Send, Plus, CheckCircle2, History, MessageSquare, AlertCircle, Edit, Trash2, Save, Pencil, AlertTriangle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { updateDebt, deleteDebt, updateCustomer, deleteCustomer } from '../utils/storage';

interface DetailPelangganModalProps {
  customer: Customer | null;
  debts: Debt[];
  payments: DebtPayment[];
  template: MessageTemplate;
  products?: Product[];
  onClose: () => void;
  onRecordPayment: (customerId: string, amount: number, notes?: string) => void;
  onOpenQuickRecordForCustomer: (customer: Customer) => void;
  onDeleteCustomer?: (customerId: string) => void;
  onRefresh?: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const DetailPelangganModal: React.FC<DetailPelangganModalProps> = ({
  customer,
  debts,
  payments,
  template,
  products = [],
  onClose,
  onRecordPayment,
  onOpenQuickRecordForCustomer,
  onDeleteCustomer,
  onRefresh,
  showToast,
}) => {
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [paymentNotes, setPaymentNotes] = useState<string>('');

  // Delete Customer Confirmation State
  const [isConfirmDeleteCustomerOpen, setIsConfirmDeleteCustomerOpen] = useState(false);

  // Editing Customer State
  const [isEditCustomerOpen, setIsEditCustomerOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editWa, setEditWa] = useState('');
  const [editIsWifi, setEditIsWifi] = useState(false);

  // Editing Debt State
  const [editingDebt, setEditingDebt] = useState<Debt | null>(null);
  const [editDebtItems, setEditDebtItems] = useState<TransactionItem[]>([]);
  const [editDebtAmount, setEditDebtAmount] = useState<number>(0);

  if (!customer) return null;

  // Filter debts for this customer
  const customerDebts = debts.filter((d) => d.customerId === customer.id && d.status !== 'LUNAS');
  const customerPayments = payments.filter((p) => p.customerId === customer.id);

  // Open Edit Customer Modal
  const handleOpenEditCustomer = () => {
    setEditName(customer.name);
    setEditWa(customer.whatsapp);
    setEditIsWifi(!!customer.isWifiSubscriber);
    setIsEditCustomerOpen(true);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) {
      showToast('Nama pelanggan tidak boleh kosong', 'error');
      return;
    }
    const updated: Customer = {
      ...customer,
      name: editName.trim(),
      whatsapp: editWa.trim() || '081234567890',
      isWifiSubscriber: editIsWifi,
    };
    updateCustomer(updated);
    if (onRefresh) onRefresh();
    setIsEditCustomerOpen(false);
    showToast('Data pelanggan berhasil diperbarui', 'success');
  };

  // Open Edit Debt Modal
  const handleOpenEditDebt = (debt: Debt) => {
    setEditingDebt(debt);
    setEditDebtItems(JSON.parse(JSON.stringify(debt.items || [])));
    setEditDebtAmount(debt.remainingAmount);
  };

  // Save Debt Edits
  const handleSaveDebt = () => {
    if (!editingDebt) return;
    const newSubtotal = editDebtItems.reduce((sum, item) => sum + (item.subtotal || 0), 0);
    const finalAmount = editDebtItems.length > 0 ? newSubtotal : editDebtAmount;

    const updated: Debt = {
      ...editingDebt,
      items: editDebtItems,
      initialAmount: finalAmount,
      remainingAmount: finalAmount,
    };

    updateDebt(updated);
    if (onRefresh) onRefresh();
    setEditingDebt(null);
    showToast('Catatan hutang berhasil diperbarui', 'success');
  };

  // Delete Debt
  const handleDeleteDebt = (debtId: string) => {
    if (window.confirm('Yakin ingin menghapus catatan hutang ini?')) {
      deleteDebt(debtId, customer.id);
      if (onRefresh) onRefresh();
      showToast('Catatan hutang telah dihapus', 'info');
    }
  };

  // Generate WhatsApp Bill message
  const generateBillText = () => {
    const itemsListText = customerDebts
      .flatMap((d) => d.items.map((i) => `• ${i.productName} (${i.qty}x) — ${formatRupiah(i.subtotal)}`))
      .join('\n');

    const totalText = formatRupiah(customer.totalDebt);
    const dateText = formatDateIndonesian(new Date());

    let message = template.text
      .replace(/\{nama\}/g, customer.name)
      .replace(/\{rincian_barang\}/g, itemsListText || 'Catatan transaksi warung')
      .replace(/\{total_hutang\}/g, totalText)
      .replace(/\{tanggal\}/g, dateText)
      .replace(/\{sisa_hutang\}/g, totalText);

    return message;
  };

  const handleOpenWhatsApp = () => {
    const text = generateBillText();
    const waUrl = generateWhatsAppLink(customer.whatsapp, text);
    window.open(waUrl, '_blank');
    showToast(`Membuka WhatsApp untuk ${customer.name}...`, 'info');
  };

  const handleConfirmPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      showToast('Masukkan jumlah pembayaran yang valid', 'error');
      return;
    }

    if (amount > customer.totalDebt) {
      showToast('Jumlah pembayaran melebihi total hutang', 'error');
      return;
    }

    onRecordPayment(customer.id, amount, paymentNotes);
    if (onRefresh) onRefresh();

    const remaining = customer.totalDebt - amount;

    if (remaining === 0) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
      });
      showToast(`🎉 Hutang ${customer.name} sudah LUNAS!`, 'success');
    } else {
      showToast(`✓ Pembayaran ${formatRupiah(amount)} berhasil dicatat. Sisa: ${formatRupiah(remaining)}`, 'success');
    }

    setPaymentAmount('');
    setPaymentNotes('');
    setIsPaymentModalOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="glass-modal rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl border border-white/60 overflow-hidden">
        {/* Customer Detail Header */}
        <div className="bg-emerald-900/90 backdrop-blur-md text-white p-4 sm:p-5 flex items-center justify-between border-b border-emerald-800/80">
          <div className="flex-1 min-w-0">
            <div className="text-xs text-amber-300 font-black uppercase tracking-wider">
              Detail Pelanggan
            </div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-white truncate">{customer.name}</h2>
              <button
                type="button"
                onClick={handleOpenEditCustomer}
                className="p-1.5 bg-emerald-800/80 hover:bg-emerald-700 text-amber-300 rounded-lg transition-colors shrink-0 flex items-center gap-1 text-[11px] font-bold px-2"
                title="Edit Pelanggan"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmDeleteCustomerOpen(true)}
                className="p-1.5 bg-rose-800/80 hover:bg-rose-700 text-rose-200 hover:text-white rounded-lg transition-colors shrink-0 flex items-center gap-1 text-[11px] font-extrabold px-2 border border-rose-700/60 shadow-2xs"
                title="Hapus Pelanggan"
                id="btn-delete-customer-header"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            </div>
            <div className="text-xs text-emerald-200 flex items-center gap-1.5 mt-0.5 font-medium">
              <Phone className="w-3.5 h-3.5 text-amber-400" />
              <span>{customer.whatsapp}</span>
              {customer.isWifiSubscriber && (
                <span className="bg-amber-400/90 text-emerald-950 font-black text-[10px] px-2 py-0.5 rounded-full ml-1">
                  📶 Wi-Fi
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-emerald-800/60 rounded-2xl text-emerald-200 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Main Content Scrollable */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 bg-gray-50/40 no-scrollbar">
          {/* Debt Summary Banner Card */}
          <div className="bg-white p-4 rounded-3xl border border-gray-200 shadow-sm flex items-center justify-between">
            <div>
              <div className="text-xs text-gray-500 font-bold uppercase">Total Sisa Hutang</div>
              <div
                className={`text-2xl font-black mt-0.5 ${
                  customer.totalDebt > 0 ? 'text-rose-600' : 'text-emerald-600'
                }`}
              >
                {formatRupiah(customer.totalDebt)}
              </div>
            </div>

            <div>
              {customer.totalDebt > 0 ? (
                <span className="bg-rose-100 text-rose-700 text-xs font-black px-3 py-1.5 rounded-full border border-rose-200 flex items-center gap-1">
                  🔴 Belum Lunas
                </span>
              ) : (
                <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-3 py-1.5 rounded-full border border-emerald-200 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Lunas
                </span>
              )}
            </div>
          </div>

          {/* Quick Action Buttons */}
          {customer.totalDebt > 0 && (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setIsPaymentModalOpen(true)}
                className="bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white font-extrabold py-3.5 px-4 rounded-2xl shadow flex items-center justify-center gap-2 text-xs transition-all border border-emerald-600"
                id="btn-catat-pembayaran"
              >
                <DollarSign className="w-4 h-4 text-amber-300" />
                <span>CATAT PEMBAYARAN</span>
              </button>

              <button
                onClick={handleOpenWhatsApp}
                className="bg-amber-400 hover:bg-amber-500 active:scale-95 text-emerald-950 font-extrabold py-3.5 px-4 rounded-2xl shadow flex items-center justify-center gap-2 text-xs transition-all border border-amber-300"
                id="btn-kirim-tagihan-wa"
              >
                <Send className="w-4 h-4" />
                <span>KIRIM TAGIHAN</span>
              </button>
            </div>
          )}

          {/* Button: Catat Hutang Baru */}
          <button
            onClick={() => {
              onClose();
              onOpenQuickRecordForCustomer(customer);
            }}
            className="w-full bg-white hover:bg-emerald-50 text-emerald-800 font-bold py-3 px-4 rounded-2xl border-2 border-dashed border-emerald-300 text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4 text-emerald-600" />
            <span>+ Catat Transaksi / Hutang Baru</span>
          </button>

          {/* Breakdown Items List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-gray-900 text-sm flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-700" />
                Rincian Barang & Catatan Hutang
              </h3>
            </div>

            {customerDebts.length === 0 ? (
              <div className="bg-white p-6 rounded-2xl border border-gray-200 text-center text-xs text-gray-500">
                🎉 Tidak ada catatan hutang aktif untuk {customer.name}.
              </div>
            ) : (
              customerDebts.map((debt) => (
                <div key={debt.id} className="bg-white p-4 rounded-2xl border border-gray-200 shadow-sm space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-500 border-b border-gray-100 pb-2">
                    <span className="font-semibold">{formatDateIndonesian(debt.date, false)}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md">
                        Sisa: {formatRupiah(debt.remainingAmount)}
                      </span>
                      {/* Edit Debt Button */}
                      <button
                        type="button"
                        onClick={() => handleOpenEditDebt(debt)}
                        className="p-1 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                        title="Edit Catatan Ini"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      {/* Delete Debt Button */}
                      <button
                        type="button"
                        onClick={() => handleDeleteDebt(debt.id)}
                        className="p-1 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-[11px] font-bold transition-colors"
                        title="Hapus Catatan Ini"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {debt.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between text-xs text-gray-800">
                        <span>
                          <span className="font-bold">{item.productName}</span> x{item.qty}
                        </span>
                        <span className="font-bold">{formatRupiah(item.subtotal)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center text-xs pt-2 border-t border-gray-100 font-extrabold text-gray-900">
                    <span>Total Transaksi</span>
                    <span>{formatRupiah(debt.initialAmount)}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Payment History Log */}
          {customerPayments.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-extrabold text-gray-900 text-sm flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-700" />
                Riwayat Pembayaran
              </h3>

              <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100 overflow-hidden shadow-sm">
                {customerPayments.map((payment) => (
                  <div key={payment.id} className="p-3 text-xs flex justify-between items-center">
                    <div>
                      <div className="font-bold text-emerald-700">
                        Pembayaran: -{formatRupiah(payment.amountPaid)}
                      </div>
                      <div className="text-[10px] text-gray-400 mt-0.5">
                        {formatDateIndonesian(payment.date, true)} {payment.notes ? `• ${payment.notes}` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-gray-800">
                        Sisa: {formatRupiah(payment.remainingAfter)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* Danger Zone: Hapus Pelanggan */}
          <div className="pt-3 border-t border-gray-200">
            <button
              type="button"
              onClick={() => setIsConfirmDeleteCustomerOpen(true)}
              className="w-full bg-rose-50 hover:bg-rose-100 active:scale-98 text-rose-700 border border-rose-200 rounded-2xl py-3 px-4 font-black text-xs flex items-center justify-center gap-2 transition-all shadow-2xs group"
              id="btn-delete-customer-bottom"
            >
              <Trash2 className="w-4 h-4 text-rose-600 group-hover:scale-110 transition-transform" />
              <span>HAPUS DATA PELANGGAN INI</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal Konfirmasi Hapus Pelanggan */}
      {isConfirmDeleteCustomerOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-150">
            <div className="p-3 bg-rose-100 text-rose-800 rounded-2xl w-12 h-12 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 text-rose-600" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="font-black text-gray-900 text-base">Hapus Pelanggan {customer.name}?</h3>
              <p className="text-xs text-rose-600 font-bold">
                Tindakan ini tidak dapat dibatalkan!
              </p>
              <p className="text-xs text-gray-600 leading-relaxed bg-rose-50 p-3 rounded-2xl border border-rose-100">
                Seluruh data pelanggan, riwayat transaksi, serta sisa hutang sebesar <strong className="text-rose-700">{formatRupiah(customer.totalDebt)}</strong> akan dihapus permanen dari penyimpanan lokal warung.
              </p>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsConfirmDeleteCustomerOpen(false)}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-2xl text-xs font-extrabold transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteCustomer) {
                    onDeleteCustomer(customer.id);
                  } else {
                    deleteCustomer(customer.id);
                    if (onRefresh) onRefresh();
                  }
                  showToast(`🗑️ Pelanggan ${customer.name} telah berhasil dihapus`, 'info');
                  setIsConfirmDeleteCustomerOpen(false);
                  onClose();
                }}
                className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-2xl text-xs font-black uppercase tracking-wider shadow transition-all"
                id="btn-confirm-delete-customer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Customer Info */}
      {isEditCustomerOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-black text-gray-900 text-base flex items-center gap-1.5">
                <Pencil className="w-4 h-4 text-emerald-700" />
                Edit Data Pelanggan
              </h3>
              <button
                onClick={() => setIsEditCustomerOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCustomer} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nama Pelanggan</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl p-2.5 text-xs font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">No. WhatsApp</label>
                <input
                  type="text"
                  value={editWa}
                  onChange={(e) => setEditWa(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl p-2.5 text-xs font-bold text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="cb-wifi"
                  checked={editIsWifi}
                  onChange={(e) => setEditIsWifi(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded border-gray-300 focus:ring-emerald-500"
                />
                <label htmlFor="cb-wifi" className="text-xs font-bold text-gray-700 cursor-pointer">
                  Pelanggan Wi-Fi Bulanan
                </label>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3 rounded-xl shadow text-xs tracking-wide uppercase flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  SIMPAN PERUBAHAN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit Debt Entry */}
      {editingDebt && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-5 space-y-4 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-black text-gray-900 text-base flex items-center gap-1.5">
                <Edit className="w-4 h-4 text-amber-600" />
                Edit Catatan Hutang ({formatDateIndonesian(editingDebt.date, false)})
              </h3>
              <button
                onClick={() => setEditingDebt(null)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 no-scrollbar pr-0.5">
              <div className="text-xs font-bold text-gray-700">Daftar Barang & Nominal:</div>
              {editDebtItems.length === 0 ? (
                <div className="space-y-2 bg-gray-50 p-3 rounded-2xl border border-gray-200">
                  <label className="block text-xs font-bold text-gray-700">Total Nominal Hutang (Rp)</label>
                  <input
                    type="number"
                    value={editDebtAmount}
                    onChange={(e) => setEditDebtAmount(parseFloat(e.target.value) || 0)}
                    className="w-full bg-white border border-gray-300 rounded-xl p-2 text-xs font-black text-emerald-800"
                  />
                </div>
              ) : (
                editDebtItems.map((item, idx) => (
                  <div key={idx} className="bg-gray-50 p-3 rounded-2xl border border-gray-200 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={item.productName}
                        onChange={(e) => {
                          const updated = [...editDebtItems];
                          updated[idx].productName = e.target.value;
                          setEditDebtItems(updated);
                        }}
                        className="flex-1 bg-white border border-gray-300 rounded-xl p-1.5 text-xs font-bold text-gray-900"
                        placeholder="Nama Barang"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setEditDebtItems(editDebtItems.filter((_, i) => i !== idx));
                        }}
                        className="p-1.5 text-rose-600 hover:bg-rose-100 rounded-lg shrink-0"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Quick Product Picker from Catalog Stock */}
                    {products && products.length > 0 && (
                      <div className="pt-1">
                        <select
                          value={item.productId || ''}
                          onChange={(e) => {
                            const prodId = e.target.value;
                            const p = products.find((prod) => prod.id === prodId);
                            if (p) {
                              const updated = [...editDebtItems];
                              const qty = updated[idx].qty || 1;
                              updated[idx] = {
                                ...updated[idx],
                                productId: p.id,
                                productName: p.name,
                                price: p.sellPrice,
                                subtotal: p.sellPrice * qty,
                              };
                              setEditDebtItems(updated);
                            }
                          }}
                          className="w-full bg-gray-50 border border-gray-300 rounded-lg p-1 text-[11px] font-bold text-gray-800"
                        >
                          <option value="">-- Pilih dari Stok Warung --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} (Stok: {p.stock}) — {formatRupiah(p.sellPrice)}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1 border-t border-gray-200">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500">Jumlah (Qty)</label>
                        <input
                          type="number"
                          value={item.qty}
                          onChange={(e) => {
                            const updated = [...editDebtItems];
                            const q = Math.max(1, parseInt(e.target.value) || 1);
                            updated[idx].qty = q;
                            updated[idx].subtotal = q * (updated[idx].price || 0);
                            setEditDebtItems(updated);
                          }}
                          className="w-full bg-white border border-gray-300 rounded-lg p-1 text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-gray-500">Harga Satuan / Subtotal</label>
                        <input
                          type="number"
                          value={item.subtotal}
                          onChange={(e) => {
                            const updated = [...editDebtItems];
                            const sub = Math.max(0, parseFloat(e.target.value) || 0);
                            updated[idx].subtotal = sub;
                            if (updated[idx].qty > 0) {
                              updated[idx].price = sub / updated[idx].qty;
                            }
                            setEditDebtItems(updated);
                          }}
                          className="w-full bg-white border border-gray-300 rounded-lg p-1 text-xs font-black text-emerald-800"
                        />
                      </div>
                    </div>
                  </div>
                ))
              )}

              {/* Add New Item to Debt Button */}
              <button
                type="button"
                onClick={() => {
                  setEditDebtItems([
                    ...editDebtItems,
                    {
                      productId: `prod_custom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                      productName: 'Barang Tambahan',
                      price: 5000,
                      qty: 1,
                      subtotal: 5000,
                    },
                  ]);
                }}
                className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-dashed border-emerald-300 rounded-xl text-xs font-bold flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Tambah Barang Ke Catatan Ini</span>
              </button>

              <div className="bg-emerald-950 text-white p-3 rounded-2xl flex justify-between items-center font-black text-xs">
                <span>TOTAL BARU:</span>
                <span className="text-amber-400 text-sm">
                  {formatRupiah(
                    editDebtItems.length > 0
                      ? editDebtItems.reduce((sum, item) => sum + (item.subtotal || 0), 0)
                      : editDebtAmount
                  )}
                </span>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => setEditingDebt(null)}
                className="flex-1 py-2.5 bg-gray-100 text-gray-700 font-bold rounded-xl text-xs"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveDebt}
                className="flex-1 py-2.5 bg-emerald-700 text-white font-extrabold rounded-xl text-xs flex items-center justify-center gap-1 shadow"
              >
                <Save className="w-4 h-4" />
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b pb-2">
              <h3 className="font-black text-gray-900 text-base">Catat Pembayaran Hutang</h3>
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-emerald-50 p-3 rounded-2xl border border-emerald-200">
              <div className="text-xs text-emerald-800 font-bold">Total Hutang Saat Ini</div>
              <div className="text-xl font-black text-rose-600">{formatRupiah(customer.totalDebt)}</div>
            </div>

            <form onSubmit={handleConfirmPayment} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Jumlah Yang Dibayar (Rp)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-3 text-gray-500 font-bold text-sm">Rp</span>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="Contoh: 50000"
                    className="w-full bg-gray-50 border border-gray-300 rounded-2xl py-2.5 pl-10 pr-3 text-base font-extrabold text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    required
                    autoFocus
                  />
                </div>
                {/* Quick Payment Buttons */}
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setPaymentAmount((customer.totalDebt / 2).toString())}
                    className="flex-1 py-1 px-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-[11px] font-bold"
                  >
                    Separuh ({formatRupiah(customer.totalDebt / 2)})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentAmount(customer.totalDebt.toString())}
                    className="flex-1 py-1 px-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-xl text-[11px] font-bold"
                  >
                    Lunas ({formatRupiah(customer.totalDebt)})
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Catatan (Opsional)</label>
                <input
                  type="text"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Contoh: Titip uang tunai di warung"
                  className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-2.5 text-xs text-gray-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3 rounded-2xl shadow text-sm tracking-wide uppercase"
                >
                  SIMPAN PEMBAYARAN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
