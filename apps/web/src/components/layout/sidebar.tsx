'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAppSelector, useAppDispatch } from '@/hooks/useAppSelector';
import { setSidebarOpen } from '@/store/slices/uiSlice';
import {
  Swords, BookOpen, Keyboard, Skull, ShoppingBag, Gift,
  Users, UserCircle, Settings, ChevronLeft, ChevronRight, Flame, Gamepad2, Calendar, Crown, Trophy, Zap, UserPlus, Bell,
  ArrowLeftRight, ListChecks, Star, GraduationCap, Menu, PanelLeft,
  Package, Palette, Award, BarChart3, Send, Image,
} from 'lucide-react';

const navSections: { label: string; items: { href: string; label: string; icon: React.ComponentType<{ className?: string }> }[] }[] = [
  {
    label: 'Game Modes',
    items: [
      { href: '/courses', label: 'Academy (A-Z Learn)', icon: GraduationCap },
      { href: '/arena', label: 'Arena', icon: Swords },
      { href: '/adventure', label: 'Adventure', icon: BookOpen },
      { href: '/practice', label: 'Practice', icon: Keyboard },
      { href: '/bosses', label: 'Bosses', icon: Skull },
      { href: '/mini-games', label: 'Mini-Games', icon: Gamepad2 },
      { href: '/tournaments', label: 'Tournaments', icon: Trophy },
      { href: '/story-creator', label: 'Story Creator', icon: BookOpen },
    ],
  },
  {
    label: 'Rewards',
    items: [
      { href: '/battle-pass', label: 'Battle Pass', icon: Crown },
      { href: '/hall-of-fame', label: 'Hall of Fame', icon: Trophy },
      { href: '/trophies', label: 'Trophies', icon: Star },
      { href: '/shop', label: 'Shop', icon: ShoppingBag },
      { href: '/inventory', label: 'Inventory', icon: Package },
      { href: '/characters', label: 'Characters', icon: UserCircle },
      { href: '/skins', label: 'Skins', icon: Palette },
      { href: '/achievements', label: 'Achievements', icon: Award },
      { href: '/chest', label: 'Chest', icon: Gift },
      { href: '/daily', label: 'Daily Challenges', icon: ListChecks },
      { href: '/rewards', label: 'Daily Rewards', icon: Calendar },
    ],
  },
  {
    label: 'Social',
    items: [
      { href: '/notifications', label: 'Notifications', icon: Bell },
      { href: '/friends', label: 'Friends', icon: UserPlus },
      { href: '/referrals', label: 'Referrals', icon: Send },
      { href: '/events', label: 'Events', icon: Zap },
      { href: '/guilds', label: 'Guild', icon: Users },
      { href: '/trades', label: 'Trades', icon: ArrowLeftRight },
    ],
  },
  {
    label: 'You',
    items: [
      { href: '/profile', label: 'Profile', icon: UserCircle },
      { href: '/analytics', label: 'Analytics', icon: BarChart3 },
      { href: '/settings', label: 'Settings', icon: Settings },
    ],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { sidebarOpen } = useAppSelector((state) => state.ui);
  const { user } = useAppSelector((state) => state.auth);

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  const characterClass = (user as Record<string, string> | undefined)?.characterClass || 'KEYBOARD_KNIGHT';

  const classDisplay: Record<string, string> = {
    KEYBOARD_KNIGHT: 'Keyboard Knight',
    SPEED_SORCERER: 'Speed Sorcerer',
    ACCURACY_ARCHER: 'Accuracy Archer',
    COMBO_NINJA: 'Combo Ninja',
  };

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const mobileNavItems = navSections.flatMap((s) => s.items).slice(0, 5);

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-14 z-40 hidden md:flex h-[calc(100vh-3.5rem)] flex-col transition-all duration-300',
          'bg-[#0a0a1a] border-r border-white/5',
          sidebarOpen ? 'w-64' : 'w-16',
        )}
      >

      {sidebarOpen && user && (
        <div className="mx-3 my-3 p-3 rounded-lg bg-white/5 border border-white/5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00d4ff] to-[#7c3aed] flex items-center justify-center text-sm font-bold shrink-0">
              {(user?.displayName || user?.username || '?')[0].toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{user?.displayName || user?.username}</p>
              <p className="text-xs text-muted-foreground truncate">{classDisplay[characterClass] || 'Keyboard Knight'}</p>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span className="pixel-text text-[10px] text-[#ffd700]">Lv.{user?.level || 1}</span>
            <div className="flex-1 xp-bar">
              <div
                className="xp-bar-fill"
                style={{ width: `${((user?.xp || 0) % 100)}%` }}
              />
            </div>
          </div>
          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Flame className="h-3 w-3 text-orange-500" />
            <span>Streak: {user?.streak || 0}</span>
          </div>
        </div>
      )}

      {/* Navigation List */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-4">
        {/* Menu Bar Toggle Item (Above all Sidebar Tabs) */}
        <div className="border-b border-white/5 pb-2">
          <button
            onClick={() => dispatch(setSidebarOpen(!sidebarOpen))}
            title={sidebarOpen ? 'Collapse Sidebar' : 'Extend Sidebar'}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#00d4ff] hover:bg-white/10 transition-all duration-200"
          >
            <Menu style={{ width: '20px', height: '20px', minWidth: '20px', minHeight: '20px' }} className="shrink-0" />
            {sidebarOpen && <span className="font-semibold text-xs tracking-wider uppercase text-[#00d4ff]">Menu</span>}
          </button>
        </div>
        {navSections.map((section) => (
          <div key={section.label}>
            {sidebarOpen && (
              <p className="px-3 pb-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">
                {section.label}
              </p>
            )}
            <div className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={item.label}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all duration-200 relative',
                      active
                        ? 'text-[#00d4ff] font-semibold bg-[#00d4ff]/10'
                        : 'text-muted-foreground hover:text-foreground hover:bg-white/5',
                    )}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-[#00d4ff] rounded-r-full shadow-[0_0_8px_#00d4ff]" />
                    )}
                    <Icon
                      className={cn('shrink-0 w-5 h-5 min-w-5 min-h-5', active ? 'text-[#00d4ff]' : 'text-muted-foreground')}
                    />
                    {sidebarOpen && <span className="truncate font-medium text-sm text-[#e8e8f0]">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}

        {isAdmin && sidebarOpen && (
          <div className="pt-2 border-t border-white/5">
            <p className="px-3 pb-1 text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Admin</p>
            <Link
              href="/admin/dashboard"
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-all',
                pathname.startsWith('/admin') ? 'text-destructive font-medium' : 'text-muted-foreground hover:text-foreground hover:bg-white/5',
              )}
            >
              <Settings className="h-5 w-5 shrink-0" />
              <span>Admin Panel</span>
            </Link>
          </div>
        )}
      </nav>

    </aside>

    {/* Mobile Bottom Nav */}
    <nav className="mobile-bottom-nav md:hidden">
      <div className="flex items-center justify-around">
        {mobileNavItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center gap-0.5 p-2 rounded-lg transition-colors min-w-[48px]',
                active ? 'text-[#00d4ff]' : 'text-muted-foreground',
              )}
            >
              <Icon className="shrink-0 w-5 h-5 min-w-5 min-h-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
    </>
  );
}
