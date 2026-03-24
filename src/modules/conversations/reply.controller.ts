import type { Response } from "express";
import { sendSuccess } from "../../core/http/api-response.js";
import type { ValidatedRequest } from "../../core/http/validate-request.js";
import { ReplyService } from "../../services/reply.service.js";
import type {
  ApproveReplyBody,
  ConversationIdParams,
  EditReplyBody,
  EscalateConversationBody,
  GenerateReplyBody,
} from "./conversation.schemas.js";

export class ReplyController {
  constructor(private readonly replyService: ReplyService) {}

  generateReply = async (
    request: ValidatedRequest<GenerateReplyBody, unknown, ConversationIdParams>,
    response: Response,
  ) => {
    const data = await this.replyService.generateReply(
      request.context.businessId,
      request.validated.params.id,
      request.validated.body.notes,
    );

    return sendSuccess(request, response, data);
  };

  approveReply = async (
    request: ValidatedRequest<ApproveReplyBody, unknown, ConversationIdParams>,
    response: Response,
  ) => {
    const data = await this.replyService.approveReply(
      request.context.businessId,
      request.validated.params.id,
      {
        messageId: request.validated.body.messageId,
        content: request.validated.body.content,
        notes: request.validated.body.notes,
      },
    );

    return sendSuccess(request, response, data);
  };

  editReply = async (
    request: ValidatedRequest<EditReplyBody, unknown, ConversationIdParams>,
    response: Response,
  ) => {
    const data = await this.replyService.editReply(
      request.context.businessId,
      request.validated.params.id,
      {
        content: request.validated.body.content,
        notes: request.validated.body.notes,
      },
    );

    return sendSuccess(request, response, data);
  };

  escalateConversation = async (
    request: ValidatedRequest<EscalateConversationBody, unknown, ConversationIdParams>,
    response: Response,
  ) => {
    const data = await this.replyService.escalateConversation(
      request.context.businessId,
      request.validated.params.id,
      {
        reason: request.validated.body.reason,
      },
    );

    return sendSuccess(request, response, data);
  };
}
