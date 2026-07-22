# TypeQuest Desktop

The Electron desktop wrapper for TypeQuest - Master the Keyboard.

## Prerequisites

- Node.js 18+
- npm or pnpm

## Getting Started

```bash
# Install dependencies
npm install

# Run in development mode (loads from localhost:3000)
npm run dev

# Run with production build URL (typequest.app)
npm run dev -- --prod
```

## Building

```bash
# Build for current platform
npm run build

# Package for distribution
npm run pack

# Build installers for all platforms
npm run dist
```

## Distribution Builds

| Platform | Format | Command |
|----------|--------|---------|
| Windows  | NSIS installer | `npm run dist` |
| macOS    | DMG | `npm run dist` |
| Linux    | AppImage + deb | `npm run dist` |

## Project Structure

```
apps/desktop/
├── electron/
│   ├── main.js       # Main process entry
│   ├── preload.js    # Preload script (context bridge)
│   ├── tray.js       # System tray integration
│   └── updater.js    # Auto-updater
├── assets/
│   └── icons/        # App icons (SVG, PNG, ICO, ICNS)
├── package.json
└── README.md
```

## Features

- Frameless window with GPU acceleration for smooth 60fps gameplay
- System tray with quick navigation (Arena, Practice, Shop)
- Global shortcuts (Ctrl+Shift+A for Arena, Ctrl+Shift+P for Practice)
- Auto-updater with progress notifications
- Native OS notifications for game events
- Deep linking support (`typequest://` protocol)
- Single instance lock
- Splash screen on startup
- Settings persistence via electron-store

## Development

The desktop app loads the web app at `http://localhost:3000` in dev mode.
Make sure the web dev server is running first:

```bash
cd apps/web
npm run dev
```

Then in another terminal:

```bash
cd apps/desktop
npm run dev
```
