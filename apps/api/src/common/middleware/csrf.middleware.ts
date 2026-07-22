import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

const SKIPPED_PATHS = [
  '/api/v1/auth/',
  '/api/v1/payments/webhook',
  '/payments/webhook',
  '/api/v1/upload',
  '/uploads',
];

@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  private readonly logger = new Logger(CsrfMiddleware.name);

  use(req: Request, res: Response, next: NextFunction): void {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      next();
      return;
    }

    for (const prefix of SKIPPED_PATHS) {
      if (req.path.startsWith(prefix)) {
        next();
        return;
      }
    }

    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      next();
      return;
    }

    const headerToken = req.headers['x-csrf-token'] as string | undefined;
    const cookieToken = req.cookies?.['csrf_token'] as string | undefined;

    if (!headerToken || !cookieToken || headerToken !== cookieToken) {
      this.logger.warn(`CSRF validation failed: ${req.method} ${req.path} from ${req.ip}`);
      res.status(403).json({
        statusCode: 403,
        message: 'Invalid or missing CSRF token',
        error: 'Forbidden',
      });
      return;
    }

    next();
  }
}
