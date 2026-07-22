import { Catch, ArgumentsHost } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import * as Sentry from '@sentry/node';

@Catch()
export class SentryGlobalFilter extends BaseExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    try {
      const hub = Sentry.getCurrentHub();
      if (hub && hub.getClient()) {
        Sentry.captureException(exception);
      }
    } catch {
      // Sentry not initialized, skip
    }

    super.catch(exception, host);
  }
}
