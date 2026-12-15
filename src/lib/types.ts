export interface Project {
  id: string;
  name: string;
  client?: string;
  frame_rate: number;
  clip_count?: number;
  created_at: string;
  updated_at: string;
}

export interface ArchivalCandidate {
  id: string;
  project_id?: string;
  title: string;
  source_name: string;
  source_url?: string;
  pd_claim: 'verified' | 'unverified' | 'commercial' | 'not_claimed';
  license_scope?: string | null;
  jurisdiction?: string;
  publication_year?: number | null;
  rights_statement_url?: string | null;
  clearance_status?: 'pending' | 'approved' | 'flagged';
  reviewed_by?: string | null;
  price: string;
  resolution: string;
  duration_formatted?: string;
  timecode_in?: string | null;
  timecode_out?: string | null;
  lut_preset?: string | null;
  aspect_ratio?: string | null;
  era?: string | null;
  color_profile?: string | null;
  thumbnail_url: string;
  preview_video_url?: string;
  archive_url: string;
  relevance_score: number;
  notes?: string;
  monitored?: boolean;
  saved_at?: string;
  clearance_details?: {
    provenance: string;
    copyright_status: string;
    eo_risk_rating: string;
    commercial_readiness: string;
  };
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

export interface VideoIntelligenceResult {
  clip_id: string;
  source_url: string;
  gcp_service: string;
  latency_ms: number;
  shots: Array<{
    shot_number: number;
    start_timecode: string;
    end_timecode: string;
    confidence: number;
    camera_motion: string;
  }>;
  ocr_intertitles: Array<{
    timecode: string;
    detected_text: string;
    confidence: number;
    language: string;
  }>;
  telecine_analysis: {
    film_gauge: string;
    color_space: string;
    estimated_grain_density: string;
    aspect_ratio: string;
  };
  gcs_cache?: {
    bucket_name: string;
    object_key: string;
    gcs_proxy_url: string;
    gcs_cdn_status: string;
  };
}

export interface AgentExecutionTrace {
  id: string;
  shot_query: string;
  timestamp: string;
  execution_time_ms: number;
  decomposed_queries: string[];
  steps: Array<{
    step_number: number;
    phase: string;
    tool_name?: string;
    latency_ms: number;
    description: string;
  }>;
  candidates_count: number;
}

export interface ScriptScene {
  scene_number: number;
  heading: string;
  narration: string;
  duration_seconds: number;
  timecode_start: string;
  timecode_end: string;
  visual_search_query: string;
  candidates: ArchivalCandidate[];
}

export interface ScriptTimelineResult {
  script_title: string;
  total_scenes: number;
  total_duration_seconds: number;
  total_duration_formatted: string;
  scenes: ScriptScene[];
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: string;
  roleTitle: string;
  token: string;
  provider: 'clerk' | 'demo';
}
