# TypeQuest Browser Extension

Practice typing on any website. Track your WPM, earn XP, and level up while browsing.

## Features

- **Practice Anywhere**: Open the practice overlay on any webpage with Ctrl+Shift+P
- **Real-time Stats**: Live WPM, accuracy, and progress tracking
- **Mini HUD**: Floating stats display showing your current session metrics
- **Daily Streaks**: Track your practice consistency with streak counters
- **XP System**: Earn experience points for every practice session
- **Multi-difficulty**: Choose from easy, medium, or hard practice texts
- **Offline Support**: All stats are stored locally and sync when online
- **API Integration**: Syncs with TypeQuest API when authenticated

## Installation

### From Chrome Web Store (Coming Soon)

1. Visit the TypeQuest Chrome Web Store page
2. Click "Add to Chrome"
3. Pin the extension for easy access

### Manual Installation (Developer Mode)

1. Open Chrome and navigate to `chrome://extensions`
2. Enable "Developer mode" (toggle in top-right)
3. Click "Load unpacked"
4. Select the `apps/extension` directory
5. The TypeQuest icon should appear in your toolbar

## Usage

### Quick Start
1. Click the TypeQuest icon in your toolbar
2. Click "Start Practice"
3. Start typing the highlighted text in the overlay
4. View your results when complete

### Keyboard Shortcuts
| Shortcut | Action |
|----------|--------|
| Ctrl+Shift+P | Toggle practice mode |
| Escape | Close practice overlay |

### Practice Overlay
- **Text Display**: Shows the text to type with real-time highlighting
- **Stats Bar**: Displays WPM, accuracy, elapsed time, and progress
- **Difficulty Selector**: Switch between easy, medium, and hard texts
- **New Text**: Generate a new random text at any time
- **Sound Effects**: Optional keypress sounds (toggle in settings)

## Architecture

```
apps/extension/
├── manifest.json          # Extension manifest (MV3)
├── popup.html            # Extension popup UI
├── popup.js              # Popup logic and messaging
├── popup.css             # Popup styling
├── background.js         # Service worker
├── content.js            # Content script (injected into pages)
├── practice-overlay.js   # Standalone practice overlay class
├── practice-overlay.css  # Overlay styles
├── storage.js            # Chrome storage utilities
├── icons/                # Extension icons
└── README.md             # This file
```

## Data Storage

All data is stored locally using `chrome.storage.local`:
- **Stats**: Total sessions, XP, streaks, best scores
- **Daily Activity**: Per-day WPM, accuracy, XP, sessions
- **Settings**: Sound, HUD, auto-activate preferences
- **User**: Authenticated user profile (when logged in)

## API Endpoints

The extension communicates with the TypeQuest API at `https://api.typingmaster.ai/api/v1`:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/typing-test` | GET | Get practice text |
| `/typing/results` | POST | Sync session results |
| `/extension/sync` | POST | Bulk sync local data |
| `/auth/me` | GET | Verify auth token |

## Development

### Prerequisites
- Node.js 18+
- Chrome/Edge/Brave browser

### Setup
```bash
cd apps/extension
# No build step required — load unpacked directly
```

### Loading Unpacked
1. Open `chrome://extensions`
2. Enable Developer Mode
3. Click "Load unpacked"
4. Select the `apps/extension` folder

## Building for Production

1. Update `manifest.json` with production icons if needed
2. Test all functionality in Chrome
3. Package by zipping the `apps/extension` directory
4. Upload to Chrome Web Store Developer Dashboard

## Privacy

- No data is collected without user consent
- All practice data stays local unless user signs in
- No tracking or analytics scripts included
- Only requested permissions are used (storage, alarms, notifications, activeTab)
