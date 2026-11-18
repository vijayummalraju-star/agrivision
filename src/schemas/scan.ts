import { z } from 'zod';

export const analyzeRequestSchema = z.object({
  storagePath: z.string().min(3).max(512),
  scanId: z.string().uuid().optional(),
  plantId: z.string().uuid().optional(),
  mimeType: z.string().optional(),
  userNotes: z.string().max(500).optional(),
});

export type AnalyzeRequestInput = z.infer<typeof analyzeRequestSchema>;