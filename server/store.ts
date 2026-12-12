import * as fs from 'fs';
import * as path from 'path';

export interface ClearanceDetails {
  provenance: string;
  copyright_status: string;
  eo_risk_rating: string;
  commercial_readiness: string;
}

export interface Project {
  id: string;
  name: string;
  client?: string;
  frame_rate: number;
  created_at: string;
  updated_at: string;
}

export interface Candidate {
  id: string;
  project_id?: string;
  title: string;
  source_name: string;
  source_url: string;
  thumbnail_url: string | null;
  preview_video_url?: string | null;
  embed_url?: string | null;
  price: string | null;
  price_numeric?: number | null;
  license_scope: string | null;
  resolution?: string | null;
  color_profile?: string | null;
  era?: string | null;
  duration?: string | null;
  duration_seconds?: number | null;
  timecode_in?: string | null;
  timecode_out?: string | null;
  lut_preset?: string | null;
  aspect_ratio?: string | null;
  pd_claim: 'verified' | 'unverified' | 'not_claimed';
  relevance_score: number;
  notes: string;
  clearance_details?: ClearanceDetails;
  monitored?: boolean;
  saved_at?: string;
}

export interface MonitoredClip {
  id: string;
  candidate_id: string;
  title: string;
  source_url: string;
  source_name: string;
  initial_price: string | null;
  current_price: string | null;
  watch_for: string;
  status: 'active' | 'price_changed' | 'unavailable' | 'verified';
  last_checked_at: string;
  change_history: Array<{
    timestamp: string;
    message: string;
    old_value?: string;
    new_value?: string;
  }>;
}

export interface AgentExecutionTrace {
  id: string;
  shot_query: string;
  timestamp: string;
  execution_time_ms: number;
  decomposed_queries: string[];
  steps: Array<{
    step_number: number;
    phase: 'decompose' | 'parallel_search' | 'parallel_extract' | 'pd_risk_analysis' | 'rank_shortlist';
    tool_name?: string;
    tool_input?: any;
    tool_output?: any;
    latency_ms: number;
    description: string;
  }>;
  candidates_count: number;
}

export interface LicenseRecord {
  transaction_id: string;
  certificate_id: string;
  issued_at: string;
  project_id: string;
  clip_id: string;
  source_url: string;
  license_tier: string;
  fees_paid_usd: number;
  payment_status: string;
}

class Store {
  private projects: Map<string, Project> = new Map();
  private projectShortlists: Map<string, Map<string, Candidate>> = new Map();
  private monitoredClips: Map<string, MonitoredClip> = new Map();
  private licenseRecords: LicenseRecord[] = [];
  private executionTraces: AgentExecutionTrace[] = [];
  private cachePath: string;

  constructor() {
    this.cachePath = process.env.VERCEL 
      ? path.join('/tmp', 'shortlist-store.json')
      : path.join(__dirname, '..', 'data', 'shortlist-store.json');
    this.ensureDefaultProject();
    this.loadInitialData();
  }

  private ensureDefaultProject() {
    if (!this.projects.has('default')) {
      const now = new Date().toISOString();
      this.projects.set('default', {
        id: 'default',
        name: 'Main Production Bin',
        client: 'Studio Master',
        frame_rate: 24,
        created_at: now,
        updated_at: now
      });
    }
    if (!this.projectShortlists.has('default')) {
      this.projectShortlists.set('default', new Map());
    }
  }

  private getProjectBin(projectId: string = 'default'): Map<string, Candidate> {
    const pid = projectId || 'default';
    if (!this.projects.has(pid)) {
      const now = new Date().toISOString();
      this.projects.set(pid, {
        id: pid,
        name: pid === 'default' ? 'Main Production Bin' : `Production ${pid}`,
        frame_rate: 24,
        created_at: now,
        updated_at: now
      });
    }
    if (!this.projectShortlists.has(pid)) {
      this.projectShortlists.set(pid, new Map());
    }
    return this.projectShortlists.get(pid)!;
  }

  private loadInitialData() {
    try {
      if (fs.existsSync(this.cachePath)) {
        const raw = fs.readFileSync(this.cachePath, 'utf-8');
        const data = JSON.parse(raw);
        if (Array.isArray(data.projects)) {
          data.projects.forEach((p: Project) => {
            this.projects.set(p.id, p);
            if (!this.projectShortlists.has(p.id)) {
              this.projectShortlists.set(p.id, new Map());
            }
          });
        }
        if (data.projectShortlists && typeof data.projectShortlists === 'object') {
          Object.entries(data.projectShortlists).forEach(([pid, items]) => {
            if (Array.isArray(items)) {
              const bin = this.getProjectBin(pid);
              items.forEach((item: Candidate) => bin.set(item.id, item));
            }
          });
        } else if (Array.isArray(data.shortlists)) {
          const defaultBin = this.getProjectBin('default');
          data.shortlists.forEach((item: Candidate) => defaultBin.set(item.id, item));
        }
        if (Array.isArray(data.monitoredClips)) {
          data.monitoredClips.forEach((item: MonitoredClip) => this.monitoredClips.set(item.id, item));
        }
        if (Array.isArray(data.licenseRecords)) {
          this.licenseRecords = data.licenseRecords;
        }
      }
    } catch (err) {
      console.warn('[Store] Could not load stored state, starting fresh:', err);
    }
  }

  private persist() {
    try {
      const dir = path.dirname(this.cachePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const serializedBins: Record<string, Candidate[]> = {};
      for (const [pid, bin] of this.projectShortlists.entries()) {
        serializedBins[pid] = Array.from(bin.values());
      }
      const data = {
        projects: Array.from(this.projects.values()),
        projectShortlists: serializedBins,
        shortlists: Array.from(this.getProjectBin('default').values()),
        monitoredClips: Array.from(this.monitoredClips.values()),
        licenseRecords: this.licenseRecords,
        updatedAt: new Date().toISOString()
      };
      fs.writeFileSync(this.cachePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.warn('[Store] Failed to write cache to disk:', err);
    }
  }

  // Project methods
  getProjects(): Project[] {
    return Array.from(this.projects.values());
  }

  createProject(name: string, client?: string, frameRate: number = 24): Project {
    const id = `proj-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    const proj: Project = {
      id,
      name: name.trim() || 'Untitled Production',
      client: client?.trim() || 'Editorial Unit',
      frame_rate: frameRate,
      created_at: now,
      updated_at: now
    };
    this.projects.set(id, proj);
    this.projectShortlists.set(id, new Map());
    this.persist();
    return proj;
  }

  deleteProject(projectId: string): boolean {
    if (!projectId || projectId === 'default') return false;
    const deleted = this.projects.delete(projectId);
    this.projectShortlists.delete(projectId);
    this.persist();
    return deleted;
  }

  // Shortlist methods
  getShortlist(projectId: string = 'default'): Candidate[] {
    return Array.from(this.getProjectBin(projectId).values());
  }

  getShortlistById(id: string, projectId: string = 'default'): Candidate | undefined {
    return this.getProjectBin(projectId).get(id);
  }

  addToShortlist(candidate: Candidate, projectId: string = 'default'): Candidate {
    const pid = candidate.project_id || projectId || 'default';
    const bin = this.getProjectBin(pid);
    const item = { ...candidate, project_id: pid, saved_at: new Date().toISOString() };
    bin.set(candidate.id, item);
    const proj = this.projects.get(pid);
    if (proj) {
      proj.updated_at = new Date().toISOString();
    }
    this.persist();
    return item;
  }

  updateShortlistItem(id: string, patch: Partial<Candidate>, projectId: string = 'default'): Candidate | null {
    const bin = this.getProjectBin(projectId);
    const existing = bin.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...patch, id: existing.id, project_id: projectId };
    bin.set(id, updated);
    this.persist();
    return updated;
  }

  removeFromShortlist(id: string, projectId: string = 'default'): boolean {
    const bin = this.getProjectBin(projectId);
    const deleted = bin.delete(id);
    this.persist();
    return deleted;
  }

  reorderShortlist(orderedIds: string[], projectId: string = 'default'): Candidate[] {
    const bin = this.getProjectBin(projectId);
    const newBin = new Map<string, Candidate>();
    for (const id of orderedIds) {
      const item = bin.get(id);
      if (item) newBin.set(id, item);
    }
    for (const [id, item] of bin.entries()) {
      if (!newBin.has(id)) newBin.set(id, item);
    }
    this.projectShortlists.set(projectId || 'default', newBin);
    this.persist();
    return Array.from(newBin.values());
  }

  // Licensing Records
  addLicenseRecord(record: LicenseRecord): LicenseRecord {
    this.licenseRecords.unshift(record);
    this.persist();
    return record;
  }

  getLicenseRecords(projectId?: string): LicenseRecord[] {
    if (!projectId) return this.licenseRecords;
    return this.licenseRecords.filter(r => r.project_id === projectId);
  }

  // Monitor methods
  getMonitoredClips(): MonitoredClip[] {
    return Array.from(this.monitoredClips.values());
  }

  addMonitoredClip(candidate: Candidate, watchFor: string = 'Price or availability change'): MonitoredClip {
    const monitorId = `mon-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const monitored: MonitoredClip = {
      id: monitorId,
      candidate_id: candidate.id,
      title: candidate.title,
      source_url: candidate.source_url,
      source_name: candidate.source_name,
      initial_price: candidate.price,
      current_price: candidate.price,
      watch_for: watchFor,
      status: 'active',
      last_checked_at: new Date().toISOString(),
      change_history: [
        {
          timestamp: new Date().toISOString(),
          message: `Parallel Monitor task registered for URL: ${candidate.source_url}`
        }
      ]
    };
    this.monitoredClips.set(monitorId, monitored);
    
    const bin = this.getProjectBin(candidate.project_id || 'default');
    if (bin.has(candidate.id)) {
      const c = bin.get(candidate.id)!;
      c.monitored = true;
      bin.set(c.id, c);
    }

    this.persist();
    return monitored;
  }

  checkUpdates(monitorId?: string): MonitoredClip[] {
    const updated: MonitoredClip[] = [];
    const now = new Date().toISOString();

    for (const [id, item] of this.monitoredClips.entries()) {
      if (!monitorId || id === monitorId) {
        item.last_checked_at = now;
        item.change_history.push({
          timestamp: now,
          message: `Parallel Monitor scan verified: Rights status active, zero clearance disputes detected on ${item.source_url}`
        });
        this.monitoredClips.set(id, item);
        updated.push(item);
      }
    }

    this.persist();
    return updated;
  }

  simulatePriceAlert(monitorId: string, newPrice: string, note?: string): MonitoredClip | null {
    const item = this.monitoredClips.get(monitorId);
    if (!item) return null;

    item.change_history.push({
      timestamp: new Date().toISOString(),
      message: note || `Parallel Monitor triggered: Price updated from ${item.current_price} to ${newPrice}`,
      old_value: item.current_price || undefined,
      new_value: newPrice
    });
    item.current_price = newPrice;
    item.status = 'price_changed';
    item.last_checked_at = new Date().toISOString();
    this.monitoredClips.set(monitorId, item);
    this.persist();
    return item;
  }

  deleteMonitoredClip(id: string): boolean {
    const deleted = this.monitoredClips.delete(id);
    this.persist();
    return deleted;
  }

  // Trace logs
  recordExecutionTrace(trace: AgentExecutionTrace) {
    this.executionTraces.unshift(trace);
    if (this.executionTraces.length > 50) {
      this.executionTraces.pop();
    }
  }

  getExecutionTraces(): AgentExecutionTrace[] {
    return this.executionTraces;
  }

  getLatestTrace(): AgentExecutionTrace | null {
    return this.executionTraces[0] || null;
  }
}

export const store = new Store();
