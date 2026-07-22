import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { MetricsService } from '../../modules/monitoring/metrics.service';

@Injectable()
export class MetricsMiddleware implements NestMiddleware {
  constructor(private readonly metricsService: MetricsService) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const { method, path } = req;
    const start = Date.now();

    res.on('finish', () => {
      const { statusCode } = res;
      const duration = (Date.now() - start) / 1000;

      this.metricsService.incrementApiRequest(method, path, statusCode);
      this.metricsService.observeApiDuration(method, path, statusCode, duration);
    });

    next();
  }
}
