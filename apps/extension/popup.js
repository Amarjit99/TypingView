document.addEventListener('DOMContentLoaded', () => {
  initializePopup();
  setupEventListeners();
});

function initializePopup() {
  loadStats();
  loadUser();
  loadSettings();
  animateValues();
}

async function loadStats() {
  try {
    const response = await sendMessage({ action: 'get-stats' });
    if (response && response.todayStats) {
      updateStatsDisplay(response.todayStats);
    }
    if (response && response.stats && response.stats.currentStreak !== undefined) {
      document.getElementById('statStreak').textContent = response.stats.currentStreak;
    }
  } catch (error) {
    console.error('Failed to load stats:', error);
  }
}

async function loadUser() {
  try {
    const response = await sendMessage({ action: 'get-stats' });
    if (response && response.user) {
      showUserInfo(response.user);
    } else {
      showLoginPrompt();
    }
  } catch {
    showLoginPrompt();
  }
}

async function loadSettings() {
  try {
    const result = await chrome.storage.local.get('typequest_settings');
    const settings = result.typequest_settings || {
      soundEnabled: true,
      miniHudEnabled: true,
      autoActivate: false,
    };
    document.getElementById('soundToggle').checked = settings.soundEnabled;
    document.getElementById('hudToggle').checked = settings.miniHudEnabled;
    document.getElementById('autoToggle').checked = settings.autoActivate;
  } catch {
  }
}

function updateStatsDisplay(todayStats) {
  const wpmEl = document.getElementById('statWpm');
  const accuracyEl = document.getElementById('statAccuracy');
  const xpEl = document.getElementById('statXp');

  if (wpmEl) animateCounter(wpmEl, todayStats.wpm || 0);
  if (accuracyEl) animateCounter(accuracyEl, todayStats.accuracy || 0, '%');
  if (xpEl) animateCounter(xpEl, todayStats.xp || 0);
}

function animateCounter(element, target, suffix = '') {
  const start = 0;
  const duration = 800;
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(start + (target - start) * eased);
    element.textContent = current + suffix;
    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

function showUserInfo(user) {
  document.getElementById('loginPrompt').classList.add('hidden');
  document.getElementById('userInfo').classList.remove('hidden');
  document.getElementById('userName').textContent = user.username || user.displayName || 'User';
  document.getElementById('userLevel').textContent = `Level ${user.level || 1}`;
  document.getElementById('avatarInitial').textContent = (user.username || 'U')[0].toUpperCase();
}

function showLoginPrompt() {
  document.getElementById('userInfo').classList.add('hidden');
  document.getElementById('loginPrompt').classList.remove('hidden');
}

function setupEventListeners() {
  document.getElementById('startPracticeBtn').addEventListener('click', startPractice);
  document.getElementById('dashboardLink').addEventListener('click', openDashboard);
  document.getElementById('leaderboardLink').addEventListener('click', openLeaderboard);
  document.getElementById('loginBtn').addEventListener('click', handleLogin);
  document.getElementById('registerBtn').addEventListener('click', handleRegister);
  document.getElementById('logoutBtn').addEventListener('click', handleLogout);
  document.getElementById('settingsBtn').addEventListener('click', openSettings);
  document.getElementById('settingsBackBtn').addEventListener('click', closeSettings);
  document.getElementById('changelogLink').addEventListener('click', openChangelog);

  document.getElementById('soundToggle').addEventListener('change', saveSetting);
  document.getElementById('hudToggle').addEventListener('change', saveSetting);
  document.getElementById('autoToggle').addEventListener('change', saveSetting);
}

function startPractice() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.id) {
      chrome.tabs.sendMessage(tabs[0].id, { action: 'start-practice' }).catch(() => {
      });
      window.close();
    }
  });
}

function openDashboard(e) {
  e.preventDefault();
  sendMessage({ action: 'open-dashboard' });
}

function openLeaderboard(e) {
  e.preventDefault();
  chrome.tabs.create({ url: 'https://typingmaster.ai/leaderboard' });
}

function handleLogin() {
  chrome.tabs.create({ url: 'https://typingmaster.ai/login?redirect=extension' });
}

function handleRegister() {
  chrome.tabs.create({ url: 'https://typingmaster.ai/register' });
}

async function handleLogout() {
  await sendMessage({ action: 'logout' });
  showLoginPrompt();
}

function openSettings() {
  document.getElementById('settingsPanel').classList.remove('hidden');
}

function closeSettings() {
  document.getElementById('settingsPanel').classList.add('hidden');
}

function openChangelog(e) {
  e.preventDefault();
  chrome.tabs.create({ url: 'https://typingmaster.ai/changelog' });
}

async function saveSetting() {
  const settings = {
    soundEnabled: document.getElementById('soundToggle').checked,
    miniHudEnabled: document.getElementById('hudToggle').checked,
    autoActivate: document.getElementById('autoToggle').checked,
  };
  await chrome.storage.local.set({ typequest_settings: settings });
}

function animateValues() {
  const cards = document.querySelectorAll('.stat-card');
  cards.forEach((card, index) => {
    card.style.animation = `fadeIn 0.3s ease-out ${index * 0.05}s both`;
  });
}

function sendMessage(message) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(message, (response) => {
      resolve(response);
    });
  });
}

function openSettingsPage() {
  if (chrome.runtime.openOptionsPage) {
    chrome.runtime.openOptionsPage();
  } else {
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html') });
  }
}
