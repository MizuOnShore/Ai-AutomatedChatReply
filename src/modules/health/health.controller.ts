import type { Request, Response } from "express";
import { sendSuccess } from "../../core/http/api-response.js";
import { HealthService } from "../../services/health.service.js";

export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  getApiHealth = async (_request: Request, response: Response) => {
    return sendSuccess(_request, response, this.healthService.getApiHealth());
  };

  getDatabaseHealth = async (request: Request, response: Response) => {
    const health = await this.healthService.getDatabaseHealth();
    return sendSuccess(request, response, health);
  };

  getOllamaHealth = async (request: Request, response: Response) => {
    const health = await this.healthService.getOllamaHealth();
    return sendSuccess(request, response, health);
  };

  getMessengerHealth = async (request: Request, response: Response) => {
    const health = await this.healthService.getMessengerHealth();
    return sendSuccess(request, response, health);
  };
}
