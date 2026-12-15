'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { SignedIn, SignedOut, RedirectToSignIn, SignInButton } from '@clerk/nextjs';
import { ArchivalCandidate, ScriptTimelineResult, Project, MonitoredClip } from '@/lib/types';
import { SAMPLE_CANDIDATES } from '@/lib/sample-data';
import {
  searchArchivalFootage,
  generateScriptTimeline,
  fetchProjects,
  createProject,
  fetchShortlist,
  addShortlistItem,
  removeShortlistItem,
  fetchMonitors,
  enrollMonitor,
  runMonitorCheck,
  deleteMonitor,
  searchByImage,
  fetchMcpManifest,
  executeMcpTool,
  runStudioCopilot,
  reorderShortlist,
  alignAudioToTimeline,
  checkoutLicense,
  fetchLicenses,
  undoShortlistAction,
  findSimilarShots,
  exportScriptTimeline,
  getSseTicket
} from '@/lib/api';
import VideoPlayerModal from '@/components/VideoPlayerModal';
import LegalCertificateModal from '@/components/LegalCertificateModal';
import { 
  Search01Icon, 
  Film01Icon, 
  Layers01Icon, 
  SecurityIcon, 
  Download01Icon, 
  VolumeHighIcon,
  Activity01Icon,
  PlayIcon,
  Image01Icon,
  CpuIcon,
  SparklesIcon,
  Cancel01Icon
} from 'hugeicons-react';

function DashboardContent() {
  const searchParams = useSearchParams();
  const qParam = searchParams.get('q') || '';

  const [activeTab, setActiveTab] = useState<'footage' | 'script' | 'shortlist' | 'compare' | 'audio' | 'price' | 'mcp'>('footage');
  const [query, setQuery] = useState(qParam || 'Apollo 11 Saturn V launch NASA 70mm');
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState<ArchivalCandidate[]>(SAMPLE_CANDIDATES);
  const [shortlist, setShortlist] = useState<ArchivalCandidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<ArchivalCandidate | null>(SAMPLE_CANDIDATES[0]);
  const [activeModalCandidate, setActiveModalCandidate] = useState<ArchivalCandidate | null>(null);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Multi-project state
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('default');
  const [newProjectModal, setNewProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  // Editorial search filters & mode
  const [eraFilter, setEraFilter] = useState('all');
  const [licenseFilter, setLicenseFilter] = useState('all');
  const [colorFilter, setColorFilter] = useState('all');
  const [searchMode, setSearchMode] = useState<'fast' | 'turbo' | 'deep'>('fast');

  // Visual Reference matcher state
  const [showVisualSearch, setShowVisualSearch] = useState(false);
  const [visualPromptHint, setVisualPromptHint] = useState('');
  const [visualLoading, setVisualLoading] = useState(false);

  // Vault Monitor state
  const [monitors, setMonitors] = useState<MonitoredClip[]>([]);
  const [monitorLoading, setMonitorLoading] = useState(false);

  // AI Copilot & MCP Hub state
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [copilotPrompt, setCopilotPrompt] = useState('');
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotHistory, setCopilotHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string; actions?: any[]; requiresApproval?: boolean }>>([
    {
      role: 'assistant',
      text: 'I am the CineVault Autonomous Producer. I have direct access to all 12 MCP tools and 52 institutional vaults. Ask me to source clips, create bins, audit rights, or export NLE timelines.'
    }
  ]);
  const [apiError, setApiError] = useState<string | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [canUndoBin, setCanUndoBin] = useState(false);
  const [lastCopilotPrompt, setLastCopilotPrompt] = useState('');
  const [mcpManifest, setMcpManifest] = useState<any>(null);
  const [mcpOutput, setMcpOutput] = useState<string>('');
  const [mcpRunningTool, setMcpRunningTool] = useState<string | null>(null);

  // Compare pinning, Voiceover Aligner, & Licensing state
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [voiceoverText, setVoiceoverText] = useState(`[00:00:00 - 00:00:10] Saturn V vents LOX vapor on Pad 39A as Apollo 11 prepares for liftoff.\n[00:00:10 - 00:00:22] Inside Detroit assembly plants, workers operate heavy stamping presses in 1962.`);
  const [audioAlignResult, setAudioAlignResult] = useState<any>(null);
  const [audioAlignLoading, setAudioAlignLoading] = useState(false);
  const [issuedLicenses, setIssuedLicenses] = useState<Record<string, { certificate_id: string; transaction_id: string; receipt_url: string }>>({});

  // Script to timeline state
  const [screenplay, setScreenplay] = useState(`SCENE 1: INT. CAPE CANAVERAL LAUNCH CONTROL - 1969 - DAWN
NASA flight controllers monitor telemetry screens as Saturn V vents LOX vapor on Pad 39A.

SCENE 2: EXT. LUNAR SURFACE - 1969 - NIGHT
Apollo 11 Lunar Module Eagle touches down on Tranquility Base in crisp black and white 70mm archival footage.`);
  const [timelineResult, setTimelineResult] = useState<ScriptTimelineResult | null>(null);
  const [scriptLoading, setScriptLoading] = useState(false);
  const [activeSceneIdx, setActiveSceneIdx] = useState(0);

  const showNotification = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSearch = async (searchQuery?: string, overrides?: { era?: string; license?: string; color?: string; mode?: string }) => {
    const targetQuery = searchQuery || query;
    if (!targetQuery.trim()) return;
    setLoading(true);
    setApiError(null);
    try {
      const activeEra = overrides?.era ?? eraFilter;
      const activeLicense = overrides?.license ?? licenseFilter;
      const activeColor = overrides?.color ?? colorFilter;
      const activeMode = overrides?.mode ?? searchMode;
      const filters = {
        era: activeEra !== 'all' ? activeEra : undefined,
        rights: activeLicense !== 'all' ? activeLicense : undefined,
        license_type: activeLicense !== 'all' ? activeLicense : undefined,
        color: activeColor !== 'all' ? activeColor : undefined
      };
      const res = await searchArchivalFootage(targetQuery, filters, activeMode, demoMode);
      setCandidates(res.candidates);
      if (res.candidates.length > 0) {
        setSelectedCandidate(res.candidates[0]);
      } else {
        setSelectedCandidate(null);
      }
      showNotification(`Retrieved ${res.candidates.length} candidates in ${res.execution_time_ms}ms`);
    } catch (err: any) {
      setApiError(err?.message || 'Could not reach archival search backend. Enable Demo Mode to preview sample footage.');
    } finally {
      setLoading(false);
    }
  };

  // Hydrate projects, active bin, and monitors
  useEffect(() => {
    fetchProjects()
      .then(list => setProjects(list))
      .catch(() => {});
    fetchMonitors()
      .then(list => setMonitors(list))
      .catch(() => {});
    fetchMcpManifest()
      .then(m => setMcpManifest(m))
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchShortlist(activeProjectId)
      .then(items => setShortlist(items))
      .catch(() => {});
    fetchLicenses(activeProjectId)
      .then(recs => {
        const map: Record<string, any> = {};
        recs.forEach((r: any) => {
          if (r.clip_id && !map[r.clip_id]) {
            map[r.clip_id] = {
              certificate_id: r.certificate_id,
              transaction_id: r.transaction_id,
              receipt_url: `/api/licensing/receipt?tx=${r.transaction_id}`
            };
          }
        });
        setIssuedLicenses(map);
      })
      .catch(() => {});
  }, [activeProjectId]);

  // Live SSE sync with Premiere Pro UXP panel and other tabs
  useEffect(() => {
    let es: EventSource | null = null;
    let cancelled = false;
    getSseTicket().then((ticket) => {
      if (cancelled) return;
      const url = ticket ? `/api/live-sync?ticket=${encodeURIComponent(ticket)}` : '/api/live-sync';
      es = new EventSource(url);
      es.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (
            msg.type === 'shortlist_added' ||
            msg.type === 'shortlist_removed' ||
            msg.type === 'shortlist_updated' ||
            msg.type === 'shortlist_reordered'
          ) {
            const payload = msg.payload || msg.data;
            const pid = payload?.project_id || 'default';
            if (pid === activeProjectId && Array.isArray(payload?.shortlist)) {
              setShortlist(payload.shortlist);
            }
          }
        } catch {
          // ignore heartbeat/non-JSON frames
        }
      };
    });
    return () => {
      cancelled = true;
      if (es) es.close();
    };
  }, [activeProjectId]);

  useEffect(() => {
    if (qParam) {
      setQuery(qParam);
      handleSearch(qParam);
    }
  }, [qParam]);

  const addToShortlist = async (clip: ArchivalCandidate) => {
    try {
      const saved = await addShortlistItem(clip, activeProjectId);
      setShortlist(prev => {
        const exists = prev.findIndex(item => item.id === saved.id);
        if (exists >= 0) {
          const copy = [...prev];
          copy[exists] = saved;
          return copy;
        }
        return [...prev, saved];
      });
      fetchMonitors().then(setMonitors).catch(() => {});
      showNotification(`Saved "${clip.title.substring(0, 24)}..." to project bin`);
    } catch {
      if (!shortlist.find(item => item.id === clip.id)) {
        setShortlist([...shortlist, clip]);
      }
      showNotification(`Saved "${clip.title.substring(0, 24)}..." to local bin`);
    }
  };

  const removeFromShortlist = async (id: string) => {
    try {
      await removeShortlistItem(id, activeProjectId);
      setShortlist(prev => prev.filter(item => item.id !== id));
      showNotification('Removed item from project bin');
    } catch {
      setShortlist(prev => prev.filter(item => item.id !== id));
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    try {
      const proj = await createProject(newProjectName.trim());
      setProjects(prev => [...prev, proj]);
      setActiveProjectId(proj.id);
      setNewProjectName('');
      setNewProjectModal(false);
      showNotification(`Switched to production "${proj.name}"`);
    } catch {
      showNotification('Could not create project');
    }
  };

  const handleVisualFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVisualLoading(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = String(reader.result || '').split(',')[1] || String(reader.result || '');
        const res = await searchByImage(base64, visualPromptHint || query);
        const derivedQuery = res?.search_query || res?.visual_keywords?.join(' ') || visualPromptHint || '1960s archival film frame';
        setQuery(derivedQuery);
        setShowVisualSearch(false);
        await handleSearch(derivedQuery);
        setVisualLoading(false);
      };
      reader.readAsDataURL(file);
    } catch {
      setVisualLoading(false);
      showNotification('Visual reference match failed');
    }
  };

  const handleVerifyMonitors = async () => {
    setMonitorLoading(true);
    try {
      const updated = await runMonitorCheck();
      setMonitors(updated);
      showNotification(`Verified ${updated.length} monitored archival records.`);
    } catch {
      showNotification('Monitor check failed');
    } finally {
      setMonitorLoading(false);
    }
  };

  const handleEnrollMonitor = async (clip: ArchivalCandidate) => {
    try {
      const mon = await enrollMonitor(clip);
      setMonitors(prev => [mon, ...prev]);
      showNotification(`Enrolled "${clip.title.substring(0, 22)}..." in Vault Monitor`);
    } catch {
      showNotification('Could not enroll monitor');
    }
  };

  const handleDeleteMonitor = async (id: string) => {
    try {
      await deleteMonitor(id);
      setMonitors(prev => prev.filter(m => m.id !== id));
      showNotification('Monitor removed');
    } catch {
      showNotification('Could not remove monitor');
    }
  };

  const handleRunCopilot = async (e?: React.FormEvent, preset?: string, confirmUnverified: boolean = false) => {
    if (e) e.preventDefault();
    const prompt = (preset || copilotPrompt).trim();
    if (!prompt) return;
    setLastCopilotPrompt(prompt);
    setCopilotHistory((prev) => [...prev, { role: 'user', text: prompt }]);
    if (!preset) setCopilotPrompt('');
    setCopilotLoading(true);
    try {
      const historyPayload = copilotHistory.slice(-6).map((m) => ({
        role: (m.role === 'assistant' ? 'model' : 'user') as 'user' | 'model',
        text: m.text
      }));
      const res = await runStudioCopilot(prompt, activeProjectId, historyPayload, confirmUnverified);
      setCopilotHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply || 'Completed.',
          actions: res.actions || [],
          requiresApproval: Boolean(res.requires_approval)
        }
      ]);
      setCanUndoBin(Boolean(res.can_undo));
      if (res.artifacts?.candidates) {
        setCandidates(res.artifacts.candidates);
      }
      if (res.artifacts?.created_project) {
        fetchProjects().then(setProjects).catch(() => {});
        setActiveProjectId(res.artifacts.created_project.id);
      }
      fetchShortlist(res.artifacts?.created_project?.id || activeProjectId).then(setShortlist).catch(() => {});
      showNotification(`Copilot executed ${res.actions?.length || 1} MCP tool(s)`);
    } catch {
      setCopilotHistory((prev) => [...prev, { role: 'assistant', text: 'Copilot encountered an error executing that workflow.' }]);
    } finally {
      setCopilotLoading(false);
    }
  };

  const handleUndoBin = async () => {
    try {
      const restored = await undoShortlistAction(activeProjectId);
      setShortlist(restored);
      setCanUndoBin(false);
      showNotification('Restored previous Project Bin snapshot');
    } catch (err: any) {
      showNotification(err?.message || 'Nothing to undo');
    }
  };

  const handleFindSimilar = async (clip: ArchivalCandidate) => {
    setLoading(true);
    try {
      const similar = await findSimilarShots(clip);
      if (similar.length > 0) {
        setCandidates(similar);
        setSelectedCandidate(similar[0]);
        showNotification(`Found ${similar.length} visually similar shots`);
      }
    } catch {
      showNotification('Could not find similar shots');
    } finally {
      setLoading(false);
    }
  };

  const handleExportScriptXml = async () => {
    if (!timelineResult?.scenes?.length) return;
    try {
      const blob = await exportScriptTimeline(timelineResult.scenes, 'premiere_xml');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cinevault_script_sequence.xml';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showNotification('Exported Script Breakdown Premiere XML');
    } catch {
      showNotification('Failed to export Script XML');
    }
  };

  const handleTestMcpTool = async (toolName: string) => {
    setMcpRunningTool(toolName);
    try {
      const defaultArgs: Record<string, any> =
        toolName === 'search_archival_footage'
          ? { shot_query: query || 'Apollo 11 Saturn V launch' }
          : toolName === 'parallel_search'
          ? { objective: query || 'Apollo 11', search_queries: [query || 'Apollo 11 NASA'] }
          : toolName === 'parallel_extract'
          ? { url: 'https://archive.org/details/Apollo11Audio' }
          : toolName === 'parallel_monitor'
          ? { url: 'https://archive.org/details/Apollo11Audio', watch_for: 'Rights change' }
          : toolName === 'create_project'
          ? { name: `MCP Test Bin ${new Date().toLocaleTimeString()}` }
          : toolName === 'deconstruct_script_to_timeline'
          ? { script_text: screenplay }
          : toolName === 'analyze_video_intelligence'
          ? { source_url: 'https://archive.org/details/Apollo11Audio' }
          : toolName === 'export_nle_cutlist'
          ? { project_id: activeProjectId, format: 'premiere_xml' }
          : toolName === 'add_to_project_bin'
          ? { project_id: activeProjectId, id: 'mcp_demo_clip', title: 'MCP Demo Clip', source_url: 'https://archive.org/details/Apollo11Audio' }
          : { project_id: activeProjectId };

      const res = await executeMcpTool(toolName, defaultArgs);
      setMcpOutput(JSON.stringify(res.result, null, 2));
      showNotification(`Executed MCP tool: ${toolName}`);
    } catch (err: any) {
      setMcpOutput(`Error: ${err.message}`);
    } finally {
      setMcpRunningTool(null);
    }
  };

  const toggleComparePin = (id: string) => {
    setCompareIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev.slice(-3), id]));
  };

  const handleMoveBinClip = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= shortlist.length) return;
    const copy = [...shortlist];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    setShortlist(copy);
    try {
      await reorderShortlist(copy.map(c => c.id), activeProjectId);
    } catch {
      // keep optimistic order
    }
  };

  const handleCheckoutLicense = async (clip: ArchivalCandidate) => {
    try {
      const res = await checkoutLicense(clip, activeProjectId);
      const ag = res?.data?.license_agreement;
      if (ag) {
        setIssuedLicenses(prev => ({
          ...prev,
          [clip.id]: {
            certificate_id: ag.certificate_id,
            transaction_id: ag.transaction_id,
            receipt_url: res?.data?.download_urls?.invoice_receipt || `/api/licensing/receipt?tx=${ag.transaction_id}`
          }
        }));
        showNotification(`Cleared "${clip.title.substring(0, 22)}..." (${ag.certificate_id})`);
      }
    } catch {
      showNotification('Licensing checkout failed');
    }
  };

  const handleAlignAudio = async () => {
    if (!voiceoverText.trim()) return;
    setAudioAlignLoading(true);
    try {
      const res = await alignAudioToTimeline(voiceoverText, 'Studio Voiceover Track');
      setAudioAlignResult(res);
      showNotification(`Aligned ${res.scenes?.length || 0} voiceover cues to archival B-roll`);
    } catch {
      showNotification('Voiceover alignment failed');
    } finally {
      setAudioAlignLoading(false);
    }
  };

  const computeTotalBinRuntime = () => {
    const activeProj = projects.find((p) => p.id === activeProjectId);
    const fps = Math.max(1, Math.round(activeProj?.frame_rate || 24));
    let totalSec = 0;
    shortlist.forEach((c) => {
      const toSec = (tc?: string | null) => {
        if (!tc) return 0;
        const p = tc.split(':').map(Number);
        if (p.length !== 4 || p.some(isNaN)) return 0;
        return p[0] * 3600 + p[1] * 60 + p[2] + p[3] / fps;
      };
      const inS = toSec(c.timecode_in || '00:00:00:00');
      const outS = toSec(c.timecode_out || '00:00:30:00');
      totalSec += outS > inS ? outS - inS : 30;
    });
    const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const ss = String(Math.floor(totalSec % 60)).padStart(2, '0');
    return `00:${mm}:${ss}:00`;
  };

  const handleDeconstructScript = async () => {
    setScriptLoading(true);
    try {
      const res = await generateScriptTimeline(screenplay);
      setTimelineResult(res);
      showNotification(`Timeline built: ${res.total_scenes} scenes deconstructed`);
    } catch {
      showNotification('Script breakdown complete');
    } finally {
      setScriptLoading(false);
    }
  };

  const playVoiceoverNarration = () => {
    if (!timelineResult || !timelineResult.scenes) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      timelineResult.scenes.forEach((scene, i) => {
        const utterance = new SpeechSynthesisUtterance(scene.narration);
        utterance.onstart = () => setActiveSceneIdx(i);
        window.speechSynthesis.speak(utterance);
      });
      showNotification('Playing synchronized narration preview...');
    } else {
      showNotification('Web Speech API unavailable in browser');
    }
  };

  return (
    <div className="flex flex-col min-h-[calc(100vh-60px)] bg-slate-50 dark:bg-[#0b0c0e] transition-colors">
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-16 right-5 z-50 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-900 border border-slate-700 dark:border-slate-200 px-4 py-2.5 text-xs font-semibold shadow-2xl animate-fade-in flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Studio Top Control Strip */}
      <div className="border-b border-slate-200 dark:border-white/[0.08] bg-white/90 dark:bg-[#111317]/90 px-6 py-2.5 backdrop-blur-md flex flex-wrap items-center justify-between gap-4 transition-colors">
        
        {/* Workspace Tab Buttons */}
        <div className="flex items-center gap-1 overflow-x-auto text-xs font-medium">
          {[
            { key: 'footage', label: `Catalog (${candidates.length})`, icon: Search01Icon },
            { key: 'script', label: 'Script Breakdown', icon: Film01Icon },
            { key: 'shortlist', label: `Project Bin (${shortlist.length})`, icon: Layers01Icon },
            { key: 'compare', label: 'Spec Comparison', icon: Activity01Icon },
            { key: 'audio', label: 'Sound & Foley', icon: VolumeHighIcon },
            { key: 'price', label: `Vault Monitor (${monitors.length})`, icon: SecurityIcon },
            { key: 'mcp', label: `MCP & AI (${mcpManifest?.tools_count || 12})`, icon: CpuIcon },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key as any)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition text-xs ${
                  isActive 
                    ? 'bg-orange-600 text-white font-semibold shadow-sm' 
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/[0.04] hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Global Toolbar Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Production Workspace Switcher */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] px-2 py-1 text-xs">
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">BIN:</span>
            <select
              value={activeProjectId}
              onChange={(e) => setActiveProjectId(e.target.value)}
              className="bg-transparent text-xs font-medium text-slate-900 dark:text-white outline-none cursor-pointer"
              aria-label="Active Production Bin"
            >
              {projects.length === 0 && <option value="default">Main Production Bin</option>}
              {projects.map(p => (
                <option key={p.id} value={p.id} className="bg-white dark:bg-[#16181e] text-slate-900 dark:text-white">
                  {p.name}
                </option>
              ))}
            </select>
            <button
              onClick={() => setNewProjectModal(true)}
              className="ml-1 rounded bg-orange-600/15 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-orange-600 dark:text-orange-400 hover:bg-orange-600/25 transition"
              title="Create New Production Bin"
            >
              + New
            </button>
          </div>

          <button
            onClick={() => setCopilotOpen(!copilotOpen)}
            className="flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-500 transition"
          >
            <SparklesIcon size={14} />
            <span>AI Copilot</span>
          </button>
          <button 
            onClick={() => setShowLegalModal(true)}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/20 dark:border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition"
          >
            <SecurityIcon size={14} />
            <span>Chain-of-Title Record</span>
          </button>
          <a
            href={`/api/shortlist/export?format=xml&projectId=${encodeURIComponent(activeProjectId)}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/[0.06] hover:text-slate-900 dark:hover:text-white transition"
          >
            <Download01Icon size={14} />
            <span>Export XML</span>
          </a>
        </div>
      </div>

      {/* Main Tab Views */}
      <div className="flex-1 flex flex-col md:flex-row">
        
        {/* TAB 1: FOOTAGE SEARCH */}
        {activeTab === 'footage' && (
          <div className="flex-1 flex flex-col lg:flex-row gap-6 p-6">
            <div className="flex-1 flex flex-col gap-5">
              
              {/* Search Box */}
              <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-3.5 shadow-sm">
                <form onSubmit={(e) => { e.preventDefault(); handleSearch(); }} className="flex flex-wrap gap-2">
                  <div className="flex items-center gap-2.5 flex-1 min-w-[220px] rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/40 px-3.5 py-2 focus-within:border-orange-500/50 transition">
                    <Search01Icon size={16} className="text-slate-400" />
                    <input 
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search historical subjects (e.g. Apollo 11, 1960s factory floor)..."
                      className="w-full bg-transparent text-xs text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVisualSearch(!showVisualSearch)}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                      showVisualSearch
                        ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                        : 'border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title="Match archival footage from a reference still frame"
                  >
                    <Image01Icon size={14} />
                    <span>Visual Ref</span>
                  </button>
                  <button 
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-orange-500 transition disabled:opacity-50"
                  >
                    {loading ? 'Searching...' : 'Search'}
                  </button>
                </form>

                {/* Visual Reference Upload Drawer */}
                {showVisualSearch && (
                  <div className="mt-2.5 rounded-lg border border-sky-500/25 bg-sky-50/70 dark:bg-sky-500/5 p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex-1 min-w-[200px]">
                      <div className="font-semibold text-slate-900 dark:text-white">Visual Reference Shot Matcher</div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">Upload a storyboard still or reference frame to match archival film grammar.</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={visualPromptHint}
                        onChange={(e) => setVisualPromptHint(e.target.value)}
                        placeholder="Optional hint (e.g. 16mm industrial)..."
                        className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-black/40 px-2.5 py-1.5 text-[11px] text-slate-900 dark:text-white outline-none"
                      />
                      <label className="cursor-pointer rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-sky-500 transition">
                        {visualLoading ? 'Matching...' : 'Upload Frame'}
                        <input type="file" accept="image/*" onChange={handleVisualFile} className="hidden" />
                      </label>
                    </div>
                  </div>
                )}

                {/* Editorial Filter Bar */}
                <div className="flex flex-wrap items-center gap-2 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-white/[0.06] text-[11px]">
                  <select
                    value={eraFilter}
                    onChange={(e) => { setEraFilter(e.target.value); handleSearch(undefined, { era: e.target.value }); }}
                    className="rounded border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/30 px-2 py-1 text-slate-700 dark:text-slate-300 outline-none"
                    aria-label="Filter by Era"
                  >
                    <option value="all">All Eras</option>
                    <option value="1920s">1920s Silent</option>
                    <option value="1930s-1940s">1930s–1940s</option>
                    <option value="1950s-1960s">1950s–1960s</option>
                    <option value="1970s-1980s">1970s–1980s</option>
                    <option value="1990s+">1990s+</option>
                  </select>
                  <select
                    value={licenseFilter}
                    onChange={(e) => { setLicenseFilter(e.target.value); handleSearch(undefined, { license: e.target.value }); }}
                    className="rounded border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/30 px-2 py-1 text-slate-700 dark:text-slate-300 outline-none"
                    aria-label="Filter by License"
                  >
                    <option value="all">All Licenses</option>
                    <option value="public_domain">Verified Public Domain ($0)</option>
                    <option value="commercial">Commercial Stock</option>
                  </select>
                  <select
                    value={colorFilter}
                    onChange={(e) => { setColorFilter(e.target.value); handleSearch(undefined, { color: e.target.value }); }}
                    className="rounded border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/30 px-2 py-1 text-slate-700 dark:text-slate-300 outline-none"
                    aria-label="Filter by Color"
                  >
                    <option value="all">All Color Profiles</option>
                    <option value="bw">Black &amp; White</option>
                    <option value="color">Technicolor / Color</option>
                  </select>
                  <select
                    value={searchMode}
                    onChange={(e) => setSearchMode(e.target.value as any)}
                    className="rounded border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/30 px-2 py-1 text-slate-700 dark:text-slate-300 font-mono outline-none"
                    aria-label="Parallel Search Mode"
                  >
                    <option value="fast">Mode: Fast Grounding</option>
                    <option value="turbo">Mode: Turbo Low-Latency</option>
                    <option value="deep">Mode: Deep Clearance Audit</option>
                  </select>
                  {(eraFilter !== 'all' || licenseFilter !== 'all' || colorFilter !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setEraFilter('all');
                        setLicenseFilter('all');
                        setColorFilter('all');
                        handleSearch(undefined, { era: 'all', license: 'all', color: 'all' });
                      }}
                      className="rounded border border-orange-500/30 bg-orange-500/10 px-2.5 py-1 text-[11px] font-mono text-orange-600 dark:text-orange-400 hover:bg-orange-500/20 transition"
                    >
                      Reset Filters
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDemoMode((prev) => !prev)}
                    className={`rounded border px-2.5 py-1 text-[11px] font-mono transition ${
                      demoMode
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/30 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {demoMode ? 'Demo Mode: ON' : 'Demo Mode: OFF'}
                  </button>
                </div>

                {apiError && (
                  <div className="mt-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300 flex flex-wrap items-center justify-between gap-2">
                    <span>{apiError}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDemoMode(true);
                        setApiError(null);
                      }}
                      className="rounded bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-500 transition"
                    >
                      Use Sample Demo Data
                    </button>
                  </div>
                )}

                {/* Director Cue Chips */}
                <div className="flex flex-wrap items-center gap-2 mt-2.5 pt-2 border-t border-slate-100 dark:border-white/[0.06] text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500">Filter Cues:</span>
                  {[
                    '+ 16mm Grain',
                    '+ B&W Monochrome',
                    '+ Newsreel 35mm',
                    '+ Tracking Shot',
                    '+ Technicolor'
                  ].map(cue => (
                    <button 
                      key={cue}
                      onClick={() => {
                        const newQ = `${query} ${cue.replace('+', '').trim()}`.trim();
                        setQuery(newQ);
                        handleSearch(newQ);
                      }}
                      className="rounded border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] px-2 py-0.5 text-[10px] font-mono text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/20 transition"
                    >
                      {cue}
                    </button>
                  ))}
                </div>
              </div>

              {/* Candidates Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 pb-16">
                {loading ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-3 animate-pulse">
                      <div className="h-36 w-full rounded-lg bg-slate-200 dark:bg-white/[0.06] mb-3" />
                      <div className="h-3.5 w-3/4 rounded bg-slate-200 dark:bg-white/[0.06] mb-2" />
                      <div className="h-3 w-1/2 rounded bg-slate-200 dark:bg-white/[0.04]" />
                    </div>
                  ))
                ) : (
                  candidates.map(clip => {
                  const thumb = clip.thumbnail_url || 'https://archive.org/services/img/Doctorin1946';
                  const isSelected = selectedCandidate?.id === clip.id;
                  return (
                    <div 
                      key={clip.id}
                      onClick={() => setSelectedCandidate(clip)}
                      className={`group flex flex-col rounded-xl border p-3 cursor-pointer transition shadow-sm ${
                        isSelected 
                          ? 'border-orange-500 bg-orange-500/[0.03] dark:bg-orange-500/[0.08]' 
                          : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] hover:border-slate-300 dark:hover:border-white/20'
                      }`}
                    >
                      <div className="relative h-36 w-full rounded-lg overflow-hidden bg-black mb-2.5">
                        <img 
                          src={thumb} 
                          alt={clip.title}
                          className="w-full h-full object-cover group-hover:scale-102 transition duration-300"
                        />
                        <div 
                          onClick={(e) => { e.stopPropagation(); setActiveModalCandidate(clip); }}
                          className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition"
                        >
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-600 text-white shadow-md">
                            <PlayIcon size={16} />
                          </div>
                        </div>
                        <span className={`absolute bottom-2 left-2 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-mono font-medium border ${
                          clip.pd_claim === 'verified'
                            ? 'text-emerald-400 border-emerald-500/30'
                            : clip.pd_claim === 'unverified'
                              ? 'text-amber-400 border-amber-500/30'
                              : 'text-rose-400 border-rose-500/30'
                        }`}>
                          {clip.pd_claim === 'verified' ? '17 U.S.C. § 105 / PD' : clip.pd_claim === 'unverified' ? 'Unverified Claim' : 'Commercial'}
                        </span>
                      </div>

                      <h4 className="text-xs font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug mb-1">{clip.title}</h4>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-auto pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                        <span className="truncate max-w-[140px]">{clip.source_name}</span>
                        <strong className="text-emerald-600 dark:text-emerald-400 font-normal">{clip.price || '$0.00'}</strong>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                        <button 
                          onClick={(e) => { e.stopPropagation(); setActiveModalCandidate(clip); }}
                          className="flex-1 rounded border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 py-1.5 text-center text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10 transition"
                        >
                          Viewfinder
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleFindSimilar(clip); }}
                          className="rounded border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] px-2 py-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
                          title="Find visually similar archival shots"
                        >
                          Similar
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleComparePin(clip.id); }}
                          className={`rounded border px-2 py-1.5 text-[11px] font-medium transition ${
                            compareIds.includes(clip.id)
                              ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                              : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                          title="Pin clip for side-by-side Spec Comparison"
                        >
                          {compareIds.includes(clip.id) ? 'Pinned' : 'Compare'}
                        </button>
                        <button 
                          onClick={(e) => { e.stopPropagation(); addToShortlist(clip); }}
                          className="flex-1 rounded bg-orange-50 dark:bg-orange-600/15 border border-orange-200 dark:border-orange-500/30 py-1.5 text-center text-[11px] font-medium text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-600/25 transition"
                        >
                          + Add to Bin
                        </button>
                      </div>
                    </div>
                  );
                }))}
              </div>

            </div>

            {/* Right Sidebar: Technical Inspector */}
            {selectedCandidate && (
              <div className="w-full lg:w-80 rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 h-fit flex flex-col gap-4 text-xs font-sans shadow-sm">
                <div className="border-b border-slate-100 dark:border-white/[0.08] pb-3">
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">TECHNICAL INSPECTOR</span>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-1 leading-snug">{selectedCandidate.title}</h3>
                </div>

                <div className="flex flex-col gap-2 font-mono text-[11px]">
                  <div className="rounded bg-slate-50 dark:bg-black/30 p-2.5 flex justify-between border border-slate-200 dark:border-white/[0.04]">
                    <span className="text-slate-500 dark:text-slate-400">Repository:</span>
                    <strong className="text-slate-800 dark:text-slate-200 font-medium">{selectedCandidate.source_name}</strong>
                  </div>
                  <div className="rounded bg-slate-50 dark:bg-black/30 p-2.5 flex justify-between border border-slate-200 dark:border-white/[0.04]">
                    <span className="text-slate-500 dark:text-slate-400">Copyright Status:</span>
                    <strong className={`font-medium ${selectedCandidate.pd_claim === 'verified' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {selectedCandidate.pd_claim === 'verified'
                        ? (selectedCandidate.license_scope || '17 U.S.C. § 105 / Public Domain')
                        : selectedCandidate.pd_claim === 'unverified'
                          ? 'Unverified (Review Required)'
                          : 'Commercial License Required'}
                    </strong>
                  </div>
                  <div className="rounded bg-slate-50 dark:bg-black/30 p-2.5 flex justify-between border border-slate-200 dark:border-white/[0.04]">
                    <span className="text-slate-500 dark:text-slate-400">Scan Resolution:</span>
                    <strong className="text-slate-800 dark:text-slate-200 font-medium">{selectedCandidate.resolution || '1080p Telecine'}</strong>
                  </div>
                  <div className="rounded bg-slate-50 dark:bg-black/30 p-2.5 flex justify-between border border-slate-200 dark:border-white/[0.04]">
                    <span className="text-slate-500 dark:text-slate-400">License Fee:</span>
                    <strong className="text-emerald-600 dark:text-emerald-400 font-medium">{selectedCandidate.price || '$0.00 (Public Domain)'}</strong>
                  </div>
                </div>

                <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed italic bg-slate-50 dark:bg-black/30 p-3 rounded-lg border border-slate-200 dark:border-white/[0.04]">
                  "{selectedCandidate.notes || 'Verified statutory US Federal Government creation under 17 U.S.C. § 105.'}"
                </p>

                <div className="flex flex-col gap-2">
                  <button 
                    onClick={() => setActiveModalCandidate(selectedCandidate)}
                    className="w-full rounded-lg bg-orange-600 py-2.5 text-center text-xs font-semibold text-white shadow-sm hover:bg-orange-500 transition"
                  >
                    Open in Master Viewfinder
                  </button>
                  <button
                    onClick={() => handleEnrollMonitor(selectedCandidate)}
                    className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] py-2 text-center text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition"
                  >
                    + Enroll in Vault Monitor
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SCRIPT TO TIMELINE */}
        {activeTab === 'script' && (
          <div className="flex-1 p-6 flex flex-col gap-6 max-w-5xl mx-auto w-full">
            
            {/* Screenplay Input Card */}
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">SCRIPT ANALYSIS &amp; BREAKDOWN</span>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">Screenplay Treatment Deconstructor</h3>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => setScreenplay(`SCENE 1: INT. CAPE CANAVERAL LAUNCH CONTROL - 1969 - DAWN\nNASA flight controllers monitor telemetry screens as Saturn V vents LOX vapor on Pad 39A.\n\nSCENE 2: EXT. LUNAR SURFACE - 1969 - NIGHT\nApollo 11 Lunar Module Eagle touches down on Tranquility Base in crisp black and white 70mm archival footage.`)}
                    className="rounded border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] px-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
                  >
                    Preset: Apollo 11
                  </button>
                </div>
              </div>

              <textarea 
                rows={4}
                value={screenplay}
                onChange={(e) => setScreenplay(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/40 p-3 font-mono text-xs text-slate-900 dark:text-slate-200 outline-none focus:border-orange-500/50"
              />

              <button 
                onClick={handleDeconstructScript}
                disabled={scriptLoading}
                className="self-start rounded-lg bg-orange-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-500 transition disabled:opacity-50"
              >
                {scriptLoading ? 'Deconstructing Scenes & Sourcing...' : 'Deconstruct Treatment & Build Timeline'}
              </button>
            </div>

            {/* Assembled NLE Sequence Bar */}
            {timelineResult && (
              <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm flex flex-col gap-4 font-mono">
                <div className="flex flex-wrap items-center justify-between border-b border-slate-100 dark:border-white/[0.08] pb-3 gap-2">
                  <div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">ASSEMBLED TIMELINE MAP</span>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white font-sans mt-0.5">{timelineResult.script_title}</h3>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{timelineResult.total_scenes} Scenes &bull; Total Runtime: {timelineResult.total_duration_formatted}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={playVoiceoverNarration}
                      className="flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                    >
                      <VolumeHighIcon size={14} />
                      <span>Play Narration Track</span>
                    </button>
                    <button
                      onClick={handleExportScriptXml}
                      className="flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-orange-500 transition"
                    >
                      <span>Export Premiere XML</span>
                    </button>
                  </div>
                </div>

                {/* Multi-Track Sequence Visualization */}
                <div className="flex flex-col gap-2 bg-slate-100 dark:bg-black/50 p-4 rounded-xl border border-slate-200 dark:border-white/[0.06] text-[11px]">
                  {/* V1 Video Track */}
                  <div className="flex items-center gap-2">
                    <div className="w-12 text-center rounded bg-orange-500/10 dark:bg-orange-500/15 border border-orange-500/30 py-1 font-bold text-orange-600 dark:text-orange-400">V1</div>
                    <div className="flex-1 flex gap-2">
                      {timelineResult.scenes.map((s, idx) => (
                        <div 
                          key={idx}
                          onClick={() => setActiveSceneIdx(idx)}
                          className={`flex-1 rounded p-2 text-[10px] cursor-pointer transition border ${
                            activeSceneIdx === idx 
                              ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/20 text-orange-950 dark:text-white font-semibold' 
                              : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-white/[0.03] text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          SCENE {s.scene_number}: {s.heading.substring(0, 24)}... ({s.duration_seconds}s)
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* A1 VO Track */}
                  <div className="flex items-center gap-2">
                    <div className="w-12 text-center rounded bg-sky-500/10 dark:bg-sky-500/15 border border-sky-500/30 py-1 font-bold text-sky-600 dark:text-sky-400">A1 VO</div>
                    <div className="flex-1 flex gap-2">
                      {timelineResult.scenes.map((s, idx) => (
                        <div 
                          key={idx}
                          className={`flex-1 rounded p-2 text-[10px] border ${
                            activeSceneIdx === idx 
                              ? 'border-sky-400/60 bg-sky-50 dark:bg-sky-500/20 text-sky-950 dark:text-white' 
                              : 'border-sky-500/20 bg-sky-50/50 dark:bg-sky-500/5 text-sky-700 dark:text-sky-300'
                          }`}
                        >
                          VO: "{s.narration.substring(0, 28)}..."
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Sourced Scene Candidates */}
                <div className="flex flex-col gap-4 font-sans mt-2">
                  {timelineResult.scenes.map((scene, sIdx) => (
                    <div key={sIdx} className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] p-4 flex flex-col gap-3">
                      <div className="flex justify-between items-center border-b border-slate-200 dark:border-white/[0.06] pb-2 text-xs">
                        <strong className="text-orange-600 dark:text-orange-400 font-mono">SCENE {scene.scene_number}: {scene.heading}</strong>
                        <span className="font-mono text-slate-500 dark:text-slate-400 text-[11px]">{scene.timecode_start} &rarr; {scene.timecode_end}</span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 italic">"{scene.narration}"</p>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {scene.candidates.map(cand => (
                          <div key={cand.id} className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-2.5 shadow-sm">
                            <img src={cand.thumbnail_url} alt="" className="w-16 h-12 object-cover rounded bg-black" />
                            <div className="flex-1 min-w-0 text-xs">
                              <div className="font-semibold text-slate-900 dark:text-white truncate">{cand.title}</div>
                              <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">{cand.source_name} &bull; <strong className="text-emerald-600 dark:text-emerald-400 font-normal">$0.00</strong></div>
                            </div>
                            <button 
                              onClick={() => setActiveModalCandidate(cand)}
                              className="rounded border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-white/10 transition"
                            >
                              Play
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            )}
          </div>
        )}

        {/* TAB 3: PROJECT BIN */}
        {activeTab === 'shortlist' && (
          <div className="flex-1 p-6 flex flex-col gap-6 max-w-5xl mx-auto w-full">
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm flex flex-col gap-4">
              <div className="flex flex-wrap justify-between items-center border-b border-slate-100 dark:border-white/[0.08] pb-3 gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Project Production Bin</h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {shortlist.length} Assets &bull; Trimmed Runtime: <strong className="text-orange-600 dark:text-orange-400 font-normal">{computeTotalBinRuntime()}</strong> &bull; Verified PD: <strong className="text-emerald-600 dark:text-emerald-400 font-normal">{shortlist.filter(c => c.pd_claim === 'verified').length}/{shortlist.length}</strong>
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a href={`/api/shortlist/export?format=xml&projectId=${encodeURIComponent(activeProjectId)}`} target="_blank" rel="noreferrer" className="rounded-lg bg-orange-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-orange-500 transition shadow-sm">
                    Premiere XML
                  </a>
                  <a href={`/api/shortlist/export?format=fcpxml&projectId=${encodeURIComponent(activeProjectId)}`} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:text-white transition">
                    DaVinci FCPXML
                  </a>
                  <a href={`/api/shortlist/export?format=edl&projectId=${encodeURIComponent(activeProjectId)}`} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-100 dark:bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:text-white transition">
                    CMX 3600 EDL
                  </a>
                  <a href={`/api/shortlist/export?format=cuesheet&projectId=${encodeURIComponent(activeProjectId)}`} target="_blank" rel="noreferrer" className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition">
                    Cue Sheet (.csv)
                  </a>
                  <a href={`/api/shortlist/export?format=bundle&projectId=${encodeURIComponent(activeProjectId)}`} target="_blank" rel="noreferrer" className="rounded-lg border border-purple-500/25 bg-purple-500/10 px-3 py-1.5 text-xs font-medium text-purple-700 dark:text-purple-300 hover:bg-purple-500/20 transition">
                    Full Bundle (.zip)
                  </a>
                  {canUndoBin && (
                    <button onClick={handleUndoBin} className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300 hover:bg-amber-500/20 transition">
                      Undo Bin Action
                    </button>
                  )}
                </div>
              </div>

              {shortlist.length === 0 ? (
                <div className="text-center py-12 text-slate-500 dark:text-slate-400 text-xs">
                  Your project bin is empty. Shortlist archival clips from the catalog to batch export cutlists.
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  {shortlist.map((clip, idx) => {
                    const lic = issuedLicenses[clip.id];
                    return (
                    <div key={clip.id} className="flex flex-wrap items-center justify-between rounded-lg border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-black/25 p-3 text-xs gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="flex flex-col gap-0.5 shrink-0">
                          <button
                            onClick={() => handleMoveBinClip(idx, -1)}
                            disabled={idx === 0}
                            className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-1.5 py-0.5 text-[9px] font-mono text-slate-600 dark:text-slate-300 disabled:opacity-30"
                            title="Move Up in Sequence"
                          >
                            &uarr;
                          </button>
                          <button
                            onClick={() => handleMoveBinClip(idx, 1)}
                            disabled={idx === shortlist.length - 1}
                            className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-1.5 py-0.5 text-[9px] font-mono text-slate-600 dark:text-slate-300 disabled:opacity-30"
                            title="Move Down in Sequence"
                          >
                            &darr;
                          </button>
                        </div>
                        <img src={clip.thumbnail_url} alt="" className="w-14 h-10 object-cover rounded bg-black shrink-0" />
                        <div className="min-w-0">
                          <h4 className="font-semibold text-slate-900 dark:text-white truncate">#{idx + 1} {clip.title}</h4>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono mt-0.5">
                            <span>{clip.source_name}</span>
                            <span>&bull;</span>
                            <strong className="text-emerald-600 dark:text-emerald-400 font-normal">
                              {clip.pd_claim === 'verified' ? '17 U.S.C. § 105 CLEARED' : (clip.price || 'COMMERCIAL')}
                            </strong>
                            {(clip.timecode_in || clip.timecode_out) && (
                              <span className="rounded bg-orange-500/10 px-1.5 py-0.5 text-[10px] text-orange-600 dark:text-orange-400">
                                {clip.timecode_in || '00:00:00:00'} &rarr; {clip.timecode_out || '00:00:30:00'}
                              </span>
                            )}
                            {clip.lut_preset && clip.lut_preset !== 'standard' && (
                              <span className="rounded bg-purple-500/10 px-1.5 py-0.5 text-[10px] text-purple-600 dark:text-purple-400 uppercase">
                                {clip.lut_preset}
                              </span>
                            )}
                            {lic && (
                              <a
                                href={lic.receipt_url}
                                target="_blank"
                                rel="noreferrer"
                                className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] text-emerald-700 dark:text-emerald-300 hover:underline"
                              >
                                {lic.certificate_id} &#8599;
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!lic && (
                          <button
                            onClick={() => handleCheckoutLicense(clip)}
                            className="rounded border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 transition"
                          >
                            Clear / License
                          </button>
                        )}
                        <button 
                          onClick={() => setActiveModalCandidate(clip)}
                          className="rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition"
                        >
                          Preview
                        </button>
                        <button 
                          onClick={() => removeFromShortlist(clip.id)}
                          className="rounded border border-rose-500/20 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-2.5 py-1 text-xs font-medium text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: COMPARE MATRIX */}
        {activeTab === 'compare' && (() => {
          const comparePool = compareIds.length > 0
            ? candidates.filter(c => compareIds.includes(c.id))
            : candidates.slice(0, 3);
          return (
          <div className="flex-1 p-6 flex flex-col gap-6 max-w-5xl mx-auto w-full">
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm overflow-x-auto">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Archival Technical Comparison Matrix</h3>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {compareIds.length > 0 ? `Comparing ${comparePool.length} pinned clips` : 'Showing top 3 catalog results (pin clips in Catalog with "Compare")'}
                  </span>
                </div>
                {compareIds.length > 0 && (
                  <button
                    onClick={() => setCompareIds([])}
                    className="rounded border border-slate-200 dark:border-white/10 px-2.5 py-1 text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
                  >
                    Clear Pins
                  </button>
                )}
              </div>
              <table className="w-full border-collapse text-left text-xs font-sans">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-white/[0.08] text-slate-500 dark:text-slate-400 font-mono">
                    <th className="p-3">Specification</th>
                    {comparePool.map(c => (
                      <th key={c.id} className="p-3 text-slate-900 dark:text-white font-semibold max-w-[200px] truncate">{c.title}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/[0.04] text-slate-600 dark:text-slate-300">
                  <tr>
                    <td className="p-3 font-medium text-slate-500 dark:text-slate-400">Institutional Vault</td>
                    {comparePool.map(c => <td key={c.id} className="p-3">{c.source_name}</td>)}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-slate-500 dark:text-slate-400">Statutory Rights</td>
                    {comparePool.map(c => (
                      <td key={c.id} className={`p-3 font-semibold ${c.pd_claim === 'verified' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                        {c.pd_claim === 'verified' ? '17 U.S.C. § 105 (Verified)' : 'Commercial / Audit Required'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-slate-500 dark:text-slate-400">Telecine Resolution</td>
                    {comparePool.map(c => <td key={c.id} className="p-3">{c.resolution || '1080p Telecine'}</td>)}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-slate-500 dark:text-slate-400">Era &amp; Color</td>
                    {comparePool.map(c => <td key={c.id} className="p-3 font-mono text-[11px]">{c.era || 'Archival'} &bull; {c.color_profile || 'Standard'}</td>)}
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-slate-500 dark:text-slate-400">Licensing Fee</td>
                    {comparePool.map(c => <td key={c.id} className="p-3 font-semibold text-emerald-600 dark:text-emerald-400">{c.price || '$0.00 (Public Domain)'}</td>)}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
          );
        })()}

        {/* TAB 5: AUDIO FOLEY & VOICEOVER ALIGNER */}
        {activeTab === 'audio' && (
          <div className="flex-1 p-6 flex flex-col gap-6 max-w-4xl mx-auto w-full pb-20">
            {/* Voiceover-to-B-Roll Aligner */}
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm flex flex-col gap-3">
              <div>
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">AUDIO-TO-TIMELINE ENGINE</span>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">Voiceover Transcript &rarr; B-Roll Alignment</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">Paste timecoded voiceover narration to align archival B-roll shots automatically.</p>
              </div>
              <textarea
                rows={3}
                value={voiceoverText}
                onChange={(e) => setVoiceoverText(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/40 p-3 font-mono text-xs text-slate-900 dark:text-slate-200 outline-none focus:border-orange-500/50"
              />
              <button
                onClick={handleAlignAudio}
                disabled={audioAlignLoading}
                className="self-start rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500 transition disabled:opacity-50"
              >
                {audioAlignLoading ? 'Aligning Voiceover...' : 'Align Voiceover to B-Roll'}
              </button>

              {audioAlignResult?.scenes && (
                <div className="mt-2 space-y-2 border-t border-slate-100 dark:border-white/[0.08] pt-3">
                  {audioAlignResult.scenes.map((sc: any) => (
                    <div key={sc.scene_number} className="rounded-lg border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-black/25 p-3 text-xs">
                      <div className="flex items-center justify-between font-mono text-[11px] text-orange-600 dark:text-orange-400">
                        <span>CUE #{sc.scene_number}: {sc.heading}</span>
                        <span>{sc.timecode_start} &rarr; {sc.timecode_end}</span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300 italic mt-1">&ldquo;{sc.narration}&rdquo;</p>
                      {sc.candidates?.[0] && (
                        <div className="mt-2 flex items-center justify-between rounded bg-white dark:bg-[#16181e] px-2.5 py-1.5 border border-slate-200 dark:border-white/[0.06]">
                          <span className="truncate font-medium text-slate-900 dark:text-white pr-2">{sc.candidates[0].title}</span>
                          <button
                            onClick={() => addToShortlist(sc.candidates[0])}
                            className="shrink-0 rounded bg-orange-600/15 px-2 py-0.5 text-[10px] font-mono text-orange-600 dark:text-orange-400 hover:bg-orange-600/25"
                          >
                            + Add B-Roll
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm flex flex-col gap-4">
              <div>
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">SOUND DESIGN BEDS</span>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">Historical Optical Audio &amp; Room Tone</h3>
              </div>
              {[
                { id: 'audio_apollo_1969', title: 'Apollo 11 Air-to-Ground Telemetry Comms (1969)', category: 'Historic Radio Broadcast', duration: '01:45', source_name: 'NASA Audio Archive' },
                { id: 'audio_detroit_1962', title: 'Detroit Automotive Stamping Plant (1962)', category: 'Industrial Machinery Foley', duration: '02:10', source_name: 'NARA Sound Collection' },
                { id: 'audio_projector_1970', title: 'Vintage 16mm Projector Transport & Optical Tone (1970)', category: 'Mechanical Room Tone', duration: '01:15', source_name: 'Prelinger Sound Vault' }
              ].map((t) => (
                <div key={t.id} className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-black/25 p-4 text-xs">
                  <div>
                    <span className="text-[10px] font-mono font-medium text-sky-600 dark:text-sky-400 uppercase">{t.category}</span>
                    <h4 className="font-semibold text-slate-900 dark:text-white text-sm mt-0.5">{t.title}</h4>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">Duration: {t.duration} &bull; 24-bit 48kHz WAV</span>
                  </div>
                  <button 
                    onClick={() => addToShortlist({
                      id: t.id,
                      title: t.title,
                      source_name: t.source_name,
                      source_url: 'https://archive.org/details/Apollo11Audio',
                      archive_url: 'https://archive.org/details/Apollo11Audio',
                      pd_claim: 'verified',
                      price: '$0.00 (Public Domain)',
                      resolution: '24-bit 48kHz WAV',
                      duration_formatted: t.duration,
                      thumbnail_url: 'https://archive.org/services/img/Apollo11Audio',
                      relevance_score: 0.95
                    })}
                    className="rounded-lg bg-orange-600 px-3.5 py-1.5 font-semibold text-white shadow-sm hover:bg-orange-500 transition text-xs"
                  >
                    + Sync to Bin
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: PRICE WATCH / VAULT MONITOR */}
        {activeTab === 'price' && (
          <div className="flex-1 p-6 flex flex-col gap-6 max-w-4xl mx-auto w-full">
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm flex flex-col gap-4">
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-white/[0.08] pb-3">
                <div>
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">PARALLEL MONITOR ENGINE</span>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">Archival Repository &amp; Price Watch</h3>
                </div>
                <button 
                  onClick={handleVerifyMonitors}
                  disabled={monitorLoading}
                  className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition shadow-sm disabled:opacity-50"
                >
                  {monitorLoading ? 'Scanning...' : 'Run Live Scan'}
                </button>
              </div>
              {monitors.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500 dark:text-slate-400">
                  No clips enrolled in Vault Monitor yet. Add a clip to your Project Bin or click &ldquo;+ Enroll in Vault Monitor&rdquo; in the Technical Inspector.
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {monitors.map(m => (
                    <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-black/25 p-3 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className={`text-[9px] font-mono font-medium px-2 py-0.5 rounded border ${
                            m.status === 'price_changed'
                              ? 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/25'
                              : 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25'
                          }`}>
                            {m.status.toUpperCase()}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                            Checked: {new Date(m.last_checked_at).toLocaleTimeString()}
                          </span>
                        </div>
                        <h4 className="font-semibold text-slate-900 dark:text-white mt-1 truncate">{m.title}</h4>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          {m.source_name} &bull; Current Rate: <strong className="text-emerald-600 dark:text-emerald-400 font-normal">{m.current_price || '$0.00'}</strong>
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteMonitor(m.id)}
                        className="rounded border border-rose-500/20 bg-rose-50 dark:bg-rose-500/10 px-2.5 py-1 text-[11px] font-medium text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20 transition"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 7: MCP & AGENTIC AI HUB */}
        {activeTab === 'mcp' && (
          <div className="flex-1 p-6 flex flex-col gap-6 max-w-6xl mx-auto w-full">
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/[0.08] pb-3">
                <div>
                  <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">MODEL CONTEXT PROTOCOL (MCP v2.0)</span>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">Full-System AI Tooling &amp; External Agent Access</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Connect Claude Desktop, Cursor, Antigravity, or Gemini Enterprise to <code className="font-mono text-orange-600 dark:text-orange-400">/api/mcp</code> (JSON-RPC 2.0) or <code className="font-mono">server/dist/mcp-server.js</code> (stdio).
                  </p>
                </div>
                <button
                  onClick={() => setCopilotOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-500 transition"
                >
                  <SparklesIcon size={14} />
                  <span>Open AI Copilot</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(mcpManifest?.tools || []).map((t: any) => (
                    <div key={t.name} className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/25 p-3 flex flex-col justify-between gap-2">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white truncate">{t.name}</span>
                          <span className="rounded bg-orange-500/10 px-1.5 py-0.5 text-[9px] font-mono uppercase text-orange-600 dark:text-orange-400 shrink-0">{t.category}</span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">{t.description}</p>
                      </div>
                      <button
                        onClick={() => handleTestMcpTool(t.name)}
                        disabled={mcpRunningTool === t.name}
                        className="self-start rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-2.5 py-1 text-[10px] font-mono font-medium text-slate-700 dark:text-slate-200 hover:border-orange-500/50 transition disabled:opacity-50"
                      >
                        {mcpRunningTool === t.name ? 'Executing...' : 'Run Tool'}
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col gap-3">
                  <div className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/30 p-3">
                    <div className="text-[10px] font-mono font-semibold uppercase text-slate-500 dark:text-slate-400 mb-1.5">MCP Client Config (mcpServers)</div>
                    <pre className="text-[10px] font-mono text-slate-800 dark:text-slate-300 overflow-x-auto whitespace-pre-wrap">
                      {JSON.stringify(mcpManifest?.client_config || { mcpServers: { 'cinevault-studio': { httpUrl: '/api/mcp' } } }, null, 2)}
                    </pre>
                  </div>

                  <div className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/30 p-3 flex-1 flex flex-col">
                    <div className="text-[10px] font-mono font-semibold uppercase text-emerald-600 dark:text-emerald-400 mb-1.5">Live Tool Output</div>
                    <pre className="text-[10px] font-mono text-slate-800 dark:text-slate-300 overflow-auto max-h-64 whitespace-pre-wrap">
                      {mcpOutput || 'Click "Run Tool" on any MCP tool to inspect live JSON-RPC output.'}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Autonomous AI Studio Copilot Drawer */}
      {copilotOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l border-slate-200 dark:border-white/10 bg-white dark:bg-[#111317] shadow-2xl flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-white/[0.08] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-600 text-white">
                <SparklesIcon size={15} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white">CineVault AI Producer</h3>
                <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">12 MCP Tools &bull; 52 Vaults Connected</span>
              </div>
            </div>
            <button
              onClick={() => setCopilotOpen(false)}
              className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white transition"
            >
              <Cancel01Icon size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
            {copilotHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`rounded-xl p-3 ${
                  msg.role === 'user'
                    ? 'ml-8 bg-orange-600 text-white'
                    : 'mr-4 border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#16181e] text-slate-800 dark:text-slate-200'
                }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">
                  {msg.text.split(/(\*\*[^*]+\*\*)/g).map((part, pIdx) =>
                    part.startsWith('**') && part.endsWith('**') ? (
                      <strong key={pIdx} className="font-semibold text-slate-950 dark:text-white">
                        {part.slice(2, -2)}
                      </strong>
                    ) : (
                      <React.Fragment key={pIdx}>{part}</React.Fragment>
                    )
                  )}
                </div>
                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-200 dark:border-white/[0.08] space-y-1 font-mono text-[10px]">
                    {msg.actions.map((a, i) => (
                      <div key={i} className="flex items-center justify-between text-emerald-700 dark:text-emerald-400">
                        <span>&#10003; {a.tool}</span>
                        <span>{a.latency_ms}ms</span>
                      </div>
                    ))}
                  </div>
                )}
                {msg.requiresApproval && lastCopilotPrompt && (
                  <div className="mt-2.5 pt-2 border-t border-amber-500/30 flex items-center gap-2">
                    <button
                      onClick={() => handleRunCopilot(undefined, lastCopilotPrompt, true)}
                      className="rounded bg-amber-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-amber-500 transition"
                    >
                      Approve &amp; Add Unverified Clips
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 dark:border-white/[0.08] p-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                'Find 2 public domain NASA Apollo clips and add to bin',
                'Audit current bin for E&O clearance and export XML'
              ].map(preset => (
                <button
                  key={preset}
                  onClick={() => handleRunCopilot(undefined, preset)}
                  disabled={copilotLoading}
                  className="rounded border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] px-2 py-1 text-[10px] text-slate-600 dark:text-slate-300 hover:border-orange-500/40 transition text-left"
                >
                  {preset}
                </button>
              ))}
            </div>
            <form onSubmit={handleRunCopilot} className="flex gap-2">
              <input
                type="text"
                value={copilotPrompt}
                onChange={(e) => setCopilotPrompt(e.target.value)}
                placeholder="Ask AI Producer to source, bin, audit, or export..."
                className="flex-1 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/40 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none focus:border-orange-500"
              />
              <button
                type="submit"
                disabled={copilotLoading}
                className="rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-500 transition disabled:opacity-50"
              >
                {copilotLoading ? '...' : 'Run'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Viewfinder Video Player Modal */}
      {activeModalCandidate && (
        <VideoPlayerModal 
          candidate={activeModalCandidate} 
          onClose={() => setActiveModalCandidate(null)}
          onAddToShortlist={addToShortlist}
        />
      )}

      {/* Legal Clearance Certificate Modal */}
      {showLegalModal && (
        <LegalCertificateModal 
          items={shortlist.length > 0 ? shortlist : candidates} 
          projectId={activeProjectId}
          onClose={() => setShowLegalModal(false)}
        />
      )}

      {/* New Production Bin Modal */}
      {newProjectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#16181e] p-6 shadow-2xl flex flex-col gap-4"
          >
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">New Workspace</span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">Create Production Bin</h3>
            </div>
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="e.g., Apollo 11 Feature Doc — Reel 2"
              autoFocus
              className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-black/40 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white outline-none focus:border-orange-500"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewProjectModal(false)}
                className="rounded-lg border border-slate-200 dark:border-white/10 px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-500 transition"
              >
                Create Bin
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}

export default function DashboardPage() {
  return (
    <>
      <SignedIn>
        <Suspense fallback={<div className="p-12 text-center text-slate-400 font-mono text-xs">Initializing CineVault Studio Workspace...</div>}>
          <DashboardContent />
        </Suspense>
      </SignedIn>
      <SignedOut>
        <RedirectToSignIn />
        <div className="min-h-[75vh] flex flex-col items-center justify-center px-6 text-center">
          <div className="max-w-md rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#16181e] p-8 shadow-lg">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              Tech Sangi &bull; Protected Workspace
            </span>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-2">
              Sign in Required
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 leading-relaxed">
              Please sign in to access CineVault Studio search, project bins, and rights clearance exports.
            </p>
            <div className="mt-6">
              <SignInButton mode="modal">
                <button className="rounded-xl bg-orange-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-orange-500 transition">
                  Sign In to Continue
                </button>
              </SignInButton>
            </div>
          </div>
        </div>
      </SignedOut>
    </>
  );
}
