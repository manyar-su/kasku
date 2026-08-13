import React, { useState, useRef } from 'react';
import { Category } from '../types';
import { Camera, Upload, Sparkles, Loader2, Check, X, Trash2, Plus, FileText, CheckCircle2 } from 'lucide-react';
import { formatRupiah } from '../utils/formatters';

interface ScannedItem {
  name: string;
  qty: number;
  buyPrice: number;
  sellPrice: number;
  category: string;
  selected: boolean;
}

interface ScanStrukModalProps {
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
  onAddProducts: (products: Array<{ name: string; buyPrice: number; sellPrice: number; stock: number; categoryName: string }>) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const ScanStrukModal: React.FC<ScanStrukModalProps> = ({
  categories,
  isOpen,
  onClose,
  onAddProducts,
  showToast,
}) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedItems, setScannedItems] = useState<ScannedItem[]>([]);
  const [step, setStep] = useState<'upload' | 'review'>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Harap pilih file gambar (JPG/PNG)', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setImagePreview(base64);
      processReceiptOCR(base64);
    };
    reader.readAsDataURL(file);
  };

  const processReceiptOCR = async (base64Image: string) => {
    setIsScanning(true);
    try {
      const response = await fetch('/api/scan-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Image }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Gagal memproses gambar struk');
      }

      const items: ScannedItem[] = (data.items || []).map((it: any) => {
        let name = it.name || 'Barang Struk';
        let qty = Number(it.qty) || 1;
        let buyPrice = Number(it.buyPrice) || 0;
        let sellPrice = Number(it.sellPrice) || Math.round((Number(it.buyPrice) || 0) * 1.15);
        let category = it.category || 'Lainnya';

        const nameLower = name.toLowerCase();
        const catLower = category.toLowerCase();
        const isCoffee =
          nameLower.includes('kopi') ||
          catLower === 'kopi' ||
          nameLower.includes('kapal api') ||
          nameLower.includes('good day') ||
          nameLower.includes('torabika') ||
          nameLower.includes('abc');
        const isRenceng = nameLower.includes('renceng');

        if (isCoffee && isRenceng) {
          qty = 10;
          sellPrice = 2500;
          if (buyPrice > 5000) {
            buyPrice = Math.round(buyPrice / 10);
          } else if (buyPrice === 0) {
            buyPrice = 2000;
          }
          if (!name.toLowerCase().includes('pcs')) {
            name = `${name.replace(/1\s*renceng/gi, '').trim()} (10 Pcs)`;
          }
        }

        return {
          name,
          qty,
          buyPrice,
          sellPrice,
          category,
          selected: true,
        };
      });

      if (items.length === 0) {
        showToast('Teks struk terbaca tetapi tidak ditemukan daftar barang yang jelas. Coba foto lebih dekat.', 'info');
      } else {
        showToast(`✓ Berhasil mendeteksi ${items.length} barang dari struk!`, 'success');
      }

      setScannedItems(items);
      setStep('review');
    } catch (err: any) {
      console.error('Scan OCR error:', err);
      showToast(`Gagal scan OCR: ${err.message}`, 'error');
    } finally {
      setIsScanning(false);
    }
  };

  const handleSaveToStock = () => {
    const selectedItems = scannedItems.filter((i) => i.selected && i.name.trim() !== '');
    if (selectedItems.length === 0) {
      showToast('Pilih minimal 1 barang untuk ditambahkan ke stok', 'info');
      return;
    }

    onAddProducts(
      selectedItems.map((item) => ({
        name: item.name,
        buyPrice: item.buyPrice,
        sellPrice: item.sellPrice,
        stock: item.qty,
        categoryName: item.category,
      }))
    );

    showToast(`✓ ${selectedItems.length} barang berhasil dimasukkan ke daftar stok warung!`, 'success');
    handleReset();
    onClose();
  };

  const handleReset = () => {
    setImagePreview(null);
    setScannedItems([]);
    setStep('upload');
    setIsScanning(false);
  };

  const updateItem = (index: number, field: keyof ScannedItem, value: any) => {
    setScannedItems((prev) => {
      const copy = [...prev];
      let updatedCat = copy[index].category;
      
      if (field === 'name') {
        updatedCat = autoDetectCategory(value, categories);
      }
      
      copy[index] = {
        ...copy[index],
        [field]: value,
        category: field === 'name' ? updatedCat : (field === 'category' ? value : copy[index].category),
      };
      return copy;
    });
  };

  const autoDetectCategory = (productName: string, availableCategories: Category[]): string => {
    const lower = productName.toLowerCase().trim();
    if (!lower) return availableCategories[0]?.name || 'Lainnya';

    if (lower.includes('rokok') || lower.includes('sampoerna') || lower.includes('djarum') || lower.includes('surya') || lower.includes('marlboro') || lower.includes('magnum') || lower.includes('gudang garam') || lower.includes('evolution') || lower.includes('filter')) return 'Rokok';
    if (lower.includes('es ') || lower.includes('kopi') || lower.includes('kapal api') || lower.includes('torabika') || lower.includes('good day') || lower.includes('abc') || lower.includes('luwak') || lower.includes('fresco')) return 'Kopi';
    if (lower.includes('teh') || lower.includes('fanta') || lower.includes('sprite') || lower.includes('coca') || lower.includes('aqua') || lower.includes('le minerale') || lower.includes('cleo') || lower.includes('pucuk') || lower.includes('floridina') || lower.includes('nutrisari') || lower.includes('minuman') || lower.includes('susu') || lower.includes('ultra') || lower.includes('indomilk')) return 'Minuman';
    if (lower.includes('mie') || lower.includes('indomie') || lower.includes('sedap') || lower.includes('sedaap') || lower.includes('sarimi') || lower.includes('pop mie') || lower.includes('bihun') || lower.includes('makanan')) return 'Makanan & Mie';
    if (lower.includes('chitato') || lower.includes('lays') || lower.includes('taro') || lower.includes('wafer') || lower.includes('biskuit') || lower.includes('roma') || lower.includes('snack') || lower.includes('keripik') || lower.includes('permen') || lower.includes('tango')) return 'Snack & Biskuit';
    if (lower.includes('beras') || lower.includes('gula') || lower.includes('garam') || lower.includes('telur') || lower.includes('terigu') || lower.includes('sembako') || lower.includes('ketan')) return 'Sembako & Beras';
    if (lower.includes('minyak') || lower.includes('bimoli') || lower.includes('sunco') || lower.includes('filma') || lower.includes('tropical') || lower.includes('sania') || lower.includes('bumbu') || lower.includes('masako') || lower.includes('royco') || lower.includes('kecap') || lower.includes('saos') || lower.includes('sambal')) return 'Bumbu & Minyak';
    if (lower.includes('sabun') || lower.includes('shampoo') || lower.includes('sampo') || lower.includes('rinso') || lower.includes('soklin') || lower.includes('mama lemon') || lower.includes('sunlight') || lower.includes('pepsodent') || lower.includes('pasta') || lower.includes('mandi') || lower.includes('lifebuoy') || lower.includes('lux')) return 'Sabun & Mandi';
    if (lower.includes('bodrex') || lower.includes('paramex') || lower.includes('tolak angin') || lower.includes('promag') || lower.includes('panadol') || lower.includes('obat') || lower.includes('parasetamol') || lower.includes('hansaplast') || lower.includes('minyak kayu putih')) return 'Obat & P3K';
    if (lower.includes('pulsa') || lower.includes('token') || lower.includes('pln') || lower.includes('kuota')) return 'Pulsa & Token';
    if (lower.includes('wifi') || lower.includes('wi-fi') || lower.includes('internet') || lower.includes('indihome')) return 'Langganan Wi-Fi';

    const match = availableCategories.find((c) => lower.includes(c.name.toLowerCase()));
    if (match) return match.name;

    return availableCategories[0]?.name || 'Lainnya';
  };

  const handleAutoCategorizeAll = () => {
    setScannedItems((prev) =>
      prev.map((item) => ({
        ...item,
        category: autoDetectCategory(item.name, categories),
      }))
    );
    showToast('⚡ Kategori otomatis diperbarui untuk semua barang!', 'success');
  };

  const removeItem = (index: number) => {
    setScannedItems((prev) => prev.filter((_, i) => i !== index));
  };

  const addNewBlankItem = () => {
    setScannedItems((prev) => [
      ...prev,
      {
        name: '',
        qty: 1,
        buyPrice: 0,
        sellPrice: 0,
        category: categories[0]?.name || 'Lainnya',
        selected: true,
      },
    ]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="glass-modal rounded-t-3xl sm:rounded-3xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl border border-white/60 overflow-hidden animate-in slide-in-from-bottom duration-200">
        {/* Header */}
        <div className="bg-emerald-900 text-white p-4 flex items-center justify-between border-b border-emerald-800">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-800/80 rounded-xl">
              <Sparkles className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white">Scan Struk Belanjaan (OCR AI)</h3>
              <p className="text-[11px] text-emerald-200">Deteksi otomatis nama barang & harga dari foto struk</p>
            </div>
          </div>
          <button
            onClick={() => {
              handleReset();
              onClose();
            }}
            className="p-1.5 text-emerald-200 hover:text-white rounded-xl hover:bg-emerald-800/60"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 overflow-y-auto space-y-4 flex-1 no-scrollbar bg-gray-50/50">
          {step === 'upload' && (
            <div className="space-y-4">
              <div className="text-center p-6 border-2 border-dashed border-emerald-300 bg-emerald-50/50 rounded-3xl space-y-3">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl mx-auto flex items-center justify-center shadow-inner">
                  <FileText className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="font-extrabold text-emerald-950 text-sm">Ambil Foto Struk Belanjaan</h4>
                  <p className="text-xs text-emerald-800/80 mt-0.5 max-w-xs mx-auto">
                    Kamera HP akan memindai barang & harga grosir secara otomatis dengan Gemini AI OCR
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  {/* Camera Input */}
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    ref={cameraInputRef}
                    onChange={(e) => e.target.files?.[0] && handleImageFile(e.target.files[0])}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    disabled={isScanning}
                    className="bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3 px-3 rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Ambil Foto Kamera</span>
                  </button>

                  {/* Gallery Input */}
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={(e) => e.target.files?.[0] && handleImageFile(e.target.files[0])}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isScanning}
                    className="bg-amber-500 hover:bg-amber-600 text-emerald-950 font-extrabold py-3 px-3 rounded-2xl text-xs flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Galeri HP</span>
                  </button>
                </div>
              </div>

              {/* Scanning Loader State */}
              {isScanning && (
                <div className="glass-card p-6 rounded-3xl text-center space-y-3 border-emerald-300">
                  <Loader2 className="w-8 h-8 text-emerald-600 animate-spin mx-auto" />
                  <div>
                    <div className="font-black text-emerald-950 text-sm">Membaca Teks Struk dengan AI...</div>
                    <div className="text-xs text-gray-500 mt-0.5">Memakai Gemini 3.6 Flash AI OCR</div>
                  </div>
                  {imagePreview && (
                    <img
                      src={imagePreview}
                      alt="Preview Struk"
                      className="max-h-36 mx-auto rounded-xl object-contain border border-emerald-200"
                    />
                  )}
                </div>
              )}
            </div>
          )}

          {step === 'review' && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between bg-emerald-50 p-3 rounded-2xl border border-emerald-200">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span className="text-xs font-extrabold text-emerald-900">
                    Terdeteksi {scannedItems.length} Barang dari Struk
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleAutoCategorizeAll}
                    type="button"
                    className="text-[11px] font-extrabold text-amber-800 bg-amber-100 hover:bg-amber-200 px-2.5 py-1 rounded-xl border border-amber-300 transition-colors flex items-center gap-1 shadow-2xs"
                  >
                    <Sparkles className="w-3 h-3 text-amber-600" />
                    <span>⚡ Auto Kategori</span>
                  </button>
                  <button
                    onClick={handleReset}
                    className="text-xs font-bold text-amber-700 hover:underline flex items-center gap-1"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Foto Ulang
                  </button>
                </div>
              </div>

              {/* Total Biaya Modal Struk Summary Box */}
              {(() => {
                const selected = scannedItems.filter((i) => i.selected);
                const totalModal = selected.reduce((sum, i) => sum + (i.buyPrice * i.qty), 0);
                const totalNilaiJual = selected.reduce((sum, i) => sum + (i.sellPrice * i.qty), 0);
                const potensiLaba = totalNilaiJual - totalModal;

                return (
                  <div className="bg-gradient-to-r from-emerald-900 to-emerald-950 text-white p-3.5 rounded-2xl border border-emerald-800 shadow-sm space-y-2">
                    <div className="flex items-center justify-between text-xs border-b border-emerald-800/80 pb-1.5">
                      <span className="text-emerald-200 font-bold uppercase tracking-wider text-[10px]">
                        Ringkasan Belanja Struk
                      </span>
                      <span className="bg-amber-400 text-emerald-950 text-[10px] font-black px-2 py-0.5 rounded-full">
                        {selected.length} Barang Dipilih
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 text-center pt-0.5">
                      <div className="bg-emerald-800/50 p-2 rounded-xl border border-emerald-700/50">
                        <div className="text-[10px] text-emerald-200 font-bold">TOTAL BIAYA MODAL</div>
                        <div className="text-xs font-black text-amber-300 mt-0.5">{formatRupiah(totalModal)}</div>
                      </div>
                      <div className="bg-emerald-800/50 p-2 rounded-xl border border-emerald-700/50">
                        <div className="text-[10px] text-emerald-200 font-bold">ESTIMASI OMZET JUAL</div>
                        <div className="text-xs font-black text-white mt-0.5">{formatRupiah(totalNilaiJual)}</div>
                      </div>
                      <div className="bg-emerald-800/50 p-2 rounded-xl border border-emerald-700/50">
                        <div className="text-[10px] text-emerald-200 font-bold">POTENSI LABA</div>
                        <div className="text-xs font-black text-emerald-300 mt-0.5">{formatRupiah(potensiLaba)}</div>
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="space-y-2 max-h-[50vh] overflow-y-auto no-scrollbar pr-0.5">
                {scannedItems.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-2xl border transition-all ${
                      item.selected ? 'bg-white border-emerald-300 shadow-2xs' : 'bg-gray-100/70 border-gray-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-center gap-2 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={(e) => updateItem(idx, 'selected', e.target.checked)}
                          className="w-4 h-4 accent-emerald-700 rounded"
                        />
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateItem(idx, 'name', e.target.value)}
                          placeholder="Nama barang..."
                          className="font-extrabold text-gray-900 text-xs bg-transparent border-b border-dashed border-gray-300 focus:outline-none focus:border-emerald-600 w-full"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="text-gray-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 mt-2 text-[11px]">
                      <div>
                        <span className="text-[9px] font-bold text-gray-400 uppercase">Stok/Qty</span>
                        <input
                          type="number"
                          value={item.qty}
                          onChange={(e) => updateItem(idx, 'qty', Number(e.target.value))}
                          className="w-full bg-gray-50 border border-gray-200 rounded-lg p-1 text-center font-extrabold text-xs"
                        />
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-gray-400 uppercase">Harga Beli</span>
                        <input
                          type="number"
                          value={item.buyPrice}
                          onChange={(e) => updateItem(idx, 'buyPrice', Number(e.target.value))}
                          className="w-full bg-gray-50 border border-gray-200 rounded-lg p-1 font-bold text-xs"
                        />
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-gray-400 uppercase">Harga Jual</span>
                        <input
                          type="number"
                          value={item.sellPrice}
                          onChange={(e) => updateItem(idx, 'sellPrice', Number(e.target.value))}
                          className="w-full bg-emerald-50 border border-emerald-300 rounded-lg p-1 font-black text-xs text-emerald-800"
                        />
                      </div>
                      <div>
                        <span className="text-[9px] font-bold text-gray-400 uppercase">Kategori</span>
                        <select
                          value={item.category}
                          onChange={(e) => updateItem(idx, 'category', e.target.value)}
                          className="w-full bg-gray-50 border border-gray-200 rounded-lg p-1 text-[10px] font-bold"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addNewBlankItem}
                className="w-full py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl text-xs flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Tambah Baris Baru Manual</span>
              </button>

              <button
                type="button"
                onClick={handleSaveToStock}
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3.5 rounded-2xl shadow-md text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-95 transition-all"
              >
                <Check className="w-4 h-4 text-amber-300" />
                <span>Masukkan {scannedItems.filter((i) => i.selected).length} Barang ke Stok Warung</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
