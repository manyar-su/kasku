/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  ActiveTab,
  SubView,
  Customer,
  Product,
  Category,
  Transaction,
  Debt,
  DebtPayment,
  MessageTemplate,
  User,
  TransactionItem,
} from './types';
import {
  getUser,
  saveUser,
  getCustomers,
  saveCustomers,
  deleteCustomer,
  getProducts,
  saveProducts,
  getCategories,
  saveCategories,
  getTransactions,
  getDebts,
  getDebtPayments,
  getMessageTemplate,
  saveMessageTemplate,
  recordTransaction,
  recordDebtPayment,
  initializeStorage,
  clearAllData,
  triggerAutoBackup,
} from './utils/storage';

import { Header } from './components/Header';
import { Navigation } from './components/Navigation';
import { BerandaView } from './components/BerandaView';
import { PelangganView } from './components/PelangganView';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';
import { DetailPelangganModal } from './components/DetailPelangganModal';
import { TransaksiView } from './components/TransaksiView';
import { BarangView } from './components/BarangView';
import { TagihanSabtuView } from './components/TagihanSabtuView';
import { TemplateWAView } from './components/TemplateWAView';
import { LaporanView } from './components/LaporanView';
import { LainnyaView } from './components/LainnyaView';
import { SpreadsheetView } from './components/SpreadsheetView';
import { KalkulatorBelanjaView } from './components/KalkulatorBelanjaView';
import { PanduanSingkatModal } from './components/PanduanSingkatModal';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { ToastContainer, ToastMessage } from './components/Toast';

export default function App() {
  // App Navigation States
  const [activeTab, setActiveTab] = useState<ActiveTab>('beranda');
  const [subView, setSubView] = useState<SubView>('main');

  // Modals States
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isQuickRecordOpen, setIsQuickRecordOpen] = useState(false);
  const [isPanduanModalOpen, setIsPanduanModalOpen] = useState(() => {
    const hasSeen = localStorage.getItem('kasku_has_seen_guide');
    return !hasSeen;
  });
  const [selectedCustomerForDetail, setSelectedCustomerForDetail] = useState<Customer | null>(null);
  const [preSelectedCustomerForTrx, setPreSelectedCustomerForTrx] = useState<Customer | null>(null);

  // Application Data States
  const [user, setUser] = useState<User>(getUser());
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [payments, setPayments] = useState<DebtPayment[]>([]);
  const [template, setTemplate] = useState<MessageTemplate>(getMessageTemplate());

  // Toast Messages State
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success', title?: string) => {
    const id = 'toast_' + Date.now() + '_' + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev, { id, type, title, message }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync Data From Local Storage
  const refreshData = useCallback(() => {
    setUser(getUser());
    setCustomers(getCustomers());
    setProducts(getProducts());
    setCategories(getCategories());
    setTransactions(getTransactions());
    setDebts(getDebts());
    setPayments(getDebtPayments());
    setTemplate(getMessageTemplate());
    triggerAutoBackup();
  }, []);

  useEffect(() => {
    initializeStorage();
    refreshData();
  }, [refreshData]);

  // Keep detail modal updated when customer data changes
  useEffect(() => {
    if (selectedCustomerForDetail) {
      const updated = customers.find((c) => c.id === selectedCustomerForDetail.id);
      if (updated) setSelectedCustomerForDetail(updated);
    }
  }, [customers, selectedCustomerForDetail]);

  // Handle Save Transaction
  const handleSaveTransaction = (
    customerId: string | undefined,
    customerName: string | undefined,
    items: TransactionItem[],
    total: number,
    paymentType: 'LUNAS' | 'HUTANG'
  ) => {
    recordTransaction(customerId, customerName, items, total, paymentType);
    refreshData();
  };

  // Handle Add Customer
  const handleAddCustomer = (name: string, whatsapp: string) => {
    const newCust: Customer = {
      id: 'cust_' + Date.now(),
      userId: user.id,
      name,
      whatsapp,
      totalDebt: 0,
      createdAt: new Date().toISOString(),
    };
    const current = getCustomers();
    saveCustomers([newCust, ...current]);
    refreshData();
  };

  // Handle Delete Customer
  const handleDeleteCustomer = (customerId: string) => {
    deleteCustomer(customerId);
    if (selectedCustomerForDetail?.id === customerId) {
      setSelectedCustomerForDetail(null);
    }
    refreshData();
  };

  // Handle Quick Customer Creation (from inside checkout)
  const handleAddQuickCustomer = (name: string, whatsapp: string): Customer => {
    const newCust: Customer = {
      id: 'cust_' + Date.now(),
      userId: user.id,
      name,
      whatsapp,
      totalDebt: 0,
      createdAt: new Date().toISOString(),
    };
    const current = getCustomers();
    saveCustomers([newCust, ...current]);
    refreshData();
    return newCust;
  };

  // Handle Record Payment
  const handleRecordPayment = (customerId: string, amount: number, notes?: string) => {
    recordDebtPayment(customerId, amount, notes);
    refreshData();
  };

  // Handle Add Product
  const handleAddProduct = (p: Omit<Product, 'id' | 'userId'>) => {
    const newProd: Product = {
      ...p,
      id: 'prod_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      userId: user.id,
    };
    const current = getProducts();
    saveProducts([newProd, ...current]);
    refreshData();
  };

  // Handle Update Product
  const handleUpdateProduct = (updated: Product) => {
    const current = getProducts();
    const list = current.map((p) => (p.id === updated.id ? updated : p));
    saveProducts(list);
    refreshData();
  };

  // Handle Delete Product
  const handleDeleteProduct = (productId: string) => {
    const current = getProducts();
    const list = current.filter((p) => p.id !== productId);
    saveProducts(list);
    refreshData();
  };

  // Handle Add Category
  const handleAddCategory = (categoryName: string) => {
    const newCat: Category = {
      id: 'cat_' + Date.now(),
      userId: user.id,
      name: categoryName,
    };
    const current = getCategories();
    saveCategories([...current, newCat]);
    refreshData();
  };

  // Handle Save Message Template
  const handleSaveTemplateText = (text: string) => {
    saveMessageTemplate(text);
    refreshData();
  };

  // Handle User Update
  const handleUpdateUser = (updatedUser: User) => {
    saveUser(updatedUser);
    refreshData();
  };

  // Handle Reset Demo Data
  const handleResetDemoData = () => {
    initializeStorage(true);
    refreshData();
  };

  // Handle Clear All Data Completely
  const handleClearAllData = () => {
    clearAllData();
    refreshData();
  };

  // Active Unpaid Debtors Count
  const unpaidCustomerCount = customers.filter((c) => c.totalDebt > 0).length;

  return (
    <div className="min-h-screen bg-gray-100 font-sans text-gray-900 pb-12 antialiased">
      <div className="max-w-md mx-auto min-h-screen bg-gray-50 flex flex-col shadow-2xl relative border-x border-gray-200">
        {/* Header Bar */}
        <Header
          user={user}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenSaturdayReminders={() => {
            setActiveTab('lainnya');
            setSubView('tagihan-sabtu');
          }}
          unpaidCustomerCount={unpaidCustomerCount}
        />

        <div className="px-3.5">
          <PwaInstallPrompt showToast={showToast} />
        </div>

        {/* Dynamic Tab Body */}
        <main className="flex-1">
          {activeTab === 'beranda' && (
            <BerandaView
              customers={customers}
              products={products}
              transactions={transactions}
              debts={debts}
              payments={payments}
              onOpenQuickRecord={() => {
                setPreSelectedCustomerForTrx(null);
                setIsQuickRecordOpen(true);
              }}
              onSelectCustomer={(c) => setSelectedCustomerForDetail(c)}
              onNavigateTab={(tab) => {
                setActiveTab(tab);
                setSubView('main');
              }}
            />
          )}

          {activeTab === 'transaksi' && (
            <div className="p-4 max-w-md mx-auto space-y-4 text-center py-12">
              <div className="bg-white p-6 rounded-3xl border border-gray-200 space-y-3 shadow-sm">
                <div className="font-extrabold text-gray-900 text-lg">Catat Penjualan Warung</div>
                <p className="text-xs text-gray-500">
                  Tekan tombol di bawah untuk mulai mencatat transaksi lunas atau bayar nanti.
                </p>
                <button
                  onClick={() => {
                    setPreSelectedCustomerForTrx(null);
                    setIsQuickRecordOpen(true);
                  }}
                  className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3.5 px-4 rounded-2xl shadow-lg"
                >
                  + CATAT TRANSAKSI BARU
                </button>
              </div>
            </div>
          )}

          {activeTab === 'pelanggan' && (
            <PelangganView
              customers={customers}
              products={products}
              categories={categories}
              onSelectCustomer={(c) => setSelectedCustomerForDetail(c)}
              onAddCustomer={handleAddCustomer}
              onDeleteCustomer={handleDeleteCustomer}
              onSaveTransaction={handleSaveTransaction}
              onAddQuickCustomer={handleAddQuickCustomer}
              showToast={showToast}
            />
          )}

          {activeTab === 'barang' && (
            <BarangView
              products={products}
              categories={categories}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onAddCategory={handleAddCategory}
              showToast={showToast}
            />
          )}

          {activeTab === 'lainnya' && (
            <>
              {subView === 'main' && (
                <LainnyaView
                  user={user}
                  onNavigateSubView={(sv) => setSubView(sv)}
                  onUpdateUser={handleUpdateUser}
                  onResetDemoData={handleResetDemoData}
                  onClearAllData={handleClearAllData}
                  showToast={showToast}
                />
              )}

              {subView === 'tagihan-sabtu' && (
                <TagihanSabtuView
                  customers={customers}
                  debts={debts}
                  template={template}
                  onBack={() => setSubView('main')}
                  showToast={showToast}
                />
              )}

              {subView === 'template-wa' && (
                <TemplateWAView
                  template={template}
                  onSaveTemplate={handleSaveTemplateText}
                  onBack={() => setSubView('main')}
                  showToast={showToast}
                />
              )}

              {subView === 'laporan' && (
                <LaporanView
                  user={user}
                  transactions={transactions}
                  debts={debts}
                  payments={payments}
                  products={products}
                  onBack={() => setSubView('main')}
                />
              )}

              {subView === 'spreadsheet' && (
                <SpreadsheetView
                  user={user}
                  products={products}
                  customers={customers}
                  transactions={transactions}
                  debts={debts}
                  onUpdateUser={handleUpdateUser}
                  onBack={() => setSubView('main')}
                  showToast={showToast}
                  refreshData={refreshData}
                />
              )}

              {subView === 'kalkulator-belanja' && (
                <KalkulatorBelanjaView
                  products={products}
                  categories={categories}
                  onBack={() => setSubView('main')}
                  showToast={showToast}
                />
              )}

              {subView === 'panduan' && (
                <PanduanSingkatModal
                  isOpen={true}
                  isStandalonePage={true}
                  onClose={() => setSubView('main')}
                  onBackToSettings={() => setSubView('main')}
                />
              )}
            </>
          )}
        </main>

        {/* Global Bottom Navigation & FAB */}
        <Navigation
          activeTab={activeTab}
          onTabChange={(tab) => {
            setActiveTab(tab);
            setSubView('main');
          }}
          onOpenQuickRecord={() => {
            setPreSelectedCustomerForTrx(null);
            setIsQuickRecordOpen(true);
          }}
        />

        {/* Modals */}
        {/* Quick Transaction Modal */}
        <TransaksiView
          isOpen={isQuickRecordOpen}
          onClose={() => setIsQuickRecordOpen(false)}
          customers={customers}
          products={products}
          categories={categories}
          preSelectedCustomer={preSelectedCustomerForTrx}
          onSaveTransaction={handleSaveTransaction}
          onAddQuickCustomer={handleAddQuickCustomer}
          showToast={showToast}
        />

        {/* Customer Debt Detail Modal */}
        {selectedCustomerForDetail && (
          <DetailPelangganModal
            customer={selectedCustomerForDetail}
            debts={debts}
            payments={payments}
            template={template}
            products={products}
            onClose={() => setSelectedCustomerForDetail(null)}
            onRecordPayment={handleRecordPayment}
            onOpenQuickRecordForCustomer={(c) => {
              setPreSelectedCustomerForTrx(c);
              setIsQuickRecordOpen(true);
            }}
            onDeleteCustomer={handleDeleteCustomer}
            onRefresh={refreshData}
            showToast={showToast}
          />
        )}

        {/* Global Search Modal */}
        <GlobalSearchModal
          isOpen={isSearchOpen}
          onClose={() => setIsSearchOpen(false)}
          customers={customers}
          products={products}
          debts={debts}
          transactions={transactions}
          onSelectCustomer={(c) => setSelectedCustomerForDetail(c)}
          onSelectProduct={() => {
            setActiveTab('barang');
          }}
        />

        {/* Panduan Singkat Modal (Auto Popup on First Visit) */}
        {subView !== 'panduan' && (
          <PanduanSingkatModal
            isOpen={isPanduanModalOpen}
            onClose={() => setIsPanduanModalOpen(false)}
          />
        )}

        {/* Micro-Interaction Toast Container */}
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </div>
    </div>
  );
}
