'use client';
import Link from 'next/link';
import { Sidebar } from '@/components/layout/sidebar';
import { Navbar } from '@/components/layout/navbar';
import { useAuth } from '@/hooks/useAuth';
import { useAppSelector } from '@/hooks/useAppSelector';
import { cn } from '@/lib/utils';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth(false);
  const sidebarOpen = useAppSelector((state) => state.ui.sidebarOpen);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex flex-1 relative">
        <Sidebar />
        <div
          className={cn(
            'flex-1 transition-all duration-300 mobile-content min-w-0',
            sidebarOpen ? 'md:ml-64' : 'md:ml-16',
          )}
        >
          {!isAuthenticated && (
            <div className="bg-gradient-to-r from-[#00d4ff]/10 via-[#7c3aed]/10 to-[#ffd700]/10 border-b border-white/10 px-4 py-2 text-xs flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
              <div className="flex items-center gap-2">
                <span className="text-sm">🎮</span>
                <span><strong>Guest Mode:</strong> Play typing tests & explore features freely! Sign in to save progress & stats.</span>
              </div>
              <div className="flex items-center gap-3">
                <Link href="/login" className="text-[#00d4ff] hover:underline font-medium">Sign In</Link>
                <span>·</span>
                <Link href="/register" className="text-[#ffd700] hover:underline font-medium">Create Free Account</Link>
              </div>
            </div>
          )}
          <main className="p-4 lg:p-6 animate-in">{children}</main>
        </div>
      </div>
    </div>
  );
}
