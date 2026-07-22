const TYPEQUEST_API_BASE = 'https://api.typingmaster.ai/api/v1';
const SYNC_INTERVAL_MINUTES = 60;
const STREAK_REMINDER_HOUR = 18;

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.storage.local.set({
      typequest_installed: true,
      typequest_install_date: new Date().toISOString(),
    });
  }

  createAlarms();
  updateBadge();
});

chrome.runtime.onStartup.addListener(() => {
  createAlarms();
  updateBadge();
});

function createAlarms() {
  chrome.alarms.create('daily-challenge', {
    periodInMinutes: 1440,
    delayInMinutes: 1,
  });

  chrome.alarms.create('sync-stats', {
    periodInMinutes: SYNC_INTERVAL_MINUTES,
    delayInMinutes: 5,
  });

  chrome.alarms.create('streak-reminder', {
    periodInMinutes: 1440,
    delayInMinutes: 1,
  });
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  switch (alarm.name) {
    case 'daily-challenge':
      await handleDailyChallenge();
      break;
    case 'sync-stats':
      await syncStatsWithApi();
      break;
    case 'streak-reminder':
      await handleStreakReminder();
      break;
  }
});

chrome.commands.onCommand.addListener((command) => {
  if (command === 'toggle-practice') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'toggle-practice' }).catch(() => {
        });
      }
    });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'get-stats':
      getStats(sendResponse);
      return true;
    case 'save-session':
      saveSession(message.session, sender.tab, sendResponse);
      return true;
    case 'authenticate':
      authenticateUser(message.token, sendResponse);
      return true;
    case 'logout':
      logoutUser(sendResponse);
      return true;
    case 'open-dashboard':
      openDashboard();
      sendResponse({ success: true });
      break;
  }
});

async function getStats(sendResponse) {
  try {
    const result = await chrome.storage.local.get([
      'typequest_stats',
      'typequest_daily_activity',
      'typequest_user',
    ]);

    const stats = result.typequest_stats || {
      totalSessions: 0,
      totalXp: 0,
      currentStreak: 0,
      bestWpm: 0,
    };

    const activity = result.typequest_daily_activity || {};
    const today = new Date().toISOString().split('T')[0];
    const todayStats = activity[today] || { wpm: 0, accuracy: 0, xp: 0, sessions: 0, timeSeconds: 0 };

    const user = result.typequest_user || null;

    sendResponse({ stats, todayStats, user });
  } catch (error) {
    sendResponse({ error: error.message });
  }
}

async function saveSession(session, tab, sendResponse) {
  try {
    const result = await chrome.storage.local.get([
      'typequest_stats',
      'typequest_daily_activity',
    ]);

    const stats = result.typequest_stats || {
      totalSessions: 0,
      totalTimeSeconds: 0,
      totalChars: 0,
      currentStreak: 0,
      longestStreak: 0,
      bestWpm: 0,
      bestAccuracy: 0,
      totalXp: 0,
    };

    const newStats = {
      totalSessions: stats.totalSessions + 1,
      totalTimeSeconds: stats.totalTimeSeconds + session.duration,
      totalChars: stats.totalChars + (session.charsTyped || 0),
      bestWpm: Math.max(stats.bestWpm, session.wpm),
      bestAccuracy: Math.max(stats.bestAccuracy, session.accuracy),
      totalXp: stats.totalXp + (session.xpEarned || 0),
    };

    const activity = result.typequest_daily_activity || {};
    const today = new Date().toISOString().split('T')[0];
    const todayStats = activity[today] || { wpm: 0, accuracy: 0, xp: 0, sessions: 0, timeSeconds: 0 };

    const newSessions = todayStats.sessions + 1;
    activity[today] = {
      wpm: Math.round((todayStats.wpm * todayStats.sessions + session.wpm) / newSessions),
      accuracy: Math.round((todayStats.accuracy * todayStats.sessions + session.accuracy) / newSessions),
      xp: todayStats.xp + (session.xpEarned || 0),
      sessions: newSessions,
      timeSeconds: todayStats.timeSeconds + session.duration,
    };

    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0];
    const days = Object.keys(activity).sort().reverse();
    if (days.length >= 2 && days[0] === today && days[1] === yesterday) {
      newStats.currentStreak = (stats.currentStreak || 0) + 1;
    } else if (days.length >= 1 && days[0] === today) {
      newStats.currentStreak = stats.currentStreak || 1;
    } else {
      newStats.currentStreak = 1;
    }
    newStats.longestStreak = Math.max(stats.longestStreak || 0, newStats.currentStreak);

    await chrome.storage.local.set({
      typequest_stats: newStats,
      typequest_daily_activity: activity,
    });

    updateBadge();

    const token = await getAuthToken();
    if (token && session.wpm > 0) {
      syncSessionToApi(session, token).catch(() => {});
    }

    sendResponse({ success: true, stats: newStats, todayStats: activity[today] });
  } catch (error) {
    sendResponse({ error: error.message });
  }
}

async function authenticateUser(token, sendResponse) {
  try {
    const response = await fetch(`${TYPEQUEST_API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error('Invalid token');

    const user = await response.json();
    await chrome.storage.local.set({
      typequest_user: user,
      typequest_auth_token: token,
    });

    sendResponse({ success: true, user });
  } catch (error) {
    sendResponse({ success: false, error: error.message });
  }
}

async function logoutUser(sendResponse) {
  await chrome.storage.local.remove(['typequest_user', 'typequest_auth_token']);
  sendResponse({ success: true });
}

async function getAuthToken() {
  const result = await chrome.storage.local.get('typequest_auth_token');
  return result.typequest_auth_token || null;
}

async function openDashboard() {
  const dashboardUrl = 'https://typingmaster.ai/dashboard';
  await chrome.tabs.create({ url: dashboardUrl });
}

async function handleDailyChallenge() {
  const result = await chrome.storage.local.get('typequest_user');
  const user = result.typequest_user;

  if (user) {
    const notificationId = `daily-challenge-${Date.now()}`;
    chrome.notifications.create(notificationId, {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'TypeQuest Daily Challenge',
      message: 'Your daily typing challenge is ready! Complete it to earn bonus XP.',
      buttons: [{ title: 'Start Challenge' }],
      priority: 2,
    });
  }
}

async function syncStatsWithApi() {
  const token = await getAuthToken();
  if (!token) return;

  try {
    const result = await chrome.storage.local.get([
      'typequest_stats',
      'typequest_daily_activity',
    ]);

    const response = await fetch(`${TYPEQUEST_API_BASE}/extension/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        stats: result.typequest_stats,
        dailyActivity: result.typequest_daily_activity,
        lastSync: new Date().toISOString(),
      }),
    });

    if (response.ok) {
      await chrome.storage.local.set({
        typequest_last_sync: new Date().toISOString(),
      });
    }
  } catch (error) {
    console.error('[TypeQuest] Sync failed:', error.message);
  }
}

function syncSessionToApi(session, token) {
  fetch(`${TYPEQUEST_API_BASE}/typing/results`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      wpm: session.wpm,
      accuracy: session.accuracy,
      timeSeconds: session.duration,
      charsTyped: session.charsTyped || 0,
      lessonType: 'practice',
      difficulty: 'medium',
      source: 'extension',
    }),
  }).catch(() => {});
}

async function handleStreakReminder() {
  const result = await chrome.storage.local.get([
    'typequest_stats',
    'typequest_daily_activity',
  ]);

  const stats = result.typequest_stats;
  if (!stats || stats.currentStreak === 0) return;

  const activity = result.typequest_daily_activity || {};
  const today = new Date().toISOString().split('T')[0];
  const todayActivity = activity[today];

  if (!todayActivity || todayActivity.sessions === 0) {
    const hour = new Date().getHours();
    if (hour >= STREAK_REMINDER_HOUR) {
      const notificationId = `streak-reminder-${Date.now()}`;
      chrome.notifications.create(notificationId, {
        type: 'basic',
        iconUrl: 'icons/icon128.png',
        title: 'Keep Your Streak Alive!',
        message: `You have a ${stats.currentStreak}-day streak! Do a quick typing session to keep it going.`,
        buttons: [{ title: 'Practice Now' }],
        priority: 1,
      });
    }
  }
}

async function updateBadge() {
  try {
    const result = await chrome.storage.local.get('typequest_daily_activity');
    const activity = result.typequest_daily_activity || {};
    const today = new Date().toISOString().split('T')[0];
    const todayStats = activity[today];

    if (todayStats && todayStats.sessions > 0) {
      const text = `${todayStats.sessions}`;
      chrome.action.setBadgeText({ text });
      chrome.action.setBadgeBackgroundColor({ color: '#6C5CE7' });
    } else {
      chrome.action.setBadgeText({ text: '' });
    }
  } catch {
    chrome.action.setBadgeText({ text: '' });
  }
}

chrome.notifications.onButtonClicked.addListener((notificationId, buttonIndex) => {
  if (notificationId.startsWith('daily-challenge') || notificationId.startsWith('streak-reminder')) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'start-practice' }).catch(() => {});
      }
    });
  }
});
