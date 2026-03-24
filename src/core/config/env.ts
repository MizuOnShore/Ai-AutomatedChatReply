import "dotenv/config";
import { z } from "zod";

const booleanString = z
  .enum(["true", "false"])
  .optional()
  .transform((value) => value !== "false");

const envSchema = z.object({
  APP_NAME: z.string().trim().min(1).default("ai-autoanswer-api"),
  API_PREFIX: z.string().trim().min(1).default("/api"),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  JSON_BODY_LIMIT: z.string().trim().min(1).default("1mb"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1),
  DEFAULT_BUSINESS_ID: z.string().optional().transform((value) => value || undefined),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  LOG_PRETTY: booleanString,
  AI_PROVIDER: z.enum(["ollama", "mock"]).default("ollama"),
  AI_FALLBACK_TO_MOCK: booleanString,
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(12000),
  AI_MODEL: z.string().min(1).default("llama3.2:3b"),
  OLLAMA_BASE_URL: z.string().url().default("http://localhost:11434"),
  META_MESSENGER_VERIFY_TOKEN: z.string().optional().transform((value) => value || undefined),
  META_MESSENGER_PAGE_ACCESS_TOKEN: z
    .string()
    .optional()
    .transform((value) => value || undefined),
  META_MESSENGER_APP_SECRET: z.string().optional().transform((value) => value || undefined),
  META_GRAPH_API_BASE_URL: z.string().url().default("https://graph.facebook.com"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment configuration", parsedEnv.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration.");
}

const rawEnv = parsedEnv.data;

export const env = {
  app: {
    name: rawEnv.APP_NAME,
    apiPrefix: rawEnv.API_PREFIX,
    port: rawEnv.PORT,
    jsonBodyLimit: rawEnv.JSON_BODY_LIMIT,
    nodeEnv: rawEnv.NODE_ENV,
    isDevelopment: rawEnv.NODE_ENV === "development",
    isProduction: rawEnv.NODE_ENV === "production",
  },
  database: {
    url: rawEnv.DATABASE_URL,
    defaultBusinessId: rawEnv.DEFAULT_BUSINESS_ID,
  },
  logging: {
    level: rawEnv.LOG_LEVEL,
    pretty: rawEnv.LOG_PRETTY && rawEnv.NODE_ENV !== "production",
  },
  ai: {
    provider: rawEnv.AI_PROVIDER,
    fallbackToMock: rawEnv.AI_FALLBACK_TO_MOCK,
    timeoutMs: rawEnv.AI_TIMEOUT_MS,
    model: rawEnv.AI_MODEL,
    ollamaBaseUrl: rawEnv.OLLAMA_BASE_URL,
  },
  messenger: {
    verifyToken: rawEnv.META_MESSENGER_VERIFY_TOKEN,
    pageAccessToken: rawEnv.META_MESSENGER_PAGE_ACCESS_TOKEN,
    appSecret: rawEnv.META_MESSENGER_APP_SECRET,
    graphApiBaseUrl: rawEnv.META_GRAPH_API_BASE_URL,
  },
} as const;
