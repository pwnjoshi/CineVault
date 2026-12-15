import {
  ArchivalCandidate,
  ScriptTimelineResult,
  Project,
  MonitoredClip,
  VideoIntelligenceResult,
  AgentExecutionTrace
} from './types';
import { SAMPLE_CANDIDATES } from './sample-data';

function normalizeCandidate(c: any): ArchivalCandidate {
  return {
    ...c,
    archive_url: c.archive_url || c.source_url || '',
    source_url: c.source_url || c.archive_url || '',
    duration_formatted: c.duration_formatted || c.duration || '00:00:30:00',
    resolution: c.resolution || '1080p Telecine',
    price: c.price || (c.pd_claim === 'verified' ? '$0.00 (Public Domain)' : 'Check Source'),
    thumbnail_url: c.thumbnail_url || 'https://archive.org/services/img/Doctorin1946'
  };
}

export async function searchArchivalFootage(
  query: string,
  filters: any = {},
  mode: string = 'fast',
  demoMode: boolean = false
): Promise<{
  candidates: ArchivalCandidate[];
  execution_time_ms: number;
  trace?: AgentExecutionTrace;
  decomposed_queries?: string[];
  is_demo?: boolean;
}> {
  if (demoMode) {
    const qLower = query.toLowerCase();
    const filtered = SAMPLE_CANDIDATES.filter(
      (c) =>
        c.title.toLowerCase().includes(qLower) ||
        c.source_name.toLowerCase().includes(qLower) ||
        (c.notes && c.notes.toLowerCase().includes(qLower))
    );
    return {
      candidates: (filtered.length > 0 ? filtered : SAMPLE_CANDIDATES).map(normalizeCandidate),
      execution_time_ms: 420,
      is_demo: true
    };
  }

  const res = await fetch('/api/search-footage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ shot_query: query, filters, mode })
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || errBody.error || `Search failed (${res.status})`);
  }
  const data = await res.json();
  if (typeof window !== 'undefined' && data.trace) {
    window.dispatchEvent(new CustomEvent('cinevault:trace', { detail: data.trace }));
  }
  return {
    candidates: (data.candidates || []).map(normalizeCandidate),
    execution_time_ms: data.execution_time_ms || 820,
    trace: data.trace,
    decomposed_queries: data.decomposed_queries
  };
}

export async function generateScriptTimeline(screenplay: string): Promise<ScriptTimelineResult> {
  const res = await fetch('/api/script-to-timeline', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ script_text: screenplay, screenplay_excerpt: screenplay })
  });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.message || errBody.error || `Script deconstruction failed (${res.status})`);
  }
  const json = await res.json();
  const payload = json.data || json;
  return {
    ...payload,
    scenes: (payload.scenes || []).map((s: any) => ({
      ...s,
      candidates: (s.candidates || []).map(normalizeCandidate)
    }))
  };
}

export async function exportScriptTimeline(scenes: any[], format: 'premiere_xml' | 'edl' = 'premiere_xml'): Promise<Blob> {
  const res = await fetch('/api/script-to-timeline/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenes, format })
  });
  if (!res.ok) throw new Error('Script export failed');
  return res.blob();
}

// Projects API
export async function fetchProjects(): Promise<Project[]> {
  const res = await fetch('/api/projects');
  if (!res.ok) throw new Error('Failed to fetch projects');
  const data = await res.json();
  return data.projects || [];
}

export async function createProject(name: string, client?: string, frameRate: number = 24): Promise<Project> {
  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, client, frame_rate: frameRate })
  });
  if (!res.ok) throw new Error('Failed to create project');
  const data = await res.json();
  return data.project;
}

// Shortlist / Project Bin API
export async function fetchShortlist(projectId: string = 'default'): Promise<ArchivalCandidate[]> {
  const res = await fetch(`/api/shortlist?projectId=${encodeURIComponent(projectId)}`);
  if (!res.ok) throw new Error('Failed to fetch shortlist');
  const data = await res.json();
  return (data.shortlist || []).map(normalizeCandidate);
}

export async function addShortlistItem(
  clip: ArchivalCandidate,
  projectId: string = 'default'
): Promise<ArchivalCandidate> {
  const payload = {
    ...clip,
    project_id: projectId,
    source_url: clip.source_url || clip.archive_url || 'https://archive.org'
  };
  const res = await fetch(`/api/shortlist?projectId=${encodeURIComponent(projectId)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Failed to add clip to bin');
  const data = await res.json();
  return normalizeCandidate(data.candidate);
}

export async function updateShortlistItem(
  id: string,
  patch: Partial<ArchivalCandidate>,
  projectId: string = 'default'
): Promise<ArchivalCandidate> {
  const res = await fetch(`/api/shortlist/${encodeURIComponent(id)}?projectId=${encodeURIComponent(projectId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch)
  });
  if (!res.ok) throw new Error('Failed to update bin item');
  const data = await res.json();
  return normalizeCandidate(data.candidate);
}

export async function removeShortlistItem(id: string, projectId: string = 'default'): Promise<void> {
  const res = await fetch(`/api/shortlist/${encodeURIComponent(id)}?projectId=${encodeURIComponent(projectId)}`, {
    method: 'DELETE'
  });
  if (!res.ok) throw new Error('Failed to remove clip from bin');
}

export async function undoShortlistAction(projectId: string = 'default'): Promise<ArchivalCandidate[]> {
  const res = await fetch('/api/shortlist/undo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_id: projectId })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Nothing to undo');
  }
  const data = await res.json();
  return (data.shortlist || []).map(normalizeCandidate);
}

// Vault Monitor API
export async function fetchMonitors(): Promise<MonitoredClip[]> {
  const res = await fetch('/api/monitor');
  if (!res.ok) throw new Error('Failed to fetch monitors');
  const data = await res.json();
  return data.monitors || [];
}

export async function enrollMonitor(candidate: ArchivalCandidate, watchFor: string = 'Price or availability change'): Promise<MonitoredClip> {
  const res = await fetch('/api/monitor', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      candidate: {
        ...candidate,
        source_url: candidate.source_url || candidate.archive_url || 'https://archive.org'
      },
      watch_for: watchFor
    })
  });
  if (!res.ok) throw new Error('Failed to enroll monitor');
  const data = await res.json();
  return data.monitor_item;
}

export async function runMonitorCheck(monitorId?: string): Promise<MonitoredClip[]> {
  const res = await fetch('/api/monitor/check-updates', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(monitorId ? { monitor_id: monitorId } : {})
  });
  if (!res.ok) throw new Error('Failed to check monitor updates');
  const data = await res.json();
  return data.monitors || [];
}

export async function deleteMonitor(id: string): Promise<void> {
  const res = await fetch(`/api/monitor/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to remove monitor');
}

// Visual Reference Search, Similarity & Video Intelligence
export async function searchByImage(imageBase64: string, promptHint: string = ''): Promise<any> {
  const res = await fetch('/api/image-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image_base64: imageBase64, prompt_hint: promptHint })
  });
  if (!res.ok) throw new Error('Visual reference search failed');
  const data = await res.json();
  return data.data;
}

export async function findSimilarShots(candidate: ArchivalCandidate): Promise<ArchivalCandidate[]> {
  const res = await fetch('/api/image-search/similar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: candidate.id,
      title: candidate.title,
      era: candidate.era,
      color_profile: candidate.color_profile,
      notes: candidate.notes
    })
  });
  if (!res.ok) throw new Error('Similar shots search failed');
  const data = await res.json();
  return (data.candidates || []).map(normalizeCandidate);
}

export async function analyzeVideoIntelligence(candidate: ArchivalCandidate): Promise<VideoIntelligenceResult> {
  const res = await fetch('/api/video-intelligence/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      clip_id: candidate.id,
      title: candidate.title,
      source_url: candidate.source_url || candidate.archive_url,
      preview_video_url: candidate.preview_video_url,
      thumbnail_url: candidate.thumbnail_url
    })
  });
  if (!res.ok) throw new Error('Video intelligence analysis failed');
  const data = await res.json();
  return data.data;
}

export async function fetchLatestTrace(): Promise<AgentExecutionTrace | null> {
  const res = await fetch('/api/search-footage/latest-trace');
  if (!res.ok) return null;
  const data = await res.json();
  return data.trace || null;
}

export async function fetchMcpManifest(): Promise<any> {
  const res = await fetch('/api/mcp/manifest');
  if (!res.ok) throw new Error('Failed to load MCP manifest');
  return res.json();
}

export async function executeMcpTool(tool: string, args: Record<string, any> = {}): Promise<any> {
  const res = await fetch('/api/mcp/execute', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tool, arguments: args })
  });
  if (!res.ok) throw new Error('MCP tool execution failed');
  return res.json();
}

export async function runStudioCopilot(
  prompt: string,
  projectId: string = 'default',
  history: Array<{ role: 'user' | 'model'; text: string }> = [],
  confirmUnverified: boolean = false
): Promise<any> {
  const res = await fetch('/api/copilot', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, project_id: projectId, history, confirm_unverified: confirmUnverified })
  });
  if (!res.ok) throw new Error('Copilot request failed');
  return res.json();
}

export async function reorderShortlist(orderedIds: string[], projectId: string = 'default'): Promise<ArchivalCandidate[]> {
  const res = await fetch('/api/shortlist/reorder', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ordered_ids: orderedIds, project_id: projectId })
  });
  if (!res.ok) throw new Error('Failed to reorder shortlist');
  const data = await res.json();
  return (data.shortlist || []).map(normalizeCandidate);
}

export async function alignAudioToTimeline(
  voiceoverText: string,
  audioName: string = 'Narration Track',
  audioBase64?: string,
  audioMimeType?: string
): Promise<any> {
  const res = await fetch('/api/audio-to-timeline', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      voiceover_text: voiceoverText,
      audio_name: audioName,
      audio_base64: audioBase64,
      audio_mime_type: audioMimeType
    })
  });
  if (!res.ok) throw new Error('Audio-to-timeline alignment failed');
  return res.json();
}

export async function checkoutLicense(
  candidate: ArchivalCandidate,
  projectId: string = 'default',
  licenseTier: string = 'editorial_worldwide'
): Promise<any> {
  const res = await fetch('/api/licensing/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      clip_id: candidate.id,
      source_url: candidate.source_url || candidate.archive_url || 'https://archive.org',
      project_id: projectId,
      license_tier: licenseTier,
      project_title: `CineVault Project (${projectId})`
    })
  });
  if (!res.ok) throw new Error('Licensing checkout failed');
  return res.json();
}

export async function fetchLicenses(projectId?: string): Promise<any[]> {
  const url = projectId ? `/api/licensing?projectId=${encodeURIComponent(projectId)}` : '/api/licensing';
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  return data.records || [];
}

export async function signLegalCertificate(projectId: string = 'default'): Promise<any> {
  const res = await fetch('/api/legal-certificate/sign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || `Sign-off failed (${res.status})`);
  }
  return data;
}

export async function getSseTicket(): Promise<string | null> {
  try {
    const res = await fetch('/api/auth/sse-ticket', { method: 'POST' });
    if (!res.ok) return null;
    const data = await res.json();
    return data.ticket || null;
  } catch {
    return null;
  }
}
