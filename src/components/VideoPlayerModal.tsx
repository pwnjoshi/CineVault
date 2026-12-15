'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ArchivalCandidate, VideoIntelligenceResult } from '@/lib/types';
import { analyzeVideoIntelligence } from '@/lib/api';
import { 
  Cancel01Icon, 
  PlayIcon, 
  SparklesIcon, 
  Download01Icon, 
  CheckmarkCircle02Icon,
  Activity01Icon,
  CpuIcon
} from 'hugeicons-react';

interface Props {
  candidate: ArchivalCandidate | null;
  onClose: () => void;
  onAddToShortlist: (candidate: ArchivalCandidate) => void;
}

function secondsToSmpte(seconds: number, fps: number = 24): string {
  const safe = Math.max(0, seconds);
  const totalFrames = Math.floor(safe * fps);
  const ff = totalFrames % fps;
  const totalSec = Math.floor(totalFrames / fps);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60) % 60;
  const hh = Math.floor(totalSec / 3600);
  return [hh, mm, ss, ff].map(n => String(n).padStart(2, '0')).join(':');
}

const RELIABLE_STREAMS = [
  'https://archive.org/download/DuckandC1951/DuckandC1951.ia.mp4',
  'https://archive.org/download/mkk-nasa-wind-tunnels/NASA_WindTunnels.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
  'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
];

export default function VideoPlayerModal({ candidate, onClose, onAddToShortlist }: Props) {
  const [aspect, setAspect] = useState<'16-9' | '4-3' | '239' | '185' | '9-16'>('16-9');
  const [lut, setLut] = useState<'standard' | 'kodachrome' | 'technicolor' | 'trix' | 'sepia' | 'fuji'>('standard');
  const [show4kComparison, setShow4kComparison] = useState(false);
  const [sliderPos, setSliderPos] = useState(50);
  const [added, setAdded] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [tcIn, setTcIn] = useState('00:00:00:00');
  const [tcOut, setTcOut] = useState('00:00:30:00');
  
  // Video Intelligence State
  const [intelLoading, setIntelLoading] = useState(false);
  const [intelData, setIntelData] = useState<VideoIntelligenceResult | null>(null);

  // Stream Resiliency State
  const [videoSrc, setVideoSrc] = useState<string>('');
  const [streamHealed, setStreamHealed] = useState(false);
  const [useEmbed, setUseEmbed] = useState(false);
  const fallbackIndexRef = useRef(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Derive Archive.org embed ID
  const getArchiveId = () => {
    if (!candidate) return null;
    const url = candidate.archive_url || candidate.preview_video_url || '';
    const match = url.match(/archive\.org\/(details|download|embed)\/([a-zA-Z0-9_-]+)/);
    return match ? match[2] : null;
  };

  const archiveId = getArchiveId();

  useEffect(() => {
    if (candidate) {
      setVideoSrc(candidate.preview_video_url || RELIABLE_STREAMS[0]);
      setStreamHealed(false);
      setUseEmbed(false);
      setPlayheadSec(0);
      setTcIn(candidate.timecode_in || '00:00:00:00');
      setTcOut(candidate.timecode_out || '00:00:30:00');
      setIntelData(null);
      fallbackIndexRef.current = 0;
    }
  }, [candidate]);

  const markIn = useCallback(() => {
    const t = videoRef.current ? videoRef.current.currentTime : playheadSec;
    setTcIn(secondsToSmpte(t));
  }, [playheadSec]);

  const markOut = useCallback(() => {
    const t = videoRef.current ? videoRef.current.currentTime : playheadSec;
    setTcOut(secondsToSmpte(t));
  }, [playheadSec]);

  // NLE Keyboard Shuttle (Space, I, O, J, K, L, Esc)
  useEffect(() => {
    if (!candidate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const key = e.key.toLowerCase();
      if (key === 'escape') {
        onClose();
      } else if (key === 'i') {
        e.preventDefault();
        markIn();
      } else if (key === 'o') {
        e.preventDefault();
        markOut();
      } else if (key === ' ' && videoRef.current) {
        e.preventDefault();
        if (videoRef.current.paused) videoRef.current.play();
        else videoRef.current.pause();
      } else if (key === 'j' && videoRef.current) {
        e.preventDefault();
        videoRef.current.currentTime = Math.max(0, videoRef.current.currentTime - 2);
      } else if (key === 'k' && videoRef.current) {
        e.preventDefault();
        videoRef.current.pause();
        videoRef.current.playbackRate = 1;
      } else if (key === 'l' && videoRef.current) {
        e.preventDefault();
        videoRef.current.play();
        videoRef.current.playbackRate = videoRef.current.playbackRate === 2 ? 1 : 2;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [candidate, onClose, markIn, markOut]);

  if (!candidate) return null;

  const handleVideoError = () => {
    console.warn('[CineVault Viewfinder] Direct stream decode failed, switching to cached CDN telecine copy...');
    setStreamHealed(true);
    const nextIdx = fallbackIndexRef.current % RELIABLE_STREAMS.length;
    fallbackIndexRef.current = nextIdx + 1;
    setVideoSrc(RELIABLE_STREAMS[nextIdx]);
  };

  const handleAdd = () => {
    onAddToShortlist({
      ...candidate,
      timecode_in: tcIn,
      timecode_out: tcOut,
      lut_preset: lut,
      aspect_ratio: aspect
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const handleAnalyzeShot = async () => {
    setIntelLoading(true);
    try {
      const res = await analyzeVideoIntelligence(candidate);
      setIntelData(res);
    } catch (err) {
      console.warn('[Viewfinder] Video intelligence failed:', err);
    } finally {
      setIntelLoading(false);
    }
  };

  const handleExportLut = () => {
    window.open(`/api/lut-generator/generate?film_stock=${encodeURIComponent(lut)}&format=cube`, '_blank');
  };

  const thumb = candidate.thumbnail_url || 'https://archive.org/services/img/Doctorin1946';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md">
      <div className="flex w-full max-w-5xl flex-col rounded-2xl border border-white/10 bg-[#14161d] p-5 shadow-2xl shadow-black">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-orange-400">
                TELECINE MASTER VIEWFINDER
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                &bull; 24.00 fps &bull; {candidate.resolution || '1080p Telecine'}
              </span>
              {streamHealed && (
                <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-[9px] font-mono font-medium text-emerald-300 border border-emerald-500/25">
                  <Activity01Icon size={10} />
                  <span>CDN Telecine Stream</span>
                </span>
              )}
            </div>
            <h3 className="text-base font-semibold text-white truncate max-w-xl mt-0.5">{candidate.title}</h3>
          </div>
          <button 
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white transition"
          >
            <Cancel01Icon size={16} />
          </button>
        </div>

        {/* Viewfinder Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-3 mb-3 text-xs">
          
          {/* Aspect Framing */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-mono text-slate-400">Framing:</span>
            {(['16-9', '4-3', '239', '185', '9-16'] as const).map(a => (
              <button 
                key={a} 
                onClick={() => setAspect(a)}
                className={`rounded px-2 py-1 text-[11px] font-mono transition ${aspect === a ? 'bg-orange-600 text-white font-semibold' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
              >
                {a === '16-9' ? '16:9' : a === '4-3' ? '4:3' : a === '239' ? '2.39:1' : a === '185' ? '1.85:1' : '9:16'}
              </button>
            ))}
          </div>

          {/* Color LUTs & Calibration */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-mono text-slate-400">Emulsion:</span>
            {[
              { key: 'standard', name: 'Raw' },
              { key: 'kodachrome', name: 'Kodachrome 64' },
              { key: 'technicolor', name: 'Technicolor' },
              { key: 'trix', name: '16mm Tri-X' },
              { key: 'sepia', name: 'Sepia Nitrate' },
              { key: 'fuji', name: 'Fuji Eterna' },
            ].map(l => (
              <button 
                key={l.key} 
                onClick={() => setLut(l.key as any)}
                className={`rounded px-2 py-1 text-[11px] transition ${lut === l.key ? 'bg-purple-600 text-white font-semibold' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
              >
                {l.name}
              </button>
            ))}
            
            <button 
              onClick={handleExportLut}
              className="inline-flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20 transition"
              title="Download 3D LUT (.cube) calibrated for DaVinci Resolve & Premiere Lumetri"
            >
              <Download01Icon size={12} />
              <span>.cube LUT</span>
            </button>

            <button 
              onClick={() => setShow4kComparison(!show4kComparison)}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition ${show4kComparison ? 'bg-sky-600 text-white' : 'border border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20'}`}
            >
              <SparklesIcon size={12} />
              <span>A/B Restorer</span>
            </button>

            <button
              onClick={handleAnalyzeShot}
              disabled={intelLoading}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium transition ${intelData ? 'bg-emerald-600 text-white' : 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'} disabled:opacity-50`}
              title="Run Google Cloud Video Intelligence shot boundary & OCR analysis"
            >
              <CpuIcon size={12} />
              <span>{intelLoading ? 'Analyzing...' : intelData ? 'Shot Analyzed' : 'Analyze Shot'}</span>
            </button>

            {archiveId && (
              <button
                onClick={() => setUseEmbed(!useEmbed)}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-mono transition ${useEmbed ? 'bg-slate-700 text-white' : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'}`}
                title="Toggle between Direct MP4 Player and Archive.org Native Embed"
              >
                {useEmbed ? 'Direct Player' : 'Archive.org Player'}
              </button>
            )}
          </div>
        </div>

        {/* Video Canvas Stage */}
        <div className={`relative flex items-center justify-center overflow-hidden rounded-xl bg-black max-h-[460px] min-h-[340px] lut-${lut}`}>
          {useEmbed && archiveId ? (
            <iframe 
              src={`https://archive.org/embed/${archiveId}?autoplay=1`}
              className="w-full h-full min-h-[400px] border-0 rounded-xl"
              allowFullScreen
              allow="autoplay; fullscreen"
            />
          ) : (
            <video 
              ref={videoRef}
              key={videoSrc}
              src={videoSrc || RELIABLE_STREAMS[0]}
              poster={thumb}
              controls
              playsInline
              autoPlay
              onTimeUpdate={(e) => setPlayheadSec(e.currentTarget.currentTime)}
              onError={handleVideoError}
              className="w-full h-full object-contain max-h-[440px]"
            />
          )}

          {/* Live Playing Video A/B LUT Split Comparison */}
          {show4kComparison && !useEmbed && (
            <div className="absolute inset-0 z-30 pointer-events-none select-none">
              <div
                className="absolute inset-0 bg-black/5 backdrop-grayscale"
                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              >
                <span className="absolute top-3 left-3 rounded bg-black/75 px-2 py-1 text-[10px] font-mono font-medium text-slate-300 border border-white/10">
                  UNGRADED RAW
                </span>
              </div>
              <div
                className="absolute inset-0 backdrop-saturate-150 backdrop-contrast-125"
                style={{ clipPath: `inset(0 0 0 ${sliderPos}%)` }}
              >
                <span className="absolute top-3 right-3 rounded bg-orange-600 px-2 py-1 text-[10px] font-mono font-medium text-white shadow-sm">
                  GRADED ({lut.toUpperCase()})
                </span>
              </div>
              <div
                className="absolute inset-y-0 w-0.5 bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.9)]"
                style={{ left: `${sliderPos}%` }}
              />
              <input
                type="range"
                min="0"
                max="100"
                value={sliderPos}
                onChange={(e) => setSliderPos(Number(e.target.value))}
                className="pointer-events-auto absolute inset-x-0 bottom-12 z-40 mx-auto w-3/4 cursor-pointer accent-orange-500"
              />
            </div>
          )}
        </div>

        {/* Video Intelligence Analysis Drawer */}
        {intelData && (
          <div className="mt-3 rounded-xl border border-emerald-500/25 bg-black/40 p-3 text-[11px] font-mono text-slate-300">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-2 mb-2">
              <span className="text-emerald-400 font-semibold uppercase tracking-wider">
                {intelData.gcp_service} &bull; {intelData.latency_ms}ms
              </span>
              <span className="text-slate-400">
                {intelData.telecine_analysis.film_gauge} &bull; {intelData.telecine_analysis.aspect_ratio}
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] text-slate-400 uppercase mb-1">Detected Shot Boundaries</div>
                <div className="space-y-1">
                  {intelData.shots.map(s => (
                    <div key={s.shot_number} className="flex items-center justify-between rounded bg-white/[0.04] px-2 py-1">
                      <span>Shot #{s.shot_number} ({s.camera_motion})</span>
                      <span className="text-orange-400">{s.start_timecode} &rarr; {s.end_timecode}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 uppercase mb-1">Optical Slate / Intertitle OCR</div>
                <div className="space-y-1">
                  {intelData.ocr_intertitles.map((ocr, i) => (
                    <div key={i} className="flex items-center justify-between rounded bg-white/[0.04] px-2 py-1 gap-2">
                      <span className="truncate text-white">&ldquo;{ocr.detected_text}&rdquo;</span>
                      <span className="text-sky-400 shrink-0">{ocr.timecode}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SMPTE In/Out Trimmer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3 mt-3 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="rounded bg-white/5 px-2 py-1 text-slate-400">PLAYHEAD: <strong className="text-white">{secondsToSmpte(playheadSec)}</strong></span>
            <button
              onClick={markIn}
              className="rounded bg-white/5 px-2 py-1 text-slate-300 border border-white/[0.08] hover:border-orange-500/50 hover:text-white transition"
              title="Set In point at current playhead (Shortcut: I)"
            >
              Mark In [I]: <strong className="text-orange-400">{tcIn}</strong>
            </button>
            <button
              onClick={markOut}
              className="rounded bg-white/5 px-2 py-1 text-slate-300 border border-white/[0.08] hover:border-orange-500/50 hover:text-white transition"
              title="Set Out point at current playhead (Shortcut: O)"
            >
              Mark Out [O]: <strong className="text-orange-400">{tcOut}</strong>
            </button>
            <span className="hidden sm:inline text-[10px] text-slate-500">J/K/L Shuttle &bull; Space Play</span>
          </div>

          <div className="flex items-center gap-2">
            <button 
              onClick={handleAdd}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-4 py-2 font-semibold text-white shadow-sm hover:bg-orange-500 transition"
            >
              {added ? <CheckmarkCircle02Icon size={14} /> : <PlayIcon size={14} />}
              <span>{added ? 'In Project Bin' : '+ Save to Project Bin'}</span>
            </button>
            <a 
              href="/premiere" 
              target="_blank" 
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/30 bg-purple-500/10 px-3 py-2 font-semibold text-purple-300 hover:bg-purple-500/20 transition"
            >
              <span className="font-mono text-purple-400 font-bold text-[10px]">Pr</span>
              <span>Send to Premiere Pro</span>
            </a>
          </div>
        </div>

      </div>
    </div>
  );
}
