import { AppError } from "../core/errors/app-error.js";
import type { MessengerWebhookEvent, MessengerWebhookPayload } from "../types/messenger.js";
import { BusinessContextService } from "./business-context.service.js";
import { MessageIntakeService } from "./message-intake.service.js";
import { MetaMessengerService } from "./channels/meta-messenger.service.js";

function extractMessageText(event: MessengerWebhookEvent) {
  const directText = event.message?.text?.trim();

  if (directText) {
    return directText;
  }

  if (event.message?.attachments?.length) {
    return `Customer sent a ${event.message.attachments[0]?.type ?? "media"} attachment.`;
  }

  return null;
}

export class MessengerWebhookService {
  constructor(
    private readonly metaMessengerService: MetaMessengerService,
    private readonly businessContextService: BusinessContextService,
    private readonly messageIntakeService: MessageIntakeService,
  ) {}

  verifyChallenge(input: {
    mode?: string;
    verifyToken?: string;
    challenge?: string;
  }) {
    return this.metaMessengerService.verifyChallenge(
      input.mode,
      input.verifyToken,
      input.challenge,
    );
  }

  async handleWebhook(input: {
    payload: MessengerWebhookPayload;
    rawBody?: string;
    signatureHeader?: string;
  }) {
    if (
      !this.metaMessengerService.validateSignature(input.rawBody, input.signatureHeader)
    ) {
      throw new AppError(
        401,
        "MESSENGER_SIGNATURE_INVALID",
        "Messenger webhook signature validation failed.",
      );
    }

    if (input.payload.object !== "page") {
      return {
        accepted: false,
        handledEvents: 0,
        ignoredEvents: 0,
      };
    }

    let handledEvents = 0;
    let ignoredEvents = 0;

    for (const entry of input.payload.entry ?? []) {
      for (const event of entry.messaging ?? []) {
        const senderId = event.sender?.id;
        const pageId = entry.id ?? event.recipient?.id;
        const messageText = extractMessageText(event);

        if (!senderId || event.message?.is_echo || !messageText) {
          ignoredEvents += 1;
          continue;
        }

        const businessId = pageId
          ? await this.businessContextService.resolveBusinessIdForMessengerPage(pageId)
          : await this.businessContextService.resolveBusinessId();

        await this.messageIntakeService.handleIncomingMessage({
          businessId,
          source: "messenger",
          customerIdentifier: senderId,
          message: messageText,
          rawPayload: {
            pageId,
            senderId,
            timestamp: event.timestamp,
            webhookEvent: event,
          },
        });

        handledEvents += 1;
      }
    }

    return {
      accepted: true,
      handledEvents,
      ignoredEvents,
    };
  }
}
