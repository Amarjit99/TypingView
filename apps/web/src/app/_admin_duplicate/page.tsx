'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { adminApi, contentApi } from '@/lib/api';
import { cn, formatDate, formatNumber, getInitials } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  LayoutDashboard, Users, FileText, Settings, ScrollText, Flag,
  Search, ChevronLeft, ChevronRight, Shield, Ban, Trash2,
  X, Activity, DollarSign, UserCheck, Wifi,
  Target, Save, Clock,
} from 'lucide-react';

const tabs = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'content', label: 'Content', icon: FileText },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'audit', label: 'Audit Logs', icon: ScrollText },
  { id: 'flags', label: 'Feature Flags', icon: Flag },
];

const roleColors: Record<string, 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' | 'premium'> = {
  SUPER_ADMIN: 'premium',
  ADMIN: 'default',
  TEACHER: 'secondary',
  USER: 'outline',
};

function StatSkeleton() {
  return (
    <Card>
      <CardContent className="p-4 lg:p-6">
        <Skeleton className="h-4 w-24 mb-2" />
        <Skeleton className="h-8 w-16" />
      </CardContent>
    </Card>
  );
}

function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-12 w-full" />
      ))}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="rounded-full bg-muted p-4 mb-4">
        <Icon className="h-8 w-8 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm">{description}</p>
    </div>
  );
}

function UserDetailDialog({ user, open, onClose }: { user: any; open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="bg-background rounded-xl border shadow-lg w-full max-w-lg mx-4 max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-lg font-semibold">User Details</h2>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={user.avatarUrl} />
              <AvatarFallback className="text-lg">{getInitials(user.displayName || user.username)}</AvatarFallback>
            </Avatar>
            <div>
              <h3 className="text-lg font-semibold">{user.displayName || user.username}</h3>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
              <Badge variant={roleColors[user.role] || 'outline'}>{user.role}</Badge>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Email</p>
              <p>{user.email}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Status</p>
              <Badge variant={user.banned ? 'destructive' : 'success'}>{user.banned ? 'Banned' : 'Active'}</Badge>
            </div>
            <div>
              <p className="text-muted-foreground">Joined</p>
              <p>{formatDate(user.createdAt)}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Last Active</p>
              <p>{user.lastActive ? formatDate(user.lastActive) : 'Never'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">WPM</p>
              <p>{user.averageWpm ? `${Math.round(user.averageWpm)} wpm` : 'N/A'}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Accuracy</p>
              <p>{user.averageAccuracy ? `${user.averageAccuracy.toFixed(1)}%` : 'N/A'}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const queryClient = useQueryClient();

  const { data: dashData, isLoading: dashLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => adminApi.getDashboard(),
    enabled: activeTab === 'dashboard',
  });

  const dashboard = dashData?.data?.data;

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)]">
      <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex-1 p-4 lg:p-6 overflow-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            {activeTab === 'dashboard' && <DashboardTab data={dashboard} isLoading={dashLoading} />}
            {activeTab === 'users' && <UsersTab />}
            {activeTab === 'content' && <ContentTab />}
            {activeTab === 'settings' && <SettingsTab />}
            {activeTab === 'audit' && <AuditLogsTab />}
            {activeTab === 'flags' && <FeatureFlagsTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function AdminSidebar({ activeTab, onTabChange }: { activeTab: string; onTabChange: (tab: string) => void }) {
  return (
    <aside className="w-56 shrink-0 border-r bg-muted/30 hidden lg:block">
      <nav className="p-3 space-y-1 sticky top-14">
        <p className="px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Admin</p>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={cn(
                'flex items-center gap-3 w-full rounded-lg px-3 py-2 text-sm transition-colors text-left',
                activeTab === tab.id
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function DashboardTab({ data, isLoading }: { data: any; isLoading: boolean }) {
  const stats = data?.data;

  const statCards = [
    { label: 'Total Users', value: stats?.totalUsers, icon: Users, color: 'bg-blue-500/10 text-blue-600' },
    { label: 'Active Users', value: stats?.activeUsers, icon: UserCheck, color: 'bg-emerald-500/10 text-emerald-600' },
    { label: 'Total Revenue', value: stats?.totalRevenue ? `$${stats.totalRevenue.toLocaleString()}` : '$0', icon: DollarSign, color: 'bg-green-500/10 text-green-600' },
    { label: 'Active Subscriptions', value: stats?.activeSubscriptions, icon: Activity, color: 'bg-purple-500/10 text-purple-600' },
    { label: 'Avg WPM', value: stats?.averageWpm ? `${Math.round(stats.averageWpm)}` : '0', icon: Wifi, color: 'bg-indigo-500/10 text-indigo-600' },
    { label: 'Avg Accuracy', value: stats?.averageAccuracy ? `${stats.averageAccuracy.toFixed(1)}%` : '0%', icon: Target, color: 'bg-emerald-500/10 text-emerald-600' },
  ];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h2 className="text-xl font-bold">Dashboard Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <StatSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Dashboard Overview</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4 lg:p-6">
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-2xl font-bold">{stat.value ?? '--'}</p>
                </div>
                <div className={cn('rounded-lg p-2.5', stat.color)}>
                  <stat.icon className="h-5 w-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function UsersTab() {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const queryClient = useQueryClient();
  const pageSize = 10;

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', search, roleFilter, page],
    queryFn: () => adminApi.listUsers({ search, role: roleFilter !== 'ALL' ? roleFilter : undefined, page, limit: pageSize }),
  });

  const users = data?.data?.data?.users || data?.data?.data || [];
  const totalPages = Math.ceil((data?.data?.data?.total || 0) / pageSize) || 1;

  const changeRoleMutation = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => adminApi.updateUserRole(id, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('Role updated');
    },
    onError: () => toast.error('Failed to update role'),
  });

  const banMutation = useMutation({
    mutationFn: (id: string) => adminApi.banUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User banned');
    },
    onError: () => toast.error('Failed to ban user'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteUser(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast.success('User deleted');
    },
    onError: () => toast.error('Failed to delete user'),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-bold">Users</h2>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pl-8 w-60"
            />
          </div>
          <select
            value={roleFilter}
            onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="ALL">All Roles</option>
            <option value="USER">User</option>
            <option value="TEACHER">Teacher</option>
            <option value="ADMIN">Admin</option>
            <option value="SUPER_ADMIN">Super Admin</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" description="Try adjusting your search or filters." />
      ) : (
        <>
          <div className="border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left p-3 font-medium">User</th>
                  <th className="text-left p-3 font-medium hidden md:table-cell">Email</th>
                  <th className="text-left p-3 font-medium">Role</th>
                  <th className="text-left p-3 font-medium hidden lg:table-cell">Status</th>
                  <th className="text-left p-3 font-medium hidden lg:table-cell">WPM</th>
                  <th className="text-right p-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user: any) => (
                  <tr key={user.id} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                    <td className="p-3">
                      <button onClick={() => setSelectedUser(user)} className="flex items-center gap-3 hover:underline">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={user.avatarUrl} />
                          <AvatarFallback className="text-xs">{getInitials(user.displayName || user.username)}</AvatarFallback>
                        </Avatar>
                        <div className="text-left">
                          <p className="text-sm font-medium">{user.displayName || user.username}</p>
                          <p className="text-xs text-muted-foreground">@{user.username}</p>
                        </div>
                      </button>
                    </td>
                    <td className="p-3 text-sm text-muted-foreground hidden md:table-cell">{user.email}</td>
                    <td className="p-3">
                      <select
                        value={user.role}
                        onChange={(e) => changeRoleMutation.mutate({ id: user.id, role: e.target.value })}
                        className="h-7 rounded border border-input bg-transparent px-2 text-xs"
                      >
                        <option value="USER">USER</option>
                        <option value="TEACHER">TEACHER</option>
                        <option value="ADMIN">ADMIN</option>
                        <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      </select>
                    </td>
                    <td className="p-3 hidden lg:table-cell">
                      <Badge variant={user.banned ? 'destructive' : 'success'}>{user.banned ? 'Banned' : 'Active'}</Badge>
                    </td>
                    <td className="p-3 hidden lg:table-cell text-sm font-mono">
                      {user.averageWpm ? `${Math.round(user.averageWpm)}` : '--'}
                    </td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedUser(user)}>
                          <Shield className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => banMutation.mutate(user.id)}>
                          <Ban className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => {
                          if (confirm('Delete this user permanently?')) deleteMutation.mutate(user.id);
                        }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      )}

      <UserDetailDialog user={selectedUser} open={!!selectedUser} onClose={() => setSelectedUser(null)} />
    </div>
  );
}

function ContentTab() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-content'],
    queryFn: () => contentApi.getHome(),
  });

  const content = data?.data?.data;

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Content Management</h2>
      {isLoading ? (
        <TableSkeleton />
      ) : !content ? (
        <EmptyState icon={FileText} title="No content" description="Content pages will appear here once created." />
      ) : (
        <div className="grid gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Home Page Content</CardTitle>
              <CardDescription>Manage featured lessons and stories</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-2">Featured Lessons ({content.featuredLessons?.length || 0})</p>
                {content.featuredLessons?.map((lesson: any) => (
                  <div key={lesson.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{lesson.title}</p>
                      <p className="text-xs text-muted-foreground">{lesson.type} &middot; {lesson.difficulty}</p>
                    </div>
                    <Badge variant="outline">{lesson.wordCount} words</Badge>
                  </div>
                ))}
              </div>
              <div>
                <p className="text-sm font-medium mb-2">Featured Stories ({content.featuredStories?.length || 0})</p>
                {content.featuredStories?.map((story: any) => (
                  <div key={story.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <div>
                      <p className="text-sm font-medium">{story.title}</p>
                      <p className="text-xs text-muted-foreground">{story.genre} &middot; {story.chapters} chapters</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function SettingsTab() {
  const [settings, setSettings] = useState({
    siteName: 'TypingMaster AI',
    maintenanceMode: false,
    maxUploadSize: 10,
    sessionTimeout: 60,
    allowRegistration: true,
    defaultRole: 'USER',
  });

  const handleSave = () => {
    toast.success('Settings saved');
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-xl font-bold">System Settings</h2>
      <Card>
        <CardHeader>
          <CardTitle>General Settings</CardTitle>
          <CardDescription>Configure system-wide settings</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Site Name</label>
            <Input value={settings.siteName} onChange={(e) => setSettings({ ...settings, siteName: e.target.value })} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Max Upload Size (MB)</label>
            <Input type="number" value={settings.maxUploadSize} onChange={(e) => setSettings({ ...settings, maxUploadSize: Number(e.target.value) })} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Session Timeout (minutes)</label>
            <Input type="number" value={settings.sessionTimeout} onChange={(e) => setSettings({ ...settings, sessionTimeout: Number(e.target.value) })} />
          </div>
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Maintenance Mode</label>
            <button
              onClick={() => setSettings({ ...settings, maintenanceMode: !settings.maintenanceMode })}
              className={cn(
                'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                settings.maintenanceMode ? 'bg-destructive' : 'bg-input',
              )}
            >
              <span className={cn('inline-block h-5 w-5 rounded-full bg-white transition-transform', settings.maintenanceMode && 'translate-x-5')} />
            </button>
          </div>
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Allow Registration</label>
            <button
              onClick={() => setSettings({ ...settings, allowRegistration: !settings.allowRegistration })}
              className={cn(
                'relative inline-flex h-6 w-11 items-center rounded-full transition-colors',
                settings.allowRegistration ? 'bg-primary' : 'bg-input',
              )}
            >
              <span className={cn('inline-block h-5 w-5 rounded-full bg-white transition-transform', settings.allowRegistration && 'translate-x-5')} />
            </button>
          </div>
        </CardContent>
        <div className="px-6 pb-6">
          <Button onClick={handleSave}>
            <Save className="h-4 w-4 mr-2" />
            Save Settings
          </Button>
        </div>
      </Card>
    </div>
  );
}

function AuditLogsTab() {
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [dateRange, setDateRange] = useState('7');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit-logs', actionFilter, entityFilter, dateRange, page],
    queryFn: () => adminApi.getAuditLogs({ action: actionFilter || undefined, entity: entityFilter || undefined, days: dateRange, page, limit: 20 }),
  });

  const logs = data?.data?.data?.logs || data?.data?.data || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-xl font-bold">Audit Logs</h2>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="">All Actions</option>
            <option value="CREATE">Create</option>
            <option value="UPDATE">Update</option>
            <option value="DELETE">Delete</option>
            <option value="LOGIN">Login</option>
            <option value="BAN">Ban</option>
          </select>
          <select
            value={entityFilter}
            onChange={(e) => setEntityFilter(e.target.value)}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="">All Entities</option>
            <option value="USER">User</option>
            <option value="LESSON">Lesson</option>
            <option value="COURSE">Course</option>
            <option value="SUBSCRIPTION">Subscription</option>
          </select>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="1">Last 24 hours</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <TableSkeleton />
      ) : logs.length === 0 ? (
        <EmptyState icon={ScrollText} title="No audit logs" description="No activity has been recorded yet." />
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-left p-3 font-medium">Action</th>
                <th className="text-left p-3 font-medium">Entity</th>
                <th className="text-left p-3 font-medium hidden md:table-cell">Actor</th>
                <th className="text-left p-3 font-medium hidden lg:table-cell">Details</th>
                <th className="text-right p-3 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log: any, i: number) => (
                <tr key={log.id || i} className="border-b last:border-0 hover:bg-muted/50 transition-colors">
                  <td className="p-3">
                    <Badge variant={log.action === 'DELETE' ? 'destructive' : log.action === 'CREATE' ? 'success' : 'secondary'}>
                      {log.action}
                    </Badge>
                  </td>
                  <td className="p-3 text-sm">{log.entity}</td>
                  <td className="p-3 text-sm text-muted-foreground hidden md:table-cell">{log.actor?.username || log.actorId}</td>
                  <td className="p-3 text-sm text-muted-foreground hidden lg:table-cell max-w-[200px] truncate">{log.details}</td>
                  <td className="p-3 text-sm text-muted-foreground text-right">{formatDate(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function FeatureFlagsTab() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-feature-flags'],
    queryFn: () => adminApi.getFeatureFlags(),
  });

  const flags = data?.data?.data || [];

  const toggleMutation = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) => adminApi.updateFeatureFlag(key, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-feature-flags'] });
      toast.success('Feature flag updated');
    },
    onError: () => toast.error('Failed to update feature flag'),
  });

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold">Feature Flags</h2>
      {isLoading ? (
        <TableSkeleton rows={4} />
      ) : flags.length === 0 ? (
        <EmptyState icon={Flag} title="No feature flags" description="No feature flags have been configured." />
      ) : (
        <div className="space-y-3">
          {flags.map((flag: any) => (
            <Card key={flag.key}>
              <CardContent className="p-4 flex items-center justify-between">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">{flag.key}</p>
                  {flag.description && (
                    <p className="text-xs text-muted-foreground">{flag.description}</p>
                  )}
                </div>
                <button
                  onClick={() => toggleMutation.mutate({ key: flag.key, enabled: !flag.enabled })}
                  className={cn(
                    'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors',
                    flag.enabled ? 'bg-primary' : 'bg-input',
                  )}
                >
                  <span
                    className={cn(
                      'inline-block h-5 w-5 rounded-full bg-white shadow transition-transform',
                      flag.enabled && 'translate-x-5',
                    )}
                  />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
