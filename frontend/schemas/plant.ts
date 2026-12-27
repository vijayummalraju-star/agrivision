import { z } from 'zod';

/** A real calendar date written as YYYY-MM-DD that is not in the future. */
export function isValidPastDate(value: string, today: Date = new Date()): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  const real =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  if (!real) return false;
  const endOfToday = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  return date.getTime() < endOfToday;
}

export const plantSchema = z.object({
  name: z.string().trim().min(1, 'validation.plantNameRequired').max(120),
  species: z.string().max(120).optional().or(z.literal('')),
  cropType: z.string().max(60).optional().or(z.literal('')),
  plantingDate: z
    .string()
    .optional()
    .or(z.literal(''))
    .refine((value) => !value || isValidPastDate(value), 'validation.dateFormat'),
  notes: z.string().max(2000).optional().or(z.literal('')),
});

export type PlantInput = z.infer<typeof plantSchema>;
