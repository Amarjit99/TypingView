import { Injectable, NestMiddleware, UnauthorizedException, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { config } from '../../config/app.config';

@Injectable()
export class ApiKeyMiddleware implements NestMiddleware {
  private readonly logger = new Logger(ApiKeyMiddleware.name);

  use(req: Request, _res: Response, next: NextFunction): void {
    const apiKey = req.headers['x-api-key'] as string | undefined;

    if (!apiKey || apiKey !== config.discord?.botApiKey) {
      this.logger.warn(`Invalid API key attempt from ${req.ip} for ${req.method} ${req.path}`);
      throw new UnauthorizedException('Invalid or missing API key');
    }

    next();
  }
}
