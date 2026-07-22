import http from 'k6/http';
import { check } from 'k6';
import { BASE_URL } from './config.js';

export function randomEmail() {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return `loadtest-${id}@typequest.com`;
}

export function randomUsername() {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  return `user-${id}`;
}

export function randomPassword() {
  return 'TestPass123!';
}

export function authenticateUser(email, password) {
  const payload = JSON.stringify({ email, password });
  const params = { headers: { 'Content-Type': 'application/json' } };
  const res = http.post(`${BASE_URL}/auth/login`, payload, params);

  check(res, { 'login succeeded': (r) => r.status === 200 });

  let token = null;
  let userId = null;

  if (res.status === 200) {
    const body = JSON.parse(res.body);
    token = body.data?.tokens?.accessToken || body.data?.accessToken;
    userId = body.data?.user?.id || body.data?.id;
  }

  return { token, userId };
}

export function registerAndLogin() {
  const email = randomEmail();
  const username = randomUsername();
  const password = randomPassword();

  const registerPayload = JSON.stringify({ email, username, password });
  const params = { headers: { 'Content-Type': 'application/json' } };
  const regRes = http.post(`${BASE_URL}/auth/register`, registerPayload, params);

  if (regRes.status === 201 || regRes.status === 200) {
    return authenticateUser(email, password);
  }

  return { token: null, userId: null };
}

export function authHeaders(token) {
  return {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  };
}

export function randomTypingResult() {
  return {
    wpm: Math.floor(Math.random() * 80) + 40,
    rawWpm: Math.floor(Math.random() * 90) + 50,
    accuracy: Math.random() * 15 + 85,
    consistency: Math.random() * 20 + 80,
    duration: [15, 30, 60, 120][Math.floor(Math.random() * 4)],
    mode: ['timed', 'words', 'quote', 'code'][Math.floor(Math.random() * 4)],
    characters: {
      total: Math.floor(Math.random() * 500) + 200,
      correct: Math.floor(Math.random() * 400) + 180,
      incorrect: Math.floor(Math.random() * 20) + 1,
      missed: Math.floor(Math.random() * 10),
    },
    words: {
      total: Math.floor(Math.random() * 100) + 40,
      correct: Math.floor(Math.random() * 80) + 30,
    },
  };
}
