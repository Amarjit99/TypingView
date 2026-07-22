import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend } from 'k6/metrics';
import { BASE_URL } from '../config.js';
import { registerAndLogin, authHeaders, randomTypingResult, randomEmail, randomUsername } from '../helpers.js';

const stressFailRate = new Rate('stress_failures');
const stressDuration = new Trend('stress_duration');

const ENDPOINT_WEIGHTS = {
  auth: 0.15,
  read: 0.35,
  write: 0.25,
  arena: 0.15,
  leaderboard: 0.10,
};

export const options = {
  stages: [
    { duration: '2m', target: 100 },
    { duration: '5m', target: 500 },
    { duration: '10m', target: 500 },
    { duration: '2m', target: 0 },
  ],
  thresholds: {
    stress_failures: [{ threshold: 'rate<0.10', abortOnFail: false }],
    http_req_duration: [{ threshold: 'p(99)<5000', abortOnFail: false }],
  },
};

function pickEndpoint() {
  const rand = Math.random();
  if (rand < ENDPOINT_WEIGHTS.auth) return 'auth';
  if (rand < ENDPOINT_WEIGHTS.auth + ENDPOINT_WEIGHTS.read) return 'read';
  if (rand < ENDPOINT_WEIGHTS.auth + ENDPOINT_WEIGHTS.read + ENDPOINT_WEIGHTS.write) return 'write';
  if (rand < ENDPOINT_WEIGHTS.auth + ENDPOINT_WEIGHTS.read + ENDPOINT_WEIGHTS.write + ENDPOINT_WEIGHTS.arena) return 'arena';
  return 'leaderboard';
}

const readEndpoints = [
  '/leaderboard/global',
  '/leaderboard/global/wpm',
  '/leaderboard/weekly',
  '/leaderboard/rank',
  '/events/active',
  '/events/upcoming',
  '/game/shop',
  '/game/guilds/leaderboard',
  '/achievements',
  '/achievements/all',
  '/game/daily-challenges',
  '/game/battle-pass/season',
  '/game/mini-games',
  '/game/characters',
];

const writeEndpoints = [
  { method: 'POST', url: '/typing/results' },
  { method: 'POST', url: '/game/shop/purchase' },
  { method: 'POST', url: '/game/daily-rewards/claim/1' },
];

const arenaEndpoints = [
  '/multiplayer/matches?limit=10',
  '/multiplayer/stats',
  '/multiplayer/leaderboard',
  '/multiplayer/history',
  '/game/bosses',
];

const leaderboardEndpoints = [
  '/leaderboard/global?limit=10',
  '/leaderboard/global?limit=50',
  '/leaderboard/global?limit=100',
  '/leaderboard/global/wpm?limit=10',
  '/leaderboard/weekly',
  '/leaderboard/monthly',
];

export default function () {
  const { token, userId } = registerAndLogin();
  if (!token) {
    stressFailRate.add(1);
    return;
  }

  const headers = authHeaders(token);
  const iterations = Math.floor(Math.random() * 5) + 3;

  for (let i = 0; i < iterations; i++) {
    const endpointType = pickEndpoint();
    let res;

    switch (endpointType) {
      case 'auth': {
        const email = randomEmail();
        const username = randomUsername();

        const registerPayload = JSON.stringify({
          email,
          username,
          password: 'TestPass123!',
        });
        res = http.post(`${BASE_URL}/auth/register`, registerPayload, {
          headers: { 'Content-Type': 'application/json' },
        });
        break;
      }

      case 'read': {
        const url = readEndpoints[Math.floor(Math.random() * readEndpoints.length)];
        res = http.get(`${BASE_URL}${url}`, headers);
        break;
      }

      case 'write': {
        const endpoint = writeEndpoints[Math.floor(Math.random() * writeEndpoints.length)];
        const payload = endpoint.method === 'POST' && endpoint.url.includes('typing')
          ? JSON.stringify(randomTypingResult())
          : JSON.stringify({ itemId: 'shop-1' });
        res = http.post(`${BASE_URL}${endpoint.url}`, payload, headers);
        break;
      }

      case 'arena': {
        const url = arenaEndpoints[Math.floor(Math.random() * arenaEndpoints.length)];
        res = http.get(`${BASE_URL}${url}`, headers);
        break;
      }

      case 'leaderboard': {
        const url = leaderboardEndpoints[Math.floor(Math.random() * leaderboardEndpoints.length)];
        res = http.get(`${BASE_URL}${url}`, headers);
        break;
      }
    }

    const success = res && check(res, {
      [`${endpointType} request succeeded`]: (r) => r.status >= 200 && r.status < 500,
    });

    stressFailRate.add(!success);
    stressDuration.add(res ? res.timings.duration : 0);

    sleep(Math.random() * 1 + 0.3);
  }
}
