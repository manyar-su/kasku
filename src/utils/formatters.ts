/**
 * Currency and Date formatters for KASKU (Indonesian Warung)
 */

export function formatRupiah(amount: number): string {
  if (isNaN(amount) || amount === null || amount === undefined) return 'Rp0';
  const formatted = Math.round(amount).toLocaleString('id-ID');
  return `Rp${formatted}`;
}

const INDONESIAN_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const INDONESIAN_DAYS = [
  'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'
];

export function formatDateIndonesian(dateStringOrObject: string | Date, includeDay = true): string {
  const d = typeof dateStringOrObject === 'string' ? new Date(dateStringOrObject) : dateStringOrObject;
  if (isNaN(d.getTime())) return '-';

  const dayName = INDONESIAN_DAYS[d.getDay()];
  const dateNum = d.getDate();
  const monthName = INDONESIAN_MONTHS[d.getMonth()];
  const year = d.getFullYear();

  if (includeDay) {
    return `${dayName}, ${dateNum} ${monthName} ${year}`;
  }
  return `${dateNum} ${monthName} ${year}`;
}

export function formatShortDate(dateStringOrObject: string | Date): string {
  const d = typeof dateStringOrObject === 'string' ? new Date(dateStringOrObject) : dateStringOrObject;
  if (isNaN(d.getTime())) return '-';
  
  const dateNum = d.getDate();
  const monthName = INDONESIAN_MONTHS[d.getMonth()];
  return `${dateNum} ${monthName}`;
}

export function sanitizePhoneNumber(phone: string): string {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.substring(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '628' + cleaned.substring(1);
  }
  return cleaned;
}

export function generateWhatsAppLink(phone: string, text: string): string {
  const sanitized = sanitizePhoneNumber(phone);
  const encodedText = encodeURIComponent(text);
  return `https://wa.me/${sanitized}?text=${encodedText}`;
}

export function isSaturday(date: Date = new Date()): boolean {
  return date.getDay() === 6;
}
