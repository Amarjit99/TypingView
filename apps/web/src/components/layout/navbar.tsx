'use client';
import Link from 'next/link';
import { useAppSelector, useAppDispatch } from '@/hooks/useAppSelector';
import { logout } from '@/store/slices/authSlice';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { getInitials, formatNumber } from '@/lib/utils';
import { useAudio } from '@/components/game/GameAudioProvider';
import { NotificationsDropdown } from '@/components/layout/notifications';
import { LogOut, Zap, Flame, Volume2, VolumeX, Menu } from 'lucide-react';
import { setSidebarOpen } from '@/store/slices/uiSlice';

export function Navbar() {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);
  const { muted, toggleMute } = useAudio();

  return (
    <header
      className="sticky top-0 z-50 flex h-14 items-center gap-2 md:gap-4 border-b border-white/5 px-3 md:px-4 lg:px-6"
      style={{ background: 'rgba(10, 10, 26, 0.95)', backdropFilter: 'blur(16px)' }}
    >
      <button
        onClick={() => dispatch(setSidebarOpen(!sidebarOpen))}
        className="rounded-lg p-1.5 hover:bg-white/5 md:hidden transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Constant Project Logo & Name */}
      <Link href="/" className="flex items-center gap-2 shrink-0 mr-4">
        <svg width="28" height="28" viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0">
          <rect x="8" y="20" width="64" height="40" rx="4" stroke="#00d4ff" strokeWidth="2" fill="rgba(0,212,255,0.05)" />
          <rect x="12" y="28" width="8" height="4" rx="1" fill="#00d4ff" />
          <rect x="12" y="36" width="8" height="4" rx="1" fill="#00d4ff" />
          <rect x="12" y="44" width="8" height="4" rx="1" fill="#00d4ff" />
          <rect x="24" y="28" width="8" height="4" rx="1" fill="#7c3aed" />
          <rect x="24" y="36" width="8" height="4" rx="1" fill="#7c3aed" />
          <rect x="24" y="44" width="8" height="4" rx="1" fill="#7c3aed" />
          <rect x="36" y="28" width="8" height="4" rx="1" fill="#ffd700" />
          <rect x="36" y="36" width="8" height="4" rx="1" fill="#ffd700" />
          <rect x="36" y="44" width="8" height="4" rx="1" fill="#ffd700" />
          <rect x="48" y="28" width="8" height="4" rx="1" fill="#22ff66" />
          <rect x="48" y="36" width="8" height="4" rx="1" fill="#22ff66" />
          <rect x="48" y="44" width="8" height="4" rx="1" fill="#22ff66" />
          <rect x="60" y="28" width="8" height="4" rx="1" fill="#ff3366" />
          <rect x="60" y="36" width="8" height="4" rx="1" fill="#ff3366" />
          <rect x="60" y="44" width="8" height="4" rx="1" fill="#ff3366" />
          <path d="M30 56 L40 62 L50 56" stroke="#ffd700" strokeWidth="2" fill="none" />
          <rect x="36" y="20" width="8" height="6" rx="1" fill="#ffd700" opacity="0.6" />
          <rect x="40" y="16" width="4" height="8" rx="1" fill="#ffd700" opacity="0.4" />
        </svg>
        <span className="pixel-text text-xs sm:text-sm text-[#00d4ff] font-bold tracking-wider">TYPEQUEST</span>
      </Link>

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span className="hidden md:inline-block">Active Quest:</span>
        <span className="hidden md:inline-block font-medium text-foreground">None</span>
      </div>

      <div className="flex-1" />

      <div className="flex items-center gap-2">
        {isAuthenticated && (
          <>
            <div className="flex items-center gap-1 text-sm mr-1">
              <Flame className="h-4 w-4 text-orange-500" />
              <span className="font-bold text-orange-400">{user?.streak || 0}</span>
            </div>

            <div className="flex items-center gap-1 text-sm mr-2">
              <Zap className="h-4 w-4 text-[#00d4ff]" />
              <span className="font-medium">{formatNumber(user?.xp || 0)}</span>
            </div>

            <div className="hidden sm:flex items-center gap-1 text-sm mr-2">
              <span className="text-xs text-muted-foreground">WPM</span>
              <span className="font-medium">{user?.averageWpm?.toFixed(0) || '-'}</span>
            </div>

            <div className="hidden sm:flex items-center gap-1 text-sm mr-3">
              <span className="text-xs text-muted-foreground">Acc</span>
              <span className="font-medium">{user?.averageAccuracy ? `${(user.averageAccuracy * 100).toFixed(0)}%` : '-'}</span>
            </div>

            <button
              onClick={toggleMute}
              className="rounded-lg p-2 hover:bg-white/5 transition-colors"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? (
                <VolumeX className="h-4 w-4 text-muted-foreground" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#00d4ff]" />
              )}
            </button>

            <NotificationsDropdown />

            <div className="flex items-center gap-2 pl-2 border-l border-white/10">
              <Link href="/profile" className="flex items-center gap-2">
                <Avatar className="h-8 w-8 ring-2 ring-[#00d4ff]/30">
                  <AvatarImage src={user?.avatarUrl} />
                  <AvatarFallback className="text-xs bg-gradient-to-br from-[#00d4ff] to-[#7c3aed] text-white">
                    {getInitials(user?.displayName || user?.username || 'U')}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden md:inline-block text-sm font-medium">{user?.displayName || user?.username}</span>
              </Link>
            </div>

            <Button variant="ghost" size="icon" onClick={() => dispatch(logout())} className="hover:bg-white/5">
              <LogOut className="h-4 w-4" />
            </Button>
          </>
        )}

        {!isAuthenticated && (
          <div className="flex items-center gap-2">
            <Link href="/login">
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">Login</Button>
            </Link>
            <Link href="/register">
              <Button size="sm" className="btn-game text-xs py-1.5">Sign Up</Button>
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
