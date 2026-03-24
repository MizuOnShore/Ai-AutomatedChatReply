import type { Request, Response } from "express";
import { MessengerWebhookService } from "../../services/messenger-webhook.service.js";
import type { MessengerWebhookPayload } from "../../types/messenger.js";

export class MessengerController {
  constructor(private readonly messengerWebhookService: MessengerWebhookService) {}

  verifyWebhook = async (request: Request, response: Response) => {
    const challenge = this.messengerWebhookService.verifyChallenge({
      mode: typeof request.query["hub.mode"] === "string" ? request.query["hub.mode"] : undefined,
      verifyToken:
        typeof request.query["hub.verify_token"] === "string"
          ? request.query["hub.verify_token"]
          : undefined,
      challenge:
        typeof request.query["hub.challenge"] === "string"
          ? request.query["hub.challenge"]
          : undefined,
    });

    return response.status(200).type("text/plain").send(challenge);
  };

  handleWebhook = async (
    request: Request<unknown, unknown, MessengerWebhookPayload>,
    response: Response,
  ) => {
    await this.messengerWebhookService.handleWebhook({
      payload: request.body,
      rawBody: request.rawBody,
      signatureHeader: request.header("x-hub-signature-256") ?? undefined,
    });

    return response.status(200).type("text/plain").send("EVENT_RECEIVED");
  };
}
