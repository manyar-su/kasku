import React, { useState } from 'react';
import { Customer, Debt, MessageTemplate } from '../types';
import { formatRupiah, formatDateIndonesian, generateWhatsAppLink } from '../utils/formatters';
import { Bell, CheckSquare, Square, Send, ExternalLink, ArrowLeft, CheckCircle2 } from 'lucide-react';

interface TagihanSabtuViewProps {
  customers: Customer[];
  debts: Debt[];
  template: MessageTemplate;
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const TagihanSabtuView: React.FC<TagihanSabtuViewProps> = ({
  customers,
  debts,
  template,
  onBack,
  showToast,
}) => {
  // Only customers with active debt
  const debtors = customers.filter((c) => c.totalDebt > 0);
  const totalUnpaidAmount = debtors.reduce((sum, c) => sum + c.totalDebt, 0);

  // Selected customer IDs
  const [selectedIds, setSelectedIds] = useState<string[]>(debtors.map((c) => c.id));

  // Batch Sender Modal State
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [activeBatchIndex, setActiveBatchIndex] = useState(0);

  const selectedDebtors = debtors.filter((c) => selectedIds.includes(c.id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === debtors.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(debtors.map((c) => c.id));
    }
  };

  // Generate WA Text for customer
  const getCustomerWaText = (cust: Customer) => {
    const custDebts = debts.filter((d) => d.customerId === cust.id && d.status !== 'LUNAS');
    const itemsListText = custDebts
      .flatMap((d) => d.items.map((i) => `• ${i.productName} (${i.qty}x) — ${formatRupiah(i.subtotal)}`))
      .join('\n');

    const dateText = formatDateIndonesian(new Date());

    return template.text
      .replace(/\{nama\}/g, cust.name)
      .replace(/\{rincian_barang\}/g, itemsListText || 'Catatan transaksi warung')
      .replace(/\{total_hutang\}/g, formatRupiah(cust.totalDebt))
      .replace(/\{tanggal\}/g, dateText)
      .replace(/\{sisa_hutang\}/g, formatRupiah(cust.totalDebt));
  };

  const handleStartBatchSend = () => {
    if (selectedDebtors.length === 0) {
      showToast('Pilih minimal 1 pelanggan untuk dikirimkan tagihan', 'error');
      return;
    }
    setActiveBatchIndex(0);
    setBatchModalOpen(true);
  };

  const currentBatchCust = selectedDebtors[activeBatchIndex];

  const handleOpenActiveWa = () => {
    if (!currentBatchCust) return;
    const text = getCustomerWaText(currentBatchCust);
    const link = generateWhatsAppLink(currentBatchCust.whatsapp, text);
    window.open(link, '_blank');
    showToast(`Membuka WhatsApp untuk ${currentBatchCust.name}`, 'info');
  };

  return (
    <div className="space-y-4 pb-24 max-w-md mx-auto px-4 pt-3">
      {/* Header Bar with Back Button */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 bg-white rounded-2xl border border-gray-200 text-gray-700 hover:bg-gray-50 shadow-sm"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight">Tagihan Sabtu</h2>
          <p className="text-xs text-gray-500 font-medium">Pengingat Mingguan KASKU</p>
        </div>
      </div>

      {/* Main Alert Card */}
      <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 text-emerald-950 p-5 rounded-3xl shadow-lg border border-amber-300 space-y-2">
        <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-emerald-950">
          <Bell className="w-4 h-4 animate-bounce" />
          <span>🔔 WAKTUNYA CEK HUTANG</span>
        </div>
        <div className="text-2xl font-black tracking-tight">{formatRupiah(totalUnpaidAmount)}</div>
        <div className="text-xs font-bold text-emerald-900/90">
          {debtors.length} pelanggan masih memiliki hutang aktif di warung.
        </div>
      </div>

      {/* Debtors Checklist Section */}
      <div className="bg-white p-4 rounded-3xl border border-gray-200 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-gray-100 pb-2.5">
          <button
            onClick={toggleSelectAll}
            className="flex items-center gap-2 text-xs font-bold text-emerald-800 hover:text-emerald-900"
          >
            {selectedIds.length === debtors.length ? (
              <CheckSquare className="w-4 h-4 text-emerald-700" />
            ) : (
              <Square className="w-4 h-4 text-gray-400" />
            )}
            <span>Pilih Semua ({debtors.length})</span>
          </button>

          <span className="text-xs text-gray-500 font-semibold">
            {selectedIds.length} dipilih
          </span>
        </div>

        {debtors.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-xs">
            🎉 Semua hutang sudah lunas! Tidak ada tagihan untuk dikirim.
          </div>
        ) : (
          <div className="space-y-2">
            {debtors.map((cust) => {
              const isSelected = selectedIds.includes(cust.id);
              return (
                <div
                  key={cust.id}
                  onClick={() => toggleSelect(cust.id)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-emerald-50/80 border-emerald-400 shadow-sm'
                      : 'bg-white border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="text-emerald-700">
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5 text-emerald-700" />
                      ) : (
                        <Square className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                    <div>
                      <div className="font-extrabold text-gray-900 text-sm">{cust.name}</div>
                      <div className="text-xs text-gray-500 font-medium">WA: {cust.whatsapp}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-black text-rose-600 text-sm">
                      {formatRupiah(cust.totalDebt)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Action Buttons */}
      {debtors.length > 0 && (
        <div className="space-y-2 pt-2">
          <button
            onClick={handleStartBatchSend}
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3.5 px-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 text-xs uppercase tracking-wide border border-emerald-600 active:scale-[0.98]"
            id="btn-kirim-tagihan-dipilih"
          >
            <Send className="w-4 h-4 text-amber-300" />
            <span>KIRIM TAGIHAN YANG DIPILIH ({selectedIds.length})</span>
          </button>

          <button
            onClick={() => {
              setSelectedIds(debtors.map((c) => c.id));
              handleStartBatchSend();
            }}
            className="w-full bg-amber-400 hover:bg-amber-500 text-emerald-950 font-extrabold py-3 px-4 rounded-2xl shadow flex items-center justify-center gap-2 text-xs uppercase tracking-wide border border-amber-300"
            id="btn-kirim-semua-tagihan"
          >
            <span>KIRIM SEMUA ({debtors.length} PELANGGAN)</span>
          </button>
        </div>
      )}

      {/* Batch Send WhatsApp Modal */}
      {batchModalOpen && currentBatchCust && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl border border-gray-100">
            <div className="flex items-center justify-between border-b pb-2">
              <span className="text-xs font-bold text-emerald-800 uppercase">
                Pengiriman {activeBatchIndex + 1} dari {selectedDebtors.length}
              </span>
              <button onClick={() => setBatchModalOpen(false)} className="text-xs text-gray-500">
                Batal
              </button>
            </div>

            <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200">
              <div className="font-black text-gray-900 text-lg">{currentBatchCust.name}</div>
              <div className="text-xs text-gray-600 mt-0.5">WA: {currentBatchCust.whatsapp}</div>
              <div className="text-xl font-black text-rose-600 mt-2">
                {formatRupiah(currentBatchCust.totalDebt)}
              </div>
            </div>

            {/* Message Preview */}
            <div className="space-y-1">
              <div className="text-[11px] font-bold text-gray-500 uppercase">Pratinjau Pesan WA:</div>
              <div className="bg-gray-100 p-3 rounded-2xl text-xs font-mono text-gray-800 whitespace-pre-line max-h-36 overflow-y-auto border border-gray-200">
                {getCustomerWaText(currentBatchCust)}
              </div>
            </div>

            {/* Modal Buttons */}
            <div className="space-y-2 pt-1">
              <button
                onClick={handleOpenActiveWa}
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3.5 rounded-2xl shadow flex items-center justify-center gap-2 text-xs uppercase tracking-wide"
                id="btn-buka-wa-kirim"
              >
                <ExternalLink className="w-4 h-4 text-amber-300" />
                <span>BUKA WHATSAPP & KIRIM</span>
              </button>

              <div className="flex gap-2">
                {activeBatchIndex > 0 && (
                  <button
                    onClick={() => setActiveBatchIndex((prev) => prev - 1)}
                    className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl text-xs"
                  >
                    ← Sebelumnya
                  </button>
                )}
                {activeBatchIndex < selectedDebtors.length - 1 ? (
                  <button
                    onClick={() => setActiveBatchIndex((prev) => prev + 1)}
                    className="flex-1 py-2.5 bg-amber-400 hover:bg-amber-500 text-emerald-950 font-bold rounded-xl text-xs"
                  >
                    Selanjutnya →
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setBatchModalOpen(false);
                      showToast('Selesai memproses pengiriman tagihan!', 'success');
                    }}
                    className="flex-1 py-2.5 bg-emerald-900 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Selesai
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
