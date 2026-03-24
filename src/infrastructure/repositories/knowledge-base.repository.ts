import type { DatabaseClient, KnowledgeBaseEntry } from "../../types/prisma.js";
import { type InquiryIntentValue } from "../../types/prisma.js";

interface KnowledgeBaseFilters {
  category?: InquiryIntentValue;
  isActive?: boolean;
}

export interface KnowledgeBaseCreateInput {
  businessId: string;
  question: string;
  answer: string;
  category: InquiryIntentValue;
  tags: string[];
  isActive: boolean;
}

export interface KnowledgeBaseUpdateInput {
  question?: string;
  answer?: string;
  category?: InquiryIntentValue;
  tags?: string[];
  isActive?: boolean;
}

export class KnowledgeBaseRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async listByBusiness(
    businessId: string,
    filters: KnowledgeBaseFilters,
  ): Promise<KnowledgeBaseEntry[]> {
    return this.prisma.knowledgeBaseEntry.findMany({
      where: {
        businessId,
        category: filters.category,
        isActive: filters.isActive,
      },
      orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }],
    });
  }

  async listActiveByBusiness(businessId: string): Promise<KnowledgeBaseEntry[]> {
    return this.prisma.knowledgeBaseEntry.findMany({
      where: {
        businessId,
        isActive: true,
      },
      orderBy: { updatedAt: "desc" },
    });
  }

  async create(data: KnowledgeBaseCreateInput) {
    return this.prisma.knowledgeBaseEntry.create({
      data,
    });
  }

  async update(id: string, data: KnowledgeBaseUpdateInput) {
    return this.prisma.knowledgeBaseEntry.update({
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    return this.prisma.knowledgeBaseEntry.delete({
      where: { id },
    });
  }

  async findById(id: string) {
    return this.prisma.knowledgeBaseEntry.findUnique({
      where: { id },
    });
  }

  async findByIdForBusiness(id: string, businessId: string) {
    return this.prisma.knowledgeBaseEntry.findFirst({
      where: {
        id,
        businessId,
      },
    });
  }
}
