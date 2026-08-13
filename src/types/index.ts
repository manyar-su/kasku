export type PaymentStatus = 'LUNAS' | 'HUTANG';
export type DebtStatus = 'BELUM_LUNAS' | 'SEBAGIAN' | 'LUNAS';

export interface User {
  id: string;
  name: string;
  shopName: string;
  email: string;
  whatsapp?: string;
  sheetsWebhookUrl?: string;
}

export interface Customer {
  id: string;
  userId: string;
  name: string;
  whatsapp: string;
  totalDebt: number;
  createdAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
}

export interface Product {
  id: string;
  userId: string;
  categoryId: string;
  name: string;
  buyPrice: number;
  sellPrice: number;
  stock: number;
  minStock: number;
}

export interface TransactionItem {
  productId: string;
  productName: string;
  price: number;
  qty: number;
  subtotal: number;
}

export interface Transaction {
  id: string;
  userId: string;
  customerId?: string;
  customerName?: string;
  date: string; // ISO string or format YYYY-MM-DD
  total: number;
  paymentType: PaymentStatus;
  items: TransactionItem[];
  notes?: string;
}

export interface Debt {
  id: string;
  userId: string;
  customerId: string;
  customerName: string;
  transactionId: string;
  date: string;
  initialAmount: number;
  remainingAmount: number;
  status: DebtStatus;
  items: TransactionItem[];
}

export interface DebtPayment {
  id: string;
  userId: string;
  debtId: string;
  customerId: string;
  date: string;
  amountPaid: number;
  remainingAfter: number;
  notes?: string;
}

export interface MessageTemplate {
  id: string;
  userId: string;
  text: string;
}

export type ActiveTab = 'beranda' | 'transaksi' | 'pelanggan' | 'barang' | 'lainnya';
export type SubView = 'main' | 'tagihan-sabtu' | 'template-wa' | 'laporan' | 'pengaturan' | 'spreadsheet' | 'panduan' | 'kalkulator-belanja';
