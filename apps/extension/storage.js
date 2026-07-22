const TYPEQUEST_STORAGE_KEYS = {
  USER: 'typequest_user',
  STATS: 'typequest_stats',
  SETTINGS: 'typequest_settings',
  PRACTICE_SESSIONS: 'typequest_practice_sessions',
  DAILY_ACTIVITY: 'typequest_daily_activity',
  AUTH_TOKEN: 'typequest_auth_token',
};

class ExtensionStorage {
  static async get(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, (result) => {
        resolve(result);
      });
    });
  }

  static async set(data) {
    return new Promise((resolve) => {
      chrome.storage.local.set(data, () => {
        resolve();
      });
    });
  }

  static async remove(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.remove(keys, () => {
        resolve();
      });
    });
  }

  static async getUser() {
    const result = await this.get(TYPEQUEST_STORAGE_KEYS.USER);
    return result[TYPEQUEST_STORAGE_KEYS.USER] || null;
  }

  static async saveUser(user) {
    await this.set({ [TYPEQUEST_STORAGE_KEYS.USER]: user });
  }

  static async clearUser() {
    await this.remove([
      TYPEQUEST_STORAGE_KEYS.USER,
      TYPEQUEST_STORAGE_KEYS.AUTH_TOKEN,
    ]);
  }

  static async getStats() {
    const result = await this.get(TYPEQUEST_STORAGE_KEYS.STATS);
    return result[TYPEQUEST_STORAGE_KEYS.STATS] || {
      totalSessions: 0,
      totalTimeSeconds: 0,
      totalChars: 0,
      currentStreak: 0,
      longestStreak: 0,
      bestWpm: 0,
      bestAccuracy: 0,
      totalXp: 0,
    };
  }

  static async saveStats(stats) {
    const existing = await this.getStats();
    await this.set({ [TYPEQUEST_STORAGE_KEYS.STATS]: { ...existing, ...stats } });
  }

  static async getDailyActivity() {
    const result = await this.get(TYPEQUEST_STORAGE_KEYS.DAILY_ACTIVITY);
    const today = new Date().toISOString().split('T')[0];
    const activity = result[TYPEQUEST_STORAGE_KEYS.DAILY_ACTIVITY] || {};
    if (!activity[today]) {
      activity[today] = { wpm: 0, accuracy: 0, xp: 0, sessions: 0, timeSeconds: 0 };
    }
    return activity;
  }

  static async updateDailyActivity(updates) {
    const activity = await this.getDailyActivity();
    const today = new Date().toISOString().split('T')[0];
    activity[today] = { ...activity[today], ...updates };
    await this.set({ [TYPEQUEST_STORAGE_KEYS.DAILY_ACTIVITY]: activity });
  }

  static async getTodayStats() {
    const activity = await this.getDailyActivity();
    const today = new Date().toISOString().split('T')[0];
    return activity[today] || { wpm: 0, accuracy: 0, xp: 0, sessions: 0, timeSeconds: 0 };
  }

  static async getSettings() {
    const result = await this.get(TYPEQUEST_STORAGE_KEYS.SETTINGS);
    return result[TYPEQUEST_STORAGE_KEYS.SETTINGS] || {
      soundEnabled: true,
      miniHudEnabled: true,
      autoActivate: false,
      theme: 'dark',
    };
  }

  static async saveSettings(settings) {
    const existing = await this.getSettings();
    await this.set({ [TYPEQUEST_STORAGE_KEYS.SETTINGS]: { ...existing, ...settings } });
  }

  static async getAuthToken() {
    const result = await this.get(TYPEQUEST_STORAGE_KEYS.AUTH_TOKEN);
    return result[TYPEQUEST_STORAGE_KEYS.AUTH_TOKEN] || null;
  }

  static async saveAuthToken(token) {
    await this.set({ [TYPEQUEST_STORAGE_KEYS.AUTH_TOKEN]: token });
  }

  static async addPracticeSession(session) {
    const result = await this.get(TYPEQUEST_STORAGE_KEYS.PRACTICE_SESSIONS);
    const sessions = result[TYPEQUEST_STORAGE_KEYS.PRACTICE_SESSIONS] || [];
    sessions.push({
      ...session,
      timestamp: new Date().toISOString(),
    });
    await this.set({ [TYPEQUEST_STORAGE_KEYS.PRACTICE_SESSIONS]: sessions });

    const stats = await this.getStats();
    const todayStats = await this.getTodayStats();
    const streak = await this.updateStreak(stats);

    const newBestWpm = Math.max(stats.bestWpm, session.wpm);
    const newBestAccuracy = Math.max(stats.bestAccuracy, session.accuracy);

    await this.saveStats({
      totalSessions: stats.totalSessions + 1,
      totalTimeSeconds: stats.totalTimeSeconds + session.duration,
      totalChars: stats.totalChars + session.charsTyped,
      currentStreak: streak,
      longestStreak: Math.max(stats.longestStreak, streak),
      bestWpm: newBestWpm,
      bestAccuracy: newBestAccuracy,
      totalXp: stats.totalXp + (session.xpEarned || 0),
    });

    await this.updateDailyActivity({
      sessions: todayStats.sessions + 1,
      wpm: Math.round((todayStats.wpm * todayStats.sessions + session.wpm) / (todayStats.sessions + 1)),
      accuracy: Math.round((todayStats.accuracy * todayStats.sessions + session.accuracy) / (todayStats.sessions + 1)),
      xp: todayStats.xp + (session.xpEarned || 0),
      timeSeconds: todayStats.timeSeconds + session.duration,
    });
  }

  static async updateStreak(stats) {
    const activity = await this.getDailyActivity();
    const dates = Object.keys(activity).sort().reverse();
    if (dates.length === 0) return 1;

    const today = new Date().toISOString().split('T')[0];
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];

    if (dates[0] === today) {
      if (dates.length > 1 && dates[1] === yesterday) {
        return stats.currentStreak + 1;
      }
      return stats.currentStreak || 1;
    }
    return stats.currentStreak || 1;
  }

  static async clearAll() {
    await this.remove(Object.values(TYPEQUEST_STORAGE_KEYS));
  }
}
