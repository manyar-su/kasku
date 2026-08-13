import React, { useState } from 'react';
import { MessageTemplate } from '../types';
import { formatDateIndonesian, formatRupiah } from '../utils/formatters';
import { ArrowLeft, Save, RotateCcw, MessageSquare, Eye, Sparkles } from 'lucide-react';

interface TemplateWAViewProps {
  template: MessageTemplate;
  onSaveTemplate: (text: string) => void;
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const DEFAULT_TEMPLATE_TEXT = `Halo {nama} 👋

Ini rincian catatan hutang Anda di Kasku:

{rincian_barang}

Total hutang:
{total_hutang}

Mohon dapat dibayarkan ketika sudah memungkinkan.

Terima kasih 🙏

KASKU
Catat Sekarang, Bayar Nanti.`;

export const TemplateWAView: React.FC<TemplateWAViewProps> = ({
  template,
  onSaveTemplate,
  onBack,
  showToast,
}) => {
  const [text, setText] = useState(template.text);

  const variables = [
    { tag: '{nama}', label: 'Nama Pelanggan' },
    { tag: '{rincian_barang}', label: 'Daftar Barang' },
    { tag: '{total_hutang}', label: 'Total Hutang' },
    { tag: '{tanggal}', label: 'Tanggal Hari Ini' },
    { tag: '{sisa_hutang}', label: 'Sisa Hutang' },
  ];

  const insertVariable = (tag: string) => {
    setText((prev) => prev + ' ' + tag);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      showToast('Template pesan tidak boleh kosong', 'error');
      return;
    }
    onSaveTemplate(text);
    showToast('✓ Template pesan WhatsApp berhasil disimpan', 'success');
  };

  const handleReset = () => {
    setText(DEFAULT_TEMPLATE_TEXT);
    showToast('Template dikembalikan ke default', 'info');
  };

  // Preview generated text
  const previewText = text
    .replace(/\{nama\}/g, 'Budi')
    .replace(
      /\{rincian_barang\}/g,
      `🚬 Rokok Gudang Garam (2x) — ${formatRupiah(50000)}\n☕ Kopi ABC (5x) — ${formatRupiah(25000)}\n🍪 Roma Kelapa (1x) — ${formatRupiah(8000)}`
    )
    .replace(/\{total_hutang\}/g, formatRupiah(125000))
    .replace(/\{tanggal\}/g, formatDateIndonesian(new Date()))
    .replace(/\{sisa_hutang\}/g, formatRupiah(125000));

  return (
    <div className="space-y-4 pb-24 max-w-md mx-auto px-4 pt-3">
      {/* Header Bar */}
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 bg-white rounded-2xl border border-gray-200 text-gray-700 hover:bg-gray-50 shadow-sm"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight">Template Pesan WA</h2>
          <p className="text-xs text-gray-500 font-medium">Atur format tagihan otomatis</p>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Variable Chips */}
        <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-sm space-y-2">
          <label className="text-xs font-bold text-gray-700 uppercase flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            Klik Variabel Untuk Sisipkan
          </label>
          <div className="flex flex-wrap gap-1.5">
            {variables.map((v) => (
              <button
                key={v.tag}
                type="button"
                onClick={() => insertVariable(v.tag)}
                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold px-2.5 py-1 rounded-xl border border-emerald-200 transition-colors"
              >
                + {v.tag}
              </button>
            ))}
          </div>
        </div>

        {/* Text Area Input */}
        <div className="bg-white p-3.5 rounded-2xl border border-gray-200 shadow-sm space-y-2">
          <label className="text-xs font-bold text-gray-700 uppercase flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-emerald-700" />
            Isi Format Pesan
          </label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            className="w-full bg-gray-50 border border-gray-300 rounded-2xl p-3 text-xs font-mono text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 leading-relaxed"
            required
            id="template-wa-textarea"
          />
        </div>

        {/* Buttons */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-2xl text-xs flex items-center gap-1.5"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <button
            type="submit"
            className="flex-1 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold py-3.5 rounded-2xl shadow text-xs uppercase tracking-wide flex items-center justify-center gap-1.5"
            id="btn-save-template-wa"
          >
            <Save className="w-4 h-4 text-amber-300" /> SIMPAN TEMPLATE
          </button>
        </div>
      </form>

      {/* Real-time Preview Box */}
      <div className="bg-emerald-950 text-white p-4 rounded-3xl border border-emerald-800 space-y-2 shadow-sm">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-300 uppercase tracking-wider">
          <Eye className="w-4 h-4" />
          Pratinjau Hasil Pesan WA
        </div>
        <div className="bg-emerald-900/80 p-3 rounded-2xl text-xs font-sans text-emerald-100 whitespace-pre-line leading-relaxed border border-emerald-700/60">
          {previewText}
        </div>
      </div>
    </div>
  );
};
