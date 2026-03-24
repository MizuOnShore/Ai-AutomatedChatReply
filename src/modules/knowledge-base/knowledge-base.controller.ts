import type { Response } from "express";
import { sendSuccess } from "../../core/http/api-response.js";
import type { ValidatedRequest } from "../../core/http/validate-request.js";
import { KnowledgeBaseService } from "../../services/knowledge-base.service.js";
import type {
  CreateKnowledgeBaseBody,
  KnowledgeBaseListQuery,
  KnowledgeBaseParams,
  UpdateKnowledgeBaseBody,
} from "./knowledge-base.schemas.js";

export class KnowledgeBaseController {
  constructor(private readonly knowledgeBaseService: KnowledgeBaseService) {}

  listEntries = async (
    request: ValidatedRequest<unknown, KnowledgeBaseListQuery>,
    response: Response,
  ) => {
    const { category, isActive } = request.validated.query;
    const data = await this.knowledgeBaseService.listEntries(request.context.businessId, {
      category,
      isActive,
    });

    return sendSuccess(request, response, data);
  };

  createEntry = async (
    request: ValidatedRequest<CreateKnowledgeBaseBody>,
    response: Response,
  ) => {
    const body = request.validated.body;
    const data = await this.knowledgeBaseService.createEntry({
      businessId: request.context.businessId,
      question: body.question,
      answer: body.answer,
      category: body.category,
      tags: body.tags,
      isActive: body.isActive,
    });

    return sendSuccess(request, response, data, { statusCode: 201 });
  };

  updateEntry = async (
    request: ValidatedRequest<UpdateKnowledgeBaseBody, unknown, KnowledgeBaseParams>,
    response: Response,
  ) => {
    const { id } = request.validated.params;
    const data = await this.knowledgeBaseService.updateEntry(
      id,
      request.context.businessId,
      request.validated.body,
    );

    return sendSuccess(request, response, data);
  };

  deleteEntry = async (
    request: ValidatedRequest<unknown, unknown, KnowledgeBaseParams>,
    response: Response,
  ) => {
    const data = await this.knowledgeBaseService.deleteEntry(
      request.validated.params.id,
      request.context.businessId,
    );

    return sendSuccess(request, response, data);
  };
}
