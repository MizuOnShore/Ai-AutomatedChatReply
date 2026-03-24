import { env } from "../core/config/env.js";
import { AppError } from "../core/errors/app-error.js";
import {
  BusinessRepository,
  type BusinessSnapshot,
} from "../infrastructure/repositories/business.repository.js";

export class BusinessContextService {
  constructor(private readonly businessRepository: BusinessRepository) {}

  async resolveBusinessId(candidateId?: string): Promise<string> {
    if (candidateId) {
      const business = await this.businessRepository.findById(candidateId);

      if (!business) {
        throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found.");
      }

      return business.id;
    }

    if (env.database.defaultBusinessId) {
      const business = await this.businessRepository.findById(env.database.defaultBusinessId);

      if (business) {
        return business.id;
      }
    }

    const defaultBusiness = await this.businessRepository.findDefaultBusiness();

    if (!defaultBusiness) {
      throw new AppError(
        404,
        "BUSINESS_NOT_FOUND",
        "No business records found. Run the seed script or create a business first.",
      );
    }

    return defaultBusiness.id;
  }

  async getBusinessSnapshot(businessId: string): Promise<BusinessSnapshot> {
    const business = await this.businessRepository.getBusinessSnapshot(businessId);

    if (!business) {
      throw new AppError(404, "BUSINESS_NOT_FOUND", "Business not found.");
    }

    return business;
  }

  async resolveBusinessIdForMessengerPage(pageId: string): Promise<string> {
    const mappedBusinessId = await this.businessRepository.findBusinessIdByMessengerPageId(pageId);

    if (mappedBusinessId) {
      return mappedBusinessId;
    }

    return this.resolveBusinessId();
  }
}
