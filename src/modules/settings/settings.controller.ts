import type { Response } from "express";
import { sendSuccess } from "../../core/http/api-response.js";
import type { ValidatedRequest } from "../../core/http/validate-request.js";
import { BusinessContextService } from "../../services/business-context.service.js";
import { SettingsService } from "../../services/settings.service.js";
import type { UpdateSettingsBody } from "./settings.schemas.js";

export class SettingsController {
  constructor(
    private readonly businessContextService: BusinessContextService,
    private readonly settingsService: SettingsService,
  ) {}

  getSettings = async (request: ValidatedRequest, response: Response) => {
    const business = await this.businessContextService.getBusinessSnapshot(request.context.businessId);
    const settings = await this.settingsService.getSettings(business);
    const data = {
      business: {
        id: business.id,
        name: business.name,
        timezone: business.timezone,
        channels: business.channelIntegrations.map((channel) => ({
          id: channel.id,
          channelType: channel.channelType,
          isActive: channel.isActive,
        })),
      },
      settings,
    };
    return sendSuccess(request, response, data);
  };

  updateSettings = async (
    request: ValidatedRequest<UpdateSettingsBody>,
    response: Response,
  ) => {
    const business = await this.businessContextService.getBusinessSnapshot(request.context.businessId);
    const settings = await this.settingsService.updateSettings(business, request.validated.body);
    const data = {
      business: {
        id: business.id,
        name: business.name,
        timezone: business.timezone,
        channels: business.channelIntegrations.map((channel) => ({
          id: channel.id,
          channelType: channel.channelType,
          isActive: channel.isActive,
        })),
      },
      settings,
    };
    return sendSuccess(request, response, data);
  };
}
