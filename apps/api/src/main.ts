import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';
import * as helmet from 'helmet';
import * as cookieParser from 'cookie-parser';
import * as compression from 'compression';
import * as morgan from 'morgan';
import * as Sentry from '@sentry/node';
import { ProfilingIntegration } from '@sentry/profiling-node';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { SentryGlobalFilter } from './common/filters/sentry.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { CsrfMiddleware } from './common/middleware/csrf.middleware';
import { config } from './config/app.config';
import {
  enhancedSwaggerConfig,
  swaggerCustomOptions,
  swaggerDocumentOptions,
} from './config/swagger.config';

async function bootstrap() {
  if (config.sentry?.dsn) {
    Sentry.init({
      dsn: config.sentry.dsn,
      environment: config.nodeEnv || 'development',
      integrations: [new ProfilingIntegration()],
      tracesSampleRate: config.nodeEnv === 'production' ? 0.1 : 1.0,
      profilesSampleRate: 0.1,
    });
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['log', 'error', 'warn', 'debug', 'verbose'],
    cors: {
      origin: config.cors.origins,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'X-CSRF-Token'],
    },
  });

  app.setGlobalPrefix('api/v1', { exclude: ['health'] });

  if (!config.s3.accessKeyId || !config.s3.secretAccessKey) {
    app.useStaticAssets(join(__dirname, '..', '..', 'uploads'), {
      prefix: '/uploads',
    });
  }

  app.useBodyParser('json', {
    verify: (req: any, _res: any, buf: Buffer) => {
      if (req.headers['stripe-signature']) {
        req.rawBody = buf;
      }
    },
  });

  app.use(helmet.default({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.s3.amazonaws.com', 'https://*.cloudfront.net'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        connectSrc: ["'self'", 'https://*.sentry.io', 'wss://*'],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: [],
      },
    },
    crossOriginEmbedderPolicy: false,
    strictTransportSecurity: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }));
  app.use(cookieParser());
  const csrfMiddleware = new CsrfMiddleware();
  app.use(csrfMiddleware.use.bind(csrfMiddleware));
  app.use(compression());
  app.use(morgan('combined'));

  app.useGlobalFilters(new HttpExceptionFilter(), new SentryGlobalFilter());
  app.useGlobalInterceptors(new TransformInterceptor(), new LoggingInterceptor());
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const document = SwaggerModule.createDocument(app, enhancedSwaggerConfig, swaggerDocumentOptions);
  SwaggerModule.setup('api/docs', app, document, swaggerCustomOptions);

  const port = config.port;
  await app.listen(port, '0.0.0.0');
  Logger.log(`🚀 TypingMaster AI API running on http://localhost:${port}`);
  Logger.log(`📚 Swagger docs available at http://localhost:${port}/api/docs`);
}

bootstrap();
