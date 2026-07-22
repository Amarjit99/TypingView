class PracticeOverlay {
  constructor() {
    this.overlay = null;
    this.state = {
      text: '',
      words: [],
      currentIndex: 0,
      correctChars: 0,
      incorrectChars: 0,
      isStarted: false,
      isFinished: false,
      startTime: null,
      timerInterval: null,
      difficulty: 'medium',
      xpEarned: 0,
    };
    this.onClose = null;
    this.onComplete = null;
    this.soundEnabled = true;
    this.audioContext = null;
  }

  create() {
    if (this.overlay) {
      this.overlay.style.display = 'flex';
      return;
    }

    this.overlay = document.createElement('div');
    this.overlay.id = 'tq-standalone-overlay';
    this.overlay.innerHTML = this.getTemplate();
    document.head.insertAdjacentHTML('beforeend', this.getStyles());
    document.body.appendChild(this.overlay);
    this.bindEvents();
    this.loadText('medium');
  }

  getTemplate() {
    return `
      <div class="tq-backdrop"></div>
      <div class="tq-panel">
        <div class="tq-panel-header">
          <div class="tq-panel-title">
            <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
              <rect width="28" height="28" rx="6" fill="#6C5CE7"/>
              <path d="M7 14L11 18L21 10" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <span>TypeQuest Practice</span>
          </div>
          <div class="tq-panel-controls">
            <button class="tq-btn-icon" id="tq-so-sound" title="Toggle Sound">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M11 5L6 9H2v6h4l5 4V5z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
            <button class="tq-btn-icon" id="tq-so-close" title="Close">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </button>
          </div>
        </div>
        <div class="tq-panel-body">
          <div class="tq-stats-bar">
            <div class="tq-stat">
              <span class="tq-stat-val" id="tq-so-wpm">0</span>
              <span class="tq-stat-lbl">WPM</span>
            </div>
            <div class="tq-stat">
              <span class="tq-stat-val" id="tq-so-accuracy">100%</span>
              <span class="tq-stat-lbl">Accuracy</span>
            </div>
            <div class="tq-stat">
              <span class="tq-stat-val" id="tq-so-timer">0:00</span>
              <span class="tq-stat-lbl">Time</span>
            </div>
            <div class="tq-stat">
              <span class="tq-stat-val" id="tq-so-progress">0%</span>
              <span class="tq-stat-lbl">Progress</span>
            </div>
          </div>
          <div class="tq-text-box" id="tq-so-text-box">
            <div class="tq-text-content" id="tq-so-text-content"></div>
          </div>
          <div class="tq-input-box">
            <textarea class="tq-input" id="tq-so-input" placeholder="Start typing here..." autofocus spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"></textarea>
          </div>
          <div class="tq-actions">
            <button class="tq-btn tq-btn-secondary" id="tq-so-new">New Text</button>
            <button class="tq-btn tq-btn-secondary" id="tq-so-diff">Medium</button>
            <div class="tq-dropdown hidden" id="tq-so-dropdown">
              <button class="tq-dropdown-item" data-diff="easy">Easy</button>
              <button class="tq-dropdown-item" data-diff="medium">Medium</button>
              <button class="tq-dropdown-item" data-diff="hard">Hard</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  getStyles() {
    return `
      <style>
        #tq-standalone-overlay {
          position: fixed; top: 0; left: 0; right: 0; bottom: 0;
          z-index: 2147483647;
          display: flex; align-items: center; justify-content: center;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        .tq-backdrop {
          position: absolute; inset: 0;
          background: rgba(0,0,0,0.75);
          backdrop-filter: blur(4px);
        }
        .tq-panel {
          position: relative;
          width: 700px; max-width: 92vw; max-height: 88vh;
          background: #0D0D1A;
          border: 1px solid rgba(108,92,231,0.3);
          border-radius: 16px;
          box-shadow: 0 24px 80px rgba(0,0,0,0.6);
          display: flex; flex-direction: column;
          overflow: hidden;
          animation: tqSoIn 0.25s ease-out;
        }
        @keyframes tqSoIn {
          from { opacity: 0; transform: scale(0.95) translateY(12px); }
          to { opacity: 1; transform: scale(1) translateY(0); }
        }
        .tq-panel-header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 18px;
          border-bottom: 1px solid rgba(108,92,231,0.15);
          background: rgba(20,20,43,0.8);
        }
        .tq-panel-title {
          display: flex; align-items: center; gap: 10px;
          font-weight: 700; font-size: 15px; color: #E8E8F0;
        }
        .tq-panel-controls { display: flex; gap: 6px; }
        .tq-btn-icon {
          background: none; border: 1px solid rgba(108,92,231,0.15);
          color: #6C6C8A; cursor: pointer; padding: 6px; border-radius: 6px;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.2s;
        }
        .tq-btn-icon:hover {
          background: rgba(108,92,231,0.1); color: #E8E8F0;
          border-color: rgba(108,92,231,0.3);
        }
        .tq-btn-icon.active {
          color: #6C5CE7; border-color: #6C5CE7;
        }
        .tq-panel-body {
          padding: 20px; overflow-y: auto; flex: 1;
        }
        .tq-stats-bar {
          display: flex; justify-content: center; gap: 20px;
          margin-bottom: 18px; padding: 14px;
          background: rgba(28,28,58,0.6); border-radius: 10px;
          border: 1px solid rgba(108,92,231,0.1);
        }
        .tq-stat { text-align: center; min-width: 55px; }
        .tq-stat-val {
          display: block; font-size: 22px; font-weight: 700; color: #E8E8F0;
        }
        .tq-stat:nth-child(1) .tq-stat-val { color: #6C5CE7; }
        .tq-stat:nth-child(2) .tq-stat-val { color: #00D68F; }
        .tq-stat:nth-child(3) .tq-stat-val { color: #FFB84D; }
        .tq-stat:nth-child(4) .tq-stat-val { color: #A29BFE; }
        .tq-stat-lbl {
          display: block; font-size: 10px; color: #6C6C8A;
          text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px;
        }
        .tq-text-box {
          margin-bottom: 14px; padding: 16px;
          background: rgba(28,28,58,0.4); border-radius: 10px;
          border: 1px solid rgba(108,92,231,0.1);
          max-height: 180px; overflow-y: auto;
          line-height: 1.8; font-size: 18px; color: #6C6C8A;
          letter-spacing: 0.3px;
        }
        .tq-text-content .tq-char { transition: color 0.1s; }
        .tq-text-content .tq-char.current {
          color: #E8E8F0;
          background: rgba(108,92,231,0.3);
          border-radius: 2px;
          animation: tqBlink 0.8s infinite;
        }
        .tq-text-content .tq-char.correct { color: #00D68F; }
        .tq-text-content .tq-char.incorrect {
          color: #FF6B6B;
          background: rgba(255,107,107,0.15);
          border-radius: 2px;
        }
        @keyframes tqBlink { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
        .tq-input-box { margin-bottom: 14px; }
        .tq-input {
          width: 100%; padding: 12px 16px;
          background: rgba(28,28,58,0.6);
          border: 2px solid rgba(108,92,231,0.2);
          border-radius: 10px; color: #E8E8F0;
          font-size: 16px; font-family: 'SF Mono','Fira Code','Consolas',monospace;
          resize: none; outline: none; min-height: 65px;
          transition: border-color 0.2s;
        }
        .tq-input:focus { border-color: #6C5CE7; }
        .tq-input:disabled { opacity: 0.5; }
        .tq-input::placeholder { color: #6C6C8A; }
        .tq-actions { display: flex; gap: 8px; position: relative; }
        .tq-btn {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 8px 16px; border: none; border-radius: 8px;
          font-size: 13px; font-weight: 600; cursor: pointer;
          transition: all 0.2s;
        }
        .tq-btn-primary {
          background: linear-gradient(135deg,#6C5CE7,#7D6FF0);
          color: white; box-shadow: 0 4px 12px rgba(108,92,231,0.3);
        }
        .tq-btn-primary:hover { transform: translateY(-1px); }
        .tq-btn-secondary {
          background: rgba(28,28,58,0.8); color: #9898B8;
          border: 1px solid rgba(108,92,231,0.15);
        }
        .tq-btn-secondary:hover {
          background: rgba(37,37,80,0.8); color: #E8E8F0;
        }
        .tq-dropdown {
          position: absolute; bottom: 100%; left: 100px;
          margin-bottom: 4px; background: #1C1C3A;
          border: 1px solid rgba(108,92,231,0.2);
          border-radius: 8px; overflow: hidden;
          box-shadow: 0 8px 24px rgba(0,0,0,0.4); z-index: 10;
        }
        .tq-dropdown.hidden { display: none; }
        .tq-dropdown-item {
          display: block; width: 100%; padding: 8px 20px;
          background: none; border: none; color: #9898B8;
          font-size: 13px; cursor: pointer; text-align: left;
          transition: all 0.15s;
        }
        .tq-dropdown-item:hover {
          background: rgba(108,92,231,0.1); color: #E8E8F0;
        }
        .tq-results {
          text-align: center; padding: 30px 20px;
        }
        .tq-results h2 {
          font-size: 24px; font-weight: 700; color: #E8E8F0;
          margin-bottom: 24px;
        }
        .tq-results-grid {
          display: flex; justify-content: center; gap: 24px;
          margin-bottom: 28px;
        }
        .tq-results-metric { text-align: center; }
        .tq-results-metric .val {
          display: block; font-size: 32px; font-weight: 800;
        }
        .tq-results-metric .lbl {
          display: block; font-size: 11px; color: #6C6C8A;
          text-transform: uppercase; letter-spacing: 0.5px; margin-top: 4px;
        }
        .tq-results-wpm .val { color: #6C5CE7; }
        .tq-results-acc .val { color: #00D68F; }
        .tq-results-time .val { color: #FFB84D; }
        .tq-results-xp .val { color: #A29BFE; }
        .tq-results-actions { display: flex; gap: 10px; justify-content: center; }
      </style>
    `;
  }

  bindEvents() {
    const overlay = this.overlay;

    overlay.querySelector('#tq-so-close').addEventListener('click', () => this.close());
    overlay.querySelector('.tq-backdrop').addEventListener('click', () => this.close());

    const input = overlay.querySelector('#tq-so-input');
    input.addEventListener('input', (e) => this.handleInput(e));

    overlay.querySelector('#tq-so-new').addEventListener('click', () => {
      this.reset();
      this.loadText(this.state.difficulty);
      input.focus();
    });

    const diffBtn = overlay.querySelector('#tq-so-diff');
    const dropdown = overlay.querySelector('#tq-so-dropdown');

    diffBtn.addEventListener('click', () => dropdown.classList.toggle('hidden'));

    overlay.querySelectorAll('.tq-dropdown-item').forEach((item) => {
      item.addEventListener('click', () => {
        const diff = item.dataset.diff;
        diffBtn.textContent = diff.charAt(0).toUpperCase() + diff.slice(1);
        dropdown.classList.add('hidden');
        this.state.difficulty = diff;
        this.reset();
        this.loadText(diff);
        input.focus();
      });
    });

    document.addEventListener('click', (e) => {
      if (!dropdown.classList.contains('hidden') && !e.target.closest('.tq-actions')) {
        dropdown.classList.add('hidden');
      }
    });

    const soundBtn = overlay.querySelector('#tq-so-sound');
    soundBtn.addEventListener('click', () => {
      this.soundEnabled = !this.soundEnabled;
      soundBtn.classList.toggle('active', !this.soundEnabled);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.overlay && this.overlay.style.display !== 'none') {
        this.close();
      }
    });
  }

  async loadText(difficulty) {
    try {
      const response = await fetch(`https://api.typingmaster.ai/api/v1/typing-test?difficulty=${difficulty}`, {
        signal: AbortSignal.timeout(3000),
      });
      if (response.ok) {
        const data = await response.json();
        this.state.text = data.text;
      } else {
        this.state.text = this.getFallbackText(difficulty);
      }
    } catch {
      this.state.text = this.getFallbackText(difficulty);
    }

    this.renderText();
  }

  getFallbackText(difficulty) {
    const texts = {
      easy: 'The quick brown fox jumps over the lazy dog. A gentle breeze blew through the open window.',
      medium: 'Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump! When zombies arrive, quickly fax Judge Pat.',
      hard: 'The wizard quickly jinxed the gnomes before they vaporized. Amazingly few discotheques provide jukeboxes. Sphinx of black quartz, judge my vow.',
    };
    return texts[difficulty] || texts.medium;
  }

  renderText() {
    const container = this.overlay.querySelector('#tq-so-text-content');
    container.innerHTML = '';
    const chars = this.state.text.split('');
    chars.forEach((char, i) => {
      const span = document.createElement('span');
      span.className = 'tq-char';
      span.dataset.index = i;
      span.textContent = char === ' ' ? '\u00A0' : char;
      if (char === ' ') span.style.marginRight = '4px';
      container.appendChild(span);
    });

    const charsEls = container.querySelectorAll('.tq-char');
    if (charsEls.length > 0) {
      charsEls[0].classList.add('current');
    }
  }

  reset() {
    if (this.state.timerInterval) {
      clearInterval(this.state.timerInterval);
    }
    this.state.currentIndex = 0;
    this.state.correctChars = 0;
    this.state.incorrectChars = 0;
    this.state.isStarted = false;
    this.state.isFinished = false;
    this.state.startTime = null;
    this.state.timerInterval = null;

    const input = this.overlay.querySelector('#tq-so-input');
    input.value = '';
    input.disabled = false;

    this.updateStats();
  }

  handleInput(e) {
    if (this.state.isFinished) return;

    const input = e.target;
    const typed = input.value;
    const allChars = this.overlay.querySelectorAll('#tq-so-text-content .tq-char');

    if (!this.state.isStarted && typed.length > 0) {
      this.state.isStarted = true;
      this.state.startTime = Date.now();
      this.startTimer();
    }

    let correct = 0;
    let incorrect = 0;

    allChars.forEach((el, i) => {
      el.classList.remove('correct', 'incorrect', 'current');
      if (i < typed.length) {
        const expected = el.textContent === '\u00A0' ? ' ' : el.textContent;
        const actual = typed[i];
        if (actual === expected) {
          el.classList.add('correct');
          correct++;
        } else {
          el.classList.add('incorrect');
          if (this.soundEnabled) this.playErrorSound();
          incorrect++;
        }
      } else if (i === typed.length) {
        el.classList.add('current');
      }
    });

    this.state.correctChars = correct;
    this.state.incorrectChars = incorrect;
    this.state.currentIndex = typed.length;
    this.updateStats();

    if (typed.length >= allChars.length) {
      this.finish();
    }
  }

  updateStats() {
    const allChars = this.overlay.querySelectorAll('#tq-so-text-content .tq-char');
    const typed = this.state.correctChars + this.state.incorrectChars;
    const accuracy = typed > 0 ? (this.state.correctChars / typed) * 100 : 100;
    const elapsed = this.state.startTime ? (Date.now() - this.state.startTime) / 1000 / 60 : 0.01;
    const wpm = elapsed > 0 ? (this.state.correctChars / 5) / elapsed : 0;
    const progress = allChars.length > 0 ? (typed / allChars.length) * 100 : 0;
    const timeElapsed = this.state.startTime ? Math.floor((Date.now() - this.state.startTime) / 1000) : 0;
    const mins = Math.floor(timeElapsed / 60);
    const secs = timeElapsed % 60;

    const wpmEl = this.overlay.querySelector('#tq-so-wpm');
    const accEl = this.overlay.querySelector('#tq-so-accuracy');
    const timerEl = this.overlay.querySelector('#tq-so-timer');
    const progEl = this.overlay.querySelector('#tq-so-progress');

    if (wpmEl) wpmEl.textContent = Math.round(wpm);
    if (accEl) accEl.textContent = `${Math.round(accuracy)}%`;
    if (timerEl) timerEl.textContent = `${mins}:${secs.toString().padStart(2, '0')}`;
    if (progEl) progEl.textContent = `${Math.round(progress)}%`;
  }

  startTimer() {
    if (this.state.timerInterval) return;
    this.state.timerInterval = setInterval(() => {
      this.updateStats();
    }, 200);
  }

  finish() {
    this.state.isFinished = true;
    const input = this.overlay.querySelector('#tq-so-input');
    input.disabled = true;

    if (this.state.timerInterval) {
      clearInterval(this.state.timerInterval);
      this.state.timerInterval = null;
    }

    const elapsed = this.state.startTime ? (Date.now() - this.state.startTime) / 1000 : 0;
    const allChars = this.overlay.querySelectorAll('#tq-so-text-content .tq-char');
    const wpm = elapsed > 0 ? ((this.state.correctChars / 5) / (elapsed / 60)) : 0;
    const typed = this.state.correctChars + this.state.incorrectChars;
    const accuracy = typed > 0 ? (this.state.correctChars / typed) * 100 : 100;
    const xp = this.calculateXp(wpm, accuracy);

    this.state.xpEarned = xp;
    this.showResults(wpm, accuracy, Math.floor(elapsed), typed, xp);

    if (this.onComplete) {
      this.onComplete({
        wpm: Math.round(wpm),
        accuracy: Math.round(accuracy),
        duration: Math.floor(elapsed),
        charsTyped: typed,
        xpEarned: xp,
        difficulty: this.state.difficulty,
      });
    }
  }

  calculateXp(wpm, accuracy) {
    const baseXp = 10;
    const wpmBonus = Math.floor(wpm * 0.5);
    const accuracyBonus = Math.floor(Math.max(0, accuracy - 50) * 0.2);
    const difficultyBonus = this.state.difficulty === 'hard' ? 1.5 : this.state.difficulty === 'medium' ? 1.0 : 0.75;
    return Math.max(1, Math.floor((baseXp + wpmBonus + accuracyBonus) * difficultyBonus));
  }

  showResults(wpm, accuracy, duration, charsTyped, xp) {
    const body = this.overlay.querySelector('.tq-panel-body');
    const existing = body.querySelector('.tq-results');
    if (existing) existing.remove();

    const div = document.createElement('div');
    div.className = 'tq-results';
    div.innerHTML = `
      <h2>Session Complete!</h2>
      <div class="tq-results-grid">
        <div class="tq-results-metric tq-results-wpm">
          <span class="val">${Math.round(wpm)}</span>
          <span class="lbl">WPM</span>
        </div>
        <div class="tq-results-metric tq-results-acc">
          <span class="val">${Math.round(accuracy)}%</span>
          <span class="lbl">Accuracy</span>
        </div>
        <div class="tq-results-metric tq-results-time">
          <span class="val">${duration}s</span>
          <span class="lbl">Duration</span>
        </div>
        <div class="tq-results-metric tq-results-xp">
          <span class="val">+${xp}</span>
          <span class="lbl">XP</span>
        </div>
      </div>
      <div class="tq-results-actions">
        <button class="tq-btn tq-btn-primary" id="tq-so-again">Practice Again</button>
        <button class="tq-btn tq-btn-secondary" id="tq-so-done">Close</button>
      </div>
    `;

    body.appendChild(div);

    div.querySelector('#tq-so-again').addEventListener('click', () => {
      div.remove();
      this.reset();
      this.loadText(this.state.difficulty);
      this.overlay.querySelector('#tq-so-input').focus();
    });

    div.querySelector('#tq-so-done').addEventListener('click', () => this.close());
  }

  playErrorSound() {
    try {
      if (!this.audioContext) {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      }
      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();
      osc.connect(gain);
      gain.connect(this.audioContext.destination);
      osc.frequency.value = 200;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.1, this.audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.08);
      osc.start(this.audioContext.currentTime);
      osc.stop(this.audioContext.currentTime + 0.08);
    } catch {
    }
  }

  close() {
    if (this.state.timerInterval) {
      clearInterval(this.state.timerInterval);
      this.state.timerInterval = null;
    }
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
    if (this.overlay) {
      this.overlay.style.display = 'none';
    }
    if (this.onClose) this.onClose();
  }

  destroy() {
    this.close();
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = PracticeOverlay;
}
