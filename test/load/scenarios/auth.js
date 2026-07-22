import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend } from 'k6/metrics';
import { BASE_URL } from '../config.js';
import { randomEmail, randomUsername, randomPassword } from '../helpers.js';

const authFailRate = new Rate('auth_failures');
const authDuration = new Trend('auth_duration');

export const options = {
  stages: [
    { duration: '10s', target: 5 },
    { duration: '30s', target: 20 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    auth_failures: [{ threshold: 'rate<0.05', abortOnFail: true }],
    http_req_duration: [{ threshold: 'p(95)<500', abortOnFail: false }],
  },
};

export default function () {
  const params = { headers: { 'Content-Type': 'application/json' } };

  group('Auth Endpoints', () => {
    group('POST /auth/register', () => {
      const email = randomEmail();
      const username = randomUsername();
      const password = randomPassword();

      const payload = JSON.stringify({ email, username, password });
      const res = http.post(`${BASE_URL}/auth/register`, payload, params);

      const success = check(res, {
        'register status is 200 or 201': (r) => r.status === 200 || r.status === 201,
        'register returns user data': (r) => JSON.parse(r.body).data?.user || JSON.parse(r.body).data?.id,
      });

      authFailRate.add(!success);
      authDuration.add(res.timings.duration);
      sleep(1);
    });

    group('POST /auth/login', () => {
      const email = randomEmail();
      const username = randomUsername();
      const password = randomPassword();

      const registerPayload = JSON.stringify({ email, username, password });
      http.post(`${BASE_URL}/auth/register`, registerPayload, params);

      const loginPayload = JSON.stringify({ email, password });
      const res = http.post(`${BASE_URL}/auth/login`, loginPayload, params);

      const success = check(res, {
        'login status is 200': (r) => r.status === 200,
        'login returns token': (r) => {
          const body = JSON.parse(r.body);
          return !!(
            body.data?.tokens?.accessToken ||
            body.data?.accessToken ||
            body.accessToken
          );
        },
      });

      authFailRate.add(!success);
      authDuration.add(res.timings.duration);

      if (success) {
        const body = JSON.parse(res.body);
        const token = body.data?.tokens?.accessToken || body.data?.accessToken || body.accessToken;

        group('GET /auth/profile', () => {
          const authHeaders = {
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
          };
          const profileRes = http.get(`${BASE_URL}/auth/profile`, authHeaders);

          const profileOk = check(profileRes, {
            'profile status is 200': (r) => r.status === 200,
            'profile returns user': (r) => JSON.parse(r.body).data?.user || JSON.parse(r.body).user,
          });

          authFailRate.add(!profileOk);
          authDuration.add(profileRes.timings.duration);
        });
      }

      sleep(1);
    });

    group('Auth Error Handling', () => {
      const badLoginPayload = JSON.stringify({ email: 'nonexistent@test.com', password: 'WrongPass123!' });
      const badLoginRes = http.post(`${BASE_URL}/auth/login`, badLoginPayload, params);

      const badLoginOk = check(badLoginRes, {
        'invalid login returns 401': (r) => r.status === 401,
      });

      authFailRate.add(!badLoginOk);
      authDuration.add(badLoginRes.timings.duration);

      const emptyPayload = JSON.stringify({});
      const emptyRes = http.post(`${BASE_URL}/auth/register`, emptyPayload, params);

      const emptyOk = check(emptyRes, {
        'empty register returns 400': (r) => r.status === 400,
      });

      authFailRate.add(!emptyOk);
      sleep(1);
    });
  });
}
