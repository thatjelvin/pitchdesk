'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Building2,
  Users,
  Mail,
  Search,
  BarChart3,
  Settings,
  LogOut,
  ChevronRight,
  Zap,
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Workspaces', href: '/dashboard/workspaces', icon: Building2 },
  { name: 'Team', href: '/dashboard/team', icon: Users },
  { name: 'Settings', href: '/dashboard/settings', icon: Settings },
];

const workspaceNav = [
  { name: 'Overview', href: '', icon: LayoutDashboard },
  { name: 'Prospects', href: '/prospects', icon: Search },
  { name: 'Emails', href: '/emails', icon: Mail },
  { name: 'Campaigns', href: '/campaigns', icon: BarChart3 },
  { name: 'Config', href: '/config', icon: Settings },
];

interface SidebarProps {
  workspaceId?: string;
  workspaceName?: string;
}

export function Sidebar({ workspaceId, workspaceName }: SidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();

  const navItems = workspaceId
    ? workspaceNav.map((item) => ({
        ...item,
        href: `/dashboard/workspaces/${workspaceId}${item.href}`,
      }))
    : navigation;

  return (
    <aside className="flex h-screen w-64 flex-col border-r bg-white">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <Zap className="h-6 w-6 text-indigo-600" />
        <span className="text-xl font-bold text-gray-900">OutPitch</span>
      </div>

      {/* Workspace context */}
      {workspaceId && workspaceName && (
        <div className="border-b px-4 py-3">
          <Link
            href="/dashboard/workspaces"
            className="flex items-center text-xs text-gray-500 hover:text-gray-700"
          >
            ← All Workspaces
          </Link>
          <p className="mt-1 truncate text-sm font-semibold text-gray-900">
            {workspaceName}
          </p>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
              {isActive && <ChevronRight className="ml-auto h-4 w-4" />}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="border-t p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-sm font-medium text-indigo-700">
            {session?.user?.name?.[0] || session?.user?.email?.[0]?.toUpperCase() || '?'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-gray-900">
              {session?.user?.name || 'User'}
            </p>
            <p className="truncate text-xs text-gray-500">
              {session?.user?.email}
            </p>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            className="rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
