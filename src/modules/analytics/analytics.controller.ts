import type { Response } from "express";
import { sendSuccess } from "../../core/http/api-response.js";
import type { ValidatedRequest } from "../../core/http/validate-request.js";
import { AnalyticsService } from "../../services/analytics.service.js";

export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  getSummary = async (request: ValidatedRequest, response: Response) => {
    const data = await this.analyticsService.getSummary(request.context.businessId);
    return sendSuccess(request, response, data);
  };

  getIntentBreakdown = async (request: ValidatedRequest, response: Response) => {
    const data = await this.analyticsService.getIntentBreakdown(request.context.businessId);
    return sendSuccess(request, response, data);
  };

  getDecisionBreakdown = async (request: ValidatedRequest, response: Response) => {
    const data = await this.analyticsService.getDecisionBreakdown(request.context.businessId);
    return sendSuccess(request, response, data);
  };

  getTimeline = async (request: ValidatedRequest, response: Response) => {
    const data = await this.analyticsService.getTimeline(request.context.businessId);
    return sendSuccess(request, response, data);
  };

  getChannelBreakdown = async (request: ValidatedRequest, response: Response) => {
    const data = await this.analyticsService.getChannelBreakdown(request.context.businessId);
    return sendSuccess(request, response, data);
  };
}
