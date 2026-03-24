import type { DatabaseClient } from "../../types/prisma.js";
import { ChannelType, Prisma } from "../../types/prisma.js";

const businessSnapshotInclude = {
  settings: true,
  channelIntegrations: true,
} satisfies Prisma.BusinessInclude;

export type BusinessSnapshot = Prisma.BusinessGetPayload<{
  include: typeof businessSnapshotInclude;
}>;

export class BusinessRepository {
  constructor(private readonly prisma: DatabaseClient) {}

  async findById(id: string) {
    return this.prisma.business.findUnique({
      where: { id },
    });
  }

  async findDefaultBusiness() {
    return this.prisma.business.findFirst({
      orderBy: { createdAt: "asc" },
    });
  }

  async getBusinessSnapshot(id: string): Promise<BusinessSnapshot | null> {
    return this.prisma.business.findUnique({
      where: { id },
      include: businessSnapshotInclude,
    });
  }

  async findBusinessIdByMessengerPageId(pageId: string): Promise<string | null> {
    const rows = await this.prisma.$queryRaw<Array<{ businessId: string }>>(Prisma.sql`
      SELECT "businessId"
      FROM "ChannelIntegration"
      WHERE "channelType" = ${ChannelType.messenger}
        AND "configJson"->>'pageId' = ${pageId}
      LIMIT 1
    `);

    return rows[0]?.businessId ?? null;
  }
}
