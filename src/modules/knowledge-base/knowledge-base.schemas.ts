import { z } from "zod";
import { InquiryIntent, type InquiryIntentValue } from "../../types/prisma.js";

const intentValues = Object.values(InquiryIntent) as [InquiryIntentValue, ...InquiryIntentValue[]];

export const knowledgeBaseListQuerySchema = z.object({
  businessId: z.string().min(1).optional(),
  category: z.enum(intentValues).optional(),
  isActive: z.coerce.boolean().optional(),
}).strict();

export const knowledgeBaseParamsSchema = z.object({
  id: z.string().min(1),
}).strict();

export const createKnowledgeBaseBodySchema = z.object({
  businessId: z.string().min(1).optional(),
  question: z.string().trim().min(1).max(500),
  answer: z.string().trim().min(1).max(5000),
  category: z.enum(intentValues),
  tags: z.array(z.string().trim().min(1).max(60)).max(20).default([]),
  isActive: z.boolean().default(true),
}).strict();

export const updateKnowledgeBaseBodySchema = createKnowledgeBaseBodySchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  {
    message: "At least one field must be provided.",
  },
);

export type KnowledgeBaseListQuery = z.infer<typeof knowledgeBaseListQuerySchema>;
export type KnowledgeBaseParams = z.infer<typeof knowledgeBaseParamsSchema>;
export type CreateKnowledgeBaseBody = z.infer<typeof createKnowledgeBaseBodySchema>;
export type UpdateKnowledgeBaseBody = z.infer<typeof updateKnowledgeBaseBodySchema>;
