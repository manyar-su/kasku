import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

// Helper function to process OCR using Sumopod Gemini 3.1 Flash Lite API
async function performGeminiOCR(prompt: string, imageBase64: string): Promise<string> {
  // Candidate keys to try for Sumopod API
  const candidateSumopodKeys: string[] = ['sk-ug7r0Co1cpwi0EpFeL0yeA'];
  if (process.env.SUMOPOD_API_KEY && process.env.SUMOPOD_API_KEY !== 'sk-ug7r0Co1cpwi0EpFeL0yeA' && !process.env.SUMOPOD_API_KEY.includes('42HfMeZ')) {
    candidateSumopodKeys.unshift(process.env.SUMOPOD_API_KEY);
  }

  const sumopodEndpoint = 'https://ai.sumopod.com/v1/chat/completions';

  // Parse image base64 & MIME type
  let mimeType = 'image/jpeg';
  let base64Clean = imageBase64;
  if (imageBase64.startsWith('data:')) {
    const matches = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
    if (matches && matches.length === 3) {
      mimeType = matches[1];
      base64Clean = matches[2];
    } else {
      const parts = imageBase64.split(';base64,');
      mimeType = parts[0].replace('data:', '') || 'image/jpeg';
      base64Clean = parts[1] || imageBase64;
    }
  }

  const imageUrl = `data:${mimeType};base64,${base64Clean}`;

  // Try Sumopod API keys sequentially
  for (const apiKey of candidateSumopodKeys) {
    try {
      const response = await fetch(sumopodEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gemini/gemini-3.1-flash-lite',
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: imageUrl } },
              ],
            },
          ],
          temperature: 0.1,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const resText = data.choices?.[0]?.message?.content;
        if (resText) return resText;
      } else {
        const errText = await response.text();
        console.warn(`Sumopod API Key (${apiKey.substring(0, 8)}...) returned status ${response.status}: ${errText}`);
      }
    } catch (err) {
      console.warn('Sumopod API request error:', err);
    }
  }

  // Fallback to official @google/genai SDK with GEMINI_API_KEY if available
  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Clean,
            },
          },
          {
            text: prompt,
          },
        ],
        config: {
          temperature: 0.1,
        },
      });

      if (response.text) return response.text;
    } catch (genAiErr) {
      console.error('GoogleGenAI SDK fallback error:', genAiErr);
    }
  }

  throw new Error('Gagal memproses OCR. Silakan pastikan gambar cukup jelas dan coba beberapa saat lagi.');
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON payloads (increase limit for image base64)
  app.use(express.json({ limit: '20mb' }));

  // API Route: Health Check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // API Route: Scan Receipt OCR using Gemini API
  app.post('/api/scan-receipt', async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: 'Gambar struk tidak ditemukan' });
      }

      const prompt = `Analisis gambar struk/nota belanjaan warung ini secara detail menggunakan OCR.
Ekstrak semua barang/produk yang dibeli ke dalam format JSON murni TANPA MARKDOWN BACKTICKS.
Sertakan bidang berikut untuk setiap barang:
- "name": string (Nama barang, singkat & jelas, misal: "Indomie Goreng", "Gula Pasir 1kg", "Rokok Sampoerna")
- "qty": number (Jumlah unit/pcs, default 1 jika tidak tertulis)
- "buyPrice": number (Harga beli per unit dalam Rupiah)
- "sellPrice": number (Harga jual perkiraan dalam Rupiah, biasanya 10%-25% lebih tinggi dari harga beli, atau samakan dengan harga beli jika ragu)
- "category": string (Pilih salah satu yang paling cocok: "Rokok", "Minuman", "Kopi", "Makanan & Mie", "Snack & Biskuit", "Sembako & Beras", "Bumbu & Minyak", "Sabun & Mandi", "Obat & P3K", "Pulsa & Token", "Langganan Wi-Fi", "Lainnya")

ATURAN SANGAT PENTING UTK KOPI 1 RENCENG:
Jika terdeteksi produk Kopi yang dibeli dalam satuan 1 Renceng (misal 'Kopi Kapal Api 1 Renceng', '1 Renceng Good Day', 'Kopi ABC Renceng', atau tertulis 'renceng'):
- 'qty': 10 (stok di-input 10 pcs)
- 'sellPrice': 2500 (harga jual per pcs Rp 2.500)
- 'buyPrice': harga beli per pcs (jika harga beli total 1 renceng Rp 20.000, maka buyPrice per pcs = 2.000)
- 'category': "Kopi"

Format respons HARUS HANYA berupa array JSON valid, contoh:
[
  {"name": "Minyak Goreng Bimoli 1L", "qty": 5, "buyPrice": 18000, "sellPrice": 20000, "category": "Bumbu & Minyak"},
  {"name": "Kopi Kapal Api (Pcs)", "qty": 10, "buyPrice": 2000, "sellPrice": 2500, "category": "Kopi"}
]`;

      const content = await performGeminiOCR(prompt, imageBase64);

      // Clean markdown formatting if present
      const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();
      let parsedItems = [];
      try {
        parsedItems = JSON.parse(cleaned);
      } catch (parseErr) {
        console.error('Failed to parse JSON response:', content);
        // Fallback array match
        const jsonMatch = cleaned.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          parsedItems = JSON.parse(jsonMatch[0]);
        }
      }

      if (Array.isArray(parsedItems)) {
        parsedItems = parsedItems.map((item: any) => {
          const nameLower = (item.name || '').toLowerCase();
          const catLower = (item.category || '').toLowerCase();
          const isCoffee =
            nameLower.includes('kopi') ||
            catLower === 'kopi' ||
            nameLower.includes('kapal api') ||
            nameLower.includes('good day') ||
            nameLower.includes('torabika') ||
            nameLower.includes('luwak') ||
            nameLower.includes('abc');
          const isRenceng =
            nameLower.includes('renceng') ||
            (item.unit && String(item.unit).toLowerCase().includes('renceng'));

          if (isCoffee && isRenceng) {
            let buyP = Number(item.buyPrice) || 0;
            if (buyP > 5000) {
              buyP = Math.round(buyP / 10);
            } else if (buyP === 0) {
              buyP = 2000;
            }
            return {
              ...item,
              qty: 10,
              buyPrice: buyP,
              sellPrice: 2500,
              category: 'Kopi',
              name: item.name.toLowerCase().includes('pcs')
                ? item.name
                : `${item.name.replace(/1\s*renceng/gi, '').trim()} (10 Pcs)`,
            };
          }
          return item;
        });
      }

      return res.json({
        success: true,
        items: Array.isArray(parsedItems) ? parsedItems : [],
        rawText: content,
      });
    } catch (err: any) {
      console.error('Server scan receipt error:', err);
      return res.status(500).json({ error: err?.message || 'Gagal memproses OCR struk' });
    }
  });

  // API Route: Scan Handwritten Customer Ledger Notes (OCR - Supports Multi-Column / Multi-Customer Sheets)
  app.post('/api/scan-ledger', async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: 'Gambar catatan tidak ditemukan' });
      }

      const prompt = `Analisis foto tabel/lembar catatan hutang warung ini secara menyeluruh menggunakan OCR.
Gambar ini dapat berisi BANYAK kolom atau bagian dengan Nama Pelanggan di bagian atas tiap kolom/bagian (contoh: "Hadi", "Cevi", "Ferry", "AAN", "Opik L", "Opik B", "EDE", "Rusman", "Deni", "Aweng") serta daftar nominal angka Rupiah di bawah masing-masing nama pelanggan tersebut.

TUGAS UTAMA:
1. Temukan SEMUA nama pelanggan yang ada di gambar (semua kolom/bagian dari kiri ke kanan, atas maupun bawah).
2. Untuk SETIAP nama pelanggan, ekstrak SEMUA nominal angka Rupiah yang tertulis persis di bawah nama pelanggan tersebut.
3. PERHATIKAN SANGAT SANGAT PENTING: Jika ada angka yang DICORET (seperti 135.000 dengan garis horizontal), ABAIKAN angka yang dicoret tersebut!
4. Konversi format penulisan nominal:
   - "23.000" / "23000" / "23rb" -> 23000
   - "151.500" -> 151500
   - "2.500" / "2500" -> 2500
   - "19.000" / "19000" -> 19000
   - "5000" -> 5000

Ekstrak ke dalam JSON MURNI TANPA MARKDOWN BACKTICKS dengan format persis:
{
  "customers": [
    {
      "customerName": "Hadi",
      "items": [
        { "price": 23000, "suggestedName": "Catatan Hutang Hadi", "category": "Lainnya" }
      ],
      "totalAmount": 23000
    },
    {
      "customerName": "Ferry",
      "items": [
        { "price": 218000, "suggestedName": "Rokok / Sembako", "category": "Lainnya" },
        { "price": 50000, "suggestedName": "Catatan Tambahan", "category": "Lainnya" }
      ],
      "totalAmount": 268000
    }
  ]
}

Aturan Penentuan Nama Barang Berdasarkan Nominal Harga (jika tidak tertulis nama barang spesifik):
- 19000 -> "Rokok Djarum Super" (Kategori: Rokok)
- 2500 -> "Kopi Sachet (1 Pcs)" (Kategori: Kopi)
- 25000 -> "Kopi 1 Renceng (10 Pcs)" (Kategori: Kopi)
- 17000 -> "Rokok Sampoerna 12 / Minyak Goreng" (Kategori: Rokok)
- 36000 -> "Rokok 2 Bungkus" (Kategori: Rokok)
- 3500 -> "Indomie Goreng / Minuman" (Kategori: Makanan & Mie)
- 5000 -> "Teh Botol / Kopi" (Kategori: Minuman)`;

      const content = await performGeminiOCR(prompt, imageBase64);
      const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();

      let parsedCustomers: any[] = [];
      let parsedSingle: any = null;

      try {
        const jsonObj = JSON.parse(cleaned);
        if (Array.isArray(jsonObj.customers)) {
          parsedCustomers = jsonObj.customers;
        } else if (jsonObj.customerName) {
          parsedSingle = jsonObj;
          parsedCustomers = [jsonObj];
        }
      } catch (parseErr) {
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            const jsonObj = JSON.parse(jsonMatch[0]);
            if (Array.isArray(jsonObj.customers)) {
              parsedCustomers = jsonObj.customers;
            } else if (jsonObj.customerName) {
              parsedCustomers = [jsonObj];
            }
          } catch (e) {
            console.error('Failed fallback json match:', e);
          }
        }
      }

      // Sanitize and ensure numeric amounts
      parsedCustomers = parsedCustomers.map((c: any) => {
        const cName = c.customerName || 'Pelanggan';
        const items = Array.isArray(c.items)
          ? c.items.map((it: any) => ({
              price: Number(it.price) || 0,
              suggestedName: it.suggestedName || `Item Rp ${(Number(it.price) || 0).toLocaleString('id-ID')}`,
              category: it.category || 'Lainnya',
            }))
          : [];
        const totalAmount =
          items.reduce((sum: number, i: any) => sum + i.price, 0) || Number(c.totalAmount) || 0;

        return {
          customerName: cName,
          items,
          totalAmount,
        };
      });

      return res.json({
        success: true,
        customers: parsedCustomers,
        data: parsedCustomers[0] || { customerName: 'Pelanggan', items: [], totalAmount: 0 },
      });
    } catch (err: any) {
      console.error('Server scan ledger error:', err);
      return res.status(500).json({ error: err?.message || 'Gagal memproses OCR catatan pelanggan' });
    }
  });
  app.post('/api/sheets-sync-test', async (req, res) => {
    try {
      const { webhookUrl, payload } = req.body;
      if (!webhookUrl) {
        return res.status(400).json({ error: 'URL Google Apps Script / Webhook belum diisi' });
      }

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || { ping: true, time: new Date().toISOString() }),
      });

      const text = await response.text();
      return res.json({ success: true, responseText: text });
    } catch (err: any) {
      return res.status(500).json({ error: `Gagal menghubungkan ke Google Sheets: ${err?.message}` });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server Warung KASKU running on http://localhost:${PORT}`);
  });
}

startServer();
