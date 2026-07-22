import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate } from 'k6/metrics';
import { BASE_URL } from '../config.js';
import { registerAndLogin, randomTypingResult, authHeaders } from '../helpers.js';

const typingFailRate = new Rate('typing_failures');

export const options = {
  stages: [
    { duration: '10s', target: 5 },
    { duration: '30s', target: 30 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    typing_failures: [{ threshold: 'rate<0.05', abortOnFail: true }],
    http_req_duration: [{ threshold: 'p(95)<1000', abortOnFail: false }],
  },
};

export default function () {
  const { token, userId } = registerAndLogin();
  if (!token) {
    typingFailRate.add(1);
    return;
  }

  const headers = authHeaders(token);

  group('Typing Write Operations', () => {
    const results = [
      randomTypingResult(),
      randomTypingResult(),
      randomTypingResult(),
    ];

    for (const result of results) {
      const submitRes = http.post(
        `${BASE_URL}/typing/results`,
        JSON.stringify(result),
        headers,
      );

      const success = check(submitRes, {
        'submit result status is 200 or 201': (r) => r.status === 200 || r.status === 201,
        'submit returns data': (r) => JSON.parse(r.body).data,
      });

      typingFailRate.add(!success);
      sleep(Math.random() * 0.5 + 0.2);
    }
  });

  group('Typing Read Operations', () => {
    const readEndpoints = [
      `${BASE_URL}/typing/results`,
      `${BASE_URL}/typing/stats`,
      `${BASE_URL}/typing/weak-keys`,
      `${BASE_URL}/typing/weak-fingers`,
    ];

    for (const url of readEndpoints) {
      const res = http.get(url, headers);

      const success = check(res, {
        [`GET ${url} returns 200`]: (r) => r.status === 200,
      });

      typingFailRate.add(!success);
      sleep(0.3);
    }
  });

  group('User Stats Operations', () => {
    const statsEndpoints = [
      `${BASE_URL}/users/${userId}`,
      `${BASE_URL}/users/me`,
      `${BASE_URL}/users/profile/enhanced`,
      `${BASE_URL}/users/profile/history?limit=10`,
    ];

    for (const url of statsEndpoints) {
      const res = http.get(url, headers);

      const success = check(res, {
        [`GET ${url} returns 200`]: (r) => r.status === 200,
      });

      typingFailRate.add(!success);
      sleep(0.3);
    }
  });

  group('Mixed Read/Write', () => {
    const result = randomTypingResult();
    http.post(`${BASE_URL}/typing/results`, JSON.stringify(result), headers);

    sleep(0.3);

    const statsRes = http.get(`${BASE_URL}/typing/stats`, headers);

    const statsOk = check(statsRes, {
      'stats returned after submit': (r) => r.status === 200,
    });

    typingFailRate.add(!statsOk);

    const historyRes = http.get(`${BASE_URL}/typing/results?limit=5`, headers);

    const historyOk = check(historyRes, {
      'history returned after submit': (r) => r.status === 200,
    });

    typingFailRate.add(!historyOk);
    sleep(0.5);
  });

  group('AI Analysis Endpoints', () => {
    const aiEndpoints = [
      `${BASE_URL}/ai/coach/session`,
      `${BASE_URL}/ai/analysis/weak-keys`,
      `${BASE_URL}/ai/analysis/drills`,
      `${BASE_URL}/ai/analysis/tips`,
      `${BASE_URL}/ai/recommendations`,
      `${BASE_URL}/ai/weakness-analysis`,
      `${BASE_URL}/ai/daily-plan`,
    ];

    for (const url of aiEndpoints) {
      const res = http.get(url, headers);
      check(res, {
        [`GET ${url} returns 2xx`]: (r) => r.status >= 200 && r.status < 300,
      });
      sleep(0.2);
    }
  });
}
