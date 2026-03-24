import type { Response } from "express";
import { sendSuccess } from "../../core/http/api-response.js";
import type { ValidatedRequest } from "../../core/http/validate-request.js";
import { MessageIntakeService } from "../../services/message-intake.service.js";
import type { IncomingMessageBody } from "./message.schemas.js";

export class MessageController {
  constructor(private readonly messageIntakeService: MessageIntakeService) {}

  handleIncoming = async (
    request: ValidatedRequest<IncomingMessageBody>,
    response: Response,
  ) => {
    const result = await this.messageIntakeService.handleIncomingMessage(request.validated.body);
    return sendSuccess(request, response, result);
  };
}
