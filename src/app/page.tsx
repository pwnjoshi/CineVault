'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search01Icon,
  Film01Icon,
  Layers01Icon,
  SecurityIcon,
  ArrowRight01Icon,
  SparklesIcon,
  PlayIcon,
  CpuIcon
} from 'hugeicons-react';

const LUT_PROFILES = [
  {
    key: 'kodachrome',
    name: 'Kodachrome 64',
    era: '1974',
    badge: 'Color Reversal',
    desc: 'Warm dye-coupler saturation, punchy contrast, signature archival reversal look.',
    curve: 'R+1.12 / G+1.00 / B-0.94 • 33×33×33 .cube',
    swatch: 'from-amber-600/30 via-orange-500/20 to-rose-700/20'
  },
  {
    key: 'technicolor',
    name: 'Technicolor',
    era: '1935',
    badge: 'Three-Strip',
    desc: 'Rich dye-transfer cyan, magenta, and yellow separation for Golden Age masters.',
    curve: 'Dye-Transfer Matrix • 33×33×33 .cube',
    swatch: 'from-rose-600/30 via-amber-500/20 to-sky-600/25'
  },
  {
    key: 'trix',
    name: 'Kodak 16mm Tri-X',
    era: '1954',
    badge: 'Newsreel B&W',
    desc: 'Fine silver-halide monochrome grain with deep, authoritative black floor.',
    curve: 'Monochrome S-Curve • 33×33×33 .cube',
    swatch: 'from-zinc-700/40 via-zinc-500/20 to-zinc-900/40'
  },
  {
    key: 'sepia',
    name: 'Sepia Nitrate',
    era: '1920s',
    badge: 'Silent Era',
    desc: 'Warm aged monochrome toning with gentle highlight roll-off for nitrate scans.',
    curve: 'Warm Nitrate Tint • 33×33×33 .cube',
    swatch: 'from-amber-800/35 via-yellow-700/20 to-stone-800/30'
  },
  {
    key: 'fuji',
    name: 'Fuji Eterna 500T',
    era: '1990s',
    badge: 'Tungsten 35mm',
    desc: 'Subdued pastel tonality and smooth shadow latitude for nocturnal 35mm stock.',
    curve: '3200K Tungsten Log • 33×33×33 .cube',
    swatch: 'from-teal-700/30 via-sky-600/20 to-slate-800/30'
  }
];

const VAULTS_25 = [
  { name: 'National Archives (NARA)', territory: 'USA • Federal Record' },
  { name: 'Library of Congress (LOC)', territory: 'USA • National Collection' },
  { name: 'NASA Image & Video Library', territory: 'USA • Aerospace 70mm' },
  { name: 'Prelinger Archives & FedFlix', territory: 'USA • Ephemeral Film' },
  { name: 'Wikimedia Commons Video', territory: 'Global • CC0 / Public Domain' },
  { name: 'British Film Institute (BFI)', territory: 'UK • Heritage Collection' },
  { name: 'INA Audiovisual Institute', territory: 'France • Broadcast News' },
  { name: 'UCLA Film & TV Archive', territory: 'USA • Hearst Newsreels' },
  { name: 'European Film Gateway (EFG)', territory: 'EU • 38 National Archives' },
  { name: 'Smithsonian Institution', territory: 'USA • Scientific Film' },
  { name: 'Imperial War Museums (IWM)', territory: 'UK • Historical Conflicts' },
  { name: 'National Film Board (NFB)', territory: 'Canada • Documentary' },
  { name: 'NFSA National Screen Archive', territory: 'Australia • Film Heritage' },
  { name: 'Filmarkivet', territory: 'Sweden • 35mm Telecine' },
  { name: 'National Library of Medicine', territory: 'USA • Medical & Science' },
  { name: 'Danish Film Institute (DFI)', territory: 'Denmark • Silent Era' },
  { name: 'IA Silent Films Vault', territory: 'Global • Pre-1929 Masters' },
  { name: 'IA Universal Newsreels', territory: 'USA • 1929–1967 News' },
  { name: 'Texas Archive (TAMI)', territory: 'USA • Regional & Energy' },
  { name: 'CriticalPast Collection', territory: 'Global • Military & Flight' },
  { name: 'C-SPAN Video Archive', territory: 'USA • Civic & Public' },
  { name: 'CERN Document Server', territory: 'EU • Particle Physics' },
  { name: 'NOAA Ocean Exploration', territory: 'USA • Deep Sea 17 U.S.C. § 105' },
  { name: 'USGS Earth Resources', territory: 'USA • Geology & Volcanoes' },
  { name: 'Pond5 Commercial & PD', territory: 'Global • Stock Marketplace' }
];

export default function LandingPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeLut, setActiveLut] = useState(LUT_PROFILES[0]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) {
      router.push('/dashboard?q=Apollo+11+Saturn+V+launch+NASA+70mm');
    } else {
      router.push('/dashboard?q=' + encodeURIComponent(query.trim()));
    }
  };

  const handleChipClick = (presetQuery: string) => {
    router.push('/dashboard?q=' + encodeURIComponent(presetQuery));
  };

  const faqs = [
    {
      q: 'How does CineVault audit 17 U.S.C. § 105 public domain standing?',
      a: 'Under 17 U.S.C. § 105, copyright protection is not available for works created by officers or employees of the United States Government as part of their official duties. CineVault audits institutional provenance records from primary agencies (NARA, NASA, Library of Congress, NOAA, USGS), cross-references pre-1929 statutory dates, and compiles a chain-of-title record with a live Web Crypto SHA-256 audit seal.'
    },
    {
      q: 'How does CineVault connect to Premiere Pro, DaVinci Resolve, and AI agents?',
      a: 'Work inside Adobe Premiere Pro via our live-synced UXP panel (/premiere/index.html), or export Premiere XML (.xml), DaVinci Resolve FCPXML (.fcpxml), CMX 3600 EDL (.edl), and Broadcast Cue Sheets (.csv) with real SMPTE In/Out timecodes. External AI agents (Claude, Cursor, Antigravity) can also operate the entire studio via our 12-tool MCP server at /api/mcp.'
    },
    {
      q: 'What role do Parallel APIs and Gemini play in the search engine?',
      a: 'Gemini decomposes treatments, shot cues, and visual moodboards into structured archival queries. Parallel Search & Extract execute concurrent queries across 25 institutional and open-media repositories while Parallel Monitor tracks rights and pricing changes.'
    },
    {
      q: 'How are 3D LUTs calibrated for color grading?',
      a: 'The Master Viewfinder features real-time film stock emulation (Kodachrome 64, Technicolor Three-Strip, Kodak 16mm Tri-X, Sepia Nitrate, Fuji Eterna 500T) and exports industry-standard 33×33×33 .cube 3D LUT files directly into DaVinci Resolve Studio or Premiere Lumetri Color.'
    }
  ];

  return (
    <main className="flex flex-col items-center px-4 sm:px-6 py-12 md:py-20 pb-24 max-w-7xl mx-auto space-y-24">
      
      {/* ========================================================================= */}
      {/* 1. HERO & LIVE STUDIO WORKBENCH PREVIEW */}
      {/* ========================================================================= */}
      <section className="flex flex-col items-center text-center w-full max-w-5xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] px-3.5 py-1 text-[11px] font-mono text-slate-700 dark:text-slate-300 mb-7 shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
          <span>25 Institutional Vaults &bull; 12-Tool MCP Server &bull; NLE Interchange</span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.1] max-w-4xl">
          Archival footage ingest &amp; rights clearance for editorial teams
        </h1>

        <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl mx-auto">
          Deconstruct treatments, search 25 historical and open-media vaults in sub-second queries, verify 17 U.S.C. § 105 provenance, and conform SMPTE-trimmed cutlists straight to Premiere Pro and DaVinci Resolve.
        </p>

        {/* Search Console */}
        <div className="w-full max-w-2xl mt-9 bg-white dark:bg-[#16181e] border border-slate-200 dark:border-white/10 rounded-2xl p-2.5 shadow-xl shadow-slate-200/50 dark:shadow-black/40">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex items-center gap-3 flex-1 bg-slate-50 dark:bg-black/40 rounded-xl px-4 py-3 border border-slate-200 dark:border-white/[0.08] focus-within:border-orange-500/60 transition">
              <Search01Icon size={18} className="text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search historical subjects (e.g., Apollo 11 Saturn V, 1960s factory floor)..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 outline-none"
              />
            </div>
            <button
              type="submit"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-500 transition shrink-0"
            >
              <span>Search Vaults</span>
              <ArrowRight01Icon size={16} />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-white/[0.06] text-xs">
            <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">Benchmarks:</span>
            {[
              'Apollo 11 Moon Landing',
              '1960s Factory Floor',
              '80s Neon Tokyo',
              '1930s Dust Bowl'
            ].map(chip => (
              <button
                key={chip}
                onClick={() => handleChipClick(chip)}
                className="rounded-lg border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] px-2.5 py-1 text-slate-700 dark:text-slate-300 hover:border-orange-500/40 hover:text-slate-900 dark:hover:text-white transition font-mono text-[11px]"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Live Studio Console Preview Strip */}
        <div className="w-full mt-10 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111317] p-4 sm:p-5 shadow-lg text-left">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/[0.06] pb-3 mb-4">
            <div className="flex items-center gap-2 font-mono text-[11px] text-slate-600 dark:text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-semibold text-slate-900 dark:text-white">PRODUCTION BIN:</span>
              <span>Apollo 11 Feature Doc &bull; 24.00 fps</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-mono text-emerald-700 dark:text-emerald-400">
                17 U.S.C. § 105 CLEARED
              </span>
              <span className="rounded bg-orange-500/10 border border-orange-500/20 px-2 py-0.5 text-[10px] font-mono text-orange-700 dark:text-orange-400">
                SHA-256 PROVENANCE SEAL
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-[11px]">
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-black/30 p-3">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase mb-1">V1 Timeline &bull; SMPTE Trimmed</div>
              <div className="font-semibold text-slate-900 dark:text-white truncate">Apollo 11 Saturn V Liftoff (70mm)</div>
              <div className="text-orange-600 dark:text-orange-400 mt-1">IN 00:00:15:00 &rarr; OUT 00:00:45:00</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-black/30 p-3">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase mb-1">AI Producer &bull; MCP v2.0</div>
              <div className="font-semibold text-slate-900 dark:text-white truncate">12 Tools &bull; 4 Live Resources</div>
              <div className="text-emerald-600 dark:text-emerald-400 mt-1">/api/mcp + Premiere UXP Live Sync</div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-black/30 p-3">
              <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase mb-1">NLE Conform Export</div>
              <div className="font-semibold text-slate-900 dark:text-white truncate">Premiere XML &bull; FCPXML &bull; EDL</div>
              <div className="text-sky-600 dark:text-sky-400 mt-1">+ Broadcast Cue Sheet (.csv) &amp; .cube LUT</div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. EDITORIAL CAPABILITIES */}
      {/* ========================================================================= */}
      <section className="w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
          <div>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">Editorial Capabilities</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">Built for Archival Researchers &amp; Editors</h2>
          </div>
          <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline">
            <span>Open Studio Workspace</span>
            <ArrowRight01Icon size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
          <Link href="/dashboard" className="group rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-6 shadow-sm transition hover:border-orange-500/40 hover:shadow-md">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 mb-4 border border-orange-500/20">
              <Film01Icon size={20} />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white text-base mb-1.5">Script-to-Timeline</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Deconstruct treatments into scene-by-scene search cues with SMPTE timecode ranges and sourced candidates.</p>
          </Link>

          <Link href="/dashboard" className="group rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-6 shadow-sm transition hover:border-sky-500/40 hover:shadow-md">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 mb-4 border border-sky-500/20">
              <Layers01Icon size={20} />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white text-base mb-1.5">Visual &amp; Shot Intelligence</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Match storyboard frames via multimodal vision and inspect shot boundaries and optical slate OCR inside the Viewfinder.</p>
          </Link>

          <Link href="/dashboard" className="group rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-6 shadow-sm transition hover:border-purple-500/40 hover:shadow-md">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 mb-4 border border-purple-500/20">
              <CpuIcon size={20} />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white text-base mb-1.5">AI Producer &amp; 12-Tool MCP</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Operate every bin, search, audit, and NLE export via our in-app Copilot or external MCP clients over HTTP/stdio.</p>
          </Link>

          <Link href="/dashboard" className="group rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-6 shadow-sm transition hover:border-emerald-500/40 hover:shadow-md">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-4 border border-emerald-500/20">
              <SecurityIcon size={20} />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white text-base mb-1.5">Chain-of-Title &amp; Cue Sheets</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Generate printable 17 U.S.C. § 105 provenance records with SHA-256 digests and broadcast Cue Sheet CSVs.</p>
          </Link>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 3. INTERACTIVE FILM EMULSION & 3D LUT SHOWCASE */}
      {/* ========================================================================= */}
      <section className="w-full rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-100/70 dark:bg-[#14161d] p-6 sm:p-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-6">
          <div>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">Color Calibration</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">Film Emulsion Profiles &amp; 3D LUTs</h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1.5 max-w-xl">
              Select a historical film stock below to inspect its sensitometric calibration profile and export ready-to-grade .cube LUTs.
            </p>
          </div>
          <a
            href={`/api/lut-generator?preset=${activeLut.key}`}
            target="_blank"
            rel="noreferrer"
            className="self-start md:self-auto inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-amber-500 transition shadow-sm"
          >
            <SparklesIcon size={15} />
            <span>Download {activeLut.name} (.cube)</span>
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-4">
          {LUT_PROFILES.map(lut => {
            const isSelected = activeLut.key === lut.key;
            return (
              <button
                key={lut.key}
                onClick={() => setActiveLut(lut)}
                className={`text-left rounded-xl border p-4 flex flex-col justify-between transition ${
                  isSelected
                    ? 'border-amber-500 bg-white dark:bg-black/50 shadow-md'
                    : 'border-slate-200 dark:border-white/[0.08] bg-white/80 dark:bg-black/25 hover:border-amber-500/40'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-semibold">{lut.era}</span>
                    <span className="text-[9px] font-mono bg-slate-100 dark:bg-white/[0.06] px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-400">{lut.badge}</span>
                  </div>
                  <div className="font-semibold text-slate-900 dark:text-white text-xs mb-1">{lut.name}</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">{lut.desc}</div>
                </div>
              </button>
            );
          })}
        </div>

        <div className={`rounded-xl border border-slate-200 dark:border-white/[0.08] bg-gradient-to-r ${activeLut.swatch} p-4 flex flex-wrap items-center justify-between gap-3 text-xs font-mono`}>
          <div>
            <span className="text-slate-500 dark:text-slate-400">ACTIVE PROFILE:</span>{' '}
            <strong className="text-slate-900 dark:text-white">{activeLut.name} ({activeLut.era})</strong>
          </div>
          <span className="text-amber-700 dark:text-amber-300">{activeLut.curve}</span>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. HOW IT WORKS: 3-STEP PIPELINE */}
      {/* ========================================================================= */}
      <section className="w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Production Pipeline</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">From Treatment to Master Cutlist</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              tag: 'Ingest',
              title: 'Script & Cue Breakdown',
              body: 'Ingest treatments, voiceover scripts, or reference stills. Scenes are decomposed into eras, camera framing, and search vectors.',
              color: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/20'
            },
            {
              step: '02',
              tag: 'Search & Audit',
              title: '25-Vault Retrieval',
              body: 'Parallel Search queries 25 institutional and open-media repositories concurrently while auditing 17 U.S.C. § 105 standing.',
              color: 'text-purple-600 dark:text-purple-400 bg-purple-500/10 border-purple-500/20'
            },
            {
              step: '03',
              tag: 'Conform',
              title: 'NLE Assembly & Export',
              body: 'Mark In/Out in SMPTE timecode, sync live to Premiere Pro bins, or export XML, FCPXML, CMX 3600 EDL, and Cue Sheets.',
              color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
            }
          ].map(item => (
            <div key={item.step} className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className={`flex h-9 w-9 items-center justify-center rounded-lg font-mono font-bold text-xs border ${item.color}`}>
                  {item.step}
                </div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 rounded-full border border-slate-200 dark:border-white/[0.08]">
                  {item.tag}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">{item.title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. 25 CONNECTED INSTITUTIONAL & OPEN-MEDIA VAULTS */}
      {/* ========================================================================= */}
      <section className="w-full rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-6 sm:p-8 shadow-sm">
        <div className="text-center mb-6">
          <span className="text-[11px] font-mono font-semibold uppercase text-emerald-600 dark:text-emerald-400 tracking-wider">Archival Index</span>
          <h3 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">Connected to 25 Historical &amp; Open-Media Repositories</h3>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-lg mx-auto">
            Primary source material indexed directly from federal agencies, national film institutes, scientific archives, and open collections.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 text-center text-xs font-mono">
          {VAULTS_25.map(vault => (
            <div key={vault.name} className="rounded-xl border border-slate-200 dark:border-white/[0.06] bg-slate-50 dark:bg-black/25 p-3 flex flex-col items-center justify-center hover:border-orange-500/30 transition">
              <span className="font-semibold text-slate-900 dark:text-white text-[11px]">{vault.name}</span>
              <span className="text-[9.5px] text-slate-500 dark:text-slate-400 mt-0.5">{vault.territory}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. RIGHTS & COST COMPARISON MATRIX */}
      {/* ========================================================================= */}
      <section className="w-full">
        <div className="text-center max-w-2xl mx-auto mb-8">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Rights &amp; Budget Optimization</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">Public Domain vs Commercial Stock Libraries</h2>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] shadow-sm">
          <table className="w-full text-left text-xs border-collapse font-sans">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] font-mono text-[11px] text-slate-600 dark:text-slate-400">
                <th className="p-4 font-semibold">Evaluation Criteria</th>
                <th className="p-4 text-orange-600 dark:text-orange-400 font-semibold">CineVault Studio</th>
                <th className="p-4 text-slate-500 dark:text-slate-400 font-semibold">Commercial Stock Brokers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06] text-slate-600 dark:text-slate-300">
              <tr>
                <td className="p-4 font-medium text-slate-900 dark:text-white">Licensing Fee per Clip</td>
                <td className="p-4 text-emerald-600 dark:text-emerald-400 font-mono font-semibold">$0.00 (Statutory Public Domain)</td>
                <td className="p-4 font-mono text-slate-500 dark:text-slate-400">$250 – $1,200+ per clip</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-900 dark:text-white">Search &amp; Clearance Latency</td>
                <td className="p-4 text-emerald-600 dark:text-emerald-400 font-mono font-semibold">&lt;1.5s Federated Search (19ms cached)</td>
                <td className="p-4 text-slate-500 dark:text-slate-400 font-mono">3 – 14 business days broker review</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-900 dark:text-white">Chain-of-Title Documentation</td>
                <td className="p-4 text-emerald-600 dark:text-emerald-400 font-medium">Live SHA-256 Provenance Seal + Cue Sheet</td>
                <td className="p-4 text-slate-500 dark:text-slate-400">Standard invoice without provenance audit</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-900 dark:text-white">AI Agent &amp; NLE Interchange</td>
                <td className="p-4 text-emerald-600 dark:text-emerald-400 font-medium">12-Tool MCP + Premiere UXP + XML/FCPXML/EDL</td>
                <td className="p-4 text-slate-500 dark:text-slate-400">Manual browser download and re-link</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. FAQ ACCORDION */}
      {/* ========================================================================= */}
      <section className="w-full max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Documentation</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">Frequently Asked Questions</h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => (
            <div
              key={faq.q}
              className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] overflow-hidden shadow-sm"
            >
              <button
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full flex items-center justify-between p-4 text-left text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-white/[0.02] transition"
              >
                <span>{faq.q}</span>
                <span className="text-slate-400 text-base font-mono pl-4">{openFaq === idx ? '−' : '+'}</span>
              </button>
              {openFaq === idx && (
                <div className="px-4 pb-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-white/[0.06] pt-3">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 8. CTA & FOOTER */}
      {/* ========================================================================= */}
      <section className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-orange-500/5 to-slate-100/70 dark:from-orange-500/10 dark:to-[#14161d] p-8 sm:p-12 text-center max-w-4xl mx-auto shadow-sm">
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Begin Archival Ingest
        </h2>
        <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm max-w-xl mx-auto mt-2 leading-relaxed">
          Search 25 institutional vaults, verify statutory public domain rights, and export directly to your editing timeline.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5 mt-6">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-500 transition"
          >
            <PlayIcon size={16} />
            <span>Open Studio Workspace</span>
          </Link>
          <a
            href="/premiere/index.html"
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-xl border border-slate-300 dark:border-white/10 bg-white dark:bg-white/5 px-6 py-3 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition shadow-sm"
          >
            <span className="font-mono text-purple-600 dark:text-purple-400 font-bold text-xs">Pr</span>
            <span>Open Premiere Panel</span>
          </a>
        </div>
      </section>

      <footer className="w-full border-t border-slate-200 dark:border-white/[0.08] pt-8 pb-4 text-center text-xs font-mono text-slate-500">
        <div className="flex flex-wrap items-center justify-center gap-6 mb-4 text-slate-600 dark:text-slate-400">
          <Link href="/dashboard" className="hover:text-slate-900 dark:hover:text-white transition">Studio Workspace</Link>
          <a href="/premiere/index.html" target="_blank" rel="noreferrer" className="hover:text-slate-900 dark:hover:text-white transition">Premiere Pro Panel</a>
          <a href="/api/mcp/manifest" target="_blank" rel="noreferrer" className="hover:text-slate-900 dark:hover:text-white transition">MCP Manifest</a>
          <a href="/api/health" target="_blank" rel="noreferrer" className="hover:text-slate-900 dark:hover:text-white transition">System Health</a>
        </div>
        <p>CineVault Studio v2.0 &bull; Archival Footage Ingest &amp; Clearance Engine &bull; MIT License</p>
      </footer>

    </main>
  );
}
