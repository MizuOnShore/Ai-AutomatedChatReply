import crypto from "node:crypto";
import { AppError } from "../../core/errors/app-error.js";
import { env } from "../../core/config/env.js";
import type { MessengerSendApiResponse } from "../../types/messenger.js";

export interface DeliveryReceipt {
  delivered: boolean;
  provider: string;
  recipientId: string;
  externalMessageId?: string;
}

export class MetaMessengerService {
  isConfigured() {
    return Boolean(env.messenger.verifyToken && env.messenger.pageAccessToken);
  }

  assertConfigured() {
    if (!this.isConfigured()) {
      throw new AppError(
        500,
        "MESSENGER_NOT_CONFIGURED",
        "Messenger integration is not configured. Set the Meta verify token and page access token.",
      );
    }
  }

  verifyChallenge(mode?: string, verifyToken?: string, challenge?: string) {
    if (!env.messenger.verifyToken) {
      throw new AppError(
        500,
        "MESSENGER_VERIFY_TOKEN_MISSING",
        "Messenger verify token is not configured.",
      );
    }

    if (mode !== "subscribe" || verifyToken !== env.messenger.verifyToken || !challenge) {
      throw new AppError(403, "MESSENGER_VERIFICATION_FAILED", "Messenger webhook verification failed.");
    }

    return challenge;
  }

  validateSignature(rawBody: string | undefined, signatureHeader: string | undefined) {
    if (!env.messenger.appSecret) {
      return true;
    }

    if (!rawBody || !signatureHeader?.startsWith("sha256=")) {
      return false;
    }

    const expected = crypto
      .createHmac("sha256", env.messenger.appSecret)
      .update(rawBody, "utf8")
      .digest("hex");
    const actual = signatureHeader.slice("sha256=".length);

    try {
      return crypto.timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expected, "hex"));
    } catch {
      return false;
    }
  }

  async sendTextMessage(recipientId: string, text: string): Promise<DeliveryReceipt> {
    this.assertConfigured();

    const baseUrl = env.messenger.graphApiBaseUrl.replace(/\/$/, "");
    const accessToken = env.messenger.pageAccessToken;
    const endpoint = `${baseUrl}/me/messages?access_token=${encodeURIComponent(accessToken ?? "")}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        recipient: { id: recipientId },
        messaging_type: "RESPONSE",
        message: { text },
      }),
    });

    const payload = (await response.json()) as MessengerSendApiResponse;

    if (!response.ok || payload.error) {
      throw new AppError(
        502,
        "MESSENGER_SEND_FAILED",
        payload.error?.message ?? `Messenger Send API returned ${response.status}.`,
        payload.error ?? payload,
      );
    }

    return {
      delivered: true,
      provider: "meta_messenger",
      recipientId: payload.recipient_id ?? recipientId,
      externalMessageId: payload.message_id,
    };
  }

  async getHealth() {
    if (!env.messenger.pageAccessToken) {
      return {
        provider: "meta_messenger",
        available: false,
        configured: false,
        details: "Messenger page access token is not configured.",
      };
    }

    const baseUrl = env.messenger.graphApiBaseUrl.replace(/\/$/, "");
    const endpoint = `${baseUrl}/me?fields=id&access_token=${encodeURIComponent(env.messenger.pageAccessToken)}`;

    try {
      const response = await fetch(endpoint);

      return {
        provider: "meta_messenger",
        available: response.ok,
        configured: true,
        details: response.ok
          ? "Messenger Graph API responded successfully."
          : `Messenger Graph API returned ${response.status}.`,
      };
    } catch (error) {
      return {
        provider: "meta_messenger",
        available: false,
        configured: true,
        details: error instanceof Error ? error.message : "Unknown Messenger connectivity error.",
      };
    }
  }
}
