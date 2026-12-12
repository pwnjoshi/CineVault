'use client';

import React from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-6 text-center">
      <div className="max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#16181e] p-8 shadow-lg">
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
          Workspace Recovery
        </span>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-2">
          Unexpected Studio Exception
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
          {error?.message || 'An unexpected error occurred while rendering this view.'}
        </p>
        <div className="flex items-center justify-center gap-3 mt-6">
          <button
            onClick={() => reset()}
            className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500 transition"
          >
            Retry View
          </button>
          <Link
            href="/"
            className="rounded-lg border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
