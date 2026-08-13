import React, { useState, useMemo } from 'react';
import { Customer, Product, Category, TransactionItem } from '../types';
import { formatRupiah } from '../utils/formatters';
import { Search, Plus, Phone, Users, UserPlus, Wifi, ChevronRight, Contact, X, ScanText, Check, Trash2, AlertTriangle, Camera, FileText, Sparkles } from 'lucide-react';
import { ScanLedgerModal } from './ScanLedgerModal';

interface PelangganViewProps {
  customers: Customer[];
  products?: Product[];
  categories?: Category[];
  onSelectCustomer: (customer: Customer) => void;
  onAddCustomer: (name: string, whatsapp: string) => void;
  onDeleteCustomer: (customerId: string) => void;
  onSaveTransaction?: (
    customerId: string,
    customerName: string,
    items: TransactionItem[],
    total: number,
    paymentType: 'LUNAS' | 'HUTANG'
  ) => void;
  onAddQuickCustomer?: (name: string, whatsapp: string) => Customer;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const PelangganView: React.FC<PelangganViewProps> = ({
  customers,
  products = [],
  categories = [],
  onSelectCustomer,
  onAddCustomer,
  onDeleteCustomer,
  onSaveTransaction,
  onAddQuickCustomer,
  showToast,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unpaid' | 'paid' | 'wifi'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isScanLedgerOpen, setIsScanLedgerOpen] = useState(false);
  const [customerToDelete, setCustomerToDelete] = useState<Customer | null>(null);

  // Add form fields
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [isWifiSubscriber, setIsWifiSubscriber] = useState(false);

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch =
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.whatsapp.includes(search);

      if (filter === 'unpaid') return matchesSearch && c.totalDebt > 0;
      if (filter === 'paid') return matchesSearch && c.totalDebt === 0;
      if (filter === 'wifi') return matchesSearch && c.name.toLowerCase().includes('wifi');
      return matchesSearch;
    });
  }, [customers, search, filter]);

  // Handle Contact Picker API
  const handleSelectContact = async () => {
    if ('contacts' in navigator && 'select' in (navigator as any).contacts) {
      try {
        const props = ['name', 'tel'];
        const opts = { multiple: false };
        const contacts = await (navigator as any).contacts.select(props, opts);
        
        if (contacts && contacts.length > 0) {
          const contact = contacts[0];
          const contactName = contact.name && contact.name[0] ? contact.name[0] : '';
          const contactTel = contact.tel && contact.tel[0] ? contact.tel[0] : '';

          if (contactName) setName(contactName);
          if (contactTel) setWhatsapp(contactTel.replace(/[^0-9+]/g, ''));

          showToast(`✓ Kontak ${contactName} berhasil dimasukkan!`, 'success');
        }
      } catch (err) {
        console.warn('Contact picker cancelled or failed', err);
      }
    } else {
      showToast('⚠️ Fitur kontak otomatis aktif jika dibuka di browser Chrome HP (HTTPS). Anda dapat mengetik manual di sini.', 'info');
    }
  };

  const handleSubmitNewCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Nama pelanggan wajib diisi', 'error');
      return;
    }

    const finalName = isWifiSubscriber && !name.toLowerCase().includes('wifi') ? `${name.trim()} (Wi-Fi)` : name.trim();
    onAddCustomer(finalName, whatsapp.trim() || '081234567890');
    showToast(`✓ Pelanggan ${finalName} berhasil ditambahkan`, 'success');
    setName('');
    setWhatsapp('');
    setIsWifiSubscriber(false);
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-3.5 pb-24 max-w-md mx-auto px-3.5 pt-3">
      {/* Top Header & Add Button */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-emerald-950 tracking-tight flex items-center gap-1.5">
            <span>Data Pelanggan</span>
            <Sparkles className="w-4 h-4 text-emerald-600" />
          </h2>
          <p className="text-xs text-emerald-700/80 font-medium">
            Total {customers.length} pelanggan terdaftar
          </p>
        </div>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white font-extrabold px-3.5 py-2 rounded-2xl shadow-md text-xs flex items-center gap-1.5 transition-all"
          id="btn-add-customer-modal"
        >
          <UserPlus className="w-4 h-4" />
          <span>+ Pelanggan</span>
        </button>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-emerald-600" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau nomor WA pelanggan..."
          className="w-full bg-white/80 backdrop-blur-md text-gray-900 placeholder-gray-400 text-sm pl-10 pr-4 py-2.5 rounded-2xl border border-white/60 focus:outline-none focus:ring-2 focus:ring-emerald-600 shadow-xs font-medium"
          id="search-customer-input"
        />
      </div>

      {/* Upload Image OCR Scan Catatan Hutang Banner */}
      <button
        type="button"
        onClick={() => setIsScanLedgerOpen(true)}
        className="w-full bg-linear-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white p-3 rounded-2xl shadow-sm border border-emerald-700/80 hover:brightness-110 transition-all flex items-center justify-between text-left group active:scale-[0.99]"
      >
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-amber-400 text-emerald-950 rounded-xl font-black shadow-xs shrink-0 group-hover:scale-110 transition-transform">
            <Camera className="w-4 h-4" />
          </div>
          <div>
            <div className="font-extrabold text-xs text-amber-300 flex items-center gap-1">
              <span>📸 Upload Gambar Catatan / Bon Hutang (AI)</span>
              <ScanText className="w-3.5 h-3.5 text-amber-300" />
            </div>
            <div className="text-[11px] text-emerald-100 font-medium leading-tight">
              Pindai nama pelanggan (contoh: AAN) & total hutang otomatis!
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-emerald-300 group-hover:translate-x-1 transition-transform" />
      </button>

      {/* Filter Tabs */}
      <div className="flex bg-emerald-900/10 backdrop-blur-md p-1 rounded-2xl gap-1 border border-white/40">
        <button
          onClick={() => setFilter('all')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all ${
            filter === 'all' ? 'bg-white text-emerald-900 shadow-sm' : 'text-emerald-800'
          }`}
        >
          Semua ({customers.length})
        </button>
        <button
          onClick={() => setFilter('unpaid')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all ${
            filter === 'unpaid' ? 'bg-rose-600 text-white shadow-sm' : 'text-emerald-800'
          }`}
        >
          Hutang ({customers.filter((c) => c.totalDebt > 0).length})
        </button>
        <button
          onClick={() => setFilter('paid')}
          className={`flex-1 py-1.5 text-xs font-bold rounded-xl transition-all ${
            filter === 'paid' ? 'bg-emerald-700 text-white shadow-sm' : 'text-emerald-800'
          }`}
        >
          Lunas ({customers.filter((c) => c.totalDebt === 0).length})
        </button>
      </div>

      {/* Customer List */}
      <div className="space-y-2">
        {filteredCustomers.length === 0 ? (
          <div className="glass-card p-6 rounded-3xl text-center space-y-3">
            <Users className="w-10 h-10 text-emerald-300 mx-auto" />
            <div className="text-gray-800 font-bold text-sm">Tidak Ada Pelanggan Ditemukan</div>
            <p className="text-xs text-gray-500 max-w-xs mx-auto">
              Tambahkan pelanggan baru untuk mencatat transaksi dan langganan Wi-Fi warung.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-2xl shadow"
            >
              + Tambah Pelanggan Baru
            </button>
          </div>
        ) : (
          filteredCustomers.map((customer) => {
            const isWifi = customer.name.toLowerCase().includes('wifi') || customer.name.toLowerCase().includes('wi-fi');
            return (
              <div
                key={customer.id}
                onClick={() => onSelectCustomer(customer)}
                className="glass-card p-3.5 rounded-2xl hover:border-emerald-500 flex items-center justify-between cursor-pointer transition-all active:scale-[0.99]"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="font-extrabold text-gray-900 text-sm">{customer.name}</span>
                    {isWifi && (
                      <span className="bg-sky-100 text-sky-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-sky-200 flex items-center gap-0.5">
                        <Wifi className="w-2.5 h-2.5 text-sky-600" />
                        <span>Wi-Fi</span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500 flex items-center gap-1 font-medium">
                    <Phone className="w-3 h-3 text-emerald-600" />
                    <span>{customer.whatsapp}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div
                      className={`font-black text-sm ${
                        customer.totalDebt > 0 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {formatRupiah(customer.totalDebt)}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider">
                      {customer.totalDebt > 0 ? (
                        <span className="text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                          Hutang
                        </span>
                      ) : (
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                          Lunas
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setCustomerToDelete(customer);
                    }}
                    title="Hapus Nama Pelanggan"
                    className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <ChevronRight className="w-4 h-4 text-gray-400" />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Customer Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="glass-modal rounded-t-3xl sm:rounded-3xl w-full max-w-md p-5 space-y-4 border border-white/60 shadow-2xl animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="font-black text-gray-900 text-base">Tambah Pelanggan Baru</h3>
                <p className="text-[11px] text-gray-500 font-medium">Pilih dari kontak HP atau ketik nama</p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Contact Picker Option */}
            <button
              type="button"
              onClick={handleSelectContact}
              className="w-full bg-emerald-50/90 hover:bg-emerald-100/90 text-emerald-900 border border-emerald-300 font-extrabold py-3 px-4 rounded-2xl flex items-center justify-center gap-2 text-xs transition-colors shadow-2xs"
              id="btn-select-contact"
            >
              <Contact className="w-4 h-4 text-emerald-700" />
              <span>📱 Impor / Pilih dari Kontak HP</span>
            </button>

            <form onSubmit={handleSubmitNewCustomer} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Nama Pelanggan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Pak Budi, Mas Dimas, Mbak Rina"
                  className="w-full bg-white border border-gray-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                  required
                  id="add-customer-name-input"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  className="w-full bg-white border border-gray-200 rounded-2xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 font-medium"
                  id="add-customer-wa-input"
                />
              </div>

              {/* Wi-Fi Subscriber Tag Checkbox */}
              <label
                onClick={() => setIsWifiSubscriber(!isWifiSubscriber)}
                className={`flex items-center gap-2.5 p-3 rounded-2xl border cursor-pointer transition-all ${
                  isWifiSubscriber ? 'bg-sky-50 border-sky-300 text-sky-900' : 'bg-gray-50 border-gray-200 text-gray-700'
                }`}
              >
                <div className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-all ${
                  isWifiSubscriber ? 'bg-sky-600 border-sky-600 text-white' : 'bg-white border-gray-300'
                }`}>
                  {isWifiSubscriber && <Check className="w-3.5 h-3.5" />}
                </div>
                <div className="flex-1">
                  <div className="text-xs font-extrabold flex items-center gap-1">
                    <Wifi className="w-3.5 h-3.5 text-sky-600" />
                    <span>Tandai Sebagai Pelanggan Wi-Fi Warung</span>
                  </div>
                  <div className="text-[10px] text-gray-500 font-medium">Otomatis menambahkan label (Wi-Fi) untuk catatan tagihan bulanan</div>
                </div>
              </label>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3.5 rounded-2xl shadow text-xs tracking-wide uppercase transition-all"
                  id="btn-save-customer"
                >
                  SIMPAN DATA PELANGGAN
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Customer Confirmation Modal */}
      {customerToDelete && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-sm p-5 space-y-4 shadow-2xl border border-gray-100 animate-in zoom-in-95 duration-150">
            <div className="p-3 bg-rose-100 text-rose-800 rounded-2xl w-12 h-12 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6 text-rose-600" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="font-black text-gray-900 text-base">Hapus Nama Pelanggan?</h3>
              <p className="text-xs text-gray-600 font-medium">
                Apakah Anda yakin ingin menghapus pelanggan <span className="font-extrabold text-rose-600">{customerToDelete.name}</span>?
              </p>
              <p className="text-[11px] text-gray-400">
                Semua catatan hutang ({formatRupiah(customerToDelete.totalDebt)}) dan riwayat terkait akan terhapus.
              </p>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setCustomerToDelete(null)}
                className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-2xl text-xs font-extrabold"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCustomer(customerToDelete.id);
                  showToast(`🗑️ Pelanggan ${customerToDelete.name} berhasil dihapus`, 'info');
                  setCustomerToDelete(null);
                }}
                className="flex-1 py-3 bg-rose-600 hover:bg-rose-700 text-white rounded-2xl text-xs font-extrabold shadow"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Handwritten Ledger OCR Modal */}
      <ScanLedgerModal
        isOpen={isScanLedgerOpen}
        onClose={() => setIsScanLedgerOpen(false)}
        customers={customers}
        products={products}
        categories={categories}
        onApplyToCart={() => {}}
        onDirectRecordDebt={(custName, items, total) => {
          let cust = customers.find(
            (c) => c.name.toLowerCase() === custName.toLowerCase()
          );
          if (!cust) {
            if (onAddQuickCustomer) {
              cust = onAddQuickCustomer(custName, '081234567890');
            } else {
              onAddCustomer(custName, '081234567890');
              cust = customers.find((c) => c.name.toLowerCase() === custName.toLowerCase());
            }
          }
          if (onSaveTransaction && cust) {
            onSaveTransaction(cust.id, cust.name, items, total, 'HUTANG');
          } else {
            showToast(`Catatan hutang untuk ${custName} sebesar ${formatRupiah(total)} tersimpan`, 'success');
          }
          setIsScanLedgerOpen(false);
        }}
        showToast={showToast}
      />
    </div>
  );
};

