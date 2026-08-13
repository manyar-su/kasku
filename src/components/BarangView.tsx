import React, { useState, useMemo } from 'react';
import { Product, Category } from '../types';
import { formatRupiah } from '../utils/formatters';
import { Search, Plus, Package, AlertTriangle, Edit, Trash2, X, Tag, Sparkles, Camera } from 'lucide-react';
import { ScanStrukModal } from './ScanStrukModal';

interface BarangViewProps {
  products: Product[];
  categories: Category[];
  onAddProduct: (product: Omit<Product, 'id' | 'userId'>) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onAddCategory: (categoryName: string) => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const BarangView: React.FC<BarangViewProps> = ({
  products,
  categories,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAddCategory,
  showToast,
}) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [stock, setStock] = useState('');
  const [minStock, setMinStock] = useState('');

  // Add Category Inline state
  const [isAddCatOpen, setIsAddCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  // Scan Struk Modal State
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [lastReceiptInfo, setLastReceiptInfo] = useState<{ count: number; totalModal: number; time: string } | null>(null);

  // Calculate Total Capital / Biaya Modal across all stock
  const { totalModalStok, totalNilaiJualStok, potensiLabaStok } = useMemo(() => {
    let modal = 0;
    let jual = 0;
    products.forEach((p) => {
      const buy = p.buyPrice || 0;
      const sell = p.sellPrice || 0;
      const st = p.stock || 0;
      modal += buy * st;
      jual += sell * st;
    });
    return {
      totalModalStok: modal,
      totalNilaiJualStok: jual,
      potensiLabaStok: jual - modal,
    };
  }, [products]);

  const handleBatchAddProducts = (newItems: Array<{ name: string; buyPrice: number; sellPrice: number; stock: number; categoryName: string }>) => {
    let batchTotalModal = 0;
    let updatedCount = 0;
    let newCount = 0;

    newItems.forEach((item) => {
      const isRenceng = item.categoryName.toLowerCase().includes('renceng') || item.name.toLowerCase().includes('renceng');
      const itemStock = isRenceng ? (item.stock <= 1 ? 10 : (item.stock < 10 ? item.stock * 10 : item.stock)) : item.stock;
      const itemSellPrice = isRenceng ? 2500 : item.sellPrice;
      const itemBuyPrice = isRenceng && item.buyPrice > 5000 ? Math.round(item.buyPrice / 10) : item.buyPrice;

      batchTotalModal += itemBuyPrice * itemStock;

      // Check if product with matching name exists (case-insensitive)
      const existing = products.find(
        (p) => p.name.trim().toLowerCase() === item.name.trim().toLowerCase()
      );

      if (existing) {
        // Automatic Stock Update for existing product
        onUpdateProduct({
          ...existing,
          stock: existing.stock + itemStock,
          buyPrice: itemBuyPrice > 0 ? itemBuyPrice : existing.buyPrice,
          sellPrice: itemSellPrice > 0 ? itemSellPrice : existing.sellPrice,
        });
        updatedCount++;
      } else {
        // Find matching category ID or fallback to first
        let cat = categories.find((c) => c.name.toLowerCase() === item.categoryName.toLowerCase());
        if (!cat && isRenceng) {
          cat = categories.find((c) => c.name.toLowerCase().includes('renceng'));
        }
        if (!cat && categories.length > 0) {
          cat = categories[0];
        }
        onAddProduct({
          name: item.name,
          categoryId: cat?.id || categories[0]?.id || 'cat_7',
          buyPrice: itemBuyPrice,
          sellPrice: itemSellPrice,
          stock: itemStock,
          minStock: 5,
        });
        newCount++;
      }
    });

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    setLastReceiptInfo({
      count: newItems.length,
      totalModal: batchTotalModal,
      time: nowTime,
    });

    showToast(
      `✓ Struk berhasil diproses! ${updatedCount} stok barang diperbarui, ${newCount} barang baru. Total Modal: ${formatRupiah(batchTotalModal)}`,
      'success'
    );
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCategory = selectedCategory === 'all' || p.categoryId === selectedCategory;
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, search, selectedCategory]);

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setName('');
    setCategoryId(categories[0]?.id || '');
    setBuyPrice('');
    setSellPrice('');
    setStock('');
    setMinStock('5');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setName(product.name);
    setCategoryId(product.categoryId);
    setBuyPrice(product.buyPrice.toString());
    setSellPrice(product.sellPrice.toString());
    setStock(product.stock.toString());
    setMinStock(product.minStock.toString());
    setIsModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Nama barang wajib diisi', 'error');
      return;
    }

    const buy = parseFloat(buyPrice) || 0;
    const sell = parseFloat(sellPrice) || 0;
    const st = parseInt(stock) || 0;
    const minSt = parseInt(minStock) || 0;

    const selectedCat = categories.find((c) => c.id === categoryId);
    const isRencengCategory = selectedCat ? selectedCat.name.toLowerCase().includes('renceng') : false;
    const isRencengName = name.toLowerCase().includes('renceng') || name.toLowerCase().includes('sachet');
    const isRenceng = isRencengCategory || isRencengName;

    let finalStock = st;
    let finalSellPrice = sell;
    let finalBuyPrice = buy;

    if (isRenceng) {
      // Auto-convert renceng to 10 pcs satuan
      if (finalStock <= 1) {
        finalStock = 10;
      } else if (finalStock < 10) {
        finalStock = finalStock * 10;
      }
      // Auto-set sell price to Rp 2.500 per pcs in database
      finalSellPrice = 2500;

      // Calculate buy price per pcs if a full renceng buy price (> 5000) was entered
      if (finalBuyPrice > 5000) {
        finalBuyPrice = Math.round(finalBuyPrice / 10);
      }
    }

    if (editingProduct) {
      onUpdateProduct({
        ...editingProduct,
        name: name.trim(),
        categoryId,
        buyPrice: finalBuyPrice,
        sellPrice: finalSellPrice,
        stock: finalStock,
        minStock: minSt,
      });
      showToast(`✓ Barang ${name} berhasil diperbarui${isRenceng ? ' (Otomatis 10 pcs @ Rp2.500)' : ''}`, 'success');
    } else {
      onAddProduct({
        name: name.trim(),
        categoryId,
        buyPrice: finalBuyPrice,
        sellPrice: finalSellPrice,
        stock: finalStock,
        minStock: minSt,
      });
      showToast(`✓ Barang ${name} berhasil ditambahkan${isRenceng ? ' (Otomatis 10 pcs @ Rp2.500)' : ''}`, 'success');
    }

    setIsModalOpen(false);
  };

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onAddCategory(newCatName.trim());
    showToast(`✓ Kategori ${newCatName} dibuat`, 'success');
    setNewCatName('');
    setIsAddCatOpen(false);
  };

  return (
    <div className="space-y-4 pb-24 max-w-md mx-auto px-4 pt-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight">Barang Dagangan</h2>
          <p className="text-xs text-gray-500 font-medium">
            Total {products.length} macam stok barang
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setIsScanModalOpen(true)}
            className="bg-amber-400 hover:bg-amber-500 text-emerald-950 font-black px-3 py-2 rounded-2xl shadow-sm text-xs flex items-center gap-1 active:scale-95 transition-all border border-amber-300"
            id="btn-scan-struk"
          >
            <Camera className="w-4 h-4 text-emerald-950" />
            <span>Scan Struk</span>
          </button>
          <button
            onClick={handleOpenAddModal}
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold px-3 py-2 rounded-2xl shadow-sm text-xs flex items-center gap-1 active:scale-95 transition-all"
            id="btn-add-product"
          >
            <Plus className="w-4 h-4" />
            <span>+ Barang</span>
          </button>
        </div>
      </div>

      {/* Total Capital / Biaya Modal Summary Dashboard Card */}
      <div className="bg-gradient-to-br from-emerald-900 via-emerald-950 to-gray-900 text-white p-4 rounded-3xl border border-emerald-800/80 shadow-md space-y-3">
        <div className="flex items-center justify-between border-b border-emerald-800/80 pb-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-amber-400 text-emerald-950 rounded-xl font-black">
              <Package className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-black text-amber-300 uppercase tracking-wider">
                Total Biaya Modal Stok
              </div>
              <div className="text-[10px] text-emerald-200">
                Aset modal barang yang tersedia di warung
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-lg font-black text-amber-300">{formatRupiah(totalModalStok)}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-emerald-800/40 p-2.5 rounded-2xl border border-emerald-700/40">
            <div className="text-[10px] text-emerald-200 font-bold">ESTIMASI NILAI JUAL</div>
            <div className="text-xs font-black text-white mt-0.5">{formatRupiah(totalNilaiJualStok)}</div>
          </div>
          <div className="bg-emerald-800/40 p-2.5 rounded-2xl border border-emerald-700/40">
            <div className="text-[10px] text-emerald-200 font-bold">POTENSI MARGIN LABA</div>
            <div className="text-xs font-black text-emerald-300 mt-0.5">{formatRupiah(potensiLabaStok)}</div>
          </div>
        </div>

        {/* Last Receipt Import Notification Banner */}
        {lastReceiptInfo && (
          <div className="bg-amber-400/20 border border-amber-300/40 p-2.5 rounded-2xl flex items-center justify-between text-[11px] text-amber-200">
            <div className="flex items-center gap-1.5 font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>
                Tambah dari Struk ({lastReceiptInfo.time}): <strong>+{lastReceiptInfo.count} Item</strong>
              </span>
            </div>
            <span className="font-black text-amber-300">
              +{formatRupiah(lastReceiptInfo.totalModal)}
            </span>
          </div>
        )}
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari barang (Rokok, Kopi, Indomie)..."
          className="w-full bg-white text-gray-900 placeholder-gray-400 text-sm pl-10 pr-4 py-2.5 rounded-2xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-600 shadow-sm"
          id="search-product-input"
        />
      </div>

      {/* Category Pills & Manage Categories Button */}
      <div className="space-y-2">
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
              selectedCategory === 'all'
                ? 'bg-emerald-800 text-white shadow'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            Semua
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                selectedCategory === cat.id
                  ? 'bg-emerald-800 text-white shadow'
                  : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
          <button
            onClick={() => setIsAddCatOpen(true)}
            className="px-2.5 py-1.5 rounded-xl text-xs font-bold shrink-0 bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-300 flex items-center gap-1"
          >
            <Tag className="w-3 h-3" /> + Kategori
          </button>
        </div>

        {/* Add Category Form Modal Inline */}
        {isAddCatOpen && (
          <div className="bg-amber-50 p-3.5 rounded-2xl border border-amber-200 space-y-3 shadow-sm">
            <div className="flex justify-between items-center text-xs font-bold text-amber-900">
              <span>Pilih atau Buat Kategori Baru</span>
              <button onClick={() => setIsAddCatOpen(false)}>
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>

            {/* Recommendation Chips */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-amber-800 uppercase">Rekomendasi Kategori Warung:</span>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {[
                  'Dana Talangan (Bunga 10%/Minggu)',
                  'Langganan Wi-Fi',
                  'Rokok',
                  'Minuman',
                  'Kopi',
                  'Makanan & Mie',
                  'Snack & Biskuit',
                  'Sembako & Beras',
                  'Bumbu & Minyak',
                  'Sabun & Mandi',
                  'Obat & P3K',
                  'Pulsa & Token',
                  'Mainan',
                  'Es Krim',
                ].map((suggested) => (
                  <button
                    key={suggested}
                    type="button"
                    onClick={() => {
                      onAddCategory(suggested);
                      showToast(`✓ Kategori ${suggested} dibuat`, 'success');
                    }}
                    className="bg-white hover:bg-amber-100 text-amber-900 text-[11px] font-bold px-2.5 py-1 rounded-xl border border-amber-200 transition-colors shadow-2xs"
                  >
                    + {suggested}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleCreateCategory} className="flex gap-2 pt-1">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Atau ketik nama kategori kustom..."
                className="bg-white text-xs p-2.5 rounded-xl border border-amber-300 flex-1 focus:outline-none focus:ring-2 focus:ring-amber-500"
                required
              />
              <button
                type="submit"
                className="bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-2xs"
              >
                Simpan
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Product List */}
      <div className="space-y-2.5">
        {filteredProducts.length === 0 ? (
          <div className="bg-white p-8 rounded-3xl border border-gray-200 text-center space-y-3">
            <Package className="w-12 h-12 text-emerald-200 mx-auto" />
            <div className="text-gray-800 font-bold text-sm">Belum ada barang</div>
            <p className="text-xs text-gray-500 max-w-xs mx-auto">
              Tambahkan barang dagangan warung untuk mempercepat proses pencatatan kas.
            </p>
            <button
              onClick={handleOpenAddModal}
              className="bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow"
            >
              + Tambah Barang
            </button>
          </div>
        ) : (
          filteredProducts.map((product) => {
            const isLowStock = product.stock <= product.minStock;
            const isTalangan = product.name.toLowerCase().includes('talangan') || product.name.toLowerCase().includes('pinjam');

            return (
              <div
                key={product.id}
                className="glass-card p-3.5 rounded-2xl hover:border-emerald-500 flex items-center justify-between transition-all"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-extrabold text-gray-900 text-sm">{product.name}</span>
                    {isTalangan && (
                      <span className="bg-purple-100 text-purple-900 text-[10px] font-black px-2 py-0.5 rounded-full border border-purple-300 flex items-center gap-1">
                        <Sparkles className="w-2.5 h-2.5 text-purple-700" />
                        Bunga 10%/Minggu
                      </span>
                    )}
                    {isLowStock && (
                      <span className="bg-amber-100/80 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full flex items-center gap-0.5 border border-amber-300">
                        <AlertTriangle className="w-2.5 h-2.5 text-amber-600" />
                        Stok Menipis
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 flex items-center gap-3 font-medium">
                    <span>
                      Beli: <span className="font-semibold text-gray-700">{formatRupiah(product.buyPrice)}</span>
                    </span>
                    <span>
                      Stok: <span className={`font-bold ${isLowStock ? 'text-amber-600' : 'text-emerald-700'}`}>{product.stock} pcs</span>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="font-black text-emerald-800 text-sm">
                      {formatRupiah(product.sellPrice)}
                    </div>
                    <div className="text-[10px] font-semibold text-emerald-600">
                      Untung: {formatRupiah(product.sellPrice - product.buyPrice)}
                    </div>
                  </div>

                  <div className="flex flex-col gap-1">
                    <button
                      onClick={() => handleOpenEditModal(product)}
                      className="p-1.5 text-gray-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg"
                      title="Edit Barang"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="glass-modal rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 space-y-4 border border-white/60 shadow-2xl animate-in slide-in-from-bottom duration-200 max-h-[90vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-black text-gray-900 text-lg">
                {editingProduct ? 'Edit Barang' : 'Tambah Barang Baru'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Nama Barang <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    const val = e.target.value;
                    setName(val);
                    if (!editingProduct && val.trim().length >= 3) {
                      const lower = val.toLowerCase();
                      const matched = categories.find((c) => {
                        const catLower = c.name.toLowerCase();
                        if (lower.includes('rokok') || lower.includes('sampoerna') || lower.includes('surya') || lower.includes('djarum')) return catLower.includes('rokok');
                        if (lower.includes('kopi') || lower.includes('kapal api') || lower.includes('good day')) return catLower.includes('kopi');
                        if (lower.includes('mie') || lower.includes('indomie') || lower.includes('sedaap')) return catLower.includes('makanan') || catLower.includes('mie');
                        if (lower.includes('teh') || lower.includes('minuman') || lower.includes('aqua') || lower.includes('susu')) return catLower.includes('minuman');
                        if (lower.includes('beras') || lower.includes('gula') || lower.includes('sembako')) return catLower.includes('sembako');
                        if (lower.includes('minyak') || lower.includes('bimoli') || lower.includes('bumbu')) return catLower.includes('bumbu') || catLower.includes('minyak');
                        if (lower.includes('sabun') || lower.includes('sampo') || lower.includes('rinso')) return catLower.includes('sabun');
                        if (lower.includes('obat') || lower.includes('bodrex')) return catLower.includes('obat');
                        if (lower.includes('wifi')) return catLower.includes('wifi');
                        if (lower.includes('talangan') || lower.includes('pinjam')) return catLower.includes('talangan') || catLower.includes('pinjam');
                        return lower.includes(catLower);
                      });
                      if (matched) setCategoryId(matched.id);

                      // Custom Auto-Rule: Barang Kategori Renceng -> Stok 10 pcs, Harga Jual Rp 2.500
                      if (lower.includes('renceng') || lower.includes('sachet')) {
                        const rencengCat = categories.find((c) => c.name.toLowerCase().includes('renceng'));
                        if (rencengCat) setCategoryId(rencengCat.id);
                        if (!stock || stock === '0' || stock === '1') setStock('10');
                        setSellPrice('2500');
                        if (!buyPrice || buyPrice === '0') setBuyPrice('2000');
                      }

                      // Custom Auto-Rule: Dana Talangan / Pinjaman -> Auto 10% Interest
                      if (lower.includes('talangan') || lower.includes('pinjam')) {
                        if (!stock || stock === '0') setStock('99');
                      }
                    }
                  }}
                  placeholder="Contoh: Rokok Gudang Garam, Kopi Kapal Api Renceng"
                  className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                  required
                />
                {(name.toLowerCase().includes('talangan') || name.toLowerCase().includes('pinjam')) && (
                  <div className="mt-1.5 p-2 bg-purple-50 border border-purple-200 rounded-xl text-[11px] font-bold text-purple-900 flex items-center justify-between gap-1.5 animate-in fade-in duration-150">
                    <div className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                      <span>Kategori <strong>Dana Talangan (Bunga 10%/Minggu)</strong></span>
                    </div>
                    {buyPrice && Number(buyPrice) > 0 && (
                      <button
                        type="button"
                        onClick={() => setSellPrice(Math.round(Number(buyPrice) * 1.1).toString())}
                        className="bg-purple-700 hover:bg-purple-800 text-white font-black px-2 py-1 rounded-lg text-[10px]"
                      >
                        Set Jual +10% ({formatRupiah(Math.round(Number(buyPrice) * 1.1))})
                      </button>
                    )}
                  </div>
                )}
                {(categories.find((c) => c.id === categoryId)?.name.toLowerCase().includes('renceng') || name.toLowerCase().includes('renceng') || name.toLowerCase().includes('sachet')) && (
                  <div className="mt-1.5 p-2.5 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] font-bold text-amber-900 flex items-center gap-2 animate-in fade-in duration-150">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                    <div>
                      <span>Konversi Renceng Otomatis:</span>{' '}
                      <span className="font-normal text-amber-800">
                        Otomatis konversi menjadi <strong>10 pcs</strong> satuan & harga jual disesuaikan <strong>Rp2.500/pcs</strong> di database.
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Kategori</label>
                <select
                  value={categoryId}
                  onChange={(e) => {
                    const newCatId = e.target.value;
                    setCategoryId(newCatId);
                    const selectedCat = categories.find((c) => c.id === newCatId);
                    if (selectedCat && selectedCat.name.toLowerCase().includes('renceng')) {
                      if (!stock || stock === '0' || stock === '1') setStock('10');
                      setSellPrice('2500');
                      if (!buyPrice || buyPrice === '0') setBuyPrice('2000');
                    }
                  }}
                  className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Harga Beli (Modal)
                  </label>
                  <input
                    type="number"
                    value={buyPrice}
                    onChange={(e) => setBuyPrice(e.target.value)}
                    placeholder="20000"
                    className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Harga Jual <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    placeholder="25000"
                    className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium font-bold text-emerald-800"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Jumlah Stok Sekarang
                  </label>
                  <input
                    type="number"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    placeholder="12"
                    className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Minimum Stok (Peringatan)
                  </label>
                  <input
                    type="number"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    placeholder="5"
                    className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                  />
                </div>
              </div>

              <div className="pt-3 flex gap-2">
                {editingProduct && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteProduct(editingProduct.id);
                      setIsModalOpen(false);
                      showToast(`Barang ${editingProduct.name} dihapus`, 'info');
                    }}
                    className="px-4 py-3 bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold rounded-2xl text-xs"
                  >
                    Hapus
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3.5 rounded-2xl shadow text-sm tracking-wide uppercase transition-all"
                >
                  SIMPAN BARANG
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Scan Struk Modal */}
      <ScanStrukModal
        categories={categories}
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
        onAddProducts={handleBatchAddProducts}
        showToast={showToast}
      />
    </div>
  );
};
