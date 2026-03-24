import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  AnalyticsEventType,
  ChannelType,
  ConversationPriority,
  ConversationStatus,
  DecisionType,
  InquiryIntent,
  PrismaClient,
  SenderType,
} from "../generated/prisma/client.js";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL ?? "",
});

const prisma = new PrismaClient({ adapter });

async function main() {
  const businessName = "Cornerstone Crafts & Essentials";
  const existingBusiness = await prisma.business.findFirst({
    where: { name: businessName },
    select: { id: true },
  });

  const business =
    existingBusiness ??
    (await prisma.business.create({
      data: {
        name: businessName,
        timezone: "Asia/Manila",
      },
      select: { id: true },
    }));

  await prisma.analyticsEvent.deleteMany({ where: { businessId: business.id } });
  await prisma.aiGenerationLog.deleteMany({
    where: { conversation: { businessId: business.id } },
  });
  await prisma.automationDecision.deleteMany({
    where: { conversation: { businessId: business.id } },
  });
  await prisma.inquiryClassification.deleteMany({
    where: { conversation: { businessId: business.id } },
  });
  await prisma.message.deleteMany({
    where: { conversation: { businessId: business.id } },
  });
  await prisma.conversation.deleteMany({ where: { businessId: business.id } });
  await prisma.channelIntegration.deleteMany({ where: { businessId: business.id } });
  await prisma.knowledgeBaseEntry.deleteMany({ where: { businessId: business.id } });

  await prisma.systemSetting.upsert({
    where: { businessId: business.id },
    update: {
      autoReplyEnabled: true,
      confidenceThreshold: 0.74,
      businessHoursStart: "09:00",
      businessHoursEnd: "18:00",
      timezone: "Asia/Manila",
      aiProvider: "ollama",
      escalationRules: {
        escalateIntents: ["complaint", "refund_request"],
        reviewIntents: ["order_issue"],
      },
    },
    create: {
      businessId: business.id,
      autoReplyEnabled: true,
      confidenceThreshold: 0.74,
      businessHoursStart: "09:00",
      businessHoursEnd: "18:00",
      timezone: "Asia/Manila",
      aiProvider: "ollama",
      escalationRules: {
        escalateIntents: ["complaint", "refund_request"],
        reviewIntents: ["order_issue"],
      },
    },
  });

  await prisma.channelIntegration.createMany({
    data: [
      {
        businessId: business.id,
        channelType: ChannelType.messenger,
        isActive: true,
        configJson: { pageId: "msme-fb-page", mocked: true },
      },
      {
        businessId: business.id,
        channelType: ChannelType.instagram,
        isActive: true,
        configJson: { accountId: "msme-ig-account", mocked: true },
      },
      {
        businessId: business.id,
        channelType: ChannelType.website_chat,
        isActive: true,
        configJson: { widgetId: "website-widget", mocked: true },
      },
    ],
  });

  await prisma.knowledgeBaseEntry.createMany({
    data: [
      {
        businessId: business.id,
        question: "Do you have soy candles available this week?",
        answer:
          "Yes, our soy candles are usually available in vanilla, citrus, and linen scents. Current stock is confirmed daily.",
        category: InquiryIntent.product_availability,
        tags: ["candles", "stock", "available", "inventory"],
      },
      {
        businessId: business.id,
        question: "How much are your handmade gift bundles?",
        answer:
          "Gift bundles start at PHP 499 and vary based on the contents. Custom bundles can be quoted within business hours.",
        category: InquiryIntent.pricing,
        tags: ["price", "pricing", "bundle", "cost"],
      },
      {
        businessId: business.id,
        question: "Where is your store located?",
        answer:
          "We are located at Unit 4, Riverside Market, Marikina City. Pickup is available from 9:00 AM to 6:00 PM.",
        category: InquiryIntent.store_location,
        tags: ["location", "address", "pickup", "store"],
      },
      {
        businessId: business.id,
        question: "My order is delayed, what should I do?",
        answer:
          "Please share your order number so our team can investigate the delivery status and update you as soon as possible.",
        category: InquiryIntent.order_issue,
        tags: ["order", "delayed", "tracking", "issue"],
      },
      {
        businessId: business.id,
        question: "How do refunds work?",
        answer:
          "Refund requests are reviewed manually. Please provide your order number, issue details, and proof if available.",
        category: InquiryIntent.refund_request,
        tags: ["refund", "return", "money back"],
      },
      {
        businessId: business.id,
        question: "Hello",
        answer:
          "Hello. Thanks for reaching out to Cornerstone Crafts & Essentials. How can we help you today?",
        category: InquiryIntent.greeting,
        tags: ["hello", "hi", "good morning"],
      },
    ],
  });

  const pricingConversation = await prisma.conversation.create({
    data: {
      businessId: business.id,
      channelType: ChannelType.website_chat,
      customerName: "Mia Santos",
      customerIdentifier: "website:mia.santos",
      status: ConversationStatus.auto_replied,
      lastIntent: InquiryIntent.pricing,
      priority: ConversationPriority.low,
      messages: {
        create: [
          {
            senderType: SenderType.customer,
            content: "Hi, how much is your gift bundle set?",
            rawPayloadJson: { source: "website_chat", mock: true },
          },
          {
            senderType: SenderType.ai,
            content:
              "Hello Mia. Our handmade gift bundles start at PHP 499, and custom sets can be quoted during business hours.",
            isDraft: false,
            metadataJson: { provider: "seed", autoSent: true },
          },
        ],
      },
      classifications: {
        create: {
          intent: InquiryIntent.pricing,
          confidence: 0.92,
          reasoning: "Matched keywords: how much, price, bundle.",
        },
      },
      automationDecisions: {
        create: {
          decisionType: DecisionType.auto_reply,
          aiConfidence: 0.92,
          wasAutoSent: true,
          ruleMatched: "safe_intent_auto_reply",
          notes: "Pricing inquiry safely auto-replied.",
          processingTimeMs: 1120,
        },
      },
      aiGenerationLogs: {
        create: {
          provider: "mock",
          model: "seed",
          prompt: "Seeded pricing prompt",
          rawResponse: "Seeded pricing response",
          cleanedReply:
            "Hello Mia. Our handmade gift bundles start at PHP 499, and custom sets can be quoted during business hours.",
          latencyMs: 320,
          wasFallback: true,
          success: true,
        },
      },
    },
    select: { id: true },
  });

  const orderIssueConversation = await prisma.conversation.create({
    data: {
      businessId: business.id,
      channelType: ChannelType.messenger,
      customerName: "Jordan Lee",
      customerIdentifier: "messenger:jordan.lee",
      status: ConversationStatus.pending_review,
      lastIntent: InquiryIntent.order_issue,
      priority: ConversationPriority.high,
      messages: {
        create: [
          {
            senderType: SenderType.customer,
            content: "My package still hasn't arrived and the rider never called.",
            rawPayloadJson: { source: "messenger", mock: true },
          },
          {
            senderType: SenderType.ai,
            content:
              "Thanks for reporting this. Please share your order number so we can check the delivery status for you.",
            isDraft: true,
            metadataJson: { provider: "seed", autoSent: false },
          },
        ],
      },
      classifications: {
        create: {
          intent: InquiryIntent.order_issue,
          confidence: 0.86,
          reasoning: "Matched keywords: package, arrived, rider.",
        },
      },
      automationDecisions: {
        create: {
          decisionType: DecisionType.pending_review,
          aiConfidence: 0.86,
          wasAutoSent: false,
          ruleMatched: "review_intent_order_issue",
          notes: "Order issues require human review.",
          processingTimeMs: 1540,
        },
      },
      aiGenerationLogs: {
        create: {
          provider: "mock",
          model: "seed",
          prompt: "Seeded order issue prompt",
          rawResponse: "Seeded order issue response",
          cleanedReply:
            "Thanks for reporting this. Please share your order number so we can check the delivery status for you.",
          latencyMs: 350,
          wasFallback: true,
          success: true,
        },
      },
    },
    select: { id: true },
  });

  const complaintConversation = await prisma.conversation.create({
    data: {
      businessId: business.id,
      channelType: ChannelType.instagram,
      customerName: "Rina Cruz",
      customerIdentifier: "instagram:rina.cruz",
      status: ConversationStatus.escalated,
      lastIntent: InquiryIntent.complaint,
      priority: ConversationPriority.urgent,
      messages: {
        create: [
          {
            senderType: SenderType.customer,
            content: "The item I received is damaged and I'm really disappointed.",
            rawPayloadJson: { source: "instagram", mock: true },
          },
          {
            senderType: SenderType.ai,
            content:
              "I'm sorry to hear that. Please share your order number and a photo of the item so our support team can review it.",
            isDraft: true,
            metadataJson: { provider: "seed", autoSent: false },
          },
          {
            senderType: SenderType.system,
            content: "Conversation escalated to human review due to complaint intent.",
            metadataJson: { reason: "complaint" },
          },
        ],
      },
      classifications: {
        create: {
          intent: InquiryIntent.complaint,
          confidence: 0.94,
          reasoning: "Matched keywords: damaged, disappointed.",
        },
      },
      automationDecisions: {
        create: {
          decisionType: DecisionType.escalated,
          aiConfidence: 0.94,
          wasAutoSent: false,
          ruleMatched: "high_risk_complaint_escalation",
          notes: "Complaints are escalated immediately.",
          processingTimeMs: 1670,
        },
      },
      aiGenerationLogs: {
        create: {
          provider: "mock",
          model: "seed",
          prompt: "Seeded complaint prompt",
          rawResponse: "Seeded complaint response",
          cleanedReply:
            "I'm sorry to hear that. Please share your order number and a photo of the item so our support team can review it.",
          latencyMs: 360,
          wasFallback: true,
          success: true,
        },
      },
    },
    select: { id: true },
  });

  await prisma.analyticsEvent.createMany({
    data: [
      {
        businessId: business.id,
        conversationId: pricingConversation.id,
        eventType: AnalyticsEventType.inquiry_received,
        eventValue: 1,
        metadataJson: { intent: InquiryIntent.pricing },
      },
      {
        businessId: business.id,
        conversationId: pricingConversation.id,
        eventType: AnalyticsEventType.automation_decision,
        eventValue: 1,
        metadataJson: { decisionType: DecisionType.auto_reply, processingTimeMs: 1120 },
      },
      {
        businessId: business.id,
        conversationId: orderIssueConversation.id,
        eventType: AnalyticsEventType.inquiry_received,
        eventValue: 1,
        metadataJson: { intent: InquiryIntent.order_issue },
      },
      {
        businessId: business.id,
        conversationId: orderIssueConversation.id,
        eventType: AnalyticsEventType.automation_decision,
        eventValue: 1,
        metadataJson: { decisionType: DecisionType.pending_review, processingTimeMs: 1540 },
      },
      {
        businessId: business.id,
        conversationId: complaintConversation.id,
        eventType: AnalyticsEventType.inquiry_received,
        eventValue: 1,
        metadataJson: { intent: InquiryIntent.complaint },
      },
      {
        businessId: business.id,
        conversationId: complaintConversation.id,
        eventType: AnalyticsEventType.conversation_escalated,
        eventValue: 1,
        metadataJson: { decisionType: DecisionType.escalated, processingTimeMs: 1670 },
      },
    ],
  });

  console.log(`Seeded business ${business.id}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
