export const API_DOCS_CONFIG = {
  title: 'TypeQuest Public API',
  version: '1.0.0',
  baseUrl: '/api/v1',
  rateLimit: {
    requests: 100,
    period: '60 seconds',
    headerPrefix: 'X-RateLimit',
  },
  authentication: {
    public: 'No authentication required for public endpoints',
    authenticated: 'JWT Bearer token required for private endpoints (Authorization: Bearer <token>)',
  },
  endpoints: [
    {
      method: 'GET',
      path: '/api/v1/typing-test',
      summary: 'Get a random typing test text',
      description: 'Returns a random text for typing practice. Choose difficulty level for appropriate challenge.',
      parameters: [
        { name: 'difficulty', in: 'query', type: 'string', enum: ['easy', 'medium', 'hard'], default: 'easy', description: 'Text difficulty level' },
      ],
      responseExample: {
        text: 'The quick brown fox jumps over the lazy dog.',
        wordCount: 9,
        charCount: 44,
        difficulty: 'easy',
      },
    },
    {
      method: 'POST',
      path: '/api/v1/typing-result',
      summary: 'Submit a typing result',
      description: 'Submit typing test results for instant performance analysis and percentile ranking.',
      requestBody: {
        wpm: 'number (required) - Words per minute',
        accuracy: 'number (required) - Accuracy percentage (0-100)',
        duration: 'number (required) - Duration in seconds',
        text: 'string (required) - The text that was typed',
        charsTyped: 'number (optional) - Total characters typed',
      },
      responseExample: {
        wpm: 65,
        accuracy: 94.5,
        percentile: 'top 25%',
        message: 'You type at 65 WPM with 94.5% accuracy. Great!',
      },
    },
    {
      method: 'GET',
      path: '/api/v1/stats',
      summary: 'Global typing statistics',
      description: 'Aggregate typing statistics from all platform users.',
      responseExample: {
        totalTypingSessions: 1000000,
        averageWpm: 45,
        averageAccuracy: 92,
        fastestWpm: 250,
        totalUsers: 50000,
        lastUpdated: '2026-07-22T11:00:00.000Z',
      },
    },
    {
      method: 'GET',
      path: '/api/v1/leaderboard',
      summary: 'Public leaderboard',
      description: 'Top public leaderboard entries. Returns cached data for performance.',
      parameters: [
        { name: 'limit', in: 'query', type: 'number', default: 20, description: 'Number of entries (max 100)' },
      ],
      responseExample: {
        entries: [],
        total: 0,
      },
    },
    {
      method: 'GET',
      path: '/api/v1/health',
      summary: 'API health check',
      description: 'Health status of the API service.',
      responseExample: {
        status: 'ok',
        version: '1.0.0',
        timestamp: '2026-07-22T11:00:00.000Z',
        uptime: 3600,
      },
    },
  ],
  errorResponses: {
    400: { description: 'Bad Request - Invalid parameters' },
    404: { description: 'Not Found - Endpoint does not exist' },
    429: { description: 'Too Many Requests - Rate limit exceeded' },
    500: { description: 'Internal Server Error' },
  },
};
