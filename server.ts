import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to parse JSON payloads (increase limit for image base64)
  app.use(express.json({ limit: '20mb' }));

  // API Route: Health Check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
  });

  // API Route: Scan Receipt OCR using Sumopod Gemini 3.1 Flash Lite API
  app.post('/api/scan-receipt', async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: 'Gambar struk tidak ditemukan' });
      }

      const apiKey = process.env.SUMOPOD_API_KEY || 'sk-42HfMeZijabKF10lGm_wLw';
      const sumopodEndpoint = 'https://ai.sumopod.com/v1/chat/completions';

      // Ensure proper base64 data URL format
      const imageUrl = imageBase64.startsWith('data:')
        ? imageBase64
        : `data:image/jpeg;base64,${imageBase64}`;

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

      if (!response.ok) {
        const errText = await response.text();
        console.error('Sumopod API error:', errText);
        return res.status(500).json({
          error: `Gagal memproses struk dengan Sumopod Gemini API (${response.status})`,
          details: errText,
        });
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '[]';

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

  // API Route: Scan Handwritten Customer Ledger Notes (OCR)
  app.post('/api/scan-ledger', async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: 'Gambar catatan tidak ditemukan' });
      }

      const apiKey = process.env.SUMOPOD_API_KEY || 'sk-42HfMeZijabKF10lGm_wLw';
      const sumopodEndpoint = 'https://ai.sumopod.com/v1/chat/completions';

      const imageUrl = imageBase64.startsWith('data:')
        ? imageBase64
        : `data:image/jpeg;base64,${imageBase64}`;

      const prompt = `Analisis foto catatan tangan/bon hutang warung ini secara teliti menggunakan OCR.
Foto ini berisi:
1. Nama Pelanggan di bagian paling atas (contoh: "AAN", "BUDI", "ASEP").
2. Angka-angka nominal harga barang belanjaan dalam Rupiah (contoh: 19.000, 36.000, 19.000, 17.000, 2.500).
   PERHATIKAN SANGAT SANGAT PENTING: Jika ada angka yang DICORET (seperti 135.000 dengan garis horizontal di atasnya), ABAIKAN angka yang dicoret tersebut!
3. Garis total dan angka jumlah total di bagian bawah (contoh: 91.000).

Ekstrak ke dalam JSON MURNI TANPA MARKDOWN BACKTICKS dengan format persis:
{
  "customerName": "NAMA_PELANGGAN_DARI_FOTO",
  "items": [
    {
      "price": 19000,
      "suggestedName": "Rokok Djarum",
      "category": "Rokok"
    },
    {
      "price": 36000,
      "suggestedName": "2 Bungkus Rokok / Minyak",
      "category": "Rokok"
    },
    {
      "price": 19000,
      "suggestedName": "Rokok Djarum",
      "category": "Rokok"
    },
    {
      "price": 17000,
      "suggestedName": "Rokok Sampoerna / Sembako",
      "category": "Rokok"
    }
  ],
  "totalAmount": 91000
}

Aturan Penentuan Nama Barang Berdasarkan Nominal Harga (jika tidak tertulis nama spesifik):
- 19000 -> "Rokok Djarum Super" (Kategori: Rokok)
- 2500 -> "Kopi Sachet (1 Pcs)" (Kategori: Kopi)
- 25000 -> "Kopi 1 Renceng (10 Pcs)" (Kategori: Kopi)
- 17000 -> "Rokok Sampoerna 12 / Minyak Goreng" (Kategori: Rokok)
- 36000 -> "Rokok 2 Bungkus" (Kategori: Rokok)
- 3500 -> "Indomie Goreng / Minuman" (Kategori: Makanan & Mie)
- 5000 -> "Teh Botol / Kopi" (Kategori: Minuman)`;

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

      if (!response.ok) {
        const errText = await response.text();
        console.error('Sumopod API ledger scan error:', errText);
        return res.status(500).json({
          error: `Gagal memproses catatan dengan Sumopod Gemini API (${response.status})`,
        });
      }

      const data = await response.json();
      const content = data.choices?.[0]?.message?.content || '{}';
      const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();

      let parsed = { customerName: 'Pelanggan', items: [], totalAmount: 0 };
      try {
        parsed = JSON.parse(cleaned);
      } catch (parseErr) {
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsed = JSON.parse(jsonMatch[0]);
        }
      }

      return res.json({
        success: true,
        data: parsed,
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
