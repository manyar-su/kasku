/**
 * Gemini OCR Utility
 *
 * Alur request:
 * 1. Panggil proxy Vercel kita sendiri (/api/scan atau URL deploy)
 *    → Server Vercel forward ke Sumopod (tidak ada CORS/DNS issue)
 * 2. Fallback: Google Gemini langsung jika user sudah set API key
 */

import { Capacitor, CapacitorHttp } from '@capacitor/core';

// URL proxy Vercel — ganti dengan URL deploy production jika sudah deploy
const PROXY_URL = 'https://kasku-manyar.vercel.app/api/scan';

// Fallback: Google Gemini langsung
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';
const STORAGE_KEY = 'kasku_gemini_key';

export function getGeminiApiKey(): string {
  return localStorage.getItem(STORAGE_KEY) || '';
}
export function setGeminiApiKey(key: string) {
  localStorage.setItem(STORAGE_KEY, key.trim());
}
export function hasGeminiApiKey(): boolean {
  return getGeminiApiKey().length > 10;
}

// HTTP POST native (bypass CORS di Android)
async function nativePost(url: string, headers: Record<string, string>, data: object): Promise<any> {
  if (Capacitor.isNativePlatform()) {
    const res = await CapacitorHttp.post({ url, headers, data });
    if (res.status >= 400) throw new Error(`HTTP ${res.status}: ${JSON.stringify(res.data)}`);
    return res.data;
  }
  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res.json();
}

// Scan via proxy Vercel (Sumopod di server-side, tidak ada CORS)
async function scanViaProxy(base64Image: string, type: 'receipt' | 'ledger'): Promise<any> {
  const data = await nativePost(
    PROXY_URL,
    { 'Content-Type': 'application/json' },
    { imageBase64: base64Image, type }
  );
  if (!data.success) throw new Error(data.error || 'Proxy error');
  return data.data;
}

// Scan via Google Gemini langsung (butuh API key)
async function scanViaGemini(base64Image: string, prompt: string): Promise<string> {
  const apiKey = getGeminiApiKey();
  if (!apiKey) throw new Error('no_key');

  const base64Data = base64Image.includes(',') ? base64Image.split(',')[1] : base64Image;
  const mimeType = base64Image.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';

  const data = await nativePost(
    `${GEMINI_API_URL}?key=${apiKey}`,
    { 'Content-Type': 'application/json' },
    {
      contents: [{ parts: [
        { text: prompt },
        { inline_data: { mime_type: mimeType, data: base64Data } },
      ]}],
      generationConfig: { temperature: 0.1, maxOutputTokens: 2048 },
    }
  );

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Respons AI kosong');
  return text;
}

export function cleanJsonResponse(raw: string): string {
  return raw.replace(/```json/gi, '').replace(/```/g, '').trim();
}

export interface ScannedCustomerDebt {
  customerName: string;
  items: Array<{ price: number; suggestedName: string; category: string }>;
  totalAmount: number;
}

export async function scanLedgerBook(base64Image: string): Promise<ScannedCustomerDebt[]> {
  let parsed: ScannedCustomerDebt[] | null = null;

  // Coba proxy dulu
  try {
    parsed = await scanViaProxy(base64Image, 'ledger');
  } catch (proxyErr) {
    console.warn('Proxy gagal, coba Gemini langsung:', proxyErr);
  }

  // Fallback ke Gemini langsung
  if (!parsed && hasGeminiApiKey()) {
    try {
      const prompt = `OCR buku catatan hutang warung format TABEL.
Setiap KOLOM = 1 PELANGGAN (nama di baris atas). Nominal di bawah nama = hutang.
Baris "Rp." kosong = ABAIKAN. Angka DICORET = ABAIKAN.
Kembalikan HANYA array JSON:
[{"customerName":"Hadi","items":[{"price":23000,"suggestedName":"Barang hutang","category":"Lainnya"}],"totalAmount":23000}]`;
      const raw = await scanViaGemini(base64Image, prompt);
      const cleaned = cleanJsonResponse(raw);
      try { parsed = JSON.parse(cleaned); }
      catch { const m = cleaned.match(/\[[\s\S]*\]/); if (m) parsed = JSON.parse(m[0]); }
    } catch (geminiErr: any) {
      if (geminiErr.message !== 'no_key') throw geminiErr;
    }
  }

  if (!parsed) throw new Error('Gagal memindai. Cek koneksi internet atau set API Key Gemini di menu Lainnya.');

  if (!Array.isArray(parsed)) return [];
  return parsed.map(c => ({
    ...c,
    totalAmount: c.items?.reduce((s, i) => s + (Number(i.price) || 0), 0) || 0,
  }));
}

export async function scanReceipt(base64Image: string): Promise<any[]> {
  let parsed: any[] | null = null;

  // Coba proxy dulu
  try {
    parsed = await scanViaProxy(base64Image, 'receipt');
  } catch (proxyErr) {
    console.warn('Proxy gagal, coba Gemini langsung:', proxyErr);
  }

  // Fallback ke Gemini langsung
  if (!parsed && hasGeminiApiKey()) {
    try {
      const prompt = `Analisis struk belanjaan warung, ekstrak semua barang ke JSON murni:
[{"name":"Indomie Goreng","qty":5,"buyPrice":2800,"sellPrice":3500,"category":"Makanan & Mie"}]
KOPI RENCENG: qty=10, sellPrice=2500, buyPrice=harga per pcs.`;
      const raw = await scanViaGemini(base64Image, prompt);
      const cleaned = cleanJsonResponse(raw);
      try { parsed = JSON.parse(cleaned); }
      catch { const m = cleaned.match(/\[[\s\S]*\]/); if (m) parsed = JSON.parse(m[0]); }
    } catch (geminiErr: any) {
      if (geminiErr.message !== 'no_key') throw geminiErr;
    }
  }

  if (!parsed) throw new Error('Gagal scan struk. Cek koneksi internet atau set API Key Gemini di menu Lainnya.');
  return Array.isArray(parsed) ? parsed : [];
}

// Expose untuk backward compat
export async function callGeminiVision(base64Image: string, prompt: string): Promise<string> {
  return scanViaGemini(base64Image, prompt);
}
