'use client';

import React, { useState, useEffect } from 'react';
import { ArchivalCandidate } from '@/lib/types';
import { signLegalCertificate } from '@/lib/api';
import {
  Cancel01Icon,
  PrinterIcon,
  Copy01Icon,
  CheckmarkCircle02Icon,
  SecurityIcon,
  Download01Icon
} from 'hugeicons-react';

interface Props {
  items: ArchivalCandidate[];
  projectId?: string;
  onClose: () => void;
}

export default function LegalCertificateModal({ items, projectId = 'default', onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const [sha256, setSha256] = useState('computing-sha256-digest...');
  const [signing, setSigning] = useState(false);
  const [signError, setSignError] = useState<string | null>(null);
  const [signedRecord, setSignedRecord] = useState<any>(null);

  const certId = signedRecord?.cert_id || `CV-PROV-${new Date().getFullYear()}-${sha256.substring(0, 8).toUpperCase()}`;
  const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  const verifiedCount = items.filter((i) => i.pd_claim === 'verified').length;
  const unverifiedCount = items.filter((i) => i.pd_claim === 'unverified').length;
  const commercialCount = items.filter((i) => i.pd_claim === 'not_claimed').length;

  useEffect(() => {
    const payload = JSON.stringify(
      items.map((i) => ({ id: i.id, title: i.title, source: i.source_name, pd: i.pd_claim, url: i.source_url }))
    );
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const enc = new TextEncoder().encode(payload);
      window.crypto.subtle
        .digest('SHA-256', enc)
        .then((buf) => {
          const hex = Array.from(new Uint8Array(buf))
            .map((b) => b.toString(16).padStart(2, '0'))
            .join('');
          setSha256(hex);
        })
        .catch(() => setSha256('unavailable'));
    }
  }, [items]);

  const handlePrint = () => {
    window.print();
  };

  const handleSignCertificate = async () => {
    setSigning(true);
    setSignError(null);
    try {
      const res = await signLegalCertificate(projectId);
      setSignedRecord(res.certificate);
      if (res.certificate?.sha256_digest) {
        setSha256(res.certificate.sha256_digest);
      }
    } catch (err: any) {
      setSignError(err.message || 'Sign-off requires Legal Counsel or Studio Admin role.');
    } finally {
      setSigning(false);
    }
  };

  const handleCopyJson = () => {
    const record = {
      certificate_id: certId,
      project_id: projectId,
      issued_date: new Date().toISOString(),
      sha256_audit_fingerprint: sha256,
      signed_status: signedRecord ? 'SIGNED_LEDGER' : 'DRAFT_PREVIEW',
      summary: { total: items.length, verified_pd: verifiedCount, unverified: unverifiedCount, commercial: commercialCount },
      audited_assets: items.map((i) => ({
        title: i.title,
        source_repository: i.source_name,
        source_url: i.source_url,
        public_domain_status: i.pd_claim,
        license_scope: i.license_scope,
        license_rate: i.price,
        archive_identifier: i.id
      }))
    };
    navigator.clipboard.writeText(JSON.stringify(record, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md overflow-y-auto">
      <div className="flex w-full max-w-4xl flex-col rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#16181e] p-6 shadow-2xl my-8 font-sans">
        {/* Modal Action Header */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/[0.08] pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <SecurityIcon size={16} />
            </div>
            <div>
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Chain-of-Title Provenance
              </span>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Provenance &amp; Clearance Ledger ({items.length} Assets)
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSignCertificate}
              disabled={signing || items.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-500 disabled:opacity-50 transition"
            >
              <SecurityIcon size={14} />
              <span>{signing ? 'Signing...' : signedRecord ? 'Signed & Logged' : 'Sign & Lock Ledger'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500 transition"
            >
              <PrinterIcon size={14} />
              <span>Print / Save PDF</span>
            </button>
            <a
              href={`/api/shortlist/export?format=cuesheet&projectId=${encodeURIComponent(projectId)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
            >
              <Download01Icon size={14} />
              <span>Cue Sheet (.csv)</span>
            </a>
            <button
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition"
            >
              {copied ? <CheckmarkCircle02Icon size={14} /> : <Copy01Icon size={14} />}
              <span>{copied ? 'Copied JSON' : 'Export JSON'}</span>
            </button>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-white/5 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10 hover:text-slate-900 dark:hover:text-white transition"
            >
              <Cancel01Icon size={16} />
            </button>
          </div>
        </div>

        {signError && (
          <div className="no-print mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-300">
            {signError}
          </div>
        )}

        {/* Official Printable Certificate Document */}
        <div id="printable-certificate" className="rounded-xl border border-slate-300 bg-white p-6 sm:p-8 text-slate-900 shadow-sm font-serif">
          <div className="text-center border-b border-slate-300 pb-5 mb-5">
            <div className="font-sans text-[11px] font-bold uppercase tracking-widest text-orange-600">
              TECH SANGI &bull; CINEVAULT STUDIO PROVENANCE REGISTRY
            </div>
            <h2 className="text-xl font-bold tracking-tight text-slate-950 mt-1 mb-1 font-serif">
              CHAIN-OF-TITLE PROVENANCE &amp; CLEARANCE RECORD
            </h2>
            <div className="text-xs text-slate-600 font-mono">
              RECORD ID: <strong>{certId}</strong> &bull; PROJECT: {projectId} &bull; ISSUED: {dateStr}
            </div>
          </div>

          <div className="flex flex-wrap gap-4 rounded-lg bg-slate-100 px-4 py-2.5 text-xs font-sans mb-4">
            <span><strong>Total:</strong> {items.length}</span>
            <span className="text-emerald-700"><strong>Verified PD:</strong> {verifiedCount}</span>
            <span className="text-amber-700"><strong>Unverified:</strong> {unverifiedCount}</span>
            <span className="text-rose-700"><strong>Commercial:</strong> {commercialCount}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs mb-5 font-sans">
              <thead>
                <tr className="border-b border-slate-300 bg-slate-100 text-slate-800 font-semibold">
                  <th className="p-2.5">Asset Title</th>
                  <th className="p-2.5">Repository</th>
                  <th className="p-2.5">Clearance Basis</th>
                  <th className="p-2.5 text-right">Fee Assessment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((item, idx) => {
                  const isPd = item.pd_claim === 'verified';
                  const isUnverified = item.pd_claim === 'unverified';
                  return (
                    <tr key={item.id || idx}>
                      <td className="p-2.5 font-medium text-slate-900">#{idx + 1}: {item.title}</td>
                      <td className="p-2.5 text-slate-600">{item.source_name}</td>
                      <td className={`p-2.5 font-semibold ${isPd ? 'text-emerald-700' : isUnverified ? 'text-amber-700' : 'text-rose-700'}`}>
                        {isPd
                          ? item.license_scope || '17 U.S.C. § 105 / Public Domain'
                          : isUnverified
                            ? 'Unverified Claim (Review Required)'
                            : item.license_scope || 'Commercial License Required'}
                      </td>
                      <td className={`p-2.5 text-right font-mono font-semibold ${isPd ? 'text-emerald-700' : 'text-slate-700'}`}>
                        {item.price || (isPd ? '$0.00 (Public Domain)' : 'Check Source')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-slate-300 pt-4 text-[11px] font-sans">
            <div>
              <strong className="uppercase text-slate-900 tracking-wider text-[10px]">Audit Provenance &amp; Verification Hash</strong>
              <p className="text-slate-600 mt-1 leading-normal text-xs">
                Automated metadata checks assist E&amp;O review. Items marked Unverified or Commercial require independent clearance prior to distribution.
              </p>
              <div className="font-mono text-[9px] text-slate-500 mt-2 break-all bg-slate-50 p-2 rounded border border-slate-200">
                SHA-256 Seal: {sha256}
              </div>
            </div>
            <div className="sm:text-right flex flex-col justify-between gap-2">
              <div>
                <div className="font-bold text-slate-900 uppercase text-[10px] tracking-wider">Provenance Verification Authority</div>
                <div className="text-xs text-slate-600 mt-1">
                  {signedRecord ? `Signed by ${signedRecord.signed_by} (${signedRecord.signed_by_role})` : 'CineVault Studio Archival Rights Registry'}
                </div>
              </div>
              <div className="font-mono text-[9.5px] font-bold text-emerald-700 bg-emerald-50 px-2 py-1 rounded inline-block sm:self-end border border-emerald-200">
                {signedRecord ? `✓ SIGNED LEDGER: ${signedRecord.cert_id}` : '✓ LOGGED TO PROJECT BIN'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
