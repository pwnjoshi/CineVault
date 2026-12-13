'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SignedIn } from '@clerk/nextjs';
import {
  Search01Icon,
  Film01Icon,
  Layers01Icon,
  SecurityIcon,
  ArrowRight01Icon,
  SparklesIcon,
  PlayIcon,
  CheckmarkCircle02Icon,
  Cancel01Icon,
  Video01Icon,
  NewsIcon,
  UserGroupIcon,
  Clock01Icon,
  DollarCircleIcon,
  FileValidationIcon
} from 'hugeicons-react';

const LUT_PROFILES = [
  {
    key: 'kodachrome',
    name: 'Kodachrome 64',
    era: '1974',
    desc: 'Warm dye-coupler saturation and deep archival contrast.',
    filter: 'contrast(1.2) saturate(1.45) sepia(0.15)'
  },
  {
    key: 'technicolor',
    name: 'Technicolor',
    era: '1935',
    desc: 'Rich three-strip dye-transfer color separation.',
    filter: 'contrast(1.35) saturate(1.75) brightness(1.04)'
  },
  {
    key: 'trix',
    name: '16mm Tri-X B&W',
    era: '1954',
    desc: 'Classic newsreel monochrome grain with crisp blacks.',
    filter: 'grayscale(1) contrast(1.45) brightness(0.94)'
  },
  {
    key: 'sepia',
    name: 'Sepia Nitrate',
    era: '1920s',
    desc: 'Warm aged monochrome toning for silent-era masters.',
    filter: 'sepia(0.85) contrast(1.18) brightness(0.9)'
  },
  {
    key: 'fuji',
    name: 'Fuji Eterna 500T',
    era: '1990s',
    desc: 'Subdued tungsten film highlight roll-off.',
    filter: 'contrast(1.12) saturate(1.2) hue-rotate(-10deg)'
  }
];

const VAULTS_DIRECTORY = [
  { name: 'NASA Image & Video Library', region: 'USA • 70mm Aerospace', type: 'Live API', category: 'live' },
  { name: 'National Archives (NARA)', region: 'USA • Federal Records', type: 'Live API', category: 'live' },
  { name: 'Library of Congress (LOC)', region: 'USA • National Film', type: 'Live API', category: 'live' },
  { name: 'Prelinger Archives & FedFlix', region: 'USA • Industrial & Ephemeral', type: 'Live API', category: 'live' },
  { name: 'Wikimedia Commons', region: 'Global • CC0 / Public Domain', type: 'Live API', category: 'live' },
  { name: 'DVIDS (Defense Visual Info)', region: 'USA • 17 U.S.C. § 105', type: 'Live API', category: 'live' },
  { name: 'Europeana Moving Image', region: 'EU • Pan-European Heritage', type: 'Live API', category: 'live' },
  { name: 'Openverse CC0 Media', region: 'Global • Open-Licensed Media', type: 'Live API', category: 'live' },
  { name: 'Internet Archive Silent Films', region: 'Global • Pre-1929 Masters', type: 'Live API', category: 'live' },
  { name: 'Internet Archive Newsreels', region: 'USA • 1929–1967 Newsreels', type: 'Live API', category: 'live' },
  { name: 'Internet Archive Features', region: 'Global • Public Domain Film', type: 'Live API', category: 'live' },
  { name: 'Internet Archive TV News', region: 'USA • Broadcast News Index', type: 'Live API', category: 'live' },
  { name: 'NOAA Ocean Exploration', region: 'USA • 17 U.S.C. § 105', type: 'Public Domain', category: 'science' },
  { name: 'USGS Earth Resources', region: 'USA • Geology & Volcanoes', type: 'Public Domain', category: 'science' },
  { name: 'CERN Document Server', region: 'EU • CC-BY Open Science', type: 'Open Science', category: 'science' },
  { name: 'European Space Agency (ESA)', region: 'EU • Aerospace & Orbital', type: 'Open Space', category: 'science' },
  { name: 'European Southern Observatory', region: 'EU • Deep-Sky & Telescopes', type: 'Open Science', category: 'science' },
  { name: 'National Park Service (NPS)', region: 'USA • 17 U.S.C. § 105', type: 'Public Domain', category: 'science' },
  { name: 'NIST Digital Archives', region: 'USA • Standards & Metrology', type: 'Public Domain', category: 'science' },
  { name: 'National Science Foundation', region: 'USA • Polar & Earth Research', type: 'Public Domain', category: 'science' },
  { name: 'Fermilab Visual Media', region: 'USA • High-Energy Physics', type: 'Public Domain', category: 'science' },
  { name: 'Smithsonian Institution', region: 'USA • Scientific & Cultural', type: 'Federated', category: 'science' },
  { name: 'US National Library of Medicine', region: 'USA • Medical & Scientific', type: 'Federated', category: 'science' },
  { name: 'British Film Institute (BFI)', region: 'UK • Heritage Collection', type: 'Federated', category: 'global' },
  { name: 'INA Audiovisuel', region: 'France • Broadcast News', type: 'Federated', category: 'global' },
  { name: 'European Film Gateway', region: 'EU • 38 National Archives', type: 'Federated', category: 'global' },
  { name: 'Imperial War Museums', region: 'UK • Historical Conflicts', type: 'Federated', category: 'global' },
  { name: 'National Film Board (NFB)', region: 'Canada • Documentary', type: 'Federated', category: 'global' },
  { name: 'Australian NFSA Archive', region: 'Australia • Film Heritage', type: 'Federated', category: 'global' },
  { name: 'Swedish Filmarkivet', region: 'Sweden • 35mm Telecine', type: 'Federated', category: 'global' },
  { name: 'Danish Film Institute (DFI)', region: 'Denmark • Silent Era', type: 'Federated', category: 'global' },
  { name: 'Bundesarchiv Germany', region: 'Germany • 20th Century Film', type: 'Federated', category: 'global' },
  { name: 'Archivio Istituto Luce', region: 'Italy • Historical Newsreels', type: 'Federated', category: 'global' },
  { name: 'Cinémathèque Française', region: 'France • Cinema Heritage', type: 'Federated', category: 'global' },
  { name: 'Netherlands Sound & Vision', region: 'Netherlands • Open Culture', type: 'Open API', category: 'global' },
  { name: 'RTÉ Archives', region: 'Ireland • Broadcast Heritage', type: 'Federated', category: 'global' },
  { name: 'National Library of Scotland', region: 'UK • 16mm & 35mm Film', type: 'Federated', category: 'global' },
  { name: 'Library & Archives Canada', region: 'Canada • Federal Film', type: 'Federated', category: 'global' },
  { name: 'NHK Archives', region: 'Japan • Broadcast History', type: 'Federated', category: 'global' },
  { name: 'Korean Film Archive (KOFA)', region: 'South Korea • Classic Cinema', type: 'Federated', category: 'global' },
  { name: 'National Film Archive of India', region: 'India • Heritage Cinema', type: 'Federated', category: 'global' },
  { name: 'Ngā Taonga Sound & Vision', region: 'New Zealand • Screen Archive', type: 'Federated', category: 'global' },
  { name: 'Cinemateca Brasileira', region: 'Brazil • Latin American Film', type: 'Federated', category: 'global' },
  { name: 'Filmoteca UNAM', region: 'Mexico • Archival Restoration', type: 'Federated', category: 'global' },
  { name: 'Czech National Film Archive', region: 'Czechia • Central Europe', type: 'Federated', category: 'global' },
  { name: 'UCLA Film & TV Archive', region: 'USA • Classic Newsreels', type: 'Federated', category: 'news' },
  { name: 'C-SPAN Video Archive', region: 'USA • Civic & Political', type: 'Federated', category: 'news' },
  { name: 'Texas Archive (TAMI)', region: 'USA • Regional & Energy', type: 'Federated', category: 'news' },
  { name: 'British Pathé Collection', region: 'UK • 1896–1978 Newsreels', type: 'Editorial', category: 'news' },
  { name: 'British Movietone Archive', region: 'UK • Cinema Newsreels', type: 'Editorial', category: 'news' },
  { name: 'CriticalPast Historical', region: 'Global • Military & Aviation', type: 'PD Audit', category: 'news' },
  { name: 'Pond5 Public Domain', region: 'Global • Stock & Editorial', type: 'Marketplace', category: 'news' }
];

const AUDIENCE_PERSONAS = [
  {
    id: 'filmmakers',
    badge: 'Primary Market',
    title: 'Documentary Filmmakers & Post Houses',
    icon: Video01Icon,
    pain: 'Stock brokers charge $250–$1,200+ per clip and take weeks to clear E&O paperwork.',
    solution:
      'Search 50+ national vaults, preview 24fps SMPTE masters with Kodachrome/Technicolor LUTs, and export native Premiere XML, DaVinci FCPXML, and CMX 3600 EDLs.',
    proof: 'Saves $15,000+ per feature documentary in archival licensing.'
  },
  {
    id: 'newsrooms',
    badge: 'High-Velocity',
    title: 'Broadcast Newsrooms & Journalists',
    icon: NewsIcon,
    pain: 'Breaking stories need verified historical context in minutes—without legal guesswork.',
    solution:
      'Query NARA, LOC, C-SPAN, INA, and BFI concurrently in under 2 seconds and generate broadcast-ready Cue Sheets + SHA-256 Chain-of-Title records.',
    proof: 'Sub-2-second federated search with instant E&O provenance.'
  },
  {
    id: 'creators',
    badge: 'Scale & Speed',
    title: 'Video Essayists, Agencies & Educators',
    icon: UserGroupIcon,
    pain: 'Manually hunting through messy government portals and converting timelines wastes days.',
    solution:
      'Paste a voiceover script with [HH:MM:SS] timestamps and let CineVault auto-align matched B-roll directly into your Adobe Premiere Pro panel.',
    proof: 'Script-to-B-roll timeline assembly in a single workspace.'
  }
];

export default function LandingPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeLut, setActiveLut] = useState(LUT_PROFILES[0]);
  const [vaultFilter, setVaultFilter] = useState<'all' | 'live' | 'science' | 'global' | 'news'>('all');
  const [showAllVaults, setShowAllVaults] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const target = query.trim() || 'Apollo 11 Saturn V launch';
    router.push('/dashboard?q=' + encodeURIComponent(target));
  };

  const handleChipClick = (presetQuery: string) => {
    router.push('/dashboard?q=' + encodeURIComponent(presetQuery));
  };

  const filteredVaults =
    vaultFilter === 'all' ? VAULTS_DIRECTORY : VAULTS_DIRECTORY.filter((v) => v.category === vaultFilter);
  const visibleVaults = showAllVaults ? filteredVaults : filteredVaults.slice(0, 12);

  const faqs = [
    {
      q: 'Are public domain clips really free of per-clip stock royalties?',
      a: 'Yes. CineVault sources directly from 50+ public archives and national film vaults (including NASA, NARA, Library of Congress, ESA, DVIDS, and Wikimedia Commons). Statutory public-domain works under 17 U.S.C. § 105 carry $0 licensing fees, and any commercial clips are clearly labeled prior to export.'
    },
    {
      q: 'Which editing software does CineVault export to?',
      a: 'Export SMPTE-trimmed sequences directly to Adobe Premiere Pro (live panel + XML), DaVinci Resolve (FCPXML + .cube 3D LUTs), Final Cut Pro, and Avid Media Composer (CMX 3600 EDL), alongside broadcast Cue Sheets.'
    },
    {
      q: 'What is included in the Chain-of-Title Clearance Record?',
      a: 'Every exported project bin includes a printable legal provenance certificate documenting the source archive, statutory public-domain basis, SHA-256 audit seal, and cue sheet ready for broadcasters and E&O insurance.'
    },
    {
      q: 'How does Script & Voiceover-to-B-Roll alignment work?',
      a: 'Paste your documentary treatment or [HH:MM:SS - HH:MM:SS] timecoded narration in the Studio Workspace. CineVault decomposes each beat into visual shot cues and maps verified archival clips directly to your timeline.'
    }
  ];

  return (
    <main className="relative overflow-hidden">
      {/* Subtle Ambient Studio Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center overflow-hidden blur-3xl"
      >
        <div className="h-[360px] w-[820px] rounded-full bg-gradient-to-tr from-orange-500/20 via-amber-400/15 to-sky-400/15 dark:from-orange-500/15 dark:via-amber-500/10 dark:to-purple-500/15 opacity-80" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 md:pt-20 pb-16 space-y-20 sm:space-y-28">
        {/* ========================================================================= */}
        {/* 1. HERO: SHARP POSITIONING + SEARCH + LIVE STUDIO PROOF */}
        {/* ========================================================================= */}
        <section className="flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 dark:border-white/10 bg-white/90 dark:bg-white/[0.04] p-1 pr-4 text-[11px] font-medium text-slate-700 dark:text-slate-200 mb-6 shadow-sm backdrop-blur-md">
            <span className="rounded-full bg-gradient-to-r from-orange-600 to-amber-500 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider text-white">
              Studio
            </span>
            <span className="font-mono tracking-tight text-slate-600 dark:text-slate-300">
              Archival Ingest &amp; Rights Clearance
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] max-w-4xl">
            Source, Clear, and Cut Archival Footage in Seconds&mdash;
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-600 to-amber-500 dark:from-orange-400 dark:to-amber-400">
              With Zero Stock Royalties.
            </span>
          </h1>

          <p className="mt-5 text-sm sm:text-base md:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            Search 50+ national film vaults in one workspace, verify{' '}
            <span className="font-mono text-xs sm:text-sm text-emerald-700 dark:text-emerald-400 font-semibold">
              17 U.S.C. &sect; 105
            </span>{' '}
            public-domain rights automatically, grade with calibrated film LUTs, and export native cutlists straight to Premiere Pro &amp; DaVinci Resolve.
          </p>

          {/* Primary CTA Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 mt-8 w-full sm:w-auto">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-600/25 hover:bg-orange-500 transition"
            >
              <PlayIcon size={16} />
              <span>Launch Studio Workspace</span>
            </Link>
            <a
              href="#proof"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] px-6 py-3 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition shadow-sm"
            >
              <span>Inspect Live Proof</span>
              <ArrowRight01Icon size={15} />
            </a>
          </div>

          {/* Interactive Vault Search Bar */}
          <div className="w-full max-w-3xl mt-9 bg-white dark:bg-[#14161c] border border-slate-200/90 dark:border-white/10 rounded-2xl p-2.5 sm:p-3 shadow-xl shadow-slate-200/70 dark:shadow-black/50">
            <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex items-center gap-3 flex-1 bg-slate-50 dark:bg-black/45 rounded-xl px-3.5 sm:px-4 py-3 border border-slate-200 dark:border-white/[0.08] focus-within:border-orange-500/60 transition">
                <Search01Icon size={18} className="text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Describe any historical shot (e.g., 1969 Apollo 11, 1962 Detroit factory)..."
                  className="w-full bg-transparent text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 outline-none"
                />
              </div>
              <button
                type="submit"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white px-5 py-3 text-xs sm:text-sm font-semibold text-white dark:text-slate-900 hover:opacity-90 transition shrink-0"
              >
                <span>Search Vaults</span>
                <ArrowRight01Icon size={15} />
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-white/[0.06] text-xs">
              <span className="font-mono text-[11px] text-slate-400">Try a live query:</span>
              {['Apollo 11 Saturn V', '1962 Detroit Factory', 'Dust Bowl 1936', '1928 Broadway Night'].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleChipClick(chip)}
                  className="rounded-full border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.03] px-3 py-1 text-slate-700 dark:text-slate-300 hover:border-orange-500/40 hover:text-slate-900 dark:hover:text-white transition font-mono text-[11px]"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Proof Metrics Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full max-w-4xl mt-8">
            {[
              { value: '50+ Vaults', label: 'NARA, LOC, NASA, ESA, BFI & more' },
              { value: '$0.00 / Clip', label: 'Statutory 17 U.S.C. § 105 Public Domain' },
              { value: '< 2 Seconds', label: 'Concurrent federated search turnaround' },
              { value: 'XML + EDL', label: 'Native Premiere, Resolve & Cue Sheets' }
            ].map((stat) => (
              <div
                key={stat.value}
                className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14161c]/90 p-3.5 sm:p-4 text-left shadow-sm"
              >
                <div className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-white">
                  {stat.value}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Live Studio Proof Card (Viewfinder + Clearance Preview) */}
          <div
            id="proof"
            className="w-full max-w-5xl mt-10 rounded-2xl border border-slate-200/90 dark:border-white/10 bg-white dark:bg-[#12141a] overflow-hidden shadow-2xl shadow-slate-300/50 dark:shadow-black/60 text-left scroll-mt-24"
          >
            {/* Window Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-[#181a22]">
              <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400">
                CineVault Studio &mdash; SMPTE Master Viewfinder
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckmarkCircle02Icon size={12} />
                VERIFIED PUBLIC DOMAIN
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5">
              {/* Left: Visual Frame & SMPTE Bar */}
              <div className="lg:col-span-3 relative bg-slate-950 min-h-[220px] sm:min-h-[270px] flex flex-col justify-between">
                <img
                  src="https://archive.org/services/img/Apollo11Audio"
                  alt="Apollo 11 Saturn V Launch Archival Master"
                  style={{ filter: activeLut.filter }}
                  className="absolute inset-0 w-full h-full object-cover opacity-85 transition-all duration-300"
                />
                <div className="relative z-10 flex items-center justify-between p-3 sm:p-4 bg-gradient-to-b from-black/80 to-transparent">
                  <span className="rounded-md bg-black/75 border border-white/15 px-2 py-1 text-[10px] font-mono text-white">
                    NASA / NARA &bull; 4K TELECINE MASTER
                  </span>
                  <span className="rounded-md bg-amber-500/20 border border-amber-400/40 px-2 py-1 text-[10px] font-mono text-amber-300">
                    LUT: {activeLut.name}
                  </span>
                </div>

                <div className="relative z-10 p-3 sm:p-4 bg-gradient-to-t from-black/95 via-black/75 to-transparent space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-200">
                    <span>IN: 00:00:14:08</span>
                    <span className="text-orange-400 font-semibold">PLAYHEAD 24.00 FPS</span>
                    <span>OUT: 00:01:02:19</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                    <div className="h-full w-3/5 bg-gradient-to-r from-orange-500 to-amber-400 rounded-full" />
                  </div>
                </div>
              </div>

              {/* Right: Clearance & Export Proof */}
              <div className="lg:col-span-2 p-5 flex flex-col justify-between bg-white dark:bg-[#12141a] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-white/[0.08] space-y-4">
                <div>
                  <div className="text-[10px] font-mono uppercase tracking-wider text-orange-600 dark:text-orange-400 font-semibold">
                    Chain-of-Title Provenance
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white mt-1">
                    Apollo 11 Saturn V Launch Telemetry (1969)
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                    70mm engineering camera record. Statutory US Federal Government work cleared for commercial broadcast &amp; theatrical release.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-black/35 p-3 space-y-1.5 text-[11px] font-mono">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Statutory Basis:</span>
                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">17 U.S.C. &sect; 105</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Licensing Fee:</span>
                    <span className="text-slate-900 dark:text-white font-semibold">$0.00 (Public Record)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Audit Digest:</span>
                    <span className="text-slate-700 dark:text-slate-300">SHA-256 &bull; 9f4c...e82a</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['Premiere Pro', 'FCPXML', 'CMX 3600 EDL', '.cube LUT', 'Cue Sheet'].map((fmt) => (
                    <span
                      key={fmt}
                      className="rounded-md border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/[0.04] px-2 py-1 text-[10px] font-mono text-slate-700 dark:text-slate-300"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 2. THE PROBLEM WE SOLVE VS. THE CINEVAULT WAY */}
        {/* ========================================================================= */}
        <section className="w-full">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              Why CineVault Exists
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
              Archival Sourcing Is Broken. We Built the Fix.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2">
              Production teams lose weeks and tens of thousands of dollars to fragmented archives and stock-house markups.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Problem Card */}
            <div className="rounded-2xl border border-rose-500/20 bg-rose-50/70 dark:bg-rose-500/[0.04] p-6 space-y-4 shadow-sm">
              <div className="inline-flex items-center gap-2 rounded-full bg-rose-500/10 border border-rose-500/20 px-3 py-1 text-[11px] font-mono font-semibold text-rose-700 dark:text-rose-400">
                <Cancel01Icon size={13} />
                THE OLD WORKFLOW
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Slow, Expensive &amp; Legally Ambiguous
              </h3>
              <ul className="space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <DollarCircleIcon size={17} className="text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">$250–$1,200+ per clip</strong> from commercial stock brokers—even for public-domain government footage.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock01Icon size={17} className="text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">3–14 business days</strong> spent searching separate archive portals and waiting on manual email quotes.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <FileValidationIcon size={17} className="text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">No Chain-of-Title proof</strong>, forcing legal teams to manually audit copyright status before broadcast.
                  </span>
                </li>
              </ul>
            </div>

            {/* Solution Card */}
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-500/[0.05] p-6 space-y-4 shadow-sm">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckmarkCircle02Icon size={13} />
                THE CINEVAULT STUDIO WAY
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Instant, Cleared &amp; NLE-Native
              </h3>
              <ul className="space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckmarkCircle02Icon size={17} className="text-emerald-600 dark:text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">$0.00 per-clip royalties</strong> on verified statutory public-domain masters across 50+ institutional vaults.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckmarkCircle02Icon size={17} className="text-emerald-600 dark:text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">Under 2 seconds</strong> to search by shot description, voiceover script, or reference frame.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckmarkCircle02Icon size={17} className="text-emerald-600 dark:text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-slate-900 dark:text-white">One-click E&amp;O Provenance PDFs</strong> with SHA-256 digests, Broadcast Cue Sheets, and live Premiere/Resolve sync.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 3. WHO CINEVAULT IS BUILT FOR (CLEAR MARKET POSITIONING) */}
        {/* ========================================================================= */}
        <section id="audiences" className="w-full scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              Who It&rsquo;s Built For
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
              Built for Filmmakers, Newsrooms &amp; Storytellers
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2">
              Whether you are cutting a theatrical documentary or shipping a breaking news package, CineVault fits your exact pipeline.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {AUDIENCE_PERSONAS.map((persona) => {
              const Icon = persona.icon;
              return (
                <div
                  key={persona.id}
                  className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14161c] p-6 flex flex-col justify-between shadow-sm hover:border-orange-500/40 hover:shadow-md transition"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                        <Icon size={20} />
                      </div>
                      <span className="rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] px-3 py-0.5 text-[10px] font-mono font-semibold text-slate-600 dark:text-slate-300">
                        {persona.badge}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{persona.title}</h3>

                    <div className="space-y-2 text-xs leading-relaxed">
                      <p className="text-slate-500 dark:text-slate-400">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">Problem: </span>
                        {persona.pain}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        <span className="font-semibold text-orange-600 dark:text-orange-400">CineVault: </span>
                        {persona.solution}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-white/[0.06] flex items-center gap-2 text-[11px] font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckmarkCircle02Icon size={14} className="shrink-0" />
                    <span>{persona.proof}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 4. HOW IT WORKS: 3-STEP PIPELINE */}
        {/* ========================================================================= */}
        <section id="how-it-works" className="w-full scroll-mt-24">
          <div className="text-center mb-10">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              End-to-End Workflow
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
              From Script to Ready-to-Cut Timeline
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: '01',
                title: 'Search by Shot, Script, or Frame',
                body: 'Enter a plain-language shot cue, paste a [HH:MM:SS] voiceover script, or upload a reference still to source footage across 50+ institutional vaults.'
              },
              {
                step: '02',
                title: 'Preview, Grade & Verify Rights',
                body: 'Mark In/Out points in 24fps SMPTE timecode with J/K/L shuttle, audition 5 historical film LUTs, and generate a Chain-of-Title clearance record.'
              },
              {
                step: '03',
                title: 'Export Straight to Your NLE',
                body: 'Sync bins live into the Adobe Premiere Pro panel over SSE, or download Premiere XML, DaVinci FCPXML, CMX 3600 EDL, .cube LUTs, and Cue Sheets.'
              }
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14161c] p-6 shadow-sm"
              >
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 font-mono font-bold text-xs border border-orange-500/20 mb-4">
                  {item.step}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white mb-2">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 5. CORE CAPABILITIES */}
        {/* ========================================================================= */}
        <section className="w-full">
          <div className="text-center mb-10">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Platform Capabilities
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1.5">
              Everything Your Post-Production Team Needs
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14161c] p-5 shadow-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 mb-3">
                <Film01Icon size={18} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">Script &amp; Voiceover Sync</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Turn treatments and timecoded narration directly into matched archival B-roll timelines.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14161c] p-5 shadow-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 mb-3">
                <Layers01Icon size={18} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">SMPTE Master Viewfinder</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Mark In/Out points with J/K/L shuttle, detect shot boundaries, and run optical slate OCR.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14161c] p-5 shadow-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 mb-3">
                <SparklesIcon size={18} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">AI Producer &amp; 12-Tool MCP</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Built-in Copilot &amp; MCP server to source clips, organize project bins, and run clearance audits.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14161c] p-5 shadow-sm">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-3">
                <SecurityIcon size={18} />
              </div>
              <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">E&amp;O Provenance Reports</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Export printable Chain-of-Title PDFs with live SHA-256 digests and Broadcast Cue Sheets.
              </p>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 6. INTERACTIVE FILM STOCK LUT PREVIEW */}
        {/* ========================================================================= */}
        <section className="w-full rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-slate-100/80 dark:bg-[#14161d] p-5 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                Included Color Tools
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">
                Match Archival Grain to Modern Cameras
              </h2>
            </div>
            <Link
              href="/dashboard"
              className="self-start md:self-auto inline-flex items-center gap-2 rounded-full bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 transition shadow-sm"
            >
              <SparklesIcon size={14} />
              <span>Export {activeLut.name} (.cube) in Studio</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {LUT_PROFILES.map((lut) => {
                const isSelected = activeLut.key === lut.key;
                return (
                  <button
                    key={lut.key}
                    type="button"
                    onClick={() => setActiveLut(lut)}
                    className={`text-left rounded-xl border p-3.5 transition ${
                      isSelected
                        ? 'border-amber-500 bg-white dark:bg-black/50 shadow-md'
                        : 'border-slate-200 dark:border-white/[0.08] bg-white/85 dark:bg-black/25 hover:border-amber-500/40'
                    }`}
                  >
                    <div className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-semibold mb-1">
                      {lut.era}
                    </div>
                    <div className="font-semibold text-slate-900 dark:text-white text-xs">{lut.name}</div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">{lut.desc}</div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-black overflow-hidden shadow-md">
              <div className="relative h-48 w-full">
                <img
                  src="https://archive.org/services/img/mkk-nasa-wind-tunnels"
                  alt={activeLut.name}
                  style={{ filter: activeLut.filter }}
                  className="w-full h-full object-cover transition-all duration-300"
                />
                <span className="absolute bottom-2.5 left-2.5 rounded-md bg-black/80 px-2.5 py-1 text-[10px] font-mono text-amber-400 border border-amber-500/30">
                  LUT: {activeLut.name} ({activeLut.era})
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 7. 52 INSTITUTIONAL VAULTS DIRECTORY (PROOF OF COVERAGE) */}
        {/* ========================================================================= */}
        <section id="vaults" className="w-full scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Federated Archive Coverage
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
                {VAULTS_DIRECTORY.length} Institutional &amp; Open-Media Vaults
              </h2>
            </div>

            <div className="flex flex-wrap gap-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#14161c] p-1 self-start shadow-sm">
              {[
                { key: 'all', label: `All (${VAULTS_DIRECTORY.length})` },
                { key: 'live', label: 'Live API' },
                { key: 'science', label: 'Gov & Science' },
                { key: 'global', label: 'Global Heritage' },
                { key: 'news', label: 'News & Open' }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setVaultFilter(tab.key as typeof vaultFilter);
                    setShowAllVaults(false);
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    vaultFilter === tab.key
                      ? 'bg-orange-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {visibleVaults.map((vault) => (
              <div
                key={vault.name}
                className="rounded-xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14161c] p-4 flex flex-col justify-between gap-2 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                    {vault.name}
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[9.5px] font-mono text-emerald-700 dark:text-emerald-400">
                    {vault.type}
                  </span>
                </div>
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{vault.region}</div>
              </div>
            ))}
          </div>

          {filteredVaults.length > 12 && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllVaults((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] px-5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition shadow-sm"
              >
                <span>{showAllVaults ? 'Show Fewer Vaults' : `View All ${filteredVaults.length} Vaults`}</span>
              </button>
            </div>
          )}
        </section>

        {/* ========================================================================= */}
        {/* 8. ROI COMPARISON */}
        {/* ========================================================================= */}
        <section className="w-full">
          <div className="text-center max-w-xl mx-auto mb-8">
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Measurable Value Created
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
              CineVault vs. Traditional Stock Houses
            </h2>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14161c] shadow-sm">
            <table className="w-full text-left text-xs border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  <th className="p-4 font-semibold">Production Metric</th>
                  <th className="p-4 text-orange-600 dark:text-orange-400 font-semibold">CineVault Studio</th>
                  <th className="p-4 text-slate-500 dark:text-slate-400 font-semibold">Commercial Stock Brokers</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06] text-slate-600 dark:text-slate-300">
                <tr>
                  <td className="p-4 font-medium text-slate-900 dark:text-white">Per-Clip Licensing Cost</td>
                  <td className="p-4 text-emerald-700 dark:text-emerald-400 font-mono font-semibold">
                    $0.00 (Public Domain Masters)
                  </td>
                  <td className="p-4 font-mono">$250 &ndash; $1,200+ per clip</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-slate-900 dark:text-white">Research Turnaround</td>
                  <td className="p-4 text-emerald-700 dark:text-emerald-400 font-mono font-semibold">
                    Under 2 seconds (50+ vaults)
                  </td>
                  <td className="p-4 font-mono">3 &ndash; 14 business days</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-slate-900 dark:text-white">Clearance Paperwork</td>
                  <td className="p-4 text-emerald-700 dark:text-emerald-400 font-medium">
                    Instant Chain-of-Title PDF &amp; Cue Sheet
                  </td>
                  <td className="p-4">Manual email requests &amp; invoices</td>
                </tr>
                <tr>
                  <td className="p-4 font-medium text-slate-900 dark:text-white">Timeline Delivery</td>
                  <td className="p-4 text-emerald-700 dark:text-emerald-400 font-medium">
                    Premiere Panel, XML, FCPXML &amp; EDL
                  </td>
                  <td className="p-4">Manual file downloads</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 9. FAQ */}
        {/* ========================================================================= */}
        <section className="w-full max-w-3xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Common Questions</h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={faq.q}
                className="rounded-xl border border-slate-200/90 dark:border-white/[0.08] bg-white dark:bg-[#14161c] overflow-hidden shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-4 text-left text-xs sm:text-sm font-semibold text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-white/[0.02] transition"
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
        {/* 10. LAUNCHING FOR PUBLIC SOON & FINAL CTA */}
        {/* ========================================================================= */}
        <section
          id="launch"
          className="w-full scroll-mt-24 rounded-2xl border border-orange-500/20 bg-gradient-to-b from-orange-50/90 to-white dark:from-orange-500/10 dark:to-[#14161d] p-7 sm:p-12 text-center shadow-md"
        >
          <div className="inline-flex items-center rounded-full border border-orange-500/30 bg-orange-500/10 px-4 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider text-orange-700 dark:text-orange-300 mb-4">
            Launching for Public Soon
          </div>

          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Early Studio Access Is Open Now
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm max-w-xl mx-auto mt-2.5 leading-relaxed">
            CineVault Studio is launching for the public soon. Sign in to explore the Studio Workspace, search 50+ institutional vaults, and export your first cleared sequence today.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 mt-7">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-md shadow-orange-600/20 hover:bg-orange-500 transition"
            >
              <PlayIcon size={16} />
              <span>Open Studio Workspace</span>
            </Link>

            <SignedIn>
              <a
                href="/premiere"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-6 py-3 text-sm font-medium text-purple-700 dark:text-purple-300 hover:bg-purple-500/20 transition shadow-sm"
              >
                <span className="font-mono text-purple-600 dark:text-purple-400 font-bold text-xs">Pr</span>
                <span>Premiere Pro Panel</span>
              </a>
            </SignedIn>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 11. TECH SANGI FOOTER */}
        {/* ========================================================================= */}
        <footer className="w-full border-t border-slate-200 dark:border-white/[0.08] pt-8 pb-4 text-center text-xs text-slate-500 dark:text-slate-400 space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-6 text-slate-600 dark:text-slate-400">
            <Link href="/dashboard" className="hover:text-slate-900 dark:hover:text-white transition">
              Studio Workspace
            </Link>
            <SignedIn>
              <a href="/premiere" target="_blank" rel="noreferrer" className="hover:text-slate-900 dark:hover:text-white transition">
                Premiere Pro Panel
              </a>
            </SignedIn>
            <a href="https://techsangi.com.np" target="_blank" rel="noreferrer" className="hover:text-slate-900 dark:hover:text-white transition">
              Tech Sangi
            </a>
          </div>
          <p className="text-slate-600 dark:text-slate-300 font-medium">
            Built with <span aria-label="love" className="text-rose-500">&hearts;</span> by{' '}
            <a
              href="https://techsangi.com.np"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-slate-900 dark:text-white hover:text-orange-600 dark:hover:text-orange-400 transition underline decoration-slate-300 dark:decoration-white/20 underline-offset-4"
            >
              Tech Sangi
            </a>
          </p>
          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            &copy; 2026 Tech Sangi. CineVault Studio &mdash; Archival Footage Ingest &amp; Rights Clearance.
          </p>
        </footer>
      </div>
    </main>
  );
}
