import * as fs from 'fs';
import * as path from 'path';
import fetch from 'node-fetch';

export interface ClearanceDetails {
  provenance: string;
  copyright_status: string;
  eo_risk_rating: string;
  commercial_readiness: string;
}

export interface Project {
  id: string;
  owner_id?: string;
  name: string;
  client?: string;
  frame_rate: number;
  created_at: string;
  updated_at: string;
}

export interface Candidate {
  id: string;
  project_id?: string;
  owner_id?: string;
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
  jurisdiction?: string;
  publication_year?: number | null;
  rights_statement_url?: string | null;
  clearance_status?: 'pending' | 'approved' | 'flagged';
  reviewed_by?: string | null;
  monitored?: boolean;
  saved_at?: string;
}

export interface MonitoredClip {
  id: string;
  owner_id?: string;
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
  owner_id?: string;
  clip_id: string;
  source_url: string;
  license_tier: string;
  fees_paid_usd: number;
  payment_status: string;
}

export interface SignedCertificateRecord {
  cert_id: string;
  project_id: string;
  owner_id: string;
  signed_by: string;
  signed_by_role: string;
  signed_at: string;
  sha256_digest: string;
  items_count: number;
  verified_pd_count: number;
  unverified_count: number;
  commercial_count: number;
  items_snapshot: Array<{
    id: string;
    title: string;
    source_name: string;
    source_url: string;
    pd_claim: string;
    license_scope: string | null;
    clearance_status: string;
  }>;
  status: 'signed' | 'revoked';
}

function scopedKey(ownerId: string = 'default', projectId: string = 'default'): string {
  const owner = ownerId || 'default';
  const pid = projectId || 'default';
  if (owner === 'default') return pid;
  return `${owner}::${pid}`;
}

class Store {
  private projects: Map<string, Project> = new Map();
  private projectShortlists: Map<string, Map<string, Candidate>> = new Map();
  private binUndoStacks: Map<string, Candidate[][]> = new Map();
  private monitoredClips: Map<string, MonitoredClip> = new Map();
  private licenseRecords: LicenseRecord[] = [];
  private signedCertificates: Map<string, SignedCertificateRecord> = new Map();
  private executionTraces: AgentExecutionTrace[] = [];
  private cachePath: string;

  constructor() {
    this.cachePath = process.env.STORE_PATH
      ? path.resolve(process.env.STORE_PATH)
      : process.env.VERCEL
        ? path.join('/tmp', 'shortlist-store.json')
        : path.join(__dirname, '..', 'data', 'shortlist-store.json');
    this.ensureDefaultProject('default');
    this.loadInitialData();
  }

  private ensureDefaultProject(ownerId: string = 'default') {
    const key = scopedKey(ownerId, 'default');
    if (!this.projects.has(key)) {
      const now = new Date().toISOString();
      this.projects.set(key, {
        id: 'default',
        owner_id: ownerId,
        name: 'Main Production Bin',
        client: 'Studio Master',
        frame_rate: 24,
        created_at: now,
        updated_at: now
      });
    }
    if (!this.projectShortlists.has(key)) {
      this.projectShortlists.set(key, new Map());
    }
  }

  private getProjectBin(projectId: string = 'default', ownerId: string = 'default'): Map<string, Candidate> {
    const pid = projectId || 'default';
    const owner = ownerId || 'default';
    const key = scopedKey(owner, pid);
    if (!this.projects.has(key)) {
      const now = new Date().toISOString();
      this.projects.set(key, {
        id: pid,
        owner_id: owner,
        name: pid === 'default' ? 'Main Production Bin' : `Production ${pid}`,
        frame_rate: 24,
        created_at: now,
        updated_at: now
      });
    }
    if (!this.projectShortlists.has(key)) {
      this.projectShortlists.set(key, new Map());
    }
    return this.projectShortlists.get(key)!;
  }

  private loadInitialData() {
    try {
      if (fs.existsSync(this.cachePath)) {
        const raw = fs.readFileSync(this.cachePath, 'utf-8');
        const data = JSON.parse(raw);
        if (Array.isArray(data.projects)) {
          data.projects.forEach((p: Project) => {
            const owner = p.owner_id || 'default';
            const key = scopedKey(owner, p.id);
            this.projects.set(key, { ...p, owner_id: owner });
            if (!this.projectShortlists.has(key)) {
              this.projectShortlists.set(key, new Map());
            }
          });
        }
        if (data.projectShortlists && typeof data.projectShortlists === 'object') {
          Object.entries(data.projectShortlists).forEach(([keyOrPid, items]) => {
            if (Array.isArray(items)) {
              const [owner, pid] = keyOrPid.includes('::') ? keyOrPid.split('::') : ['default', keyOrPid];
              const bin = this.getProjectBin(pid, owner);
              items.forEach((item: Candidate) => bin.set(item.id, item));
            }
          });
        } else if (Array.isArray(data.shortlists)) {
          const defaultBin = this.getProjectBin('default', 'default');
          data.shortlists.forEach((item: Candidate) => defaultBin.set(item.id, item));
        }
        if (Array.isArray(data.monitoredClips)) {
          data.monitoredClips.forEach((item: MonitoredClip) => this.monitoredClips.set(item.id, item));
        }
        if (Array.isArray(data.licenseRecords)) {
          this.licenseRecords = data.licenseRecords.slice(0, 500);
        }
        if (Array.isArray(data.signedCertificates)) {
          data.signedCertificates.forEach((cert: SignedCertificateRecord) =>
            this.signedCertificates.set(cert.cert_id, cert)
          );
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
      for (const [key, bin] of this.projectShortlists.entries()) {
        serializedBins[key] = Array.from(bin.values());
      }
      const data = {
        projects: Array.from(this.projects.values()),
        projectShortlists: serializedBins,
        shortlists: Array.from(this.getProjectBin('default', 'default').values()),
        monitoredClips: Array.from(this.monitoredClips.values()),
        licenseRecords: this.licenseRecords.slice(0, 500),
        signedCertificates: Array.from(this.signedCertificates.values()).slice(0, 500),
        updatedAt: new Date().toISOString()
      };
      const tmpPath = `${this.cachePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tmpPath, this.cachePath);
    } catch (err) {
      console.warn('[Store] Failed to write cache to disk:', err);
    }
  }

  // Project methods
  getProjects(ownerId?: string): Project[] {
    if (!ownerId) return Array.from(this.projects.values());
    this.ensureDefaultProject(ownerId);
    return Array.from(this.projects.values()).filter((p) => (p.owner_id || 'default') === ownerId);
  }

  getProject(projectId: string = 'default', ownerId: string = 'default'): Project | undefined {
    return this.projects.get(scopedKey(ownerId, projectId));
  }

  createProject(name: string, client?: string, frameRate: number = 24, ownerId: string = 'default'): Project {
    const id = `proj-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    const owner = ownerId || 'default';
    const proj: Project = {
      id,
      owner_id: owner,
      name: name.trim() || 'Untitled Production',
      client: client?.trim() || 'Editorial Unit',
      frame_rate: frameRate,
      created_at: now,
      updated_at: now
    };
    const key = scopedKey(owner, id);
    this.projects.set(key, proj);
    this.projectShortlists.set(key, new Map());
    this.persist();
    return proj;
  }

  deleteProject(projectId: string, ownerId: string = 'default'): boolean {
    if (!projectId || projectId === 'default') return false;
    const key = scopedKey(ownerId, projectId);
    const deleted = this.projects.delete(key);
    this.projectShortlists.delete(key);
    this.binUndoStacks.delete(key);
    this.persist();
    return deleted;
  }

  // Undo snapshot helpers (FEAT-3)
  pushBinSnapshot(projectId: string = 'default', ownerId: string = 'default') {
    const key = scopedKey(ownerId, projectId);
    const current = Array.from(this.getProjectBin(projectId, ownerId).values()).map((c) => ({ ...c }));
    const stack = this.binUndoStacks.get(key) || [];
    stack.push(current);
    if (stack.length > 15) stack.shift();
    this.binUndoStacks.set(key, stack);
  }

  undoLastBinSnapshot(projectId: string = 'default', ownerId: string = 'default'): Candidate[] | null {
    const key = scopedKey(ownerId, projectId);
    const stack = this.binUndoStacks.get(key);
    if (!stack || stack.length === 0) return null;
    const prev = stack.pop()!;
    const newBin = new Map<string, Candidate>();
    prev.forEach((item) => newBin.set(item.id, item));
    this.projectShortlists.set(key, newBin);
    this.persist();
    return prev;
  }

  hasBinUndo(projectId: string = 'default', ownerId: string = 'default'): boolean {
    const stack = this.binUndoStacks.get(scopedKey(ownerId, projectId));
    return !!(stack && stack.length > 0);
  }

  // Shortlist methods
  getShortlist(projectId: string = 'default', ownerId: string = 'default'): Candidate[] {
    return Array.from(this.getProjectBin(projectId, ownerId).values());
  }

  getShortlistById(id: string, projectId: string = 'default', ownerId: string = 'default'): Candidate | undefined {
    return this.getProjectBin(projectId, ownerId).get(id);
  }

  addToShortlist(candidate: Candidate, projectId: string = 'default', ownerId: string = 'default'): Candidate {
    const pid = candidate.project_id || projectId || 'default';
    const owner = candidate.owner_id || ownerId || 'default';
    this.pushBinSnapshot(pid, owner);
    const bin = this.getProjectBin(pid, owner);
    const item: Candidate = {
      ...candidate,
      project_id: pid,
      owner_id: owner,
      clearance_status: candidate.clearance_status || (candidate.pd_claim === 'verified' ? 'approved' : 'pending'),
      saved_at: new Date().toISOString()
    };
    bin.set(candidate.id, item);
    const proj = this.projects.get(scopedKey(owner, pid));
    if (proj) {
      proj.updated_at = new Date().toISOString();
    }
    this.persist();
    return item;
  }

  updateShortlistItem(
    id: string,
    patch: Partial<Candidate>,
    projectId: string = 'default',
    ownerId: string = 'default'
  ): Candidate | null {
    const bin = this.getProjectBin(projectId, ownerId);
    const existing = bin.get(id);
    if (!existing) return null;
    this.pushBinSnapshot(projectId, ownerId);
    const updated = { ...existing, ...patch, id: existing.id, project_id: projectId, owner_id: ownerId };
    bin.set(id, updated);
    this.persist();
    return updated;
  }

  removeFromShortlist(id: string, projectId: string = 'default', ownerId: string = 'default'): boolean {
    const bin = this.getProjectBin(projectId, ownerId);
    if (!bin.has(id)) return false;
    this.pushBinSnapshot(projectId, ownerId);
    const deleted = bin.delete(id);
    this.persist();
    return deleted;
  }

  reorderShortlist(orderedIds: string[], projectId: string = 'default', ownerId: string = 'default'): Candidate[] {
    const bin = this.getProjectBin(projectId, ownerId);
    this.pushBinSnapshot(projectId, ownerId);
    const newBin = new Map<string, Candidate>();
    for (const id of orderedIds) {
      const item = bin.get(id);
      if (item) newBin.set(id, item);
    }
    for (const [id, item] of bin.entries()) {
      if (!newBin.has(id)) newBin.set(id, item);
    }
    this.projectShortlists.set(scopedKey(ownerId, projectId), newBin);
    this.persist();
    return Array.from(newBin.values());
  }

  // Licensing Records
  addLicenseRecord(record: LicenseRecord): LicenseRecord {
    this.licenseRecords.unshift(record);
    if (this.licenseRecords.length > 500) this.licenseRecords.pop();
    this.persist();
    return record;
  }

  getLicenseRecords(projectId?: string, ownerId?: string): LicenseRecord[] {
    return this.licenseRecords.filter((r) => {
      if (projectId && r.project_id !== projectId) return false;
      if (ownerId && (r.owner_id || 'default') !== ownerId) return false;
      return true;
    });
  }

  getLicenseRecordByTx(transactionId: string): LicenseRecord | undefined {
    return this.licenseRecords.find((r) => r.transaction_id === transactionId);
  }

  // Signed Certificate Ledger (FEAT-5)
  saveSignedCertificate(record: SignedCertificateRecord): SignedCertificateRecord {
    this.signedCertificates.set(record.cert_id, record);
    this.persist();
    return record;
  }

  getSignedCertificate(certId: string): SignedCertificateRecord | undefined {
    return this.signedCertificates.get(certId);
  }

  // Monitor methods
  getMonitoredClips(ownerId?: string): MonitoredClip[] {
    const all = Array.from(this.monitoredClips.values());
    if (!ownerId) return all;
    return all.filter((m) => (m.owner_id || 'default') === ownerId);
  }

  addMonitoredClip(
    candidate: Candidate,
    watchFor: string = 'Price or availability change',
    ownerId: string = 'default'
  ): MonitoredClip {
    const monitorId = `mon-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const owner = candidate.owner_id || ownerId || 'default';
    const monitored: MonitoredClip = {
      id: monitorId,
      owner_id: owner,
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
          message: `Monitor task registered for URL: ${candidate.source_url}`
        }
      ]
    };
    this.monitoredClips.set(monitorId, monitored);

    const bin = this.getProjectBin(candidate.project_id || 'default', owner);
    if (bin.has(candidate.id)) {
      const c = bin.get(candidate.id)!;
      c.monitored = true;
      bin.set(c.id, c);
    }

    this.persist();
    return monitored;
  }

  checkUpdates(monitorId?: string, ownerId?: string): MonitoredClip[] {
    const updated: MonitoredClip[] = [];
    const now = new Date().toISOString();

    for (const [id, item] of this.monitoredClips.entries()) {
      if (ownerId && (item.owner_id || 'default') !== ownerId) continue;
      if (!monitorId || id === monitorId) {
        item.last_checked_at = now;
        item.change_history.push({
          timestamp: now,
          message: `Monitor scan queued for ${item.source_url}`
        });
        if (item.change_history.length > 50) item.change_history.shift();
        this.monitoredClips.set(id, item);
        updated.push(item);
      }
    }

    this.persist();
    return updated;
  }

  async checkUpdatesLive(monitorId?: string, ownerId?: string): Promise<MonitoredClip[]> {
    const targets: MonitoredClip[] = [];
    for (const [id, item] of this.monitoredClips.entries()) {
      if (ownerId && (item.owner_id || 'default') !== ownerId) continue;
      if (!monitorId || id === monitorId) targets.push(item);
    }

    await Promise.allSettled(
      targets.map(async (item) => {
        const now = new Date().toISOString();
        item.last_checked_at = now;
        try {
          const parsed = new URL(item.source_url);
          if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            item.status = 'unavailable';
            item.change_history.push({ timestamp: now, message: 'Blocked non-HTTP(S) source URL' });
            return;
          }
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 3000);
          const resp = await fetch(item.source_url, { method: 'HEAD', signal: controller.signal });
          clearTimeout(timer);
          if (resp.ok || resp.status === 405) {
            item.status = 'verified';
            item.change_history.push({
              timestamp: now,
              message: `Live HTTP check (${resp.status}): Source endpoint reachable and active.`
            });
          } else {
            item.status = 'unavailable';
            item.change_history.push({
              timestamp: now,
              message: `Live HTTP check returned status ${resp.status} for ${parsed.hostname}`
            });
          }
        } catch {
          item.change_history.push({
            timestamp: now,
            message: `Live HTTP check timed out or unreachable for ${item.source_url}`
          });
        }
        if (item.change_history.length > 50) item.change_history.shift();
        this.monitoredClips.set(item.id, item);
      })
    );

    this.persist();
    return targets;
  }

  simulatePriceAlert(monitorId: string, newPrice: string, note?: string): MonitoredClip | null {
    const item = this.monitoredClips.get(monitorId);
    if (!item) return null;

    item.change_history.push({
      timestamp: new Date().toISOString(),
      message: note || `Monitor triggered: Price updated from ${item.current_price} to ${newPrice}`,
      old_value: item.current_price || undefined,
      new_value: newPrice
    });
    if (item.change_history.length > 50) item.change_history.shift();
    item.current_price = newPrice;
    item.status = 'price_changed';
    item.last_checked_at = new Date().toISOString();
    this.monitoredClips.set(monitorId, item);
    this.persist();
    return item;
  }

  deleteMonitoredClip(id: string, ownerId?: string): boolean {
    const existing = this.monitoredClips.get(id);
    if (!existing) return false;
    if (ownerId && (existing.owner_id || 'default') !== ownerId) return false;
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
