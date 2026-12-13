'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@clerk/nextjs';
import { CpuIcon, Cancel01Icon } from 'hugeicons-react';
import { AgentExecutionTrace } from '@/lib/types';
import { fetchLatestTrace } from '@/lib/api';

export default function TelemetryHud() {
  const { isSignedIn } = useAuth();
  const [open, setOpen] = useState(false);
  const [trace, setTrace] = useState<AgentExecutionTrace | null>(null);

  useEffect(() => {
    if (!isSignedIn) return;
    fetchLatestTrace().then(t => {
      if (t) setTrace(t);
    }).catch(() => {});

    const handler = (e: Event) => {
      const custom = e as CustomEvent<AgentExecutionTrace>;
      if (custom.detail) setTrace(custom.detail);
    };
    window.addEventListener('cinevault:trace', handler);
    return () => window.removeEventListener('cinevault:trace', handler);
  }, [isSignedIn]);

  if (!isSignedIn) return null;

  const totalMs = trace?.execution_time_ms;

  return (
    <aside aria-label="System telemetry" className="fixed bottom-4 right-4 z-40 font-mono text-xs">
      <button 
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#111317]/95 px-3 py-1.5 text-slate-700 dark:text-slate-300 shadow-lg backdrop-blur-md transition hover:border-slate-300 dark:hover:border-white/20 hover:text-slate-900 dark:hover:text-white"
        title="Open telemetry & query latency console"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
        <span className="font-semibold text-slate-800 dark:text-slate-200 text-[11px]">Telemetry</span>
        <span className="rounded bg-slate-100 dark:bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-slate-400 font-mono">
          {totalMs ? `Parallel ${totalMs}ms` : 'Ready'}
        </span>
      </button>

      {open && (
        <div className="absolute bottom-10 right-0 w-80 sm:w-96 rounded-xl border border-slate-200 dark:border-white/10 bg-white/98 dark:bg-[#16181e]/98 p-4 shadow-2xl backdrop-blur-xl flex flex-col gap-3 z-50 text-slate-700 dark:text-slate-300">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/[0.08] pb-2">
            <div className="flex items-center gap-2">
              <CpuIcon size={14} className="text-orange-600 dark:text-orange-400" />
              <strong className="text-slate-900 dark:text-white font-sans text-xs">Live Agent Telemetry</strong>
            </div>
            <button 
              onClick={() => setOpen(false)}
              className="text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
            >
              <Cancel01Icon size={14} />
            </button>
          </div>

          {trace ? (
            <div className="flex flex-col gap-1.5 text-[11px]">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                Query: <strong className="text-slate-800 dark:text-slate-200">{trace.shot_query}</strong>
              </div>
              {trace.steps.map(step => (
                <div key={step.step_number} className="flex items-center justify-between rounded bg-slate-50 dark:bg-white/[0.03] px-2.5 py-1.5 border border-slate-200 dark:border-white/[0.04]">
                  <span className="text-slate-600 dark:text-slate-400 truncate pr-2">{step.step_number}. {step.phase}</span>
                  <strong className="text-slate-900 dark:text-slate-200 font-mono shrink-0">{step.latency_ms}ms</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded bg-slate-50 dark:bg-white/[0.03] px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-white/[0.04]">
              Run a search to inspect live Gemini + Parallel API step latencies.
            </div>
          )}

          <div className="border-t border-slate-100 dark:border-white/[0.08] pt-2 text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed font-sans">
            <div>Federated Repositories: <strong className="text-slate-800 dark:text-slate-300">50+ Institutional Archives</strong></div>
            <div className="mt-0.5 font-mono text-[9.5px] text-slate-400 dark:text-slate-500">MCP Protocol: search_archival_footage</div>
          </div>
        </div>
      )}
    </aside>
  );
}
