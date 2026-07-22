'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard, BookOpen, GraduationCap, FileText, Swords,
  Users, Settings, ScrollText, Flag,
} from 'lucide-react';

const adminNavItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/lessons', label: 'Lessons', icon: BookOpen },
  { href: '/admin/courses', label: 'Courses', icon: GraduationCap },
  { href: '/admin/stories', label: 'Stories', icon: FileText },
  { href: '/admin/challenges', label: 'Challenges', icon: Swords },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
  { href: '/admin/audit-logs', label: 'Audit Logs', icon: ScrollText },
  { href: '/admin/feature-flags', label: 'Feature Flags', icon: Flag },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div>
      <div className="mb-6 flex items-center gap-1 overflow-x-auto pb-2">
        {adminNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          const href = ['/admin/users', '/admin/settings', '/admin/audit-logs', '/admin/feature-flags'].includes(item.href)
            ? `/admin?tab=${item.label.toLowerCase().replace(' ', '-')}`
            : item.href;
          return (
            <Link
              key={item.href}
              href={href}
              className={cn(
                'flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors shrink-0',
                isActive
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
      {children}
    </div>
  );
}
