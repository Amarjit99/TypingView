import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import { Providers } from '@/components/layout/providers';
import { GameAudioProvider } from '@/components/game/GameAudioProvider';
import { CelebrationProvider } from '@/components/game/CelebrationProvider';
import { SeasonalDecorations } from '@/components/game/SeasonalDecorations';
import { MusicToggle } from '@/components/game/MusicToggle';
import { MusicTrackSelector } from '@/components/game/MusicTrackSelector';
import { OnboardingGuard } from '@/components/game/OnboardingGuard';
import { ThemeApplier } from '@/components/game/ThemeApplier';
import { OfflineBanner } from '@/components/game/OfflineBanner';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const jetbrainsMono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const viewport: Viewport = {
  themeColor: '#0a0a1a',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export const metadata: Metadata = {
  title: 'TypeQuest - Master the Keyboard',
  description: 'An epic typing adventure. Battle in arenas, conquer quests, and master the keyboard in real-time multiplayer typing duels.',
  keywords: 'typing game, typing practice, multiplayer typing, typing arena, typing adventure, keyboard master, type race, typing battles',
  openGraph: {
    title: 'TypeQuest',
    description: 'Master the Keyboard. Conquer the Arena.',
    type: 'website',
    images: [{ url: '/og-image.png', width: 1200, height: 630 }],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="preconnect" href={process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'} />
        <link rel="preconnect" href={process.env.NEXT_PUBLIC_WS_URL || 'wss://typingmaster.ai'} />
        <link rel="dns-prefetch" href="//fonts.googleapis.com" />
        <link rel="dns-prefetch" href="//fonts.gstatic.com" />
        <link rel="dns-prefetch" href="//images.unsplash.com" />
        <link rel="preload" href="/fonts/inter-var.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/jetbrains-mono-var.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="manifest" href="/manifest.json" />
        <link rel="prefetch" href="/arena" as="document" />
        <link rel="prefetch" href="/adventure" as="document" />
        <link rel="prefetch" href="/practice" as="document" />
        <link rel="prefetch" href="/courses" as="document" />
        <meta name="application-name" content="TypeQuest" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="TypeQuest" />
      </head>
      <body className={`${inter.variable} ${jetbrainsMono.variable} font-sans antialiased bg-[#0a0a1a] text-[#e8e8f0] min-h-screen`}>
        <div className="scanline" aria-hidden="true" />
        <OfflineBanner />
        <GameAudioProvider>
          <Providers>
            <CelebrationProvider>
              <ThemeApplier>
                <SeasonalDecorations />
                <OnboardingGuard>
                  {children}
                  <MusicToggle />
                  <MusicTrackSelector />
                </OnboardingGuard>
              </ThemeApplier>
            </CelebrationProvider>
          </Providers>
        </GameAudioProvider>
      </body>
    </html>
  );
}
