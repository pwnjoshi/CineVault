'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/nextjs';
import {
  Film01Icon,
  PlayIcon,
  Moon02Icon,
  Sun01Icon,
  UserCircleIcon,
  Menu01Icon,
  Cancel01Icon,
  ArrowRight01Icon
} from 'hugeicons-react';

const NAV_LINKS = [
  { label: 'Overview', href: '/' },
  { label: 'Workflow', href: '/#how-it-works' },
  { label: 'Who It’s For', href: '/#audiences' },
  { label: 'Vaults', href: '/#vaults' },
  { label: 'Early Access', href: '/#launch' }
];

export default function Header() {
  const pathname = usePathname();
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const savedTheme = localStorage.getItem('cinevault_theme') as 'dark' | 'light' | null;
    if (savedTheme === 'dark') {
      setTheme('dark');
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    } else {
      setTheme('light');
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('cinevault_theme', next);
    if (next === 'light') {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    } else {
      document.documentElement.classList.remove('light');
      document.documentElement.classList.add('dark');
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 dark:border-white/[0.08] bg-white/90 dark:bg-[#0b0c0e]/90 backdrop-blur-xl transition-colors">
      <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6 py-3 gap-3">
        {/* Brand Identity */}
        <Link href="/" className="flex items-center gap-2.5 no-underline transition hover:opacity-90 shrink-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white shadow-md shadow-orange-500/20">
            <Film01Icon size={18} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold tracking-tight text-slate-900 dark:text-white text-base">CineVault</span>
              <span className="rounded-md bg-orange-500/10 dark:bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-mono font-bold tracking-wider text-orange-600 dark:text-orange-400 border border-orange-500/25">
                STUDIO
              </span>
            </div>
            <div className="text-[9.5px] font-mono text-slate-500 dark:text-slate-400 leading-none mt-0.5">
              by Tech Sangi
            </div>
          </div>
        </Link>

        {/* Center Segmented Pill Navbar (Desktop) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1 rounded-full border border-slate-200/90 dark:border-white/[0.09] bg-slate-100/90 dark:bg-white/[0.04] p-1 shadow-inner"
        >
          {NAV_LINKS.map((item) => {
            const isOverview = item.href === '/' && pathname === '/';
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                  isOverview
                    ? 'bg-white dark:bg-[#1c1f26] text-slate-900 dark:text-white shadow-sm border border-slate-200/80 dark:border-white/10'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/70 dark:hover:bg-white/[0.05]'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions & Profile */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-white/[0.09] bg-slate-100/80 dark:bg-white/[0.04] text-slate-600 dark:text-slate-300 transition hover:border-slate-300 dark:hover:border-white/20 hover:text-slate-900 dark:hover:text-white"
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
            aria-label="Toggle Theme"
          >
            {theme === 'dark' ? <Sun01Icon size={15} /> : <Moon02Icon size={15} />}
          </button>

          {/* Premiere Pro Panel — visible only when signed in, clean /premiere route */}
          <SignedIn>
            <a
              href="/premiere"
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-purple-500/25 dark:border-purple-500/30 bg-purple-500/10 px-3.5 py-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 transition hover:bg-purple-500/20"
            >
              <span className="font-mono font-bold text-[10px] text-purple-600 dark:text-purple-400">Pr</span>
              <span>Premiere Pro</span>
            </a>
          </SignedIn>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-3.5 sm:px-4 py-1.5 text-xs font-semibold text-white shadow-sm shadow-orange-600/25 transition hover:bg-orange-500"
          >
            <PlayIcon size={13} />
            <span className="hidden sm:inline">Studio Workspace</span>
            <span className="sm:hidden">Studio</span>
          </Link>

          {/* Authentication & Workspace Identity */}
          <div className="hidden sm:flex items-center">
            <SignedIn>
              <UserButton afterSignOutUrl="/" />
            </SignedIn>
            <SignedOut>
              <SignInButton mode="modal">
                <button className="flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/[0.09] bg-slate-100/80 dark:bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition hover:border-slate-300 dark:hover:border-white/20 hover:text-slate-900 dark:hover:text-white">
                  <UserCircleIcon size={14} className="text-slate-500 dark:text-slate-400" />
                  <span>Sign In</span>
                </button>
              </SignInButton>
            </SignedOut>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-white/[0.09] bg-slate-100/80 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 transition hover:bg-slate-200/70 dark:hover:bg-white/10"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <Cancel01Icon size={16} /> : <Menu01Icon size={16} />}
          </button>
        </div>
      </div>

      {/* Phone-Responsive Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#0f1115] px-4 py-4 space-y-3 shadow-xl">
          <nav className="grid grid-cols-2 gap-2" aria-label="Mobile Navigation">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:border-orange-500/40"
              >
                <span>{item.label}</span>
                <ArrowRight01Icon size={13} className="text-slate-400" />
              </Link>
            ))}
            <SignedIn>
              <a
                href="/premiere"
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-purple-500/25 bg-purple-500/10 px-3.5 py-2.5 text-xs font-medium text-purple-700 dark:text-purple-300"
              >
                <span>Premiere Pro</span>
                <span className="font-mono font-bold text-[10px]">Pr</span>
              </a>
            </SignedIn>
          </nav>

          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/[0.06]">
            <SignedIn>
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <UserButton afterSignOutUrl="/" />
                <span>Account Active</span>
              </div>
            </SignedIn>
            <SignedOut>
              <SignInButton mode="modal">
                <button className="flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.04] px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <UserCircleIcon size={14} />
                  <span>Sign In</span>
                </button>
              </SignInButton>
            </SignedOut>
            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-4 py-2 text-xs font-semibold text-white"
            >
              <PlayIcon size={13} />
              <span>Open Studio</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
