import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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
        Authorization: `Bearer ${apiKey}`,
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

    let parsed: any = { customerName: 'Pelanggan', items: [], totalAmount: 0 };
    try {
      parsed = JSON.parse(cleaned);
    } catch {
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
}
