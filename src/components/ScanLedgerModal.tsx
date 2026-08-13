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
  Package,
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

export interface DetectedCustomerLedger {
  customerName: string;
  items: ExtractedLedgerItem[];
  totalAmount: number;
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
  const [detectedCustomers, setDetectedCustomers] = useState<DetectedCustomerLedger[]>([]);
  const [activeCustomerIndex, setActiveCustomerIndex] = useState<number>(0);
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
        throw new Error('Gagal menghubungi server OCR Sumopod Gemini');
      }

      const resData = await res.json();
      const rawCustomersList = resData.customers || (resData.data ? [resData.data] : []);

      if (resData.success && rawCustomersList.length > 0) {
        const parsedList: DetectedCustomerLedger[] = rawCustomersList.map(
          (cData: any, cIdx: number) => {
            const custName = cData.customerName || `Pelanggan ${cIdx + 1}`;
            const items = (cData.items || []).map((item: any, index: number) => {
              const itemPrice = typeof item.price === 'number' ? item.price : 0;

              const matchedProd = products.find((p) => p.sellPrice === itemPrice);
              let finalName = item.suggestedName || `Barang Rp ${itemPrice.toLocaleString('id-ID')}`;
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
                id: 'item_' + Date.now() + '_' + cIdx + '_' + index,
                price: itemPrice,
                suggestedName: finalName,
                category: item.category || 'Lainnya',
                matchedProductId: matchedProdId,
                qty: 1,
              };
            });

            const sum = items.reduce((acc: number, curr: ExtractedLedgerItem) => acc + curr.price * curr.qty, 0);

            return {
              customerName: custName,
              items,
              totalAmount: sum || cData.totalAmount || 0,
            };
          }
        );

        setDetectedCustomers(parsedList);
        setActiveCustomerIndex(0);
        setStep('review');

        if (parsedList.length > 1) {
          showToast(`⚡ Berhasil membaca ${parsedList.length} pelanggan sekaligus dari catatan!`, 'success');
        } else {
          showToast(`⚡ Berhasil membaca catatan pelanggan: ${parsedList[0]?.customerName}`, 'success');
        }
      } else {
        showToast('Tidak dapat mengenali format catatan, coba foto lebih jelas.', 'error');
      }
    } catch (err: any) {
      console.error('Scan error:', err);
      showToast('Gagal memindai catatan dengan Sumopod Gemini. Periksa koneksi internet.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const activeCustomer = detectedCustomers[activeCustomerIndex];

  const handleUpdateActiveName = (newName: string) => {
    setDetectedCustomers((prev) => {
      const copy = [...prev];
      if (copy[activeCustomerIndex]) {
        copy[activeCustomerIndex].customerName = newName;
      }
      return copy;
    });
  };

  const handleUpdateItemPrice = (index: number, newPrice: number) => {
    setDetectedCustomers((prev) => {
      const copy = [...prev];
      const cust = copy[activeCustomerIndex];
      if (cust && cust.items[index]) {
        cust.items[index].price = newPrice;
        const matched = products.find((p) => p.sellPrice === newPrice);
        if (matched) {
          cust.items[index].suggestedName = matched.name;
          cust.items[index].matchedProductId = matched.id;
        }
        cust.totalAmount = cust.items.reduce((s, it) => s + it.price * it.qty, 0);
      }
      return copy;
    });
  };

  const handleUpdateItemName = (index: number, newName: string) => {
    setDetectedCustomers((prev) => {
      const copy = [...prev];
      const cust = copy[activeCustomerIndex];
      if (cust && cust.items[index]) {
        cust.items[index].suggestedName = newName;
      }
      return copy;
    });
  };

  const handleRemoveItem = (index: number) => {
    setDetectedCustomers((prev) => {
      const copy = [...prev];
      const cust = copy[activeCustomerIndex];
      if (cust) {
        cust.items = cust.items.filter((_, i) => i !== index);
        cust.totalAmount = cust.items.reduce((s, it) => s + it.price * it.qty, 0);
      }
      return copy;
    });
  };

  const handleAddItem = () => {
    setDetectedCustomers((prev) => {
      const copy = [...prev];
      const cust = copy[activeCustomerIndex];
      if (cust) {
        cust.items.push({
          id: 'item_' + Date.now(),
          price: 5000,
          suggestedName: 'Barang Lainnya',
          category: 'Lainnya',
          qty: 1,
        });
        cust.totalAmount = cust.items.reduce((s, it) => s + it.price * it.qty, 0);
      }
      return copy;
    });
  };

  const handleSaveCurrentCustomerAndNext = () => {
    if (!activeCustomer) return;

    if (!activeCustomer.customerName.trim()) {
      showToast('Nama pelanggan wajib diisi', 'error');
      return;
    }

    if (activeCustomer.items.length === 0) {
      showToast('Belum ada barang/nominal dalam rincian', 'error');
      return;
    }

    const currentTotal = activeCustomer.items.reduce((sum, item) => sum + item.price * item.qty, 0);

    const itemsForTrx: TransactionItem[] = activeCustomer.items.map((i, idx) => ({
      productId: i.matchedProductId || `prod_custom_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
      productName: i.suggestedName,
      price: i.price,
      qty: i.qty,
      subtotal: i.price * i.qty,
    }));

    onDirectRecordDebt(activeCustomer.customerName.trim(), itemsForTrx, currentTotal);
    showToast(`✓ Catatan hutang ${activeCustomer.customerName} tersimpan!`, 'success');

    if (activeCustomerIndex < detectedCustomers.length - 1) {
      setActiveCustomerIndex((prev) => prev + 1);
    } else {
      showToast(`✓ Semua ${detectedCustomers.length} pelanggan telah selesai diproses!`, 'success');
      onClose();
    }
  };

  const handleSaveAllCustomersAtOnce = () => {
    if (detectedCustomers.length === 0) return;

    let savedCount = 0;
    for (const cust of detectedCustomers) {
      if (!cust.customerName.trim() || cust.items.length === 0) continue;
      const total = cust.items.reduce((sum, item) => sum + item.price * item.qty, 0);
      const itemsForTrx: TransactionItem[] = cust.items.map((i, idx) => ({
        productId: i.matchedProductId || `prod_custom_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
        productName: i.suggestedName,
        price: i.price,
        qty: i.qty,
        subtotal: i.price * i.qty,
      }));

      onDirectRecordDebt(cust.customerName.trim(), itemsForTrx, total);
      savedCount++;
    }

    showToast(`✓ Berhasil menyimpan hutang ${savedCount} pelanggan sekaligus!`, 'success');
    onClose();
  };

  const handleAddToCart = () => {
    if (!activeCustomer || activeCustomer.items.length === 0) {
      showToast('Belum ada barang dalam rincian', 'error');
      return;
    }

    const itemsForTrx: TransactionItem[] = activeCustomer.items.map((i, idx) => ({
      productId: i.matchedProductId || `prod_custom_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
      productName: i.suggestedName,
      price: i.price,
      qty: i.qty,
      subtotal: i.price * i.qty,
    }));

    onApplyToCart(activeCustomer.customerName.trim(), itemsForTrx);
    showToast(`✓ Disalin ke keranjang kasir untuk ${activeCustomer.customerName}`, 'success');
    onClose();
  };

  const activeCustomerTotal = activeCustomer
    ? activeCustomer.items.reduce((sum, item) => sum + item.price * item.qty, 0)
    : 0;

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
                  SUMOPOD GEMINI 3.1
                </span>
              </h3>
              <p className="text-[11px] text-emerald-200 font-medium">
                Deteksi otomatis nama pelanggan & nominal di bawah nama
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
                    Foto Catatan / Tabel Bon Hutang Warung
                  </h4>
                  <p className="text-xs text-gray-500 max-w-xs mx-auto mt-1">
                    Sumopod Gemini 3.1 Flash Lite akan membaca <span className="font-bold text-emerald-800">Semua Nama Pelanggan</span> &amp; <span className="font-bold text-emerald-800">Nominal di bawah tiap nama</span> secara otomatis.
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
                        <span>Sumopod AI Membaca Tabel Catatan...</span>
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
                  <div className="font-bold">Logika Pembacaan Sumopod Gemini:</div>
                  <ul className="list-disc list-inside space-y-0.5 mt-1 text-[11px] text-amber-800">
                    <li>Membaca seluruh kolom nama pelanggan (Hadi, Cevi, Ferry, AAN, Opik L, DLL)</li>
                    <li>Mengambil setiap nominal angka di bawah nama pelanggan tersebut</li>
                    <li>Coretan angka otomatis diabaikan</li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {step === 'review' && activeCustomer && (
            <div className="space-y-4">
              {/* Multi-Customer Navigation Header */}
              {detectedCustomers.length > 1 && (
                <div className="bg-emerald-900 text-white p-3 rounded-2xl space-y-2 border border-emerald-800 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-amber-300" />
                      Ditemukan {detectedCustomers.length} Pelanggan dari Gambar
                    </span>
                    <span className="text-[10px] font-extrabold bg-emerald-800 text-emerald-100 px-2 py-0.5 rounded-md">
                      Pelanggan {activeCustomerIndex + 1} dari {detectedCustomers.length}
                    </span>
                  </div>

                  {/* Horizontal Scroll Chips for Customer Selection */}
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                    {detectedCustomers.map((cust, idx) => {
                      const totalCust = cust.items.reduce((sum, item) => sum + item.price * item.qty, 0);
                      const isActive = idx === activeCustomerIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActiveCustomerIndex(idx)}
                          className={`text-xs font-black px-3 py-1.5 rounded-xl shrink-0 transition-all flex items-center gap-1 ${
                            isActive
                              ? 'bg-amber-400 text-emerald-950 shadow-md scale-105 ring-2 ring-amber-300'
                              : 'bg-emerald-800/80 text-emerald-200 hover:bg-emerald-800'
                          }`}
                        >
                          <span>{cust.customerName || `Pelanggan ${idx + 1}`}</span>
                          <span className="text-[10px] opacity-80">({formatRupiah(totalCust)})</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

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
                      Nama Pelanggan #{activeCustomerIndex + 1}
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={activeCustomer.customerName}
                        onChange={(e) => handleUpdateActiveName(e.target.value)}
                        placeholder="Ketik Nama Pelanggan"
                        className="w-full bg-gray-50 border border-gray-300 rounded-xl p-2.5 text-sm font-black text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                    </div>
                  </div>
                </div>

                {/* Quick Customer Picker Match */}
                {customers.length > 0 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                    <span className="text-[10px] font-bold text-gray-400 shrink-0">Pilih kontak:</span>
                    {customers.slice(0, 6).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleUpdateActiveName(c.name)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-xl shrink-0 transition-colors ${
                          activeCustomer.customerName.toLowerCase() === c.name.toLowerCase()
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

              {/* Items Table List for Active Customer */}
              <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                  <div className="font-extrabold text-gray-900 text-xs flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Nominal di Bawah Nama {activeCustomer.customerName} ({activeCustomer.items.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-[11px] font-extrabold text-emerald-700 hover:bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-300 flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+ Nominal</span>
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[35vh] overflow-y-auto pr-0.5 no-scrollbar">
                  {activeCustomer.items.map((item, idx) => (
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

                      {/* Row 2: Price Nominal */}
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

                      {/* Stock Item Selector */}
                      {(() => {
                        const samePriceProducts = products.filter(
                          (p) => Math.abs(p.sellPrice - item.price) < 1000 || p.name.toLowerCase().includes(item.suggestedName.toLowerCase())
                        );

                        return (
                          <div className="mt-1 bg-amber-50/90 p-2 rounded-xl border border-amber-200/80 space-y-1">
                            <label className="text-[10px] font-black text-amber-900 flex items-center justify-between">
                              <span className="flex items-center gap-1">
                                <Package className="w-3 h-3 text-amber-700" />
                                Pilih Barang Stok ({samePriceProducts.length} pilihan):
                              </span>
                              {samePriceProducts.length > 1 && (
                                <span className="text-[9px] bg-amber-200/80 text-amber-900 px-1.5 py-0.5 rounded font-black">
                                  Harga Sama ({formatRupiah(item.price)})
                                </span>
                              )}
                            </label>
                            <select
                              value={item.matchedProductId || ''}
                              onChange={(e) => {
                                const prodId = e.target.value;
                                const selectedProd = products.find((p) => p.id === prodId);
                                setDetectedCustomers((prev) => {
                                  const copy = [...prev];
                                  const cust = copy[activeCustomerIndex];
                                  if (cust && cust.items[idx]) {
                                    if (selectedProd) {
                                      cust.items[idx].matchedProductId = selectedProd.id;
                                      cust.items[idx].suggestedName = selectedProd.name;
                                      cust.items[idx].price = selectedProd.sellPrice;
                                    } else {
                                      cust.items[idx].matchedProductId = undefined;
                                    }
                                    cust.totalAmount = cust.items.reduce((s, it) => s + it.price * it.qty, 0);
                                  }
                                  return copy;
                                });
                              }}
                              className="w-full bg-white border border-amber-300 rounded-lg p-1.5 text-xs font-bold text-gray-900 focus:ring-2 focus:ring-amber-500"
                            >
                              <option value="">-- {item.suggestedName || 'Tulis Manual'} --</option>
                              {products.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} (Stok: {p.stock}) — {formatRupiah(p.sellPrice)}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })()}
                    </div>
                  ))}
                </div>

                {/* Total Bar */}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs font-black text-gray-900">
                  <span>TOTAL HUTANG {activeCustomer.customerName.toUpperCase()}</span>
                  <span className="text-base text-rose-600">{formatRupiah(activeCustomerTotal)}</span>
                </div>
              </div>

              {/* Action Submit Buttons */}
              <div className="space-y-2 pt-1">
                {/* Save All At Once Button if Multiple Customers Detected */}
                {detectedCustomers.length > 1 && (
                  <button
                    type="button"
                    onClick={handleSaveAllCustomersAtOnce}
                    className="w-full bg-emerald-800 hover:bg-emerald-900 active:scale-95 text-amber-300 font-black py-3 rounded-2xl shadow-lg text-xs tracking-wide uppercase transition-all flex items-center justify-center gap-2 border border-emerald-700"
                  >
                    <UserCheck className="w-4 h-4 text-amber-300" />
                    <span>⚡ SIMPAN SEMUA HUTANG SEKALIGUS ({detectedCustomers.length} PELANGGAN)</span>
                  </button>
                )}

                {/* Step-by-Step Save Button */}
                <button
                  type="button"
                  onClick={handleSaveCurrentCustomerAndNext}
                  className="w-full bg-rose-600 hover:bg-rose-700 active:scale-95 text-white font-black py-3.5 rounded-2xl shadow-md text-xs tracking-wide uppercase transition-all flex items-center justify-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  <span>
                    {activeCustomerIndex < detectedCustomers.length - 1
                      ? `SIMPAN HUTANG ${activeCustomer.customerName.toUpperCase()} & LANJUT KE PELANGGAN BERIKUTNYA (${activeCustomerIndex + 2}/${detectedCustomers.length}) →`
                      : `SIMPAN HUTANG ${activeCustomer.customerName.toUpperCase()}`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-extrabold py-2.5 rounded-2xl text-xs flex items-center justify-center gap-2"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>SALIN {activeCustomer.customerName} KE KERANJANG KASIR</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

