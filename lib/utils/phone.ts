/**
 * Normalisasi nomor HP Indonesia menjadi format konsisten `628...`
 * Contoh:
 *  - "0812-3456-7890" -> "6281234567890"
 *  - "+62 812 3456 7890" -> "6281234567890"
 *  - "81234567890" -> "6281234567890"
 */
export function normalizeIndonesianPhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, '');
  let cleaned = digits.startsWith('+') ? digits.slice(1) : digits;

  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }

  if (!/^628\d{7,12}$/.test(cleaned)) {
    throw new Error(
      'Nomor HP tidak valid. Gunakan format nomor seluler Indonesia (misal 0812xxxxxxx atau +62812xxxxxxx).'
    );
  }

  return cleaned;
}

export function isSameNormalizedPhone(a: string, b: string): boolean {
  try {
    return normalizeIndonesianPhone(a) === normalizeIndonesianPhone(b);
  } catch {
    return false;
  }
}

