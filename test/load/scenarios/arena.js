import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate } from 'k6/metrics';
import { BASE_URL, WS_URL } from '../config.js';
import { registerAndLogin, authHeaders, randomTypingResult } from '../helpers.js';

const arenaFailRate = new Rate('arena_failures');

export const options = {
  stages: [
    { duration: '10s', target: 5 },
    { duration: '30s', target: 20 },
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    arena_failures: [{ threshold: 'rate<0.10', abortOnFail: true }],
    http_req_duration: [{ threshold: 'p(95)<2000', abortOnFail: false }],
  },
};

export default function () {
  const { token, userId } = registerAndLogin();
  if (!token) {
    arenaFailRate.add(1);
    return;
  }

  const headers = authHeaders(token);

  group('Arena Match Operations', () => {
    group('Create Match', () => {
      const matchPayload = JSON.stringify({
        type: 'race',
        maxPlayers: 4,
        duration: 60,
        title: `Load Test Race ${Date.now()}`,
      });

      const createRes = http.post(
        `${BASE_URL}/multiplayer/matches`,
        matchPayload,
        headers,
      );

      const created = check(createRes, {
        'create match returns 201': (r) => r.status === 201,
        'create match returns match id': (r) => {
          const body = JSON.parse(r.body);
          return !!(body.data?.data?.id || body.data?.id || body.id);
        },
      });

      arenaFailRate.add(!created);

      if (created) {
        const body = JSON.parse(createRes.body);
        const matchId = body.data?.data?.id || body.data?.id || body.id;

        sleep(1);

        group('Join Match', () => {
          const joinRes = http.post(
            `${BASE_URL}/multiplayer/matches/${matchId}/join`,
            null,
            headers,
          );

          const joined = check(joinRes, {
            'join match returns 200': (r) => r.status === 200,
          });

          arenaFailRate.add(!joined);
        });

        group('Get Match Details', () => {
          const getRes = http.get(
            `${BASE_URL}/multiplayer/matches/${matchId}`,
            headers,
          );

          const got = check(getRes, {
            'get match returns 200': (r) => r.status === 200,
            'get match has players': (r) => {
              const body = JSON.parse(r.body);
              return body.data?.players || body.players;
            },
          });

          arenaFailRate.add(!got);
        });

        group('Submit Race Result', () => {
          const result = randomTypingResult();
          const submitPayload = JSON.stringify({
            wpm: result.wpm,
            accuracy: result.accuracy,
            duration: result.duration,
          });

          const submitRes = http.post(
            `${BASE_URL}/multiplayer/matches/${matchId}/result`,
            submitPayload,
            headers,
          );

          const submitted = check(submitRes, {
            'submit result returns 200': (r) => r.status === 200,
          });

          arenaFailRate.add(!submitted);
        });

        sleep(0.5);

        group('Leave Match', () => {
          const leaveRes = http.post(
            `${BASE_URL}/multiplayer/matches/${matchId}/leave`,
            null,
            headers,
          );

          check(leaveRes, {
            'leave match returns 200': (r) => r.status === 200,
          });
        });
      }
    });

    sleep(1);

    group('List Matches', () => {
      const listRes = http.get(
        `${BASE_URL}/multiplayer/matches?limit=10`,
        headers,
      );

      const listed = check(listRes, {
        'list matches returns 200': (r) => r.status === 200,
        'list matches returns array': (r) => {
          const body = JSON.parse(r.body);
          return Array.isArray(body.data?.data || body.data || []);
        },
      });

      arenaFailRate.add(!listed);
    });

    group('Arena Stats', () => {
      const statsRes = http.get(`${BASE_URL}/multiplayer/stats`, headers);

      const statsOk = check(statsRes, {
        'arena stats returns 200': (r) => r.status === 200,
      });

      arenaFailRate.add(!statsOk);
    });

    group('Arena Leaderboard', () => {
      const lbRes = http.get(
        `${BASE_URL}/multiplayer/leaderboard?limit=20`,
        headers,
      );

      const lbOk = check(lbRes, {
        'arena leaderboard returns 200': (r) => r.status === 200,
      });

      arenaFailRate.add(!lbOk);
    });

    group('Match History', () => {
      const historyRes = http.get(
        `${BASE_URL}/multiplayer/history?limit=10`,
        headers,
      );

      check(historyRes, {
        'match history returns 200': (r) => r.status === 200,
      });
    });
  });
}
