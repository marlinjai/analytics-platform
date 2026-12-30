'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ScopeCompany } from '@/lib/scope';
import { UserProfileFooter, navItems } from './Sidebar';
import { ProjectSwitcher } from './ProjectSwitcher';
import { CompanySwitcher } from './CompanySwitcher';
import { Menu, X } from 'lucide-react';


export function MobileNav({
  companies,
  activeCompanyId,
}: {
  companies: ScopeCompany[];
  activeCompanyId: string | null;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close drawer on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Close drawer on Escape key
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <>
      {/* Mobile top bar — only visible below md breakpoint */}
      <header className="fixed left-0 right-0 top-0 z-40 flex h-14 items-center justify-between border-b border-gray-800 bg-gray-950 px-4 md:hidden">
        <h1 className="text-base font-bold text-gray-100">Analytics</h1>
        <button
          onClick={() => setOpen(true)}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition"
        >
          {/* Hamburger icon */}
          <Menu className="h-5 w-5" aria-hidden />
        </button>
      </header>

      {/* Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
          aria-hidden="true"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Slide-out drawer */}
      <div
        className={`fixed left-0 top-0 z-50 flex h-full w-64 flex-col border-r border-gray-800 bg-gray-950 transition-transform duration-300 ease-in-out md:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-modal="true"
        role="dialog"
        aria-label="Navigation"
      >
        {/* Drawer header */}
        <div className="flex h-14 items-center justify-between border-b border-gray-800 px-4">
          <h1 className="text-base font-bold text-gray-100">Analytics</h1>
          <button
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-800 hover:text-gray-200 transition"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {/* Company + project switchers — kept consistent with the desktop Sidebar */}
        <div className="border-b border-gray-800 px-3 py-3">
          <CompanySwitcher companies={companies} activeCompanyId={activeCompanyId} />
          <ProjectSwitcher activeCompanyId={activeCompanyId} />
        </div>

        {/* Nav links */}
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
      </div>
    </>
  );
}
