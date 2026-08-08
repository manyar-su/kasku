import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { imageBase64 } = req.body;
    if (!imageBase64) {
      return res.status(400).json({ error: 'Gambar struk tidak ditemukan' });
    }

    const apiKey = process.env.SUMOPOD_API_KEY || 'sk-42HfMeZijabKF10lGm_wLw';
    const sumopodEndpoint = 'https://ai.sumopod.com/v1/chat/completions';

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
      console.error('Sumopod API error:', errText);
      return res.status(500).json({
        error: `Gagal memproses struk dengan Sumopod Gemini API (${response.status})`,
        details: errText,
      });
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || '[]';

    const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();
    let parsedItems: any[] = [];
    try {
      parsedItems = JSON.parse(cleaned);
    } catch {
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
}
