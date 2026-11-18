import { z } from 'zod';

export const plantSchema = z.object({
  name: z.string().min(1, 'Plant name is required').max(120),
  species: z.string().max(120).optional().or(z.literal('')),
  notes: z.string().max(2000).optional().or(z.literal('')),
});

export type PlantInput = z.infer<typeof plantSchema>;