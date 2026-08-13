import { Customer, Product, Category, Transaction, Debt, DebtPayment, MessageTemplate, User, TransactionItem } from '../types';

const STORAGE_KEYS = {
  USER: 'kasku_user',
  CUSTOMERS: 'kasku_customers',
  CATEGORIES: 'kasku_categories',
  PRODUCTS: 'kasku_products',
  TRANSACTIONS: 'kasku_transactions',
  DEBTS: 'kasku_debts',
  PAYMENTS: 'kasku_debt_payments',
  TEMPLATE: 'kasku_msg_template',
  INITIALIZED: 'kasku_initialized_v2',
};

// Seed User
const defaultUser: User = {
  id: 'usr_demo_1',
  name: 'Maris',
  shopName: 'Warung Maris',
  email: 'maris@warungmaris.id',
  whatsapp: '081298765432',
};

// Seed Categories
const defaultCategories: Category[] = [
  { id: 'cat_talangan', userId: 'usr_demo_1', name: 'Dana Talangan (Bunga 10%/Minggu)' },
  { id: 'cat_wifi', userId: 'usr_demo_1', name: 'Langganan Wi-Fi' },
  { id: 'cat_renceng', userId: 'usr_demo_1', name: 'Renceng / Sachet' },
  { id: 'cat_1', userId: 'usr_demo_1', name: 'Rokok' },
  { id: 'cat_2', userId: 'usr_demo_1', name: 'Minuman' },
  { id: 'cat_3', userId: 'usr_demo_1', name: 'Kopi' },
  { id: 'cat_4', userId: 'usr_demo_1', name: 'Makanan & Mie' },
  { id: 'cat_5', userId: 'usr_demo_1', name: 'Snack & Biskuit' },
  { id: 'cat_6', userId: 'usr_demo_1', name: 'Sembako & Beras' },
  { id: 'cat_7', userId: 'usr_demo_1', name: 'Bumbu & Minyak' },
  { id: 'cat_8', userId: 'usr_demo_1', name: 'Sabun & Mandi' },
  { id: 'cat_9', userId: 'usr_demo_1', name: 'Obat & P3K' },
  { id: 'cat_10', userId: 'usr_demo_1', name: 'Pulsa & Token' },
  { id: 'cat_11', userId: 'usr_demo_1', name: 'Lainnya' },
];

// Seed Products
const defaultProducts: Product[] = [
  {
    id: 'prod_talangan_100',
    userId: 'usr_demo_1',
    categoryId: 'cat_talangan',
    name: 'Dana Talangan Rp 100.000 (Bunga 10%/Minggu)',
    buyPrice: 100000,
    sellPrice: 110000,
    stock: 99,
    minStock: 5,
  },
  {
    id: 'prod_talangan_500',
    userId: 'usr_demo_1',
    categoryId: 'cat_talangan',
    name: 'Dana Talangan Rp 500.000 (Bunga 10%/Minggu)',
    buyPrice: 500000,
    sellPrice: 550000,
    stock: 99,
    minStock: 5,
  },
  {
    id: 'prod_wifi_1',
    userId: 'usr_demo_1',
    categoryId: 'cat_wifi',
    name: 'Paket Wi-Fi Bulanan (Rumah/Pelanggan)',
    buyPrice: 80000,
    sellPrice: 100000,
    stock: 99,
    minStock: 5,
  },
  {
    id: 'prod_wifi_2',
    userId: 'usr_demo_1',
    categoryId: 'cat_wifi',
    name: 'Voucher Wi-Fi 24 Jam',
    buyPrice: 3000,
    sellPrice: 5000,
    stock: 50,
    minStock: 10,
  },
  {
    id: 'prod_1',
    userId: 'usr_demo_1',
    categoryId: 'cat_1',
    name: 'Rokok Gudang Garam',
    buyPrice: 20000,
    sellPrice: 25000,
    stock: 12,
    minStock: 5,
  },
  {
    id: 'prod_2',
    userId: 'usr_demo_1',
    categoryId: 'cat_3',
    name: 'Kopi ABC',
    buyPrice: 4000,
    sellPrice: 5000,
    stock: 25,
    minStock: 10,
  },
  {
    id: 'prod_3',
    userId: 'usr_demo_1',
    categoryId: 'cat_4',
    name: 'Indomie Goreng',
    buyPrice: 2500,
    sellPrice: 3500,
    stock: 40,
    minStock: 15,
  },
  {
    id: 'prod_4',
    userId: 'usr_demo_1',
    categoryId: 'cat_5',
    name: 'Roma Kelapa',
    buyPrice: 6500,
    sellPrice: 8000,
    stock: 4, // low stock warning!
    minStock: 10,
  },
  {
    id: 'prod_5',
    userId: 'usr_demo_1',
    categoryId: 'cat_2',
    name: 'Teh Botol',
    buyPrice: 4000,
    sellPrice: 5000,
    stock: 18,
    minStock: 10,
  },
  {
    id: 'prod_6',
    userId: 'usr_demo_1',
    categoryId: 'cat_1',
    name: 'Sampoerna Mild',
    buyPrice: 26000,
    sellPrice: 30000,
    stock: 3, // low stock
    minStock: 10,
  },
  {
    id: 'prod_7',
    userId: 'usr_demo_1',
    categoryId: 'cat_6',
    name: 'Minyak Goreng 1L',
    buyPrice: 14000,
    sellPrice: 17000,
    stock: 2, // low stock
    minStock: 5,
  },
  {
    id: 'prod_8',
    userId: 'usr_demo_1',
    categoryId: 'cat_6',
    name: 'Beras Super 1kg',
    buyPrice: 13000,
    sellPrice: 15000,
    stock: 15,
    minStock: 10,
  },
  {
    id: 'prod_9',
    userId: 'usr_demo_1',
    categoryId: 'cat_2',
    name: 'Air Mineral Club 600ml',
    buyPrice: 2500,
    sellPrice: 3500,
    stock: 30,
    minStock: 10,
  },
];

// Seed Customers
const defaultCustomers: Customer[] = [
  { id: 'cust_1', userId: 'usr_demo_1', name: 'Budi', whatsapp: '081234567890', totalDebt: 125000, createdAt: '2026-08-01T10:00:00Z' },
  { id: 'cust_2', userId: 'usr_demo_1', name: 'Asep', whatsapp: '082345678901', totalDebt: 250000, createdAt: '2026-08-02T11:00:00Z' },
  { id: 'cust_3', userId: 'usr_demo_1', name: 'Deni', whatsapp: '083456789012', totalDebt: 75000, createdAt: '2026-08-03T12:00:00Z' },
  { id: 'cust_4', userId: 'usr_demo_1', name: 'Ujang', whatsapp: '085678901234', totalDebt: 500000, createdAt: '2026-08-04T09:00:00Z' },
  { id: 'cust_5', userId: 'usr_demo_1', name: 'Rina', whatsapp: '087890123456', totalDebt: 300000, createdAt: '2026-08-05T14:00:00Z' },
];

// Seed Debts for Budi, Asep, Deni, Ujang, Rina
const defaultDebts: Debt[] = [
  // Budi's debts (Total: 125,000)
  {
    id: 'debt_budi_1',
    userId: 'usr_demo_1',
    customerId: 'cust_1',
    customerName: 'Budi',
    transactionId: 'trx_budi_1',
    date: '2026-08-02T14:30:00Z',
    initialAmount: 70000,
    remainingAmount: 70000,
    status: 'BELUM_LUNAS',
    items: [
      { productId: 'prod_1', productName: 'Rokok Gudang Garam', price: 25000, qty: 2, subtotal: 50000 },
      { productId: 'prod_2', productName: 'Kopi ABC', price: 5000, qty: 4, subtotal: 20000 }
    ]
  },
  {
    id: 'debt_budi_2',
    userId: 'usr_demo_1',
    customerId: 'cust_1',
    customerName: 'Budi',
    transactionId: 'trx_budi_2',
    date: '2026-08-04T16:00:00Z',
    initialAmount: 25000,
    remainingAmount: 25000,
    status: 'BELUM_LUNAS',
    items: [
      { productId: 'prod_2', productName: 'Kopi ABC', price: 5000, qty: 2, subtotal: 10000 },
      { productId: 'prod_3', productName: 'Indomie Goreng', price: 3500, qty: 2, subtotal: 7000 },
      { productId: 'prod_5', productName: 'Teh Botol', price: 5000, qty: 1, subtotal: 5000 },
      { productId: 'prod_3', productName: 'Bumbu Tambahan', price: 3000, qty: 1, subtotal: 3000 },
    ]
  },
  {
    id: 'debt_budi_3',
    userId: 'usr_demo_1',
    customerId: 'cust_1',
    customerName: 'Budi',
    transactionId: 'trx_budi_3',
    date: '2026-08-07T18:15:00Z',
    initialAmount: 30000,
    remainingAmount: 30000,
    status: 'BELUM_LUNAS',
    items: [
      { productId: 'prod_4', productName: 'Roma Kelapa', price: 8000, qty: 2, subtotal: 16000 },
      { productId: 'prod_5', productName: 'Teh Botol', price: 5000, qty: 2, subtotal: 10000 },
      { productId: 'prod_2', productName: 'Permen & Snack', price: 4000, qty: 1, subtotal: 4000 },
    ]
  },

  // Asep's debt (Total: 250,000)
  {
    id: 'debt_asep_1',
    userId: 'usr_demo_1',
    customerId: 'cust_2',
    customerName: 'Asep',
    transactionId: 'trx_asep_1',
    date: '2026-08-03T09:20:00Z',
    initialAmount: 250000,
    remainingAmount: 250000,
    status: 'BELUM_LUNAS',
    items: [
      { productId: 'prod_6', productName: 'Sampoerna Mild', price: 30000, qty: 5, subtotal: 150000 },
      { productId: 'prod_7', productName: 'Minyak Goreng 1L', price: 17000, qty: 4, subtotal: 68000 },
      { productId: 'prod_8', productName: 'Beras Super 1kg', price: 15000, qty: 2, subtotal: 30000 },
      { productId: 'prod_3', productName: 'Indomie Goreng', price: 2000, qty: 1, subtotal: 2000 },
    ]
  },

  // Deni's debt (Total: 75,000)
  {
    id: 'debt_deni_1',
    userId: 'usr_demo_1',
    customerId: 'cust_3',
    customerName: 'Deni',
    transactionId: 'trx_deni_1',
    date: '2026-08-05T13:40:00Z',
    initialAmount: 75000,
    remainingAmount: 75000,
    status: 'BELUM_LUNAS',
    items: [
      { productId: 'prod_1', productName: 'Rokok Gudang Garam', price: 25000, qty: 2, subtotal: 50000 },
      { productId: 'prod_2', productName: 'Kopi ABC', price: 5000, qty: 5, subtotal: 25000 }
    ]
  },

  // Ujang's debt (Total: 500,000)
  {
    id: 'debt_ujang_1',
    userId: 'usr_demo_1',
    customerId: 'cust_4',
    customerName: 'Ujang',
    transactionId: 'trx_ujang_1',
    date: '2026-08-06T15:10:00Z',
    initialAmount: 500000,
    remainingAmount: 500000,
    status: 'BELUM_LUNAS',
    items: [
      { productId: 'prod_8', productName: 'Beras Super 1kg', price: 15000, qty: 20, subtotal: 300000 },
      { productId: 'prod_7', productName: 'Minyak Goreng 1L', price: 17000, qty: 10, subtotal: 170000 },
      { productId: 'prod_1', productName: 'Rokok Gudang Garam', price: 30000, qty: 1, subtotal: 30000 },
    ]
  },

  // Rina's debt (Total: 300,000)
  {
    id: 'debt_rina_1',
    userId: 'usr_demo_1',
    customerId: 'cust_5',
    customerName: 'Rina',
    transactionId: 'trx_rina_1',
    date: '2026-08-07T11:00:00Z',
    initialAmount: 300000,
    remainingAmount: 300000,
    status: 'BELUM_LUNAS',
    items: [
      { productId: 'prod_8', productName: 'Beras Super 1kg', price: 15000, qty: 10, subtotal: 150000 },
      { productId: 'prod_4', productName: 'Roma Kelapa', price: 8000, qty: 10, subtotal: 80000 },
      { productId: 'prod_7', productName: 'Minyak Goreng 1L', price: 17000, qty: 4, subtotal: 68000 },
      { productId: 'prod_2', productName: 'Kopi ABC', price: 2000, qty: 1, subtotal: 2000 },
    ]
  }
];

// Seed Today's Transactions (8 August 2026)
const defaultTransactions: Transaction[] = [
  // Today's paid sale
  {
    id: 'trx_today_cash_1',
    userId: 'usr_demo_1',
    date: new Date().toISOString(),
    total: 850000,
    paymentType: 'LUNAS',
    items: [
      { productId: 'prod_1', productName: 'Rokok Gudang Garam', price: 25000, qty: 10, subtotal: 250000 },
      { productId: 'prod_6', productName: 'Sampoerna Mild', price: 30000, qty: 10, subtotal: 300000 },
      { productId: 'prod_8', productName: 'Beras Super 1kg', price: 15000, qty: 20, subtotal: 300000 },
    ]
  },
  // Today's new debt
  {
    id: 'trx_today_debt_1',
    userId: 'usr_demo_1',
    customerId: 'cust_1',
    customerName: 'Budi',
    date: new Date().toISOString(),
    total: 175000,
    paymentType: 'HUTANG',
    items: [
      { productId: 'prod_1', productName: 'Rokok Gudang Garam', price: 25000, qty: 5, subtotal: 125000 },
      { productId: 'prod_2', productName: 'Kopi ABC', price: 5000, qty: 10, subtotal: 50000 },
    ]
  }
];

// Seed Today's Debt Payments (Rp100.000 incoming debt payment)
const defaultPayments: DebtPayment[] = [
  {
    id: 'pay_today_1',
    userId: 'usr_demo_1',
    debtId: 'debt_budi_1',
    customerId: 'cust_1',
    date: new Date().toISOString(),
    amountPaid: 100000,
    remainingAfter: 125000,
    notes: 'Pembayaran tunai di warung'
  }
];

// Default Message Template
const defaultMessageTemplate: MessageTemplate = {
  id: 'tpl_1',
  userId: 'usr_demo_1',
  text: `Halo {nama} 👋

Ini rincian catatan hutang Anda di Kasku:

{rincian_barang}

Total hutang:
{total_hutang}

Mohon dapat dibayarkan ketika sudah memungkinkan.

Terima kasih 🙏

KASKU
Catat Sekarang, Bayar Nanti.`
};

export function initializeStorage(forceReset = false) {
  if (forceReset || !localStorage.getItem(STORAGE_KEYS.INITIALIZED)) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(defaultUser));
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(defaultCategories));
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(defaultProducts));
    localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(defaultCustomers));
    localStorage.setItem(STORAGE_KEYS.DEBTS, JSON.stringify(defaultDebts));
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(defaultTransactions));
    localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(defaultPayments));
    localStorage.setItem(STORAGE_KEYS.TEMPLATE, JSON.stringify(defaultMessageTemplate));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
  }
}

export function clearAllData() {
  localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.DEBTS, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
}

// Getters
export function getUser(): User {
  initializeStorage();
  const raw = localStorage.getItem(STORAGE_KEYS.USER);
  return raw ? JSON.parse(raw) : defaultUser;
}

export function saveUser(user: User): void {
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
}

export function getCategories(): Category[] {
  initializeStorage();
  const raw = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
  const categories: Category[] = raw ? JSON.parse(raw) : defaultCategories;
  let changed = false;
  if (!categories.some((c) => c.name.toLowerCase().includes('wifi') || c.name.toLowerCase().includes('wi-fi'))) {
    categories.unshift({ id: 'cat_wifi', userId: 'usr_demo_1', name: 'Langganan Wi-Fi' });
    changed = true;
  }
  if (!categories.some((c) => c.name.toLowerCase().includes('talangan') || c.name.toLowerCase().includes('pinjaman'))) {
    categories.unshift({ id: 'cat_talangan', userId: 'usr_demo_1', name: 'Dana Talangan (Bunga 10%/Minggu)' });
    changed = true;
  }
  if (changed) {
    saveCategories(categories);
  }
  return categories;
}

export function saveCategories(categories: Category[]): void {
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
}

export function getProducts(): Product[] {
  initializeStorage();
  const raw = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
  const products: Product[] = raw ? JSON.parse(raw) : defaultProducts;

  let changed = false;
  if (!products.some((p) => p.name.toLowerCase().includes('talangan') || p.name.toLowerCase().includes('pinjaman'))) {
    products.unshift(
      {
        id: 'prod_talangan_100',
        userId: 'usr_demo_1',
        categoryId: 'cat_talangan',
        name: 'Dana Talangan Rp 100.000 (Bunga 10%/Minggu)',
        buyPrice: 100000,
        sellPrice: 110000,
        stock: 99,
        minStock: 5,
      },
      {
        id: 'prod_talangan_500',
        userId: 'usr_demo_1',
        categoryId: 'cat_talangan',
        name: 'Dana Talangan Rp 500.000 (Bunga 10%/Minggu)',
        buyPrice: 500000,
        sellPrice: 550000,
        stock: 99,
        minStock: 5,
      }
    );
    changed = true;
  }
  
  const seen = new Set<string>();
  let hasDuplicates = false;
  const sanitized = products.map((p, idx) => {
    if (seen.has(p.id)) {
      hasDuplicates = true;
      return { ...p, id: `${p.id}_unique_${idx}_${Math.random().toString(36).substring(2, 6)}` };
    }
    seen.add(p.id);
    return p;
  });

  if (hasDuplicates || changed) {
    saveProducts(sanitized);
  }

  return sanitized;
}

export function saveProducts(products: Product[]): void {
  localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
}

export function getCustomers(): Customer[] {
  initializeStorage();
  const raw = localStorage.getItem(STORAGE_KEYS.CUSTOMERS);
  const customers: Customer[] = raw ? JSON.parse(raw) : defaultCustomers;

  const seen = new Set<string>();
  let hasDuplicates = false;
  const sanitized = customers.map((c, idx) => {
    if (seen.has(c.id)) {
      hasDuplicates = true;
      return { ...c, id: `${c.id}_unique_${idx}_${Math.random().toString(36).substring(2, 6)}` };
    }
    seen.add(c.id);
    return c;
  });

  if (hasDuplicates) {
    saveCustomers(sanitized);
  }

  return sanitized;
}

export function saveCustomers(customers: Customer[]): void {
  localStorage.setItem(STORAGE_KEYS.CUSTOMERS, JSON.stringify(customers));
}

export function deleteCustomer(customerId: string): void {
  const customers = getCustomers().filter((c) => c.id !== customerId);
  saveCustomers(customers);

  const debts = getDebts().filter((d) => d.customerId !== customerId);
  saveDebts(debts);

  const payments = getDebtPayments().filter((p) => p.customerId !== customerId);
  saveDebtPayments(payments);

  triggerAutoBackup();
}

export function getDebts(): Debt[] {
  initializeStorage();
  const raw = localStorage.getItem(STORAGE_KEYS.DEBTS);
  return raw ? JSON.parse(raw) : defaultDebts;
}

export function saveDebts(debts: Debt[]): void {
  localStorage.setItem(STORAGE_KEYS.DEBTS, JSON.stringify(debts));
}

export function getTransactions(): Transaction[] {
  initializeStorage();
  const raw = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
  return raw ? JSON.parse(raw) : defaultTransactions;
}

export function saveTransactions(transactions: Transaction[]): void {
  localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
}

export function getDebtPayments(): DebtPayment[] {
  initializeStorage();
  const raw = localStorage.getItem(STORAGE_KEYS.PAYMENTS);
  return raw ? JSON.parse(raw) : defaultPayments;
}

export function saveDebtPayments(payments: DebtPayment[]): void {
  localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(payments));
}

export function getMessageTemplate(): MessageTemplate {
  initializeStorage();
  const raw = localStorage.getItem(STORAGE_KEYS.TEMPLATE);
  return raw ? JSON.parse(raw) : defaultMessageTemplate;
}

export function saveMessageTemplate(templateOrText: string | MessageTemplate): void {
  const text = typeof templateOrText === 'string' ? templateOrText : templateOrText.text;
  const tpl: MessageTemplate = { id: 'tpl_1', userId: 'usr_demo_1', text };
  localStorage.setItem(STORAGE_KEYS.TEMPLATE, JSON.stringify(tpl));
}

// Complex Actions
export function recalculateCustomerDebt(customerId: string): number {
  const debts = getDebts().filter(d => d.customerId === customerId && d.status !== 'LUNAS');
  const total = debts.reduce((sum, d) => sum + d.remainingAmount, 0);

  const customers = getCustomers();
  const updated = customers.map(c => c.id === customerId ? { ...c, totalDebt: total } : c);
  saveCustomers(updated);

  return total;
}

export function recordTransaction(
  customerId: string | undefined,
  customerName: string | undefined,
  items: TransactionItem[],
  total: number,
  paymentType: 'LUNAS' | 'HUTANG'
): { transaction: Transaction; debt?: Debt } {
  const user = getUser();
  const trxId = 'trx_' + Date.now();
  const now = new Date().toISOString();

  // Deduct stock
  const products = getProducts();
  items.forEach(item => {
    const idx = products.findIndex(p => p.id === item.productId);
    if (idx !== -1) {
      products[idx].stock = Math.max(0, products[idx].stock - item.qty);
    }
  });
  saveProducts(products);

  const newTrx: Transaction = {
    id: trxId,
    userId: user.id,
    customerId,
    customerName,
    date: now,
    total,
    paymentType,
    items,
  };

  const currentTrxs = getTransactions();
  saveTransactions([newTrx, ...currentTrxs]);

  let createdDebt: Debt | undefined = undefined;

  if (paymentType === 'HUTANG' && customerId && customerName) {
    const debtId = 'debt_' + Date.now();
    createdDebt = {
      id: debtId,
      userId: user.id,
      customerId,
      customerName,
      transactionId: trxId,
      date: now,
      initialAmount: total,
      remainingAmount: total,
      status: 'BELUM_LUNAS',
      items,
    };

    const currentDebts = getDebts();
    saveDebts([createdDebt, ...currentDebts]);
    recalculateCustomerDebt(customerId);
  }

  return { transaction: newTrx, debt: createdDebt };
}

export function recordDebtPayment(
  customerId: string,
  amount: number,
  notes?: string
): { updatedDebts: Debt[]; totalRemaining: number; isFullLunas: boolean } {
  const user = getUser();
  const allDebts = getDebts();
  const customerDebts = allDebts.filter(d => d.customerId === customerId && d.status !== 'LUNAS');
  
  // Sort debts oldest first
  customerDebts.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  let amountToApply = amount;
  const now = new Date().toISOString();

  for (const debt of customerDebts) {
    if (amountToApply <= 0) break;

    if (amountToApply >= debt.remainingAmount) {
      amountToApply -= debt.remainingAmount;
      debt.remainingAmount = 0;
      debt.status = 'LUNAS';
    } else {
      debt.remainingAmount -= amountToApply;
      amountToApply = 0;
      debt.status = 'SEBAGIAN';
    }
  }

  saveDebts(allDebts);
  const totalRemaining = recalculateCustomerDebt(customerId);

  // Record payment log
  const newPayment: DebtPayment = {
    id: 'pay_' + Date.now(),
    userId: user.id,
    debtId: customerDebts[0]?.id || 'debt_general',
    customerId,
    date: now,
    amountPaid: amount,
    remainingAfter: totalRemaining,
    notes,
  };

  const currentPayments = getDebtPayments();
  saveDebtPayments([newPayment, ...currentPayments]);

  return {
    updatedDebts: allDebts,
    totalRemaining,
    isFullLunas: totalRemaining === 0
  };
}

export function updateCustomer(updatedCustomer: Customer): void {
  const current = getCustomers();
  const list = current.map((c) => (c.id === updatedCustomer.id ? updatedCustomer : c));
  saveCustomers(list);
  recalculateCustomerDebt(updatedCustomer.id);
}

export function updateDebt(updatedDebt: Debt): void {
  const debts = getDebts();
  const list = debts.map((d) => (d.id === updatedDebt.id ? updatedDebt : d));
  saveDebts(list);
  recalculateCustomerDebt(updatedDebt.customerId);
}

export function deleteDebt(debtId: string, customerId: string): void {
  const debts = getDebts().filter((d) => d.id !== debtId);
  saveDebts(debts);
  recalculateCustomerDebt(customerId);
}

// ==========================================
// AUTOMATIC BACKUP & RESTORE UTILITIES
// ==========================================

export interface KaskuBackupPackage {
  app: string;
  version: string;
  backupDate: string;
  user: User;
  customers: Customer[];
  categories: Category[];
  products: Product[];
  transactions: Transaction[];
  debts: Debt[];
  payments: DebtPayment[];
  template: MessageTemplate;
}

export function triggerAutoBackup(): void {
  try {
    const backupData: KaskuBackupPackage = {
      app: 'KASKU_WARUNG',
      version: '2.0',
      backupDate: new Date().toISOString(),
      user: getUser(),
      customers: getCustomers(),
      categories: getCategories(),
      products: getProducts(),
      transactions: getTransactions(),
      debts: getDebts(),
      payments: getDebtPayments(),
      template: getMessageTemplate(),
    };

    const serialized = JSON.stringify(backupData);
    localStorage.setItem('kasku_auto_backup_data', serialized);
    localStorage.setItem('kasku_last_backup_timestamp', backupData.backupDate);
  } catch (err) {
    console.warn('Auto backup storage warning:', err);
  }
}

export function getAutoBackupInfo(): { lastBackupDate: string | null; sizeKB: number } {
  const lastTime = localStorage.getItem('kasku_last_backup_timestamp');
  const rawData = localStorage.getItem('kasku_auto_backup_data');
  const sizeKB = rawData ? Math.round((rawData.length * 2) / 1024) : 0;
  return {
    lastBackupDate: lastTime,
    sizeKB,
  };
}

export function downloadBackupJSON(): void {
  triggerAutoBackup();
  const rawData = localStorage.getItem('kasku_auto_backup_data');
  if (!rawData) return;

  const blob = new Blob([rawData], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = `KASKU_Backup_Warung_${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function restoreFromBackupJSON(jsonStr: string): boolean {
  try {
    const data: KaskuBackupPackage = JSON.parse(jsonStr);
    if (!data.user || !data.products || !data.customers) {
      throw new Error('Format file backup tidak valid');
    }

    if (data.user) saveUser(data.user);
    if (data.customers) saveCustomers(data.customers);
    if (data.categories) saveCategories(data.categories);
    if (data.products) saveProducts(data.products);
    if (data.transactions) saveTransactions(data.transactions);
    if (data.debts) saveDebts(data.debts);
    if (data.payments) saveDebtPayments(data.payments);
    if (data.template) saveMessageTemplate(data.template);

    triggerAutoBackup();
    return true;
  } catch (err) {
    console.error('Error restoring backup:', err);
    return false;
  }
}

