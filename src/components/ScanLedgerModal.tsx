import React, { useState, useRef } from 'react';
import { Customer, Product, Category, TransactionItem } from '../types';
import { formatRupiah } from '../utils/formatters';
import {
  Camera,
  Upload,
  ScanText,
  Scan,
  X,
  FileText,
  UserCheck,
  CheckCircle2,
  Trash2,
  Plus,
  RefreshCw,
  AlertCircle,
  HelpCircle,
  UserPlus,
} from 'lucide-react';

interface ExtractedLedgerItem {
  id: string;
  price: number;
  suggestedName: string;
  category: string;
  matchedProductId?: string;
  qty: number;
}

interface ScanLedgerModalProps {
  isOpen: boolean;
  onClose: () => void;
  customers: Customer[];
  products: Product[];
  categories: Category[];
  onApplyToCart: (customerName: string, items: TransactionItem[]) => void;
  onDirectRecordDebt: (
    customerName: string,
    items: TransactionItem[],
    total: number
  ) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const ScanLedgerModal: React.FC<ScanLedgerModalProps> = ({
  isOpen,
  onClose,
  customers,
  products,
  categories,
  onApplyToCart,
  onDirectRecordDebt,
  showToast,
}) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [extractedName, setExtractedName] = useState<string>('');
  const [extractedItems, setExtractedItems] = useState<ExtractedLedgerItem[]>([]);
  const [totalCalculated, setTotalCalculated] = useState<number>(0);
  const [step, setStep] = useState<'upload' | 'review'>('upload');

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Harap pilih file gambar (JPG/PNG)', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      setImagePreview(base64);
      processLedgerScan(base64);
    };
    reader.readAsDataURL(file);
  };

  const processLedgerScan = async (base64Image: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/scan-ledger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Image }),
      });

      if (!res.ok) {
        throw new Error('Gagal menghubungi server OCR Gemini');
      }

      const resData = await res.json();
      if (resData.success && resData.data) {
        const data = resData.data;
        const nameFromOcr = data.customerName || 'Pelanggan';
        setExtractedName(nameFromOcr);

        const itemsFromOcr = (data.items || []).map((item: any, index: number) => {
          const itemPrice = typeof item.price === 'number' ? item.price : 0;
          
          // Smart Price Matching with Catalog
          const matchedProd = products.find((p) => p.sellPrice === itemPrice);
          let finalName = item.suggestedName || `Barang Rp${itemPrice.toLocaleString('id-ID')}`;
          let matchedProdId: string | undefined = undefined;

          if (matchedProd) {
            finalName = matchedProd.name;
            matchedProdId = matchedProd.id;
          } else if (itemPrice === 19000) {
            finalName = 'Rokok Djarum Super';
          } else if (itemPrice === 2500) {
            finalName = 'Kopi Sachet (1 Pcs)';
          } else if (itemPrice === 25000) {
            finalName = 'Kopi 1 Renceng (10 Pcs)';
          } else if (itemPrice === 17000) {
            finalName = 'Rokok Sampoerna / Minyak';
          } else if (itemPrice === 36000) {
            finalName = 'Rokok 2 Bungkus';
          }

          return {
            id: 'item_' + Date.now() + '_' + index,
            price: itemPrice,
            suggestedName: finalName,
            category: item.category || 'Lainnya',
            matchedProductId: matchedProdId,
            qty: 1,
          };
        });

        setExtractedItems(itemsFromOcr);

        // Sum up total
        const sum = itemsFromOcr.reduce(
          (acc: number, curr: ExtractedLedgerItem) => acc + curr.price * curr.qty,
          0
        );
        setTotalCalculated(sum || data.totalAmount || 0);

        setStep('review');
        showToast(`⚡ Berhasil membaca catatan pelanggan: ${nameFromOcr}`, 'success');
      } else {
        showToast('Tidak dapat mengenali format catatan, coba foto lebih jelas.', 'error');
      }
    } catch (err: any) {
      console.error('Scan error:', err);
      showToast('Gagal memindai catatan. Pastikan koneksi internet terhubung.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateItemPrice = (index: number, newPrice: number) => {
    setExtractedItems((prev) => {
      const copy = [...prev];
      copy[index].price = newPrice;
      
      // Re-match catalog
      const matched = products.find((p) => p.sellPrice === newPrice);
      if (matched) {
        copy[index].suggestedName = matched.name;
        copy[index].matchedProductId = matched.id;
      }
      return copy;
    });
  };

  const handleUpdateItemName = (index: number, newName: string) => {
    setExtractedItems((prev) => {
      const copy = [...prev];
      copy[index].suggestedName = newName;
      return copy;
    });
  };

  const handleRemoveItem = (index: number) => {
    setExtractedItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddItem = () => {
    setExtractedItems((prev) => [
      ...prev,
      {
        id: 'item_' + Date.now(),
        price: 5000,
        suggestedName: 'Barang Lainnya',
        category: 'Lainnya',
        qty: 1,
      },
    ]);
  };

  const currentTotal = extractedItems.reduce(
    (sum, item) => sum + item.price * item.qty,
    0
  );

  const handleSaveAsDebt = () => {
    if (!extractedName.trim()) {
      showToast('Nama pelanggan wajib diisi', 'error');
      return;
    }

    if (extractedItems.length === 0) {
      showToast('Belum ada barang dalam rincian', 'error');
      return;
    }

    const itemsForTrx: TransactionItem[] = extractedItems.map((i, idx) => ({
      productId: i.matchedProductId || `prod_custom_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
      productName: i.suggestedName,
      price: i.price,
      qty: i.qty,
      subtotal: i.price * i.qty,
    }));

    onDirectRecordDebt(extractedName.trim(), itemsForTrx, currentTotal);
    showToast(`✓ Catatan hutang ${extractedName} berhasil disimpan!`, 'success');
    onClose();
  };

  const handleAddToCart = () => {
    if (extractedItems.length === 0) {
      showToast('Belum ada barang dalam rincian', 'error');
      return;
    }

    const itemsForTrx: TransactionItem[] = extractedItems.map((i, idx) => ({
      productId: i.matchedProductId || `prod_custom_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
      productName: i.suggestedName,
      price: i.price,
      qty: i.qty,
      subtotal: i.price * i.qty,
    }));

    onApplyToCart(extractedName.trim(), itemsForTrx);
    showToast(`✓ Disalin ke keranjang kasir untuk ${extractedName}`, 'success');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="glass-modal rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl border border-white/60 overflow-hidden animate-in slide-in-from-bottom duration-200">
        {/* Header */}
        <div className="bg-emerald-950 text-white p-4 flex items-center justify-between border-b border-emerald-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-800 text-amber-300 rounded-2xl shadow-inner">
              <ScanText className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-black text-white text-base flex items-center gap-1.5">
                <span>Scan Catatan / Bon Tangan</span>
                <span className="bg-amber-400 text-emerald-950 text-[9px] font-black px-1.5 py-0.5 rounded-md">
                  AI OCR
                </span>
              </h3>
              <p className="text-[11px] text-emerald-200 font-medium">
                Pindai tulisan tangan buku hutang warung secara otomatis
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-emerald-300 hover:text-white rounded-xl hover:bg-emerald-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1 no-scrollbar bg-gray-50/50">
          {step === 'upload' && (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-emerald-300 bg-white/80 p-6 rounded-3xl text-center space-y-3 shadow-2xs">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-3xl flex items-center justify-center mx-auto shadow-sm">
                  <Camera className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-extrabold text-gray-900 text-sm">
                    Foto Buku Catatan / Bon Tangan Pelanggan
                  </h4>
                  <p className="text-xs text-gray-500 max-w-xs mx-auto mt-1">
                    AI Gemini akan otomatis mendeteksi <span className="font-bold text-emerald-800">Nama Pelanggan</span>, <span className="font-bold text-emerald-800">Angka Nominal</span>, dan <span className="font-bold text-rose-600">mengabaikan tulisan yang dicoret</span>.
                  </p>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold px-5 py-3 rounded-2xl shadow-md text-xs flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>Membaca Tulisan Tangan...</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4" />
                        <span>Ambil Foto / Upload Catatan</span>
                      </>
                    )}
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Sample Hint Box */}
              <div className="bg-amber-50/90 border border-amber-200 p-3.5 rounded-2xl flex items-start gap-3 text-xs text-amber-900 font-medium">
                <HelpCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Sistem Deteksi Pintar KASKU:</div>
                  <ul className="list-disc list-inside space-y-0.5 mt-1 text-[11px] text-amber-800">
                    <li>Nominal Rp 19.000 otomatis dicocokkan ke <strong>Rokok Djarum</strong></li>
                    <li>Nominal Rp 2.500 otomatis dicocokkan ke <strong>Kopi Sachet</strong></li>
                    <li>Coretan (seperti <s>135.000</s>) otomatis diabaikan oleh AI</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {step === 'review' && (
            <div className="space-y-4">
              {/* Photo Preview & Customer Name Input */}
              <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-2xs space-y-3">
                <div className="flex items-center gap-3">
                  {imagePreview && (
                    <img
                      src={imagePreview}
                      alt="Pratinjau Catatan"
                      className="w-16 h-20 object-cover rounded-xl border border-gray-300 shadow-xs"
                    />
                  )}
                  <div className="flex-1 space-y-1">
                    <label className="block text-[11px] font-extrabold text-gray-500 uppercase tracking-wider">
                      Nama Pelanggan Terdeteksi
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={extractedName}
                        onChange={(e) => setExtractedName(e.target.value)}
                        placeholder="Ketik Nama Pelanggan (misal: AAN)"
                        className="w-full bg-gray-50 border border-gray-300 rounded-xl p-2.5 text-sm font-black text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  </div>
                </div>

                {/* Quick Customer Picker Match */}
                {customers.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                    <span className="text-[10px] font-bold text-gray-400 shrink-0">Pilih kontak:</span>
                    {customers.slice(0, 5).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setExtractedName(c.name)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-xl shrink-0 transition-colors ${
                          extractedName.toLowerCase() === c.name.toLowerCase()
                            ? 'bg-emerald-700 text-white shadow-xs'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Items Table List */}
              <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <div className="font-extrabold text-gray-900 text-xs flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Daftar Nominal & Nama Barang ({extractedItems.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-[11px] font-extrabold text-emerald-700 hover:bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-300 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+ Item</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[38vh] overflow-y-auto pr-0.5 no-scrollbar">
                  {extractedItems.map((item, idx) => (
                    <div
                      key={item.id}
                      className="p-3 bg-white rounded-2xl border border-gray-200 shadow-2xs space-y-2"
                    >
                      {/* Row 1: Item Name + Delete */}
                      <div className="flex items-center gap-2">
                        <div className="p-1 bg-emerald-100 text-emerald-800 rounded-lg shrink-0">
                          <FileText className="w-3.5 h-3.5" />
                        </div>
                        <input
                          type="text"
                          value={item.suggestedName}
                          onChange={(e) => handleUpdateItemName(idx, e.target.value)}
                          placeholder="Nama Barang"
                          className="w-full bg-gray-50 border border-gray-200 rounded-xl p-1.5 text-xs font-bold text-gray-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-600"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg shrink-0 transition-colors"
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Row 2: Price Nominal (Separated row so nominals are 100% visible) */}
                      <div className="flex items-center gap-2 pt-1.5 border-t border-gray-100">
                        <span className="text-xs font-bold text-gray-600 shrink-0">
                          Nominal:
                        </span>
                        <div className="flex-1 relative">
                          <span className="absolute left-2.5 top-1.5 text-xs font-black text-emerald-700">
                            Rp
                          </span>
                          <input
                            type="number"
                            value={item.price}
                            onChange={(e) =>
                              handleUpdateItemPrice(idx, parseFloat(e.target.value) || 0)
                            }
                            className="w-full bg-emerald-50/70 border border-emerald-200 rounded-xl py-1 pl-8 pr-2 text-xs font-black text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                          />
                        </div>
                        <div className="text-[11px] font-black text-emerald-800 bg-emerald-100/70 px-2 py-1 rounded-lg shrink-0">
                          {formatRupiah(item.price)}
                        </div>
                      </div>

                      {item.matchedProductId && (
                        <div className="text-[10px] font-extrabold text-emerald-700 flex items-center gap-1 pl-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Cocok dengan Katalog Warung</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Total Bar */}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs font-black text-gray-900">
                  <span>TOTAL HASIL HITUNG</span>
                  <span className="text-base text-rose-600">{formatRupiah(currentTotal)}</span>
                </div>
              </div>

              {/* Action Submit Buttons */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleSaveAsDebt}
                  className="w-full bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-black py-3.5 rounded-2xl shadow-md text-xs tracking-wide uppercase transition-all flex items-center justify-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  <span>SIMPAN LANGSUNG SEBAGAI HUTANG {extractedName.toUpperCase() || 'PELANGGAN'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3 rounded-2xl text-xs flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>SALIN KE KERANJANG KASIR TRANSAKSI</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
