import type { VercelRequest, VercelResponse } from '@vercel/node';

const SUMOPOD_API_URL = 'https://ai.sumopod.com/v1/chat/completions';
const SUMOPOD_API_KEY = 'sk-ug7r0Co1cpwi0EpFeL0yeA';
const SUMOPOD_MODEL   = 'gemini/gemini-3.1-flash-lite';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS — izinkan dari semua origin (termasuk capacitor://)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { imageBase64, type } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'imageBase64 wajib diisi' });
    }

    const imageUrl = imageBase64.startsWith('data:')
      ? imageBase64
      : `data:image/jpeg;base64,${imageBase64}`;

    const prompt = type === 'ledger'
      ? `Kamu adalah OCR untuk buku catatan hutang warung Indonesia.
Foto ini adalah BUKU CATATAN HUTANG format TABEL dengan banyak KOLOM.
- Setiap KOLOM = 1 PELANGGAN, nama ada di BARIS PALING ATAS tiap kolom.
- Di bawah nama: angka nominal hutang (Rp. 23.000, dll). Baris "Rp." kosong = ABAIKAN. Angka DICORET = ABAIKAN.
TUGAS: Baca SEMUA kolom, ekstrak nama dan semua nominal.
Kembalikan HANYA array JSON murni tanpa markdown:
[{"customerName":"Hadi","items":[{"price":23000,"suggestedName":"Barang hutang","category":"Lainnya"}],"totalAmount":23000}]
ATURAN: Skip pelanggan tanpa nominal. Nominal = number bukan string. Contoh: 23000 bukan "23.000".`
      : `Analisis gambar struk/nota belanjaan warung. Ekstrak semua barang ke JSON murni TANPA MARKDOWN:
[{"name":"Indomie Goreng","qty":5,"buyPrice":2800,"sellPrice":3500,"category":"Makanan & Mie"}]
Kategori: "Rokok","Minuman","Kopi","Makanan & Mie","Snack & Biskuit","Sembako & Beras","Bumbu & Minyak","Sabun & Mandi","Obat & P3K","Lainnya"
KOPI RENCENG: qty=10, sellPrice=2500, buyPrice=harga per pcs.`;

    const response = await fetch(SUMOPOD_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUMOPOD_API_KEY}`,
      },
      body: JSON.stringify({
        model: SUMOPOD_MODEL,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageUrl } },
          ],
        }],
        temperature: 0.1,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(500).json({ error: `Sumopod error: ${err}` });
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content || '';

    const cleaned = content.replace(/```json/gi, '').replace(/```/g, '').trim();

    let parsed: any = null;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      const matchArr = cleaned.match(/\[[\s\S]*\]/);
      const matchObj = cleaned.match(/\{[\s\S]*\}/);
      if (matchArr) parsed = JSON.parse(matchArr[0]);
      else if (matchObj) parsed = JSON.parse(matchObj[0]);
    }

    return res.json({ success: true, data: parsed, raw: content });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Gagal memproses OCR' });
  }
}
