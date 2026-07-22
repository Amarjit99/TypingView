const axios = require('axios');

const API_URL = process.env.API_URL || 'http://localhost:3001';
const API_KEY = process.env.API_KEY;

const api = axios.create({
  baseURL: API_URL,
  headers: { 'x-api-key': API_KEY },
  timeout: 10000,
});

module.exports = {
  getProfile: (userId) => api.get(`/users/${userId}/profile`),
  getLeaderboard: (category, period) => api.get(`/leaderboard/global/${category}`, { params: { period } }),
  getGuild: (guildId) => api.get(`/guilds/${guildId}`),
  getDailyChallenges: (userId) => api.get(`/daily-challenges`, { params: { userId } }),
  getTournaments: () => api.get('/tournaments/active'),
  createChallenge: (data) => api.post('/challenges', data),
};
