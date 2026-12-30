'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ScopeCompany } from '@/lib/scope';
import { Flame, Flag, FlaskConical, Funnel, House, CirclePlay, Link2, Settings, type LucideIcon } from 'lucide-react';
import { ProjectSwitcher } from './ProjectSwitcher';
import { CompanySwitcher } from './CompanySwitcher';

export const navItems: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/', label: 'Overview', icon: House },
  { href: '/heatmap', label: 'Heatmap', icon: Flame },
  { href: '/replay', label: 'Replay', icon: CirclePlay },
  { href: '/funnels', label: 'Funnels', icon: Funnel },
  { href: '/flags', label: 'Feature Flags', icon: Flag },
  { href: '/experiments', label: 'Experiments', icon: FlaskConical },
  { href: '/test-links', label: 'Test Links', icon: Link2 },
  { href: '/settings', label: 'Settings', icon: Settings },
];

interface UserInfo {
  id: string;
  email: string;
  name: string | null;
}

function UserProfileFooter() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const pathname = usePathname();
  const active = pathname.startsWith('/account');

  useEffect(() => {
    fetch('/api/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.email) setUser(data); })
      .catch(() => {});
  }, []);

  if (!user) return null;

  const initial = (user.name?.[0] || user.email[0] || '?').toUpperCase();

  return (
    <div className="border-t border-gray-800 px-3 py-3">
      <Link
        href="/account"
        className={`flex items-center gap-3 rounded-lg px-3 py-2 transition ${
          active
            ? 'bg-gray-800 text-gray-100'
            : 'text-gray-400 hover:bg-gray-900 hover:text-gray-200'
        }`}
      >
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-medium text-white">
          {initial}
        </div>
        <div className="min-w-0 flex-1">
          {user.name && (
            <p className="truncate text-sm font-medium text-gray-100">{user.name}</p>
          )}
          <p className="truncate text-xs text-gray-500">{user.email}</p>
        </div>
      </Link>
    </div>
  );
}

export { UserProfileFooter };

export function Sidebar({
  companies,
  activeCompanyId,
}: {
  companies: ScopeCompany[];
  activeCompanyId: string | null;
}) {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col border-r border-gray-800 bg-gray-950 max-md:hidden">
      <div className="flex h-16 items-center border-b border-gray-800 px-6">
        <h1 className="text-lg font-bold text-gray-100">Analytics</h1>
      </div>

      <div className="border-b border-gray-800 px-3 py-3">
        <CompanySwitcher companies={companies} activeCompanyId={activeCompanyId} />
        <ProjectSwitcher activeCompanyId={activeCompanyId} />
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => {
          const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-gray-800 text-gray-100'
                  : 'text-gray-400 hover:bg-gray-900 hover:text-gray-200'
              }`}
            >
              <item.icon className="h-5 w-5 shrink-0" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <UserProfileFooter />
    </aside>
  );
}
