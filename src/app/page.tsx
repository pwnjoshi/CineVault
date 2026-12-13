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
  CheckmarkCircle02Icon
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

export default function LandingPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeLut, setActiveLut] = useState(LUT_PROFILES[0]);
  const [annualBilling, setAnnualBilling] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const target = query.trim() || 'Apollo 11 Saturn V launch';
    router.push('/dashboard?q=' + encodeURIComponent(target));
  };

  const handleChipClick = (presetQuery: string) => {
    router.push('/dashboard?q=' + encodeURIComponent(presetQuery));
  };

  const faqs = [
    {
      q: 'Are public domain clips really free of per-clip stock royalties?',
      a: 'Yes. CineVault sources directly from 25 public archives and national film vaults (including NASA, NARA, Library of Congress, and Wikimedia Commons). Statutory public-domain works under 17 U.S.C. § 105 carry $0 licensing fees, and any commercial clips are clearly labeled prior to export.'
    },
    {
      q: 'Which editing software does CineVault export to?',
      a: 'Export SMPTE-trimmed sequences directly to Adobe Premiere Pro (native panel + XML), DaVinci Resolve (FCPXML + .cube 3D LUTs), Final Cut Pro, and Avid Media Composer (CMX 3600 EDL), alongside broadcast Cue Sheets.'
    },
    {
      q: 'What is included in the Chain-of-Title Clearance Record?',
      a: 'Every exported project bin includes a printable legal provenance certificate documenting the source archive, statutory public-domain basis, SHA-256 audit seal, and cue sheet ready for broadcasters and E&O insurance.'
    }
  ];

  return (
    <main className="flex flex-col items-center px-4 sm:px-6 py-14 md:py-20 pb-24 max-w-6xl mx-auto space-y-24">

      {/* ========================================================================= */}
      {/* 1. HERO: EXECUTIVE SAAS POSITIONING */}
      {/* ========================================================================= */}
      <section className="flex flex-col items-center text-center w-full max-w-4xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] px-3.5 py-1 text-[11px] font-mono text-slate-700 dark:text-slate-300 mb-6 shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span>Tech Sangi &bull; Archival Footage &amp; Clearance Suite</span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.07]">
          Find, clear, and cut archival footage in minutes&mdash;not weeks.
        </h1>

        <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
          Search 25 national film archives in one workspace, verify public-domain rights automatically, trim in SMPTE timecode, and export straight to Premiere Pro and DaVinci Resolve.
        </p>

        {/* Primary CTA Row */}
        <div className="flex flex-wrap items-center justify-center gap-3 mt-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-md hover:bg-orange-500 transition"
          >
            <PlayIcon size={16} />
            <span>Start Free in Studio</span>
          </Link>
          <a
            href="#how-it-works"
            className="flex items-center gap-2 rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-white/[0.04] px-6 py-3 text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/10 transition shadow-sm"
          >
            <span>See How It Works</span>
            <ArrowRight01Icon size={15} />
          </a>
        </div>

        {/* Search Preview Bar */}
        <div className="w-full max-w-2xl mt-9 bg-white dark:bg-[#16181e] border border-slate-200 dark:border-white/10 rounded-2xl p-2.5 shadow-xl shadow-slate-200/50 dark:shadow-black/40">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex items-center gap-3 flex-1 bg-slate-50 dark:bg-black/40 rounded-xl px-4 py-3 border border-slate-200 dark:border-white/[0.08] focus-within:border-orange-500/60 transition">
              <Search01Icon size={18} className="text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Describe any historical shot (e.g., 1960s factory floor, Nepal railway, Apollo 11)..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 outline-none"
              />
            </div>
            <button
              type="submit"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white px-5 py-3 text-sm font-semibold text-white dark:text-slate-900 hover:opacity-90 transition shrink-0"
            >
              <span>Search Vaults</span>
              <ArrowRight01Icon size={15} />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-white/[0.06] text-xs">
            <span className="font-mono text-[11px] text-slate-400">Popular searches:</span>
            {['Apollo 11 Moon Landing', '1960s Factory Floor', '80s Neon Tokyo', 'Nepal'].map(chip => (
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

        {/* Built For Strip */}
        <div className="w-full mt-10 pt-8 border-t border-slate-200/80 dark:border-white/[0.06]">
          <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3">
            Built For Modern Editorial Teams
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span>Documentary Studios</span>
            <span>&bull;</span>
            <span>Broadcast Newsrooms</span>
            <span>&bull;</span>
            <span>Post-Production Houses</span>
            <span>&bull;</span>
            <span>Creative Agencies</span>
            <span>&bull;</span>
            <span>Independent Creators</span>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. HOW IT WORKS: 3 SIMPLE STEPS */}
      {/* ========================================================================= */}
      <section id="how-it-works" className="w-full scroll-mt-20">
        <div className="text-center mb-10">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">How It Works</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">From Script to Ready-to-Cut Timeline</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: 'Search by Shot, Script, or Frame',
              body: 'Enter a plain-language shot cue, paste a documentary script, or upload a reference still to source footage across 25 global archives.'
            },
            {
              step: '02',
              title: 'Preview, Grade & Verify Rights',
              body: 'Mark In/Out points in SMPTE timecode, audition historical film LUTs, and generate a Chain-of-Title clearance record in one click.'
            },
            {
              step: '03',
              title: 'Export Straight to Your NLE',
              body: 'Sync bins live into Adobe Premiere Pro or download XML, FCPXML, CMX 3600 EDL, .cube LUTs, and broadcast Cue Sheets.'
            }
          ].map(item => (
            <div key={item.step} className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-6 shadow-sm">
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
      {/* 3. CORE PRODUCT CAPABILITIES */}
      {/* ========================================================================= */}
      <section className="w-full">
        <div className="text-center mb-10">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Platform Capabilities</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">Everything Your Post-Production Team Needs</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 mb-3">
              <Film01Icon size={18} />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">Script &amp; Voiceover Sync</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Turn treatments and timecoded narration directly into matched B-roll timelines.</p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 mb-3">
              <Layers01Icon size={18} />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">SMPTE Master Viewfinder</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Mark In/Out points with J/K/L shuttle, detect shot cuts, and read slate OCR.</p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 mb-3">
              <SparklesIcon size={18} />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">AI Producer Assistant</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Ask the built-in producer to source clips, organize project bins, and run clearance checks.</p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] p-5 shadow-sm">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 mb-3">
              <SecurityIcon size={18} />
            </div>
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm mb-1">E&amp;O Provenance Reports</h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">Export Chain-of-Title PDFs and Cue Sheets ready for broadcast legal review.</p>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 4. INTERACTIVE FILM STOCK LUT PREVIEW */}
      {/* ========================================================================= */}
      <section className="w-full rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-slate-100/70 dark:bg-[#14161d] p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">Included Color Tools</span>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mt-1">Match Archival Grain to Modern Cameras</h2>
          </div>
          <Link
            href="/dashboard"
            className="self-start md:self-auto inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 transition shadow-sm"
          >
            <SparklesIcon size={14} />
            <span>Export {activeLut.name} (.cube) in Studio</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-center">
          <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {LUT_PROFILES.map(lut => {
              const isSelected = activeLut.key === lut.key;
              return (
                <button
                  key={lut.key}
                  onClick={() => setActiveLut(lut)}
                  className={`text-left rounded-xl border p-3.5 transition ${
                    isSelected
                      ? 'border-amber-500 bg-white dark:bg-black/50 shadow-md'
                      : 'border-slate-200 dark:border-white/[0.08] bg-white/80 dark:bg-black/25 hover:border-amber-500/40'
                  }`}
                >
                  <div className="text-[10px] font-mono text-amber-600 dark:text-amber-400 font-semibold mb-1">{lut.era}</div>
                  <div className="font-semibold text-slate-900 dark:text-white text-xs">{lut.name}</div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-snug">{lut.desc}</div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/[0.08] bg-black overflow-hidden shadow-md">
            <div className="relative h-44 w-full">
              <img
                src="https://archive.org/services/img/mkk-nasa-wind-tunnels"
                alt={activeLut.name}
                style={{ filter: activeLut.filter }}
                className="w-full h-full object-cover transition-all duration-300"
              />
              <span className="absolute bottom-2.5 left-2.5 rounded bg-black/80 px-2 py-0.5 text-[10px] font-mono text-amber-400 border border-amber-500/30">
                LUT: {activeLut.name} ({activeLut.era})
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 5. ROI COMPARISON */}
      {/* ========================================================================= */}
      <section className="w-full">
        <div className="text-center max-w-xl mx-auto mb-8">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Save Production Budget</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">CineVault vs. Traditional Stock Houses</h2>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e] shadow-sm">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/[0.08] bg-slate-50 dark:bg-white/[0.02] font-mono text-[11px] text-slate-600 dark:text-slate-400">
                <th className="p-4 font-semibold">Feature</th>
                <th className="p-4 text-orange-600 dark:text-orange-400 font-semibold">CineVault Studio</th>
                <th className="p-4 text-slate-500 dark:text-slate-400 font-semibold">Commercial Stock Brokers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-white/[0.06] text-slate-600 dark:text-slate-300">
              <tr>
                <td className="p-4 font-medium text-slate-900 dark:text-white">Per-Clip Licensing Cost</td>
                <td className="p-4 text-emerald-600 dark:text-emerald-400 font-mono font-semibold">$0.00 (Public Domain Masters)</td>
                <td className="p-4 font-mono">$250 &ndash; $1,200+ per clip</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-900 dark:text-white">Research Turnaround</td>
                <td className="p-4 text-emerald-600 dark:text-emerald-400 font-mono font-semibold">Under 2 seconds</td>
                <td className="p-4 font-mono">3 &ndash; 14 business days</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-900 dark:text-white">Clearance Paperwork</td>
                <td className="p-4 text-emerald-600 dark:text-emerald-400 font-medium">Instant Chain-of-Title PDF &amp; Cue Sheet</td>
                <td className="p-4">Manual email requests &amp; invoices</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-900 dark:text-white">Timeline Delivery</td>
                <td className="p-4 text-emerald-600 dark:text-emerald-400 font-medium">Premiere Panel, XML, FCPXML &amp; EDL</td>
                <td className="p-4">Manual file downloads</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 6. PRICING PLANS WITH MONTHLY/ANNUAL TOGGLE */}
      {/* ========================================================================= */}
      <section className="w-full">
        <div className="text-center max-w-xl mx-auto mb-8">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">Simple Pricing</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">Pay Once Per Seat, Cut Unlimited Footage</h2>

          <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#16181e] p-1 mt-5 text-xs">
            <button
              onClick={() => setAnnualBilling(false)}
              className={`rounded-full px-4 py-1.5 font-medium transition ${!annualBilling ? 'bg-orange-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}
            >
              Monthly
            </button>
            <button
              onClick={() => setAnnualBilling(true)}
              className={`rounded-full px-4 py-1.5 font-medium transition ${annualBilling ? 'bg-orange-600 text-white' : 'text-slate-600 dark:text-slate-400'}`}
            >
              Annual <span className="text-[10px] opacity-90">(Save 20%)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              name: 'Indie Editor',
              price: annualBilling ? '$23' : '$29',
              period: '/month',
              desc: 'For solo documentary filmmakers, YouTubers, and freelance editors.',
              features: [
                'Unlimited searches across 25 vaults',
                'SMPTE Viewfinder & 3D .cube LUT exports',
                'Premiere XML, FCPXML & EDL export',
                'Chain-of-Title PDF provenance reports'
              ],
              cta: 'Start Editing',
              featured: false
            },
            {
              name: 'Studio Team',
              price: annualBilling ? '$71' : '$89',
              period: '/month',
              desc: 'For production companies, agencies, and post-production suites.',
              features: [
                'Everything in Indie Editor',
                'Multi-project workspaces & shared bins',
                'Adobe Premiere Pro live-sync panel',
                'Script & Voiceover-to-B-Roll alignment'
              ],
              cta: 'Launch Studio Workspace',
              featured: true
            },
            {
              name: 'Broadcast Enterprise',
              price: 'Custom',
              period: '',
              desc: 'For networks, streaming studios, and high-volume archival teams.',
              features: [
                'Dedicated clearance & E&O audit logs',
                'Custom private archive connectors',
                'SSO / Role-based team permissions',
                'Priority onboarding & SLA support'
              ],
              cta: 'Contact Tech Sangi',
              featured: false
            }
          ].map(plan => (
            <div
              key={plan.name}
              className={`rounded-2xl border p-6 flex flex-col justify-between shadow-sm ${
                plan.featured
                  ? 'border-orange-500 bg-white dark:bg-[#16181e] shadow-lg'
                  : 'border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#16181e]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 dark:text-white text-base">{plan.name}</h3>
                  {plan.featured && (
                    <span className="rounded-full bg-orange-500/15 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-orange-600 dark:text-orange-400">
                      MOST POPULAR
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-slate-900 dark:text-white">{plan.price}</span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{plan.period}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{plan.desc}</p>

                <ul className="mt-5 space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
                  {plan.features.map(f => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckmarkCircle02Icon size={15} className="text-emerald-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href="/dashboard"
                className={`mt-6 w-full rounded-xl py-2.5 text-center text-xs font-semibold transition ${
                  plan.featured
                    ? 'bg-orange-600 text-white hover:bg-orange-500'
                    : 'border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 7. FAQ */}
      {/* ========================================================================= */}
      <section className="w-full max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Common Questions</h2>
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
      {/* 8. FINAL CTA & TECH SANGI FOOTER */}
      {/* ========================================================================= */}
      <section className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-orange-500/5 to-slate-100/70 dark:from-orange-500/10 dark:to-[#14161d] p-8 sm:p-12 text-center shadow-sm">
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Ready to cut your archival clearance costs?
        </h2>
        <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm max-w-lg mx-auto mt-2">
          Sign in to open the workspace, search 25 archives, and export your first cleared sequence in minutes.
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
            <span>Premiere Pro Panel</span>
          </a>
        </div>
      </section>

      <footer className="w-full border-t border-slate-200 dark:border-white/[0.08] pt-8 pb-4 text-center text-xs text-slate-500">
        <div className="flex flex-wrap items-center justify-center gap-6 mb-3 text-slate-600 dark:text-slate-400">
          <Link href="/dashboard" className="hover:text-slate-900 dark:hover:text-white transition">Studio Workspace</Link>
          <a href="/premiere/index.html" target="_blank" rel="noreferrer" className="hover:text-slate-900 dark:hover:text-white transition">Premiere Pro Panel</a>
          <a href="https://techsangi.com.np" target="_blank" rel="noreferrer" className="hover:text-slate-900 dark:hover:text-white transition">Tech Sangi</a>
        </div>
        <p>&copy; 2026 Tech Sangi. CineVault Studio &mdash; Archival Footage Ingest &amp; Rights Clearance.</p>
      </footer>

    </main>
  );
}
