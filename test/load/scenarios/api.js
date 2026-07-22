import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate } from 'k6/metrics';
import { BASE_URL } from '../config.js';
import { registerAndLogin } from '../helpers.js';

const apiFailRate = new Rate('api_failures');

export const options = {
  stages: [
    { duration: '10s', target: 10 },
    { duration: '30s', target: 50 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    api_failures: [{ threshold: 'rate<0.01', abortOnFail: true }],
    http_req_duration: [{ threshold: 'p(95)<200', abortOnFail: false }],
  },
};

export default function () {
  const { token, userId } = registerAndLogin();
  if (!token) {
    apiFailRate.add(1);
    return;
  }

  const headers = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  };

  group('Read Endpoints', () => {
    const endpoints = [
      { name: 'GET /users/:id/profile', url: `${BASE_URL}/users/${userId}/profile` },
      { name: 'GET /leaderboard/global/wpm', url: `${BASE_URL}/leaderboard/global/wpm` },
      { name: 'GET /leaderboard/global', url: `${BASE_URL}/leaderboard/global` },
      { name: 'GET /leaderboard/weekly', url: `${BASE_URL}/leaderboard/weekly` },
      { name: 'GET /leaderboard/monthly', url: `${BASE_URL}/leaderboard/monthly` },
      { name: 'GET /leaderboard/rank', url: `${BASE_URL}/leaderboard/rank` },
      { name: 'GET /guilds', url: `${BASE_URL}/game/guilds/leaderboard` },
      { name: 'GET /shop/items', url: `${BASE_URL}/game/shop` },
      { name: 'GET /game/inventory', url: `${BASE_URL}/game/inventory` },
      { name: 'GET /game/settings', url: `${BASE_URL}/game/settings` },
      { name: 'GET /achievements', url: `${BASE_URL}/achievements` },
      { name: 'GET /events/active', url: `${BASE_URL}/events/active` },
      { name: 'GET /notifications/unread-count', url: `${BASE_URL}/notifications/unread-count` },
    ];

    for (const endpoint of endpoints) {
      const res = http.get(endpoint.url, headers);

      const success = check(res, {
        [`${endpoint.name} status is 2xx`]: (r) => r.status >= 200 && r.status < 300,
      });

      apiFailRate.add(!success);
      sleep(0.2);
    }
  });

  group('Leaderboard with Params', () => {
    const leaderboardParams = [
      { limit: 10 },
      { limit: 50 },
      { limit: 100, type: 'wpm' },
    ];

    for (const params of leaderboardParams) {
      const qs = Object.entries(params)
        .map(([k, v]) => `${k}=${v}`)
        .join('&');
      const res = http.get(`${BASE_URL}/leaderboard/global?${qs}`, headers);

      const success = check(res, {
        'leaderboard with params returns 200': (r) => r.status === 200,
      });

      apiFailRate.add(!success);
      sleep(0.3);
    }
  });

  group('Guild Endpoints', () => {
    const guildSearch = http.get(`${BASE_URL}/game/guilds/search?q=test`, headers);
    const guildSearchOk = check(guildSearch, {
      'guild search returns 200': (r) => r.status === 200,
    });
    apiFailRate.add(!guildSearchOk);

    const myGuild = http.get(`${BASE_URL}/game/guilds/mine`, headers);
    check(myGuild, {
      'my guild returns 200': (r) => r.status === 200,
    });

    sleep(0.3);
  });

  group('User Endpoints', () => {
    const profile = http.get(`${BASE_URL}/users/me`, headers);
    const profileOk = check(profile, {
      'my profile returns 200': (r) => r.status === 200,
    });
    apiFailRate.add(!profileOk);

    const followerEndpoints = [
      `${BASE_URL}/users/me/settings`,
      `${BASE_URL}/typing/stats`,
      `${BASE_URL}/analytics/me`,
      `${BASE_URL}/game/characters/mine`,
      `${BASE_URL}/game/power-ups/mine`,
      `${BASE_URL}/game/battle-pass/my-progress`,
    ];

    for (const url of followerEndpoints) {
      const res = http.get(url, headers);
      check(res, {
        [`${url} returns 2xx`]: (r) => r.status >= 200 && r.status < 300,
      });
      sleep(0.1);
    }
  });
}
