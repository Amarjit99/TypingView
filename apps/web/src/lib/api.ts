import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken(): string | null {
  if (typeof window !== 'undefined') {
    return accessToken || localStorage.getItem('accessToken');
  }
  return null;
}

export const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const response = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
          const { accessToken: newToken, refreshToken: newRefreshToken } = response.data.data;
          setAccessToken(newToken);
          localStorage.setItem('accessToken', newToken);
          localStorage.setItem('refreshToken', newRefreshToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
      } catch {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        setAccessToken(null);
        if (typeof window !== 'undefined') {
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  },
);

export const authApi = {
  login: (data: { email: string; password: string }) => api.post('/auth/login', data),
  register: (data: { email: string; username: string; password: string; displayName?: string }) =>
    api.post('/auth/register', data),
  refresh: (refreshToken: string) => api.post('/auth/refresh', { refreshToken }),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, password: string) => api.post('/auth/reset-password', { token, password }),
  verifyEmail: (token: string) => api.post('/auth/verify-email', { token }),
};

export const typingApi = {
  submitResult: (data: any) => api.post('/typing/results', data),
  getHistory: (params?: any) => api.get('/typing/results', { params }),
  getStats: () => api.get('/typing/stats'),
  getText: (params?: any) => api.get('/typing/text', { params }),
  getWeakKeys: () => api.get('/typing/weak-keys'),
  getWeakFingers: () => api.get('/typing/weak-fingers'),
};

export const userApi = {
  getProfile: () => api.get('/users/me'),
  updateProfile: (data: any) => api.put('/users/me', data),
  getSettings: () => api.get('/users/me/settings'),
  updateSettings: (data: any) => api.put('/users/me/settings', data),
  getPublicProfile: (usernameOrId: string) => api.get(`/users/${usernameOrId}`),
  deleteAccount: () => api.delete('/users/me'),
};

export const courseApi = {
  list: (params?: any) => api.get('/courses', { params }),
  getById: (id: string) => api.get(`/courses/${id}`),
  enroll: (courseId: string) => api.post(`/courses/${courseId}/enroll`),
  getEnrollments: () => api.get('/courses/enrollments'),
  updateProgress: (enrollmentId: string, data: any) => api.put(`/courses/enrollments/${enrollmentId}`, data),
};

export const lessonApi = {
  list: (params?: any) => api.get('/lessons', { params }),
  getById: (id: string) => api.get(`/lessons/${id}`),
  getProgress: () => api.get('/lessons/progress'),
};

export const storyApi = {
  list: (params?: any) => api.get('/stories', { params }),
  getById: (id: string) => api.get(`/stories/${id}`),
  getChapter: (storyId: string, chapterNumber: number) => api.get(`/stories/${storyId}/chapters/${chapterNumber}`),
  updateProgress: (storyId: string, data: any) => api.put(`/stories/${storyId}/progress`, data),
};

export const storyCreatorApi = {
  create: (data: any) => api.post('/game/stories', data),
  getMine: () => api.get('/game/stories/mine'),
  getPublished: (params?: any) => api.get('/game/stories/published', { params }),
  getById: (id: string) => api.get(`/game/stories/${id}`),
  update: (id: string, data: any) => api.put(`/game/stories/${id}`, data),
  delete: (id: string) => api.delete(`/game/stories/${id}`),
  publish: (id: string) => api.post(`/game/stories/${id}/publish`),
  like: (id: string) => api.post(`/game/stories/${id}/like`),
  rate: (id: string, rating: number) => api.post(`/game/stories/${id}/rate`, { rating }),
  addComment: (id: string, content: string) => api.post(`/game/stories/${id}/comments`, { content }),
  incrementPlays: (id: string) => api.post(`/game/stories/${id}/plays`),
};

export const aiApi = {
  getCoachSession: () => api.get('/ai/coach/session'),
  sendMessage: (message: string) => api.post('/ai/coach/message', { message }),
  generateLesson: (data: any) => api.post('/ai/generate-lesson', data),
  getRecommendations: () => api.get('/ai/recommendations'),
  getRoadmap: () => api.get('/ai/roadmap'),
  getWeaknessAnalysis: () => api.get('/ai/weakness-analysis'),
  getProgressPrediction: () => api.get('/ai/progress-prediction'),
  getDailyPlan: () => api.get('/ai/daily-plan'),
};

export const aiAnalysisApi = {
  getWeakKeys: () => api.get('/ai/analysis/weak-keys'),
  getDrills: () => api.get('/ai/analysis/drills'),
  getTips: () => api.get('/ai/analysis/tips'),
  submitFeedback: (suggestionId: string, rating: number, comment?: string) =>
    api.post('/ai/analysis/feedback', { suggestionId, rating, comment }),
};

export const achievementApi = {
  list: () => api.get('/achievements/all'),
  getMyAchievements: () => api.get('/achievements/my'),
  getProgress: () => api.get('/achievements'),
  getById: (id: string) => api.get(`/achievements/${id}`),
  claim: (id: string) => api.post(`/achievements/${id}/claim`),
  getRecent: (limit?: number) => api.get('/achievements/recent', { params: { limit } }),
  getStats: () => api.get('/achievements/stats'),
  getBadges: () => api.get('/achievements/badges'),
  getXpHistory: (params?: any) => api.get('/achievements/xp-history', { params }),
  getLevelProgress: () => api.get('/achievements/level-progress'),
};

export const leaderboardApi = {
  getGlobal: (params?: any) => api.get('/leaderboard/global', { params }),
  getGlobalByType: (type: string, params?: any) => api.get(`/leaderboard/global/${type}`, { params }),
  getWeekly: () => api.get('/leaderboard/weekly'),
  getMonthly: () => api.get('/leaderboard/monthly'),
  getFriends: (userId?: string, params?: any) => {
    const endpoint = userId ? `/leaderboard/friends/${userId}` : '/leaderboard/friends';
    return api.get(endpoint, { params });
  },
  getRank: () => api.get('/leaderboard/rank'),
  getUserRank: (userId: string) => api.get(`/leaderboard/rank/${userId}`),
  getByClass: (characterClass: string, params?: any) => api.get(`/leaderboard/class/${characterClass}`, { params }),
  getHistory: (userId: string) => api.get(`/leaderboard/history/${userId}`),
};

export const multiplayerApi = {
  createMatch: (data: any) => api.post('/multiplayer/matches', data),
  listMatches: (params?: any) => api.get('/multiplayer/matches', { params }),
  getMatch: (id: string) => api.get(`/multiplayer/matches/${id}`),
  joinMatch: (id: string) => api.post(`/multiplayer/matches/${id}/join`),
  leaveMatch: (id: string) => api.post(`/multiplayer/matches/${id}/leave`),
  submitResult: (id: string, data: any) => api.post(`/multiplayer/matches/${id}/result`, data),
  getArenaStats: () => api.get('/multiplayer/stats'),
  getMatchHistory: (params?: any) => api.get('/multiplayer/history', { params }),
  getLeaderboard: (params?: any) => api.get('/multiplayer/leaderboard', { params }),
};

export const notificationApi = {
  list: (params?: any) => api.get('/notifications', { params }),
  getUnreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  delete: (id: string) => api.delete(`/notifications/${id}`),
  getPreferences: () => api.get('/notifications/preferences'),
  updatePreferences: (data: any) => api.put('/notifications/preferences', data),
};

export const subscriptionApi = {
  getPlans: () => api.get('/subscriptions/plans'),
  getCurrent: () => api.get('/subscriptions/current'),
  subscribe: (planId: string) => api.post('/subscriptions/subscribe', { planId }),
  cancel: () => api.post('/subscriptions/cancel'),
  upgrade: (planId: string) => api.post('/subscriptions/upgrade', { planId }),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  listUsers: (params?: any) => api.get('/admin/users', { params }),
  getUser: (id: string) => api.get(`/admin/users/${id}`),
  updateUserRole: (id: string, role: string) => api.put(`/admin/users/${id}/role`, { role }),
  banUser: (id: string) => api.post(`/admin/users/${id}/ban`),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),
  getAuditLogs: (params?: any) => api.get('/admin/audit-logs', { params }),
  getFeatureFlags: () => api.get('/admin/feature-flags'),
  updateFeatureFlag: (key: string, enabled: boolean) => api.patch(`/admin/feature-flags/${key}`, { enabled }),
  // Admin Lessons CRUD
  getLessons: (params?: any) => api.get('/admin/lessons', { params }),
  createLesson: (data: any) => api.post('/admin/lessons', data),
  updateLesson: (id: string, data: any) => api.put(`/admin/lessons/${id}`, data),
  deleteLesson: (id: string) => api.delete(`/admin/lessons/${id}`),
  // Admin Courses CRUD
  getCourses: (params?: any) => api.get('/admin/courses', { params }),
  createCourse: (data: any) => api.post('/admin/courses', data),
  updateCourse: (id: string, data: any) => api.put(`/admin/courses/${id}`, data),
  deleteCourse: (id: string) => api.delete(`/admin/courses/${id}`),
  // Admin Stories CRUD
  getStories: (params?: any) => api.get('/admin/stories', { params }),
  createStory: (data: any) => api.post('/admin/stories', data),
  updateStory: (id: string, data: any) => api.put(`/admin/stories/${id}`, data),
  deleteStory: (id: string) => api.delete(`/admin/stories/${id}`),
  // Admin Challenges CRUD
  getChallenges: (params?: any) => api.get('/admin/challenges', { params }),
  createChallenge: (data: any) => api.post('/admin/challenges', data),
  updateChallenge: (id: string, data: any) => api.put(`/admin/challenges/${id}`, data),
  deleteChallenge: (id: string) => api.delete(`/admin/challenges/${id}`),
};

export const adminAnalyticsApi = {
  getOverview: () => api.get('/admin/analytics/overview'),
  getDailyStats: (days = 30) => api.get('/admin/analytics/daily', { params: { days } }),
  getUserGrowth: (days = 30) => api.get('/admin/analytics/growth', { params: { days } }),
  getGameModes: () => api.get('/admin/analytics/game-modes'),
  getTopUsers: (limit = 10) => api.get('/admin/analytics/top-users', { params: { limit } }),
  getRevenue: (months = 6) => api.get('/admin/analytics/revenue', { params: { months } }),
  getHealth: () => api.get('/admin/analytics/health'),
};

export const analyticsApi = {
  getMyAnalytics: () => api.get('/analytics/me'),
  getMyReport: (params?: any) => api.get('/analytics/me/report', { params }),
  getMyTrends: (days?: number) => api.get('/analytics/me/trends', { params: { days } }),
  getAdminAnalytics: () => api.get('/analytics/admin'),
};

export const chatApi = {
  getConversations: () => api.get('/chat/conversations'),
  getMessages: (roomId: string) => api.get(`/chat/rooms/${roomId}/messages`),
  sendMessage: (data: any) => api.post('/chat/messages', data),
  getFriends: () => api.get('/chat/friends'),
  sendFriendRequest: (receiverId: string) => api.post('/chat/friends/requests', { receiverId }),
  acceptFriendRequest: (requestId: string) => api.put(`/chat/friends/requests/${requestId}/accept`),
};

export const contentApi = {
  getHome: () => api.get('/content/home'),
  getFeaturedLessons: () => api.get('/content/lessons/featured'),
  getFeaturedStories: () => api.get('/content/stories/featured'),
};

export const missionsApi = {
  list: (params?: any) => api.get('/missions', { params }),
  getCurrent: () => api.get('/missions/current'),
  updateProgress: (missionId: string, data: any) => api.put(`/missions/${missionId}/progress`, data),
};

export const questsApi = {
  list: (params?: any) => api.get('/quests', { params }),
  claim: (questId: string) => api.post(`/quests/${questId}/claim`),
};

export const eventsApi = {
  list: (params?: any) => api.get('/events', { params }),
  getActive: () => api.get('/events/active'),
  getUpcoming: () => api.get('/events/upcoming'),
  getById: (id: string) => api.get(`/events/${id}`),
  getDetails: (id: string) => api.get(`/events/${id}/details`),
  getRewards: (id: string) => api.get(`/events/${id}/rewards`),
  join: (id: string) => api.post(`/events/${id}/join`),
  leave: (id: string) => api.post(`/events/${id}/leave`),
  submitScore: (id: string, data: { wpm: number; accuracy: number }) => api.post(`/events/${id}/submit-score`, data),
  create: (data: any) => api.post('/events', data),
  update: (id: string, data: any) => api.put(`/events/${id}`, data),
  remove: (id: string) => api.delete(`/events/${id}`),
};

export const supportApi = {
  createTicket: (data: { subject: string; description: string; category: string; priority?: string }) =>
    api.post('/support/tickets', data),
  getTickets: () => api.get('/support/tickets'),
  getTicketById: (id: string) => api.get(`/support/tickets/${id}`),
  addMessage: (id: string, data: { message: string; attachments?: any[] }) =>
    api.post(`/support/tickets/${id}/messages`, data),
  closeTicket: (id: string) => api.put(`/support/tickets/${id}/close`),
  adminListTickets: (params?: any) => api.get('/admin/support/tickets', { params }),
  adminAssign: (id: string, assignedTo: string) => api.put(`/admin/support/tickets/${id}/assign`, { assignedTo }),
  adminUpdateStatus: (id: string, status: string) => api.put(`/admin/support/tickets/${id}/status`, { status }),
};

export const gameApi = {
  // Settings
  getSettings: () => api.get('/game/settings'),
  updateSettings: (settings: any) => api.put('/game/settings', settings),
  resetSettings: () => api.post('/game/settings/reset'),
  getDifficulty: () => api.get('/game/difficulty'),
  // Characters
  getCharacters: () => api.get('/game/characters'),
  getMyCharacter: () => api.get('/game/characters/mine'),
  selectCharacter: (classId: string) => api.post('/game/characters/select', { classId }),
  // Skins
  getSkins: (type?: string) => api.get('/game/skins', { params: { type } }),
  getMySkins: () => api.get('/game/skins/mine'),
  equipSkin: (skinId: string) => api.post('/game/skins/equip', { skinId }),
  // Power-ups
  getPowerUps: () => api.get('/game/power-ups'),
  getMyPowerUps: () => api.get('/game/power-ups/mine'),
  activatePowerUp: (powerUpId: string) => api.post('/game/power-ups/activate', { powerUpId }),
  purchasePowerUp: (powerUpId: string, quantity?: number) => api.post('/game/power-ups/purchase', { powerUpId, quantity }),
  // Shop
  getShopItems: (type?: string, rarity?: string) => api.get('/game/shop', { params: { type, rarity } }),
  getFeaturedItems: () => api.get('/game/shop/featured'),
  purchaseItem: (itemId: string) => api.post('/game/shop/purchase', { itemId }),
  // Inventory
  getInventory: () => api.get('/game/inventory'),
};

export const rewardsApi = {
  getSpinConfig: () => api.get('/rewards/spin/config'),
  spin: () => api.post('/rewards/spin'),
  getTreasureBoxes: () => api.get('/rewards/treasure-boxes'),
  openTreasureBox: (boxId: string) => api.post(`/rewards/treasure-boxes/${boxId}/open`),
  buyTreasureBox: (boxId: string) => api.post(`/rewards/treasure-boxes/${boxId}/buy`),
  getEarningsHistory: (params?: any) => api.get('/rewards/earnings', { params }),
  getRanks: () => api.get('/rewards/ranks'),
  getCurrentRank: () => api.get('/rewards/ranks/current'),
  getTitles: () => api.get('/rewards/titles'),
  equipTitle: (titleId: string) => api.post(`/rewards/titles/${titleId}/equip`),
};

export const bossApi = {
  list: () => api.get('/game/bosses'),
  getById: (id: string) => api.get(`/game/bosses/${id}`),
  startBattle: (id: string) => api.post(`/game/bosses/${id}/start`),
  submitBattle: (id: string, data: { battleId: string; wpm: number; accuracy: number; damage: number; duration?: number }) =>
    api.post(`/game/bosses/${id}/submit`, data),
  getHistory: () => api.get('/game/bosses/history'),
  getLeaderboard: (id: string) => api.get(`/game/bosses/${id}/leaderboard`),
};

export const abilityApi = {
  list: () => api.get('/game/abilities'),
  getMyAbilities: () => api.get('/game/abilities/mine'),
  activate: (abilityId: string, targetId?: string) =>
    api.post('/game/abilities/activate', { abilityId, targetId }),
  purchase: (abilityId: string) => api.post('/game/abilities/purchase', { abilityId }),
  getCooldowns: () => api.get('/game/abilities/cooldowns'),
};

export const chestApi = {
  getChests: () => api.get('/chests'),
  openChest: (chestId: string) => api.post(`/chests/${chestId}/open`),
  buyChest: (chestId: string) => api.post(`/chests/${chestId}/buy`),
  getCooldown: () => api.get('/chests/cooldown'),
  getInventory: () => api.get('/game/inventory'),
};

export const dailyRewardApi = {
  getCalendar: () => api.get('/game/daily-rewards/calendar'),
  claim: (day: number) => api.post(`/game/daily-rewards/claim/${day}`),
  claimAll: () => api.post('/game/daily-rewards/claim-all'),
};

export const leagueApi = {
  create: (data: { name: string; description: string; isPublic?: boolean }) =>
    api.post('/game/leagues', data),
  join: (code: string) => api.post('/game/leagues/join', { code }),
  leave: (id: string) => api.post(`/game/leagues/${id}/leave`),
  getMyLeagues: () => api.get('/game/leagues/mine'),
  getById: (id: string) => api.get(`/game/leagues/${id}`),
  getPublic: (limit?: number) => api.get('/game/leagues/public', { params: { limit } }),
  updateStats: (id: string, data: { wpm: number; accuracy: number; xp: number }) =>
    api.post(`/game/leagues/${id}/stats`, data),
  getLeaderboard: (id: string, seasonId?: string) =>
    api.get(`/game/leagues/${id}/leaderboard`, { params: { seasonId } }),
  createSeason: (id: string) => api.post(`/game/leagues/${id}/seasons/create`),
};

export const miniGameApi = {
  list: () => api.get('/game/mini-games'),
  start: (id: string) => api.post(`/game/mini-games/${id}/start`),
  submitScore: (id: string, data: { score: number; wpm?: number; accuracy?: number }) =>
    api.post(`/game/mini-games/${id}/submit`, data),
  getLeaderboard: (id: string, params?: any) => api.get(`/game/mini-games/${id}/leaderboard`, { params }),
  getMyScores: () => api.get('/game/mini-games/my-scores'),
};

export const battlePassApi = {
  getSeason: () => api.get('/game/battle-pass/season'),
  getMyProgress: () => api.get('/game/battle-pass/my-progress'),
  claimReward: (tier: number) => api.post(`/game/battle-pass/claim/${tier}`),
  purchasePremium: () => api.post('/game/battle-pass/purchase-premium'),
  getLeaderboard: (params?: { seasonId?: string; limit?: number }) =>
    api.get('/game/battle-pass/leaderboard', { params }),
  addXp: (amount: number) => api.post('/game/battle-pass/add-xp', { amount }),
};

export const adventureApi = {
  getMap: () => api.get('/adventure/map'),
  getStory: (id: string) => api.get(`/adventure/stories/${id}`),
  submitChapter: (chapterId: string, data: { wpm: number; accuracy: number; completed: boolean }) =>
    api.post(`/adventure/chapters/${chapterId}/submit`, data),
};

export const dailyChallengeApi = {
  getToday: () => api.get('/game/daily-challenges'),
  updateProgress: (type: string, amount: number) => api.post('/game/daily-challenges/update-progress', { type, amount }),
  claimReward: (challengeId: string) => api.post(`/game/daily-challenges/${challengeId}/claim`),
};

export const tradeApi = {
  createOffer: (data: { toUserId: string; offer: any; request: any; message?: string }) => api.post('/game/trades', data),
  acceptOffer: (offerId: string) => api.post(`/game/trades/${offerId}/accept`),
  declineOffer: (offerId: string) => api.post(`/game/trades/${offerId}/decline`),
  cancelOffer: (offerId: string) => api.post(`/game/trades/${offerId}/cancel`),
  getMyOffers: () => api.get('/game/trades'),
};

export const tournamentApi = {
  getActive: () => api.get('/game/tournaments'),
  getMy: () => api.get('/game/tournaments/my'),
  getById: (id: string) => api.get(`/game/tournaments/${id}`),
  create: (data: {
    name: string;
    description: string;
    type?: string;
    maxPlayers?: number;
    minPlayers?: number;
    entryFee?: number;
    prizeDistribution?: any[];
    rules?: any;
    startDate: string;
    registrationEnd: string;
  }) => api.post('/game/tournaments', data),
  join: (id: string) => api.post(`/game/tournaments/${id}/join`),
  leave: (id: string) => api.post(`/game/tournaments/${id}/leave`),
  start: (id: string) => api.post(`/game/tournaments/${id}/start`),
  submitResult: (matchId: string, data: { winnerId: string; player1Wpm: number; player2Wpm: number; player1Acc: number; player2Acc: number }) =>
    api.post(`/game/tournaments/matches/${matchId}/result`, data),
  getMatch: (matchId: string) => api.get(`/game/tournaments/matches/${matchId}`),
};

export const onboardingApi = {
  getStatus: () => api.get('/onboarding'),
  updateStep: (step: number) => api.post('/onboarding/step', { step }),
  complete: () => api.post('/onboarding/complete'),
  skip: () => api.post('/onboarding/skip'),
};

export const profileApi = {
  getEnhanced: () => api.get('/users/profile/enhanced'),
  getHistory: (params?: { type?: string; page?: number; limit?: number }) =>
    api.get('/users/profile/history', { params }),
};

export const guildApi = {
  create: (data: { name: string; tag: string; description: string; isOpen?: boolean; minWpm?: number; minAccuracy?: number }) =>
    api.post('/game/guilds', data),
  getMyGuild: () => api.get('/game/guilds/mine'),
  getGuild: (id: string) => api.get(`/game/guilds/${id}`),
  joinGuild: (id: string) => api.post(`/game/guilds/${id}/join`),
  leaveGuild: (id: string) => api.post(`/game/guilds/${id}/leave`),
  searchGuilds: (q: string) => api.get('/game/guilds/search', { params: { q } }),
  getLeaderboard: () => api.get('/game/guilds/leaderboard'),
  updateMemberRole: (guildId: string, userId: string, role: string) =>
    api.put(`/game/guilds/${guildId}/members/${userId}/role`, { role }),
  invitePlayer: (guildId: string, userId: string, message?: string) =>
    api.post(`/game/guilds/${guildId}/invite`, { userId, message }),
  getInvitations: () => api.get('/game/guilds/invitations'),
  respondToInvitation: (id: string, accept: boolean) =>
    api.post(`/game/guilds/invitations/${id}/respond`, { accept }),
  createBattle: (guildId: string, opponentGuildId: string, type: string) =>
    api.post(`/game/guilds/${guildId}/battle`, { opponentGuildId, type }),
};

export const socialApi = {
  createChallenge: (data: { toUserId: string; type: string; wager?: number }) =>
    api.post('/social/challenges', data),
  acceptChallenge: (id: string) => api.post(`/social/challenges/${id}/accept`),
  declineChallenge: (id: string) => api.post(`/social/challenges/${id}/decline`),
  submitChallengeResult: (id: string, data: { wpm: number; accuracy: number }) =>
    api.post(`/social/challenges/${id}/submit`, data),
  getMyChallenges: () => api.get('/social/challenges'),
  getChallengeLeaderboard: () => api.get('/social/challenges/leaderboard'),
  sendGift: (data: { toUserId: string; type: string; refId?: string; quantity?: number; message?: string }) =>
    api.post('/social/gifts', data),
  getGiftHistory: () => api.get('/social/gifts'),
  declineGift: (id: string, reason?: string) =>
    api.post(`/social/gifts/${id}/decline`, { reason }),
  compareStats: (userId: string) => api.get(`/social/compare/${userId}`),
};

export const referralApi = {
  getCode: () => api.get('/game/referral/code'),
  getStats: () => api.get('/game/referral/stats'),
  claimReward: (rewardId: string) => api.post(`/game/referral/claim/${rewardId}`),
  processReferral: (code: string) => api.post('/game/referral/process', { code }),
};

export const profileCustomizationApi = {
  getBanners: () => api.get('/game/profile/banners'),
  getFrames: () => api.get('/game/profile/frames'),
  getEquipped: () => api.get('/game/profile/equipped'),
  equipBanner: (bannerId: string) => api.post('/game/profile/banners/equip', { bannerId }),
  equipFrame: (frameId: string) => api.post('/game/profile/frames/equip', { frameId }),
};
