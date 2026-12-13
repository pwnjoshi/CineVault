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
    desc: 'Warm saturation and deep contrast.',
    swatch: 'from-amber-600/25 via-orange-500/15 to-rose-700/15'
  },
  {
    key: 'technicolor',
    name: 'Technicolor',
    era: '1935',
    desc: 'Three-strip dye-transfer color separation.',
    swatch: 'from-rose-600/25 via-amber-500/15 to-sky-600/20'
  },
  {
    key: 'trix',
    name: '16mm Tri-X B&W',
    era: '1954',
    desc: 'Classic newsreel monochrome grain.',
    swatch: 'from-zinc-700/35 via-zinc-500/15 to-zinc-900/35'
  },
  {
    key: 'sepia',
    name: 'Sepia Nitrate',
    era: '1920s',
    desc: 'Warm archival silent-era toning.',
    swatch: 'from-amber-800/30 via-yellow-700/15 to-stone-800/25'
  },
  {
    key: 'fuji',
    name: 'Fuji Eterna 500T',
    era: '1990s',
    desc: 'Subdued tungsten film highlight roll-off.',
    swatch: 'from-teal-700/25 via-sky-600/15 to-slate-800/25'
  }
];

export default function LandingPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeLut, setActiveLut] = useState(LUT_PROFILES[0]);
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
      q: 'Are the clips really free of per-clip stock royalties?',
      a: 'Yes. CineVault sources directly from 25 public archives and government film vaults (such as NASA, NARA, Library of Congress, and Wikimedia Commons). Public domain works under 17 U.S.C. § 105 carry $0 licensing fees, and any commercial clips are clearly labeled before export.'
    },
    {
      q: 'Which editing software does CineVault export to?',
      a: 'Export trimmed sequences directly to Adobe Premiere Pro (native panel + XML), DaVinci Resolve (FCPXML + .cube 3D LUTs), Final Cut Pro, and Avid Media Composer (CMX 3600 EDL), along with broadcast Cue Sheets.'
    },
    {
      q: 'What is included in the Chain-of-Title Clearance Record?',
      a: 'Every exported bin includes a printable legal provenance certificate documenting the source archive, statutory public domain basis, timestamped audit seal, and cue sheet for broadcasters and E&O insurance.'
    }
  ];

  return (
    <main className="flex flex-col items-center px-4 sm:px-6 py-14 md:py-22 pb-24 max-w-6xl mx-auto space-y-24">

      {/* ========================================================================= */}
      {/* 1. HERO: WHAT IT IS & INSTANT SEARCH */}
      {/* ========================================================================= */}
      <section className="flex flex-col items-center text-center w-full max-w-4xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white dark:bg-white/[0.03] px-3.5 py-1 text-[11px] font-mono text-slate-700 dark:text-slate-300 mb-6 shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span>A Tech Sangi Product &bull; Archival Footage &amp; Rights Clearance</span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08]">
          Find, clear, and cut archival footage in minutes—not weeks.
        </h1>

        <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
          Search 25 national film archives in one place, verify public-domain rights automatically, trim clips in SMPTE timecode, and export straight to Premiere Pro and DaVinci Resolve.
        </p>

        {/* Live Product Search */}
        <div className="w-full max-w-2xl mt-8 bg-white dark:bg-[#16181e] border border-slate-200 dark:border-white/10 rounded-2xl p-2.5 shadow-xl shadow-slate-200/50 dark:shadow-black/40">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="flex items-center gap-3 flex-1 bg-slate-50 dark:bg-black/40 rounded-xl px-4 py-3 border border-slate-200 dark:border-white/[0.08] focus-within:border-orange-500/60 transition">
              <Search01Icon size={18} className="text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Describe the shot you need (e.g., 1960s factory floor, Nepal railway, Apollo 11)..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 outline-none"
              />
            </div>
            <button
              type="submit"
              className="flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-500 transition shrink-0"
            >
              <span>Search Footage</span>
              <ArrowRight01Icon size={16} />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 mt-2.5 pt-2.5 border-t border-slate-100 dark:border-white/[0.06] text-xs">
            <span className="font-mono text-[11px] text-slate-400">Try:</span>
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

        {/* Value Proof Bar */}
        <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mt-8 text-xs font-mono text-slate-600 dark:text-slate-400">
          <span><strong className="text-slate-900 dark:text-white">25</strong> Film &amp; Media Vaults</span>
          <span><strong className="text-emerald-600 dark:text-emerald-400">$0/clip</strong> Public Domain Masters</span>
          <span><strong className="text-slate-900 dark:text-white">1-Click</strong> Premiere &amp; Resolve Export</span>
        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. HOW IT WORKS: 3 SIMPLE STEPS */}
      {/* ========================================================================= */}
      <section className="w-full">
        <div className="text-center mb-10">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">How It Works</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">From Script to Ready-to-Cut Timeline</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01',
              title: 'Search by Shot, Script, or Frame',
              body: 'Type a shot description, paste a documentary script, or upload a reference still to find matching archival footage across 25 global vaults.'
            },
            {
              step: '02',
              title: 'Preview, Grade & Verify Rights',
              body: 'Mark In/Out points in SMPTE timecode, audition historical film LUTs, and generate a Chain-of-Title clearance record with one click.'
            },
            {
              step: '03',
              title: 'Export Straight to Your NLE',
              body: 'Send bins live into Adobe Premiere Pro or download XML, FCPXML, CMX 3600 EDL, .cube LUTs, and broadcast Cue Sheets.'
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
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">Everything Included</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">Built for Documentary, Broadcast &amp; Agency Teams</h2>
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
          <a
            href={`/api/lut-generator?preset=${activeLut.key}`}
            target="_blank"
            rel="noreferrer"
            className="self-start md:self-auto inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-500 transition shadow-sm"
          >
            <SparklesIcon size={14} />
            <span>Download {activeLut.name} (.cube)</span>
          </a>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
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
      </section>

      {/* ========================================================================= */}
      {/* 5. ROI COMPARISON: WHY TEAMS SWITCH */}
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
                <td className="p-4 font-mono">$250 – $1,200+ per clip</td>
              </tr>
              <tr>
                <td className="p-4 font-medium text-slate-900 dark:text-white">Research Turnaround</td>
                <td className="p-4 text-emerald-600 dark:text-emerald-400 font-mono font-semibold">Under 2 seconds</td>
                <td className="p-4 font-mono">3 – 14 business days</td>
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
      {/* 6. PRICING PLANS */}
      {/* ========================================================================= */}
      <section className="w-full">
        <div className="text-center max-w-xl mx-auto mb-10">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">Simple Pricing</span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">Pay Once Per Seat, Cut Unlimited Footage</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              name: 'Indie Editor',
              price: '$29',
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
              price: '$89',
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
              cta: 'Open Workspace',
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
      {/* 8. FINAL CTA & CLEAN PRODUCT FOOTER */}
      {/* ========================================================================= */}
      <section className="w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-gradient-to-b from-orange-500/5 to-slate-100/70 dark:from-orange-500/10 dark:to-[#14161d] p-8 sm:p-12 text-center shadow-sm">
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Ready to cut your archival clearance costs?
        </h2>
        <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm max-w-lg mx-auto mt-2">
          Open the workspace, search 25 archives, and export your first cleared sequence in minutes.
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
