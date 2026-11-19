import { CROPS, type CropKey } from '@/src/constants/crops';

/**
 * Finds the crop for a stored value. Plants store the crop key ("chili");
 * scans store the English name that was sent to the AI ("Chilli").
 */
export function cropKeyFromValue(value: string | null | undefined): CropKey | null {
  if (!value) return null;
  const lower = value.trim().toLowerCase();
  const match = CROPS.find((crop) => crop.key === lower || crop.en.toLowerCase() === lower);
  return match?.key ?? null;
}

function toDate(value: string | Date): Date | null {
  // A plain calendar date (YYYY-MM-DD) is shown as that day in every time zone.
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day);
  }
  const date = typeof value === 'string' ? new Date(value) : value;
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: string | Date | null | undefined, locale: string): string {
  const date = value ? toDate(value) : null;
  if (!date) return '';
  try {
    return date.toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return date.toDateString();
  }
}

export function formatDateTime(value: string | Date | null | undefined, locale: string): string {
  const date = value ? toDate(value) : null;
  if (!date) return '';
  try {
    return date.toLocaleString(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return date.toString();
  }
}

export function formatTime(value: string | Date | null | undefined, locale: string): string {
  const date = value ? toDate(value) : null;
  if (!date) return '';
  try {
    return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
  } catch {
    return `${date.getHours()}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
}

/**
 * Turns a form message into something translatable. Schemas use i18n keys;
 * anything else (a library's built-in English text) becomes a generic key.
 */
export function validationKey(message: string | undefined): string | undefined {
  if (!message) return undefined;
  return /^(validation|errors)\.[a-zA-Z]+$/.test(message) ? message : 'validation.invalid';
}
