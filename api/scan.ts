import type { VercelRequest, VercelResponse } from '@vercel/node';

const SUMOPOD_URL = 'https://ai.sumopod.com/v1/chat/completions';
const SUMOPOD_KEY = 'sk-ug7r0Co1cpwi0EpFeL0yeA';
const SUMOPOD_MODEL = 'gemini/gemini-3.1-flash-lite';

const PROMPT_LEDGER = `Kamu adalah OCR untuk buku catatan hutang warung Indonesia.
Foto ini adalah BUKU CATATAN HUTANG format TABEL dengan banyak KOLOM.
- Setiap KOLOM = 1 PELANGGAN, nama pelanggan ada di BARIS PALING ATAS tiap kolom.
- Di bawah nama terdapat angka nominal hutang (Rp. 23.000, Rp. 151.500, dsb).
- Baris kosong atau hanya "Rp." tanpa angka = ABAIKAN. Angka DICORET = ABAIKAN.
TUGAS: Baca SEMUA kolom pelanggan, ekstrak nama dan semua nominal hutangnya.
Kembalikan HANYA array JSON murni tanpa markdown:
[{"customerName":"Hadi","items":[{"price":23000,"suggestedName":"Barang hutang","category":"Lainnya"}],"totalAmount":23000}]
ATURAN: Skip pelanggan tanpa nominal. Nominal = number bukan string.`;

const PROMPT_RECEIPT = `Analisis gambar struk/nota belanjaan warung, ekstrak semua barang ke JSON murni TANPA MARKDOWN:
[{"name":"Indomie Goreng","qty":5,"buyPrice":2800,"sellPrice":3500,"category":"Makanan & Mie"}]
Kategori yang tersedia: "Rokok","Minuman","Kopi","Makanan & Mie","Snack & Biskuit","Sembako & Beras","Bumbu & Minyak","Sabun & Mandi","Obat & P3K","Pulsa & Token","Lainnya"
ATURAN KOPI RENCENG: qty=10, sellPrice=2500, buyPrice=harga per pcs, category="Kopi".`;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { imageBase64, type } = req.body;
    if (!imageBase64) return res.status(400).json({ error: 'imageBase64 wajib diisi' });

    const imageUrl = imageBase64.startsWith('data:')
      ? imageBase64
      : `data:image/jpeg;base64,${imageBase64}`;

    const prompt = type === 'ledger' ? PROMPT_LEDGER : PROMPT_RECEIPT;

    const response = await fetch(SUMOPOD_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${SUMOPOD_KEY}`,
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
      return res.status(500).json({ error: `Sumopod error ${response.status}: ${err}` });
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content || '';
    const cleaned = content.replace(/```json/gi, '').replace(/```/g, '').trim();

    let parsed: any = null;
    try { parsed = JSON.parse(cleaned); }
    catch {
      const arr = cleaned.match(/\[[\s\S]*\]/);
      const obj = cleaned.match(/\{[\s\S]*\}/);
      if (arr) parsed = JSON.parse(arr[0]);
      else if (obj) parsed = JSON.parse(obj[0]);
    }

    return res.json({ success: true, data: parsed });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Server error' });
  }
}
