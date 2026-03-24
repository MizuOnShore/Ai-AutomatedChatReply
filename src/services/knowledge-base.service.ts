import {
  KnowledgeBaseRepository,
  type KnowledgeBaseCreateInput,
} from "../infrastructure/repositories/knowledge-base.repository.js";
import type { KnowledgeBaseEntry, InquiryIntentValue } from "../types/prisma.js";
import type { RelevantKnowledgeEntry } from "../types/workflow.js";
import { notFound } from "../core/errors/app-error.js";
import { extractKeywords } from "../utils/text.js";

export class KnowledgeBaseService {
  constructor(private readonly knowledgeBaseRepository: KnowledgeBaseRepository) {}

  async listEntries(
    businessId: string,
    filters: {
      category?: InquiryIntentValue;
      isActive?: boolean;
    },
  ) {
    return this.knowledgeBaseRepository.listByBusiness(businessId, filters);
  }

  async createEntry(data: KnowledgeBaseCreateInput) {
    return this.knowledgeBaseRepository.create(data);
  }

  async updateEntry(
    id: string,
    businessId: string,
    data: Partial<{
      question: string;
      answer: string;
      category: InquiryIntentValue;
      tags: string[];
      isActive: boolean;
    }>,
  ) {
    const entry = await this.knowledgeBaseRepository.findByIdForBusiness(id, businessId);

    if (!entry) {
      throw notFound("KB_ENTRY_NOT_FOUND", "Knowledge base entry not found.");
    }

    return this.knowledgeBaseRepository.update(id, data);
  }

  async deleteEntry(id: string, businessId: string) {
    const entry = await this.knowledgeBaseRepository.findByIdForBusiness(id, businessId);

    if (!entry) {
      throw notFound("KB_ENTRY_NOT_FOUND", "Knowledge base entry not found.");
    }

    return this.knowledgeBaseRepository.delete(id);
  }

  async findRelevantEntries(
    businessId: string,
    intent: InquiryIntentValue,
    message: string,
  ): Promise<RelevantKnowledgeEntry[]> {
    const entries = await this.knowledgeBaseRepository.listActiveByBusiness(businessId);
    const keywords = extractKeywords(message);

    return entries
      .map((entry) => this.rankEntry(entry, intent, keywords, message.toLowerCase()))
      .filter((entry): entry is RelevantKnowledgeEntry => entry !== null)
      .sort((left, right) => right.relevanceScore - left.relevanceScore)
      .slice(0, 5);
  }

  private rankEntry(
    entry: KnowledgeBaseEntry,
    intent: InquiryIntentValue,
    keywords: string[],
    normalizedMessage: string,
  ): RelevantKnowledgeEntry | null {
    let score = 0;

    if (entry.category === intent) {
      score += 10;
    }

    const tagMatches = entry.tags.filter((tag) =>
      keywords.some((keyword) => tag.toLowerCase().includes(keyword) || keyword.includes(tag.toLowerCase())),
    );
    score += tagMatches.length * 2;

    const searchableText = `${entry.question} ${entry.answer}`.toLowerCase();
    const textMatches = keywords.filter(
      (keyword) => searchableText.includes(keyword) || normalizedMessage.includes(keyword),
    );
    score += textMatches.length;

    if (score === 0) {
      return null;
    }

    return {
      id: entry.id,
      question: entry.question,
      answer: entry.answer,
      category: entry.category,
      tags: entry.tags,
      relevanceScore: score,
    };
  }
}
