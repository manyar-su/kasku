import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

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
}
