import { z } from 'zod';

export const MAX_SCAN_NOTES = 500;

export const analyzeRequestSchema = z.object({
  storagePath: z.string().min(3).max(512),
  scanId: z.string().uuid().optional(),
  plantId: z.string().uuid().optional(),
  userNotes: z.string().max(MAX_SCAN_NOTES).optional(),
  cropType: z.string().max(60).optional(),
  locale: z.enum(['en', 'te', 'hi']).optional(),
});

export type AnalyzeRequestInput = z.infer<typeof analyzeRequestSchema>;

export const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(2000).optional().or(z.literal('')),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;
