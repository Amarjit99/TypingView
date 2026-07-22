import { group } from 'k6';
import { Rate } from 'k6/metrics';
import authScenario from './auth.js';
import apiScenario from './api.js';
import typingScenario from './typing.js';
import arenaScenario from './arena.js';
import stressScenario from './stress.js';

const suiteFailRate = new Rate('suite_failures');

export const options = {
  stages: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 20 },
    { duration: '30s', target: 50 },
    { duration: '2m', target: 50 },
    { duration: '30s', target: 100 },
    { duration: '3m', target: 100 },
    { duration: '30s', target: 0 },
  ],
  thresholds: {
    http_req_duration: [
      { threshold: 'p(95)<3000', abortOnFail: false },
      { threshold: 'p(99)<8000', abortOnFail: false },
    ],
    http_req_failed: [{ threshold: 'rate<0.10', abortOnFail: false }],
  },
  noCookiesReset: true,
};

export default function () {
  group('Full Suite', () => {
    group('1. Auth Flow', () => {
      authScenario();
    });

    group('2. API Endpoints', () => {
      apiScenario();
    });

    group('3. Typing Operations', () => {
      typingScenario();
    });

    group('4. Arena Operations', () => {
      arenaScenario();
    });

    group('5. Stress Profile', () => {
      stressScenario();
    });
  });
}
