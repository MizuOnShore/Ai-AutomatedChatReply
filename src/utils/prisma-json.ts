import type { Prisma } from "../types/prisma.js";

export function toPrismaJson(
  value: Prisma.InputJsonValue | Record<string, unknown> | undefined,
): Prisma.InputJsonValue | undefined {
  return value as Prisma.InputJsonValue | undefined;
}
