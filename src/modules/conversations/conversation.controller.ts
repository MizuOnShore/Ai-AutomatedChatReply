import type { Response } from "express";
import { sendSuccess } from "../../core/http/api-response.js";
import type { ValidatedRequest } from "../../core/http/validate-request.js";
import { ConversationService } from "../../services/conversation.service.js";
import type {
  ConversationIdParams,
  ConversationListQuery,
  UpdateConversationStatusBody,
} from "./conversation.schemas.js";

export class ConversationController {
  constructor(private readonly conversationService: ConversationService) {}

  listConversations = async (
    request: ValidatedRequest<unknown, ConversationListQuery>,
    response: Response,
  ) => {
    const query = request.validated.query;
    const data = await this.conversationService.listConversations(request.context.businessId, {
      status: query.status,
      channelType: query.channelType,
      take: query.take,
    });

    return sendSuccess(request, response, data);
  };

  getConversation = async (
    request: ValidatedRequest<unknown, unknown, ConversationIdParams>,
    response: Response,
  ) => {
    const data = await this.conversationService.getConversationById(
      request.context.businessId,
      request.validated.params.id,
    );

    return sendSuccess(request, response, data);
  };

  getReviewQueue = async (request: ValidatedRequest, response: Response) => {
    const data = await this.conversationService.getReviewQueue(request.context.businessId);
    return sendSuccess(request, response, data);
  };

  updateStatus = async (
    request: ValidatedRequest<UpdateConversationStatusBody, unknown, ConversationIdParams>,
    response: Response,
  ) => {
    const data = await this.conversationService.updateStatus(
      request.context.businessId,
      request.validated.params.id,
      request.validated.body.status,
      request.validated.body.notes,
    );

    return sendSuccess(request, response, data);
  };
}
