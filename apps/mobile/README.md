# TypeQuest Mobile

React Native (Expo) mobile app for the TypeQuest typing game platform.

## Prerequisites

- Node.js 18+
- Expo CLI (`npm install -g expo-cli`)
- iOS: Xcode (Mac only)
- Android: Android Studio or physical device with Expo Go

## Setup

```bash
cd apps/mobile
npm install
```

## Running

```bash
# Start Expo dev server
npm start

# iOS (Mac)
npm run ios

# Android
npm run android

# Web
npm run web
```

## Project Structure

```
apps/mobile/
├── App.tsx             # Root: navigation, auth, splash
├── index.js            # Entry point
├── app.json            # Expo config
├── package.json
├── tsconfig.json
└── src/
    ├── api/client.ts       # API client (Auth, Arena, Stats)
    ├── theme/colors.ts     # Color palette
    ├── screens/
    │   ├── HomeScreen.tsx      # Dashboard, stats, activity
    │   ├── ArenaScreen.tsx     # Rooms, quick play, matches
    │   ├── PracticeScreen.tsx  # Typing test, results
    │   ├── ProfileScreen.tsx   # Avatar, stats, achievements
    │   └── SettingsScreen.tsx  # Sound, haptics, layout, theme
    └── components/
        ├── AnimatedLogo.tsx    # SVG + Reanimated logo
        ├── StatsCard.tsx       # Animated stat counter
        ├── GameButton.tsx      # Glowing game-styled button
        └── TypingTest.tsx      # Touch typing engine
```

## Building

```bash
# Android APK/AAB
npm run build:android

# iOS IPA (Mac)
npm run build:ios
```
