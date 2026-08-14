/**
 * OCR Utility - via Proxy Vercel → Sumopod AI
 * Semua request ke server Vercel kita sendiri (CORS ok, DNS ok dari HP manapun)
 * Server Vercel forward ke ai.sumopod.com (tanpa masalah DNS/CORS)
 */

import { Capacitor, CapacitorHttp } from '@capacitor/core';

// URL proxy Vercel production
const PROXY_URL = 'https://kasku-manyar.vercel.app/api/scan';

async function proxyPost(imageBase64: string, type: 'receipt' | 'ledger'): Promise<any> {
  const body = { imageBase64, type };

  if (Capacitor.isNativePlatform()) {
    // Native Android: CapacitorHttp bypass CORS
    const res = await CapacitorHttp.post({
      url: PROXY_URL,
      headers: { 'Content-Type': 'application/json' },
      data: body,
    });
    if (res.status >= 400) throw new Error(`Proxy error ${res.status}: ${JSON.stringify(res.data)}`);
    return res.data;
  } else {
    // Browser/web
    const res = await fetch(PROXY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Proxy error ${res.status}: ${await res.text()}`);
    return res.json();
  }
}

export interface ScannedCustomerDebt {
  customerName: string;
  items: Array<{ price: number; suggestedName: string; category: string }>;
  totalAmount: number;
}

export async function scanLedgerBook(base64Image: string): Promise<ScannedCustomerDebt[]> {
  const result = await proxyPost(base64Image, 'ledger');
  if (!result.success) throw new Error(result.error || 'Gagal scan buku hutang');

  const parsed = result.data;
  if (!Array.isArray(parsed)) return [];

  return parsed.map((c: any) => ({
    customerName: c.customerName || 'Pelanggan',
    items: (c.items || []).map((i: any) => ({
      price: Number(i.price) || 0,
      suggestedName: i.suggestedName || 'Barang hutang',
      category: i.category || 'Lainnya',
    })),
    totalAmount: (c.items || []).reduce((s: number, i: any) => s + (Number(i.price) || 0), 0),
  }));
}

export async function scanReceipt(base64Image: string): Promise<any[]> {
  const result = await proxyPost(base64Image, 'receipt');
  if (!result.success) throw new Error(result.error || 'Gagal scan struk');

  const parsed = result.data;
  return Array.isArray(parsed) ? parsed : [];
}

// Tidak perlu lagi — tetap export untuk kompatibilitas
export function cleanJsonResponse(raw: string): string {
  return raw.replace(/```json/gi, '').replace(/```/g, '').trim();
}
