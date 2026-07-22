(() => {
  'use strict';

  let practiceOverlay = null;
  let isPracticeActive = false;
  let miniHud = null;
  let typequestIcon = null;
  let settings = { soundEnabled: true, miniHudEnabled: true, autoActivate: false };

  function init() {
    loadSettings();
    injectTypeQuestIcon();
    injectMiniHud();

    window.addEventListener('keydown', handleKeydown);

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      switch (message.action) {
        case 'start-practice':
        case 'toggle-practice':
          togglePractice();
          sendResponse({ success: true });
          break;
        case 'update-settings':
          if (message.settings) {
            settings = { ...settings, ...message.settings };
            if (!settings.miniHudEnabled && miniHud) {
              miniHud.style.display = 'none';
            } else if (settings.miniHudEnabled && miniHud) {
              miniHud.style.display = 'flex';
            }
          }
          sendResponse({ success: true });
          break;
      }
    });
  }

  async function loadSettings() {
    try {
      const result = await chrome.storage.local.get('typequest_settings');
      if (result.typequest_settings) {
        settings = { ...settings, ...result.typequest_settings };
      }
    } catch {
    }
  }

  function handleKeydown(e) {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'p' || e.key === 'P')) {
      e.preventDefault();
      e.stopPropagation();
      togglePractice();
    }

    if (e.key === 'Escape' && isPracticeActive && practiceOverlay) {
      practiceOverlay.dispatchEvent(new CustomEvent('practice-escape'));
    }
  }

  function togglePractice() {
    if (isPracticeActive) {
      closePractice();
    } else {
      openPractice();
    }
  }

  function openPractice() {
    if (practiceOverlay) {
      practiceOverlay.style.display = 'flex';
      isPracticeActive = true;
      return;
    }

    injectPracticeOverlay();
    isPracticeActive = true;

    if (miniHud) {
      miniHud.style.display = 'none';
    }
  }

  function closePractice() {
    if (practiceOverlay) {
      practiceOverlay.style.display = 'none';
    }
    isPracticeActive = false;

    if (miniHud && settings.miniHudEnabled) {
      miniHud.style.display = 'flex';
    }
  }

  function injectTypeQuestIcon() {
    typequestIcon = document.createElement('div');
    typequestIcon.id = 'typequest-icon';
    typequestIcon.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
        <rect width="28" height="28" rx="6" fill="#6C5CE7"/>
        <path d="M7 14L11 18L21 10" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
    Object.assign(typequestIcon.style, {
      position: 'fixed',
      bottom: '16px',
      right: '16px',
      width: '40px',
      height: '40px',
      background: '#1C1C3A',
      border: '1px solid rgba(108, 92, 231, 0.3)',
      borderRadius: '10px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      cursor: 'pointer',
      zIndex: '2147483646',
      boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
      transition: 'transform 0.2s, box-shadow 0.2s',
      opacity: '0',
    });

    typequestIcon.addEventListener('mouseenter', () => {
      typequestIcon.style.transform = 'scale(1.1)';
      typequestIcon.style.boxShadow = '0 6px 20px rgba(108, 92, 231, 0.4)';
    });

    typequestIcon.addEventListener('mouseleave', () => {
      typequestIcon.style.transform = 'scale(1)';
      typequestIcon.style.boxShadow = '0 4px 16px rgba(0,0,0,0.4)';
    });

    typequestIcon.addEventListener('click', togglePractice);

    document.body.appendChild(typequestIcon);

    requestAnimationFrame(() => {
      typequestIcon.style.transition = 'opacity 0.3s, transform 0.2s, box-shadow 0.2s';
      typequestIcon.style.opacity = '1';
    });
  }

  function injectMiniHud() {
    miniHud = document.createElement('div');
    miniHud.id = 'typequest-hud';
    miniHud.innerHTML = `
      <div class="hud-header">
        <span class="hud-title">TypeQuest</span>
      </div>
      <div class="hud-stats">
        <div class="hud-stat">
          <span class="hud-stat-value" id="hud-wpm">0</span>
          <span class="hud-stat-label">WPM</span>
        </div>
        <div class="hud-stat">
          <span class="hud-stat-value" id="hud-accuracy">0%</span>
          <span class="hud-stat-label">ACC</span>
        </div>
        <div class="hud-stat">
          <span class="hud-stat-value" id="hud-progress">0%</span>
          <span class="hud-stat-label">DONE</span>
        </div>
      </div>
    `;

    const style = document.createElement('style');
    style.textContent = `
      #typequest-hud {
        position: fixed;
        bottom: 16px;
        left: 16px;
        background: rgba(13, 13, 26, 0.95);
        border: 1px solid rgba(108, 92, 231, 0.3);
        border-radius: 10px;
        padding: 10px 14px;
        z-index: 2147483646;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        box-shadow: 0 4px 16px rgba(0,0,0,0.4);
        backdrop-filter: blur(8px);
        min-width: 140px;
        display: none;
        user-select: none;
      }
      .hud-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 6px;
        padding-bottom: 6px;
        border-bottom: 1px solid rgba(108, 92, 231, 0.15);
      }
      .hud-title {
        font-size: 11px;
        font-weight: 700;
        color: #6C5CE7;
        text-transform: uppercase;
        letter-spacing: 1px;
      }
      .hud-stats {
        display: flex;
        gap: 12px;
      }
      .hud-stat {
        text-align: center;
      }
      .hud-stat-value {
        display: block;
        font-size: 16px;
        font-weight: 700;
        color: #E8E8F0;
        line-height: 1.2;
      }
      .hud-stat-label {
        display: block;
        font-size: 9px;
        color: #6C6C8A;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-top: 1px;
      }
      #hud-wpm { color: #6C5CE7; }
      #hud-accuracy { color: #00D68F; }
      #hud-progress { color: #FFB84D; }
    `;

    document.head.appendChild(style);
    document.body.appendChild(miniHud);

    if (settings.miniHudEnabled) {
      miniHud.style.display = 'flex';
    }
  }

  function updateMiniHud(wpm, accuracy, progress) {
    if (!miniHud) return;
    const wpmEl = miniHud.querySelector('#hud-wpm');
    const accEl = miniHud.querySelector('#hud-accuracy');
    const progEl = miniHud.querySelector('#hud-progress');
    if (wpmEl) wpmEl.textContent = Math.round(wpm);
    if (accEl) accEl.textContent = `${Math.round(accuracy)}%`;
    if (progEl) progEl.textContent = `${Math.round(progress)}%`;
  }

  function injectPracticeOverlay() {
    const overlay = document.createElement('div');
    overlay.id = 'typequest-practice-overlay';
    overlay.innerHTML = `
      <div class="tq-overlay-backdrop"></div>
      <div class="tq-overlay-panel">
        <div class="tq-panel-header">
          <div class="tq-panel-title">
            <svg width="18" height="18" viewBox="0 0 28 28" fill="none">
              <rect width="28" height="28" rx="6" fill="#6C5CE7"/>
              <path d="M7 14L11 18L21 10" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>TypeQuest Practice</span>
          </div>
          <div class="tq-panel-controls">
            <button class="tq-btn-icon" id="tq-minimize" title="Minimize">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M2 7h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
            <button class="tq-btn-icon" id="tq-close" title="Close">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
              </svg>
            </button>
          </div>
        </div>
        <div class="tq-panel-body">
          <div class="tq-session-stats">
            <div class="tq-session-stat">
              <span class="tq-stat-value" id="tq-live-wpm">0</span>
              <span class="tq-stat-label">WPM</span>
            </div>
            <div class="tq-stat-divider"></div>
            <div class="tq-session-stat">
              <span class="tq-stat-value" id="tq-live-accuracy">100%</span>
              <span class="tq-stat-label">Accuracy</span>
            </div>
            <div class="tq-stat-divider"></div>
            <div class="tq-session-stat">
              <span class="tq-stat-value" id="tq-live-timer">0:00</span>
              <span class="tq-stat-label">Time</span>
            </div>
            <div class="tq-stat-divider"></div>
            <div class="tq-session-stat">
              <span class="tq-stat-value" id="tq-live-chars">0/0</span>
              <span class="tq-stat-label">Chars</span>
            </div>
          </div>
          <div class="tq-text-display" id="tq-text-display">
            <div class="tq-text-content" id="tq-text-content"></div>
          </div>
          <div class="tq-input-area">
            <textarea class="tq-textarea" id="tq-textarea" placeholder="Start typing here..." autofocus spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"></textarea>
          </div>
          <div class="tq-controls">
            <button class="tq-btn tq-btn-secondary" id="tq-new-text">New Text</button>
            <button class="tq-btn tq-btn-secondary" id="tq-difficulty-btn">Medium</button>
            <div class="tq-difficulty-menu hidden" id="tq-difficulty-menu">
              <button class="tq-difficulty-option" data-difficulty="easy">Easy</button>
              <button class="tq-difficulty-option" data-difficulty="medium">Medium</button>
              <button class="tq-difficulty-option" data-difficulty="hard">Hard</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const styles = document.createElement('style');
    styles.textContent = getOverlayStyles();
    document.head.appendChild(styles);
    document.body.appendChild(overlay);

    practiceOverlay = overlay;

    setupOverlayEventListeners(overlay);

    loadPracticeText('medium', overlay);
  }

  function setupOverlayEventListeners(overlay) {
    overlay.querySelector('#tq-close').addEventListener('click', closePractice);
    overlay.querySelector('#tq-minimize').addEventListener('click', () => {
      closePractice();
    });

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay.querySelector('.tq-overlay-backdrop')) {
        closePractice();
      }
    });

    overlay.addEventListener('practice-escape', closePractice);

    const difficultyBtn = overlay.querySelector('#tq-difficulty-btn');
    const difficultyMenu = overlay.querySelector('#tq-difficulty-menu');

    difficultyBtn.addEventListener('click', () => {
      difficultyMenu.classList.toggle('hidden');
    });

    overlay.querySelectorAll('.tq-difficulty-option').forEach((option) => {
      option.addEventListener('click', () => {
        const diff = option.dataset.difficulty;
        difficultyBtn.textContent = diff.charAt(0).toUpperCase() + diff.slice(1);
        difficultyMenu.classList.add('hidden');
        loadPracticeText(diff, overlay);
      });
    });

    overlay.querySelector('#tq-new-text').addEventListener('click', () => {
      const currentDiff = difficultyBtn.textContent.toLowerCase();
      loadPracticeText(currentDiff, overlay);
    });

    document.addEventListener('click', (e) => {
      if (!difficultyMenu.classList.contains('hidden') && !e.target.closest('.tq-controls')) {
        difficultyMenu.classList.add('hidden');
      }
    });

    const textarea = overlay.querySelector('#tq-textarea');
    textarea.addEventListener('input', handleTypingInput);
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closePractice();
      }
    });
  }

  let practiceState = {
    text: '',
    words: [],
    currentIndex: 0,
    correctChars: 0,
    incorrectChars: 0,
    totalTyped: 0,
    isStarted: false,
    isFinished: false,
    startTime: null,
    timerInterval: null,
    difficulty: 'medium',
    charResults: [],
  };

  function loadPracticeText(difficulty, overlay) {
    const texts = {
      easy: [
        'The quick brown fox jumps over the lazy dog.',
        'A gentle breeze blew through the open window.',
        'She sells sea shells by the sea shore.',
        'The sun sets in the west every evening.',
        'Practice makes perfect every single day.',
      ],
      medium: [
        'Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump!',
        'The five boxing wizards jump quickly. Sphinx of black quartz, judge my vow.',
        'When zombies arrive, quickly fax Judge Pat. Big July earthquakes confound zany experimental vow.',
        'Foxy devils, watching from the shadows, quickly judged the zombie apocalypse.',
        'Amazingly few discotheques provide jukeboxes for the dancing enthusiasts.',
      ],
      hard: [
        'The wizard quickly jinxed the gnomes before they vaporized. Amazingly few discotheques provide jukeboxes.',
        'How vexingly quick daft zebras jump while foxy devils scheme in the background of this chaotic typing test.',
        'Pack my box with five dozen liquor jugs filled to the brim with exotic spices and rare ingredients from distant lands.',
        'Sphinx of black quartz, judge my vow and witness the incredible typing speed of this determined individual.',
        'Big July earthquakes confound zany experimental vow predictions made by the cryptic oracles of ancient times.',
      ],
    };

    const textList = texts[difficulty] || texts.medium;
    const text = textList[Math.floor(Math.random() * textList.length)];

    practiceState = {
      text,
      words: text.split(' '),
      currentIndex: 0,
      correctChars: 0,
      incorrectChars: 0,
      totalTyped: 0,
      isStarted: false,
      isFinished: false,
      startTime: null,
      timerInterval: null,
      difficulty,
      charResults: [],
    };

    const textContent = overlay.querySelector('#tq-text-content');
    textContent.innerHTML = '';
    const words = text.split(' ');
    words.forEach((word, i) => {
      const wordSpan = document.createElement('span');
      wordSpan.className = 'tq-word';
      wordSpan.dataset.index = i;

      const letters = word.split('');
      letters.forEach((letter, j) => {
        const charSpan = document.createElement('span');
        charSpan.className = 'tq-char';
        charSpan.dataset.wordIndex = i;
        charSpan.dataset.charIndex = j;
        charSpan.textContent = letter;
        wordSpan.appendChild(charSpan);
      });

      if (i < words.length - 1) {
        const spaceSpan = document.createElement('span');
        spaceSpan.className = 'tq-char tq-space';
        spaceSpan.dataset.wordIndex = i;
        spaceSpan.dataset.charIndex = letters.length;
        spaceSpan.innerHTML = '&nbsp;';
        wordSpan.appendChild(spaceSpan);
      }

      textContent.appendChild(wordSpan);
    });

    updateLiveStats(overlay);

    const textarea = overlay.querySelector('#tq-textarea');
    textarea.value = '';
    textarea.disabled = false;
    textarea.focus();

    highlightCurrentChar();

    if (practiceState.timerInterval) {
      clearInterval(practiceState.timerInterval);
      practiceState.timerInterval = null;
    }
  }

  function highlightCurrentChar() {
    const allChars = document.querySelectorAll('#tq-text-content .tq-char');
    allChars.forEach((c) => c.classList.remove('tq-current', 'tq-correct', 'tq-incorrect'));
    if (practiceState.currentIndex < allChars.length) {
      allChars[practiceState.currentIndex].classList.add('tq-current');
    }
  }

  function handleTypingInput(e) {
    if (practiceState.isFinished) return;

    const textarea = e.target;
    const inputText = textarea.value;
    const allChars = document.querySelectorAll('#tq-text-content .tq-char');

    if (!practiceState.isStarted && inputText.length > 0) {
      practiceState.isStarted = true;
      practiceState.startTime = Date.now();
      startTimer();

      if (miniHud) {
        miniHud.style.display = 'none';
      }
    }

    practiceState.totalTyped = inputText.length;

    let correctCount = 0;
    let incorrectCount = 0;

    for (let i = 0; i < allChars.length; i++) {
      allChars[i].classList.remove('tq-current', 'tq-correct', 'tq-incorrect');
    }

    for (let i = 0; i < inputText.length && i < allChars.length; i++) {
      const expected = allChars[i].textContent;
      const actual = inputText[i];

      if (actual === expected) {
        allChars[i].classList.add('tq-correct');
        correctCount++;
      } else {
        allChars[i].classList.add('tq-incorrect');
        incorrectCount++;
      }
    }

    practiceState.correctChars = correctCount;
    practiceState.incorrectChars = incorrectCount;

    if (inputText.length < allChars.length) {
      allChars[inputText.length].classList.add('tq-current');
    }

    practiceState.currentIndex = inputText.length;

    const total = correctCount + incorrectCount;
    const accuracy = total > 0 ? (correctCount / total) * 100 : 100;
    const elapsed = practiceState.startTime ? (Date.now() - practiceState.startTime) / 1000 / 60 : 0.01;
    const wpm = elapsed > 0 ? (correctCount / 5) / elapsed : 0;
    const progress = (inputText.length / allChars.length) * 100;

    updateLiveStatsFromOverlay(wpm, accuracy, inputText.length, allChars.length);
    updateMiniHud(wpm, accuracy, progress);

    if (inputText.length >= allChars.length) {
      finishPractice(wpm, accuracy, inputText.length, allChars.length);
    }
  }

  function updateLiveStats(overlay) {
    const wpmEl = overlay.querySelector('#tq-live-wpm');
    const accEl = overlay.querySelector('#tq-live-accuracy');
    const timerEl = overlay.querySelector('#tq-live-timer');
    const charsEl = overlay.querySelector('#tq-live-chars');
    if (wpmEl) wpmEl.textContent = '0';
    if (accEl) accEl.textContent = '100%';
    if (timerEl) timerEl.textContent = '0:00';
    if (charsEl) charsEl.textContent = '0/0';
  }

  function updateLiveStatsFromOverlay(wpm, accuracy, typed, total) {
    const overlay = document.getElementById('typequest-practice-overlay');
    if (!overlay) return;
    const wpmEl = overlay.querySelector('#tq-live-wpm');
    const accEl = overlay.querySelector('#tq-live-accuracy');
    const charsEl = overlay.querySelector('#tq-live-chars');
    if (wpmEl) wpmEl.textContent = Math.round(wpm);
    if (accEl) accEl.textContent = `${Math.round(accuracy)}%`;
    if (charsEl) charsEl.textContent = `${typed}/${total}`;
  }

  function startTimer() {
    if (practiceState.timerInterval) return;

    practiceState.timerInterval = setInterval(() => {
      if (!practiceState.startTime) return;
      const elapsed = Math.floor((Date.now() - practiceState.startTime) / 1000);
      const mins = Math.floor(elapsed / 60);
      const secs = elapsed % 60;
      const timerEl = document.querySelector('#tq-live-timer');
      if (timerEl) {
        timerEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
      }

      const allChars = document.querySelectorAll('#tq-text-content .tq-char');
      const minutes = elapsed / 60;
      if (minutes > 0 && practiceState.correctChars > 0) {
        const wpm = (practiceState.correctChars / 5) / minutes;
        const total = practiceState.correctChars + practiceState.incorrectChars;
        const accuracy = total > 0 ? (practiceState.correctChars / total) * 100 : 100;
        const progress = (practiceState.currentIndex / allChars.length) * 100;
        updateMiniHud(wpm, accuracy, progress);
      }
    }, 200);
  }

  function finishPractice(wpm, accuracy, typed, total) {
    practiceState.isFinished = true;
    const textarea = document.querySelector('#tq-textarea');
    if (textarea) textarea.disabled = true;

    if (practiceState.timerInterval) {
      clearInterval(practiceState.timerInterval);
      practiceState.timerInterval = null;
    }

    const elapsedSeconds = practiceState.startTime ? Math.floor((Date.now() - practiceState.startTime) / 1000) : 0;
    const xpEarned = calculateXp(wpm, accuracy);

    showResults(wpm, accuracy, elapsedSeconds, typed, xpEarned);

    chrome.runtime.sendMessage({
      action: 'save-session',
      session: {
        wpm: Math.round(wpm),
        accuracy: Math.round(accuracy),
        duration: elapsedSeconds,
        charsTyped: typed,
        xpEarned,
        difficulty: practiceState.difficulty,
      },
    });

    updateMiniHud(wpm, accuracy, 100);
  }

  function calculateXp(wpm, accuracy) {
    const baseXp = 10;
    const wpmBonus = Math.floor(wpm * 0.5);
    const accuracyBonus = Math.floor(Math.max(0, accuracy - 50) * 0.2);
    const difficultyBonus = practiceState.difficulty === 'hard' ? 1.5 : practiceState.difficulty === 'medium' ? 1.0 : 0.75;
    return Math.max(1, Math.floor((baseXp + wpmBonus + accuracyBonus) * difficultyBonus));
  }

  function showResults(wpm, accuracy, duration, charsTyped, xp) {
    const overlay = document.getElementById('typequest-practice-overlay');
    if (!overlay) return;

    const body = overlay.querySelector('.tq-panel-body');
    const existingResult = overlay.querySelector('.tq-result-screen');
    if (existingResult) existingResult.remove();

    const resultDiv = document.createElement('div');
    resultDiv.className = 'tq-result-screen';
    resultDiv.innerHTML = `
      <div class="tq-result-glow"></div>
      <h2 class="tq-result-title">Session Complete!</h2>
      <div class="tq-result-metrics">
        <div class="tq-result-metric tq-result-wpm">
          <span class="tq-result-value">${Math.round(wpm)}</span>
          <span class="tq-result-label">WPM</span>
        </div>
        <div class="tq-result-metric tq-result-accuracy">
          <span class="tq-result-value">${Math.round(accuracy)}%</span>
          <span class="tq-result-label">Accuracy</span>
        </div>
        <div class="tq-result-metric tq-result-time">
          <span class="tq-result-value">${duration}s</span>
          <span class="tq-result-label">Duration</span>
        </div>
        <div class="tq-result-metric tq-result-xp">
          <span class="tq-result-value">+${xp}</span>
          <span class="tq-result-label">XP</span>
        </div>
      </div>
      <div class="tq-result-actions">
        <button class="tq-btn tq-btn-primary" id="tq-result-retry">Practice Again</button>
        <button class="tq-btn tq-btn-secondary" id="tq-result-close">Close</button>
      </div>
    `;

    body.appendChild(resultDiv);

    resultDiv.querySelector('#tq-result-retry').addEventListener('click', () => {
      resultDiv.remove();
      loadPracticeText(practiceState.difficulty, overlay);
    });

    resultDiv.querySelector('#tq-result-close').addEventListener('click', closePractice);
  }

  function getOverlayStyles() {
    return `
      #typequest-practice-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 2147483647;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      .tq-overlay-backdrop {
        position: absolute;
        inset: 0;
        background: rgba(0, 0, 0, 0.75);
        backdrop-filter: blur(4px);
      }
      .tq-overlay-panel {
        position: relative;
        width: 680px;
        max-width: 90vw;
        max-height: 85vh;
        background: #0D0D1A;
        border: 1px solid rgba(108, 92, 231, 0.3);
        border-radius: 16px;
        box-shadow: 0 24px 80px rgba(0, 0, 0, 0.6), 0 0 40px rgba(108, 92, 231, 0.1);
        display: flex;
        flex-direction: column;
        overflow: hidden;
        animation: tqFadeIn 0.25s ease-out;
      }
      @keyframes tqFadeIn {
        from { opacity: 0; transform: scale(0.95) translateY(10px); }
        to { opacity: 1; transform: scale(1) translateY(0); }
      }
      .tq-panel-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 18px;
        border-bottom: 1px solid rgba(108, 92, 231, 0.15);
        background: rgba(20, 20, 43, 0.8);
      }
      .tq-panel-title {
        display: flex;
        align-items: center;
        gap: 10px;
        font-weight: 700;
        font-size: 15px;
        color: #E8E8F0;
      }
      .tq-panel-controls {
        display: flex;
        gap: 6px;
      }
      .tq-btn-icon {
        background: none;
        border: 1px solid rgba(108, 92, 231, 0.15);
        color: #6C6C8A;
        cursor: pointer;
        padding: 5px;
        border-radius: 6px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;
      }
      .tq-btn-icon:hover {
        background: rgba(108, 92, 231, 0.1);
        color: #E8E8F0;
        border-color: rgba(108, 92, 231, 0.3);
      }
      .tq-panel-body {
        padding: 20px;
        overflow-y: auto;
        flex: 1;
      }
      .tq-session-stats {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 16px;
        margin-bottom: 20px;
        padding: 14px;
        background: rgba(28, 28, 58, 0.6);
        border-radius: 10px;
        border: 1px solid rgba(108, 92, 231, 0.1);
      }
      .tq-session-stat {
        text-align: center;
        min-width: 60px;
      }
      .tq-stat-value {
        display: block;
        font-size: 22px;
        font-weight: 700;
        color: #E8E8F0;
        line-height: 1.2;
      }
      .tq-session-stat:nth-child(1) .tq-stat-value { color: #6C5CE7; }
      .tq-session-stat:nth-child(3) .tq-stat-value { color: #00D68F; }
      .tq-session-stat:nth-child(5) .tq-stat-value { color: #FFB84D; }
      .tq-session-stat:nth-child(7) .tq-stat-value { color: #A29BFE; }
      .tq-stat-label {
        display: block;
        font-size: 10px;
        color: #6C6C8A;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-top: 2px;
      }
      .tq-stat-divider {
        width: 1px;
        height: 32px;
        background: rgba(108, 92, 231, 0.15);
      }
      .tq-text-display {
        margin-bottom: 16px;
        padding: 16px;
        background: rgba(28, 28, 58, 0.4);
        border-radius: 10px;
        border: 1px solid rgba(108, 92, 231, 0.1);
        max-height: 200px;
        overflow-y: auto;
        line-height: 1.8;
      }
      .tq-text-content {
        font-size: 18px;
        color: #6C6C8A;
        font-weight: 500;
        letter-spacing: 0.3px;
        word-spacing: 4px;
      }
      .tq-word {
        display: inline;
      }
      .tq-char {
        transition: color 0.1s;
      }
      .tq-char.tq-current {
        color: #E8E8F0;
        background: rgba(108, 92, 231, 0.3);
        border-radius: 2px;
        animation: tqBlink 0.8s infinite;
      }
      .tq-char.tq-correct {
        color: #00D68F;
      }
      .tq-char.tq-incorrect {
        color: #FF6B6B;
        background: rgba(255, 107, 107, 0.15);
        border-radius: 2px;
      }
      @keyframes tqBlink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
      .tq-input-area {
        margin-bottom: 14px;
      }
      .tq-textarea {
        width: 100%;
        padding: 12px 16px;
        background: rgba(28, 28, 58, 0.6);
        border: 2px solid rgba(108, 92, 231, 0.2);
        border-radius: 10px;
        color: #E8E8F0;
        font-size: 16px;
        font-family: 'SF Mono', 'Fira Code', 'Consolas', monospace;
        resize: none;
        outline: none;
        min-height: 70px;
        line-height: 1.6;
        transition: border-color 0.2s;
      }
      .tq-textarea:focus {
        border-color: #6C5CE7;
      }
      .tq-textarea:disabled {
        opacity: 0.5;
      }
      .tq-textarea::placeholder {
        color: #6C6C8A;
      }
      .tq-controls {
        display: flex;
        gap: 8px;
        position: relative;
      }
      .tq-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 16px;
        border: none;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.2s;
      }
      .tq-btn-primary {
        background: linear-gradient(135deg, #6C5CE7, #7D6FF0);
        color: white;
        box-shadow: 0 4px 12px rgba(108, 92, 231, 0.3);
      }
      .tq-btn-primary:hover {
        box-shadow: 0 6px 16px rgba(108, 92, 231, 0.4);
        transform: translateY(-1px);
      }
      .tq-btn-secondary {
        background: rgba(28, 28, 58, 0.8);
        color: #9898B8;
        border: 1px solid rgba(108, 92, 231, 0.15);
      }
      .tq-btn-secondary:hover {
        background: rgba(37, 37, 80, 0.8);
        color: #E8E8F0;
        border-color: rgba(108, 92, 231, 0.3);
      }
      .tq-difficulty-menu {
        position: absolute;
        bottom: 100%;
        left: 100px;
        margin-bottom: 4px;
        background: #1C1C3A;
        border: 1px solid rgba(108, 92, 231, 0.2);
        border-radius: 8px;
        overflow: hidden;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
        z-index: 10;
      }
      .tq-difficulty-menu.hidden {
        display: none;
      }
      .tq-difficulty-option {
        display: block;
        width: 100%;
        padding: 8px 20px;
        background: none;
        border: none;
        color: #9898B8;
        font-size: 13px;
        cursor: pointer;
        text-align: left;
        transition: all 0.15s;
      }
      .tq-difficulty-option:hover {
        background: rgba(108, 92, 231, 0.1);
        color: #E8E8F0;
      }
      .tq-result-screen {
        text-align: center;
        padding: 30px 20px;
        position: relative;
      }
      .tq-result-glow {
        position: absolute;
        top: -20px;
        left: 50%;
        transform: translateX(-50%);
        width: 200px;
        height: 100px;
        background: radial-gradient(ellipse, rgba(108, 92, 231, 0.2), transparent);
        pointer-events: none;
      }
      .tq-result-title {
        font-size: 24px;
        font-weight: 700;
        color: #E8E8F0;
        margin-bottom: 24px;
      }
      .tq-result-metrics {
        display: flex;
        justify-content: center;
        gap: 24px;
        margin-bottom: 28px;
      }
      .tq-result-metric {
        text-align: center;
      }
      .tq-result-value {
        display: block;
        font-size: 32px;
        font-weight: 800;
        line-height: 1.1;
      }
      .tq-result-label {
        display: block;
        font-size: 11px;
        color: #6C6C8A;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        margin-top: 4px;
      }
      .tq-result-wpm .tq-result-value { color: #6C5CE7; }
      .tq-result-accuracy .tq-result-value { color: #00D68F; }
      .tq-result-time .tq-result-value { color: #FFB84D; }
      .tq-result-xp .tq-result-value { color: #A29BFE; }
      .tq-result-actions {
        display: flex;
        gap: 10px;
        justify-content: center;
      }
    `;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
