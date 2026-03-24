import { z } from "zod";

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const settingsQuerySchema = z.object({
  businessId: z.string().min(1).optional(),
}).strict();

export const updateSettingsBodySchema = z
  .object({
    businessId: z.string().min(1).optional(),
    autoReplyEnabled: z.boolean().optional(),
    confidenceThreshold: z.number().min(0).max(1).optional(),
    businessHoursStart: z.string().regex(timeRegex).optional(),
    businessHoursEnd: z.string().regex(timeRegex).optional(),
    timezone: z.string().trim().min(1).max(100).optional(),
    aiProvider: z.enum(["ollama", "mock"]).optional(),
    escalationRules: z.record(z.string(), z.unknown()).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).some((key) => key !== "businessId"), {
    message: "At least one settings field must be provided.",
  });

export type SettingsQuery = z.infer<typeof settingsQuerySchema>;
export type UpdateSettingsBody = z.infer<typeof updateSettingsBodySchema>;
