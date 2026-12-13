'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/nextjs';
import { 
  Film01Icon, 
  PlayIcon, 
  Moon02Icon,
  Sun01Icon,
  UserCircleIcon
} from 'hugeicons-react';

export default function Header() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const savedTheme = localStorage.getItem('cinevault_theme') as 'dark' | 'light' | null;
    if (savedTheme) {
      setTheme(savedTheme);
      if (savedTheme === 'light') {
        document.documentElement.classList.remove('dark');
        document.documentElement.classList.add('light');
      } else {
        document.documentElement.classList.remove('light');
        document.documentElement.classList.add('dark');
      }
    }
  }, []);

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
    <header className="sticky top-0 z-50 flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] bg-white/95 dark:bg-[#0b0c0e]/95 px-6 py-3 backdrop-blur-md transition-colors">
      {/* Brand Identity */}
      <div className="flex items-center gap-4">
        <Link href="/" className="flex items-center gap-2.5 no-underline transition hover:opacity-90">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white shadow-sm">
            <Film01Icon size={18} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold tracking-tight text-slate-900 dark:text-white text-base">CineVault</span>
              <span className="rounded bg-orange-500/10 dark:bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-mono font-bold tracking-wider text-orange-600 dark:text-orange-400 border border-orange-500/20 dark:border-orange-500/30">STUDIO</span>
            </div>
            <div className="text-[9.5px] font-mono text-slate-500 dark:text-slate-400 leading-none">by Tech Sangi</div>
          </div>
        </Link>
        <div className="hidden lg:flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-white/[0.03] px-3 py-1 text-[11px] text-slate-600 dark:text-slate-400 font-mono">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
          <span>25 Institutional Vaults &bull; Public Domain Provenance</span>
        </div>
      </div>

      {/* Nav Actions & Profile */}
      <div className="flex items-center gap-2.5">
        <button 
          onClick={toggleTheme}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300 transition hover:border-slate-300 dark:hover:border-white/20 hover:text-slate-900 dark:hover:text-white"
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
          aria-label="Toggle Theme"
        >
          {theme === 'dark' ? <Sun01Icon size={15} /> : <Moon02Icon size={15} />}
        </button>

        <Link 
          href="/"
          className="hidden sm:inline-flex rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition hover:border-slate-300 dark:hover:border-white/20 hover:text-slate-900 dark:hover:text-white"
        >
          Overview
        </Link>

        <Link 
          href="/dashboard"
          className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-500"
        >
          <PlayIcon size={13} />
          <span>Studio Workspace</span>
        </Link>

        <a 
          href="/premiere/index.html" 
          target="_blank" 
          rel="noreferrer"
          className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-purple-500/20 dark:border-purple-500/30 bg-purple-500/10 px-3 py-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 transition hover:bg-purple-500/20"
        >
          <span className="font-mono font-bold text-[10px] text-purple-600 dark:text-purple-400">Pr</span>
          <span>Premiere Panel</span>
        </a>

        {/* Authentication & Workspace Identity */}
        <SignedIn>
          <UserButton afterSignOutUrl="/" />
        </SignedIn>
        <SignedOut>
          <SignInButton mode="modal">
            <button className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 transition hover:border-slate-300 dark:hover:border-white/20 hover:text-slate-900 dark:hover:text-white">
              <UserCircleIcon size={14} className="text-slate-500 dark:text-slate-400" />
              <span>Sign In</span>
            </button>
          </SignInButton>
        </SignedOut>
      </div>
    </header>
  );
}
