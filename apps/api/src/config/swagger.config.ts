import { DocumentBuilder, SwaggerCustomOptions } from '@nestjs/swagger';

export const SWAGGER_TAGS = [
  { name: 'Auth', description: 'Authentication & authorization endpoints' },
  { name: 'Users', description: 'User profile and account management' },
  { name: 'Practice', description: 'Typing practice sessions and results' },
  { name: 'Courses', description: 'Structured learning courses and lessons' },
  { name: 'Stories', description: 'Interactive story mode' },
  { name: 'Multiplayer', description: 'Real-time typing races and tournaments' },
  { name: 'Leaderboard', description: 'Global and friends leaderboards' },
  { name: 'AI Coach', description: 'AI-powered coaching and recommendations' },
  { name: 'Achievements', description: 'Achievements, badges, and XP system' },
  { name: 'Rewards', description: 'Daily rewards and streak system' },
  { name: 'Settings', description: 'User settings and preferences' },
  { name: 'Admin', description: 'Administrative endpoints' },
  { name: 'Health', description: 'System health and monitoring' },
];

export const enhancedSwaggerConfig = new DocumentBuilder()
  .setTitle('TypingMaster AI API')
  .setDescription(
    'Enterprise-grade typing learning platform API. ' +
    'Provides endpoints for typing practice, courses, interactive stories, ' +
    'real-time multiplayer races, AI-powered coaching, achievements, and more.',
  )
  .setVersion('2.0.0')
  .setContact('TypingMaster Team', 'https://typingmaster.ai', 'support@typingmaster.ai')
  .setLicense('MIT', 'https://opensource.org/licenses/MIT')
  .setTermsOfService('https://typingmaster.ai/terms')
  .addBearerAuth(
    {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Enter your JWT access token',
    },
    'JWT-auth',
  )
  .addOAuth2({
    type: 'oauth2',
    flows: {
      authorizationCode: {
        authorizationUrl: 'https://auth.typingmaster.ai/oauth/authorize',
        tokenUrl: 'https://auth.typingmaster.ai/oauth/token',
        scopes: {
          profile: 'Access user profile',
          email: 'Access user email',
          practice: 'Access practice data',
          multiplayer: 'Access multiplayer features',
        },
      },
    },
  })
  .addServer('http://localhost:4000', 'Development server')
  .addServer('https://api-staging.typingmaster.ai', 'Staging server')
  .addServer('https://api.typingmaster.ai', 'Production server');

export const swaggerCustomOptions: SwaggerCustomOptions = {
  customSiteTitle: 'TypingMaster AI API Documentation',
  customfavIcon: '/favicon.ico',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    filter: true,
    showExtensions: true,
    showCommonExtensions: true,
    tryItOutEnabled: true,
    syntaxHighlight: {
      theme: 'monokai',
    },
    docExpansion: 'list',
    defaultModelsExpandDepth: 1,
    defaultModelExpandDepth: 1,
  },
};

export const swaggerDocumentOptions = {
  include: [],
  deepScanRoutes: true,
  operationIdFactory: (controllerKey: string, methodKey: string) => `${controllerKey}_${methodKey}`,
};
