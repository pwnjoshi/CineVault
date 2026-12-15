import { Router, Request, Response } from 'express';
import * as crypto from 'crypto';
import { store, SignedCertificateRecord } from '../store';
import { requireRole, UserSession } from '../auth';
import { escapeHtml } from '../utils/security';

const router = Router();

function computeManifestDigest(items: any[]): string {
  const canonical = JSON.stringify(
    items.map((c) => ({
      id: c.id,
      title: c.title,
      source_url: c.source_url,
      pd_claim: c.pd_claim,
      license_scope: c.license_scope
    }))
  );
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

function renderStatusCell(pdClaim: string, licenseScope: string | null): { statusHtml: string; riskHtml: string } {
  if (pdClaim === 'verified') {
    return {
      statusHtml: `<span class="status-verified">VERIFIED PD (${escapeHtml(licenseScope || '17 U.S.C. § 105 / Public Domain')})</span>`,
      riskHtml: '<strong style="color: #059669;">LOW (PUBLIC DOMAIN)</strong>'
    };
  }
  if (pdClaim === 'unverified') {
    return {
      statusHtml: `<span class="status-warn">UNVERIFIED CLAIM (${escapeHtml(licenseScope || 'Manual Audit Required')})</span>`,
      riskHtml: '<strong style="color: #d97706;">MEDIUM (REVIEW REQUIRED)</strong>'
    };
  }
  return {
    statusHtml: `<span class="status-commercial">COMMERCIAL / RESTRICTED (${escapeHtml(licenseScope || 'License Required')})</span>`,
    riskHtml: '<strong style="color: #dc2626;">HIGH (LICENSE REQUIRED)</strong>'
  };
}

/**
 * GET /api/legal-certificate
 * Renders a Chain-of-Title Provenance & E&O Clearance Record for the project bin
 */
router.get('/', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const projectId = (req.query.projectId as string) || 'default';
  const clipId = typeof req.query.clip_id === 'string' ? req.query.clip_id : '';
  let shortlist = store.getShortlist(projectId, ownerId);
  if (clipId) {
    shortlist = shortlist.filter((c) => c.id === clipId);
  }

  const sha256 = computeManifestDigest(shortlist);
  const certId = `CV-PROV-${new Date().getFullYear()}-${sha256.substring(0, 8).toUpperCase()}`;
  const dateStr = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  const timeStr = new Date().toISOString();

  const verifiedCount = shortlist.filter((c) => c.pd_claim === 'verified').length;
  const unverifiedCount = shortlist.filter((c) => c.pd_claim === 'unverified').length;
  const commercialCount = shortlist.filter((c) => c.pd_claim === 'not_claimed').length;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>CineVault Studio - Chain-of-Title Provenance Record</title>
  <style>
    @media print {
      body { background: #fff !important; color: #000 !important; }
      .no-print { display: none !important; }
    }
    body {
      font-family: Georgia, 'Times New Roman', Times, serif;
      background: #f8fafc;
      color: #0f172a;
      margin: 0;
      padding: 2rem;
    }
    .cert-card {
      max-width: 900px;
      margin: 0 auto;
      background: #ffffff;
      border: 2px solid #cbd5e1;
      padding: 2.5rem;
      box-shadow: 0 20px 50px rgba(15, 23, 42, 0.08);
    }
    .cert-header {
      text-align: center;
      border-bottom: 2px solid #ea580c;
      padding-bottom: 1.25rem;
      margin-bottom: 1.5rem;
    }
    .cert-title {
      font-size: 22px;
      font-weight: bold;
      letter-spacing: 1.5px;
      color: #0f172a;
      text-transform: uppercase;
    }
    .cert-subtitle {
      font-size: 12px;
      color: #475569;
      margin-top: 6px;
      text-transform: uppercase;
      letter-spacing: 1px;
      font-family: sans-serif;
    }
    .cert-id {
      font-family: monospace;
      font-size: 11px;
      color: #ea580c;
      margin-top: 8px;
    }
    .summary-strip {
      display: flex;
      gap: 1rem;
      flex-wrap: wrap;
      font-family: sans-serif;
      font-size: 12px;
      background: #f1f5f9;
      padding: 10px 14px;
      border-radius: 6px;
      margin-bottom: 1.5rem;
    }
    .clip-table {
      width: 100%;
      border-collapse: collapse;
      margin: 1rem 0;
      font-size: 12px;
      font-family: sans-serif;
    }
    .clip-table th, .clip-table td {
      border: 1px solid #cbd5e1;
      padding: 8px 10px;
      text-align: left;
    }
    .clip-table th {
      background: #f8fafc;
      color: #334155;
      text-transform: uppercase;
      font-size: 11px;
    }
    .status-verified { color: #059669; font-weight: bold; }
    .status-warn { color: #d97706; font-weight: bold; }
    .status-commercial { color: #dc2626; font-weight: bold; }
    .cert-footer {
      margin-top: 2rem;
      border-top: 1px solid #e2e8f0;
      padding-top: 1.25rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: sans-serif;
      font-size: 11px;
      color: #475569;
    }
    .btn-print {
      background: #ea580c;
      color: #fff;
      font-weight: bold;
      border: none;
      padding: 10px 20px;
      font-size: 13px;
      border-radius: 6px;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <div style="text-align: right; max-width: 900px; margin: 0 auto 1rem auto;" class="no-print">
    <button onclick="window.print()" class="btn-print">Print / Save as Legal PDF</button>
  </div>

  <div class="cert-card">
    <div class="cert-header">
      <div class="cert-title">Chain-of-Title Provenance &amp; Clearance Record</div>
      <div class="cert-subtitle">Errors &amp; Omissions (E&amp;O) Audit Schedule &mdash; Project: ${escapeHtml(projectId)}</div>
      <div class="cert-id">AUDIT FILE: ${escapeHtml(certId)} &bull; ISSUED: ${escapeHtml(dateStr)} &bull; SHA-256: ${escapeHtml(sha256.substring(0, 24))}...</div>
    </div>

    <div class="summary-strip">
      <span><strong>Total Assets:</strong> ${shortlist.length}</span>
      <span style="color: #059669;"><strong>Verified Public Domain:</strong> ${verifiedCount}</span>
      <span style="color: #d97706;"><strong>Unverified (Review Required):</strong> ${unverifiedCount}</span>
      <span style="color: #dc2626;"><strong>Commercial License Required:</strong> ${commercialCount}</span>
    </div>

    <table class="clip-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Work Title</th>
          <th>Repository</th>
          <th>Clearance Status</th>
          <th>E&amp;O Risk Rating</th>
        </tr>
      </thead>
      <tbody>
        ${
          shortlist.length > 0
            ? shortlist
                .map((c, i) => {
                  const { statusHtml, riskHtml } = renderStatusCell(c.pd_claim, c.license_scope);
                  return `<tr>
                    <td>${i + 1}</td>
                    <td><strong>${escapeHtml(c.title)}</strong></td>
                    <td>${escapeHtml(c.source_name)}</td>
                    <td>${statusHtml}</td>
                    <td>${riskHtml}</td>
                  </tr>`;
                })
                .join('')
            : `<tr><td colspan="5" style="text-align:center; color:#64748b;">No clips currently saved in project bin "${escapeHtml(projectId)}".</td></tr>`
        }
      </tbody>
    </table>

    <p style="font-size: 11px; color: #64748b; font-family: sans-serif; line-height: 1.6; margin-top: 1.25rem;">
      <strong>LEGAL DISCLAIMER:</strong> This automated Chain-of-Title Provenance Record summarizes source repository metadata and conservative public-domain heuristics (e.g., 17 U.S.C. &sect; 105) to assist E&amp;O review. Items marked Unverified or Commercial require independent clearance or license checkout prior to broadcast/theatrical distribution.
    </p>

    <div class="cert-footer">
      <div>
        <div><strong>CineVault Studio Provenance Engine</strong></div>
        <div style="font-family: monospace; margin-top: 4px;">TIMESTAMP: ${escapeHtml(timeStr)}</div>
      </div>
      <div style="text-align: right; font-family: monospace;">
        <div>FULL MANIFEST SHA-256</div>
        <div>${escapeHtml(sha256)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.status(200).send(html);
});

/**
 * POST /api/legal-certificate/sign
 * RBAC-gated legal sign-off that freezes a bin snapshot and stores an authoritative SHA-256 ledger record
 */
router.post('/sign', requireRole('LEGAL_COUNSEL', 'STUDIO_ADMIN'), (req: Request, res: Response) => {
  const user = (req as any).user as UserSession;
  const ownerId = user.id || 'default';
  const projectId = (req.body?.projectId as string) || 'default';
  const shortlist = store.getShortlist(projectId, ownerId);

  if (shortlist.length === 0) {
    return res.status(400).json({
      success: false,
      error: 'EmptyBin',
      message: `Cannot sign certificate for empty project bin "${projectId}".`
    });
  }

  const sha256 = computeManifestDigest(shortlist);
  const certId = `CV-SIGN-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  const record: SignedCertificateRecord = {
    cert_id: certId,
    project_id: projectId,
    owner_id: ownerId,
    signed_by: user.name,
    signed_by_role: user.role,
    signed_at: new Date().toISOString(),
    sha256_digest: sha256,
    items_count: shortlist.length,
    verified_pd_count: shortlist.filter((c) => c.pd_claim === 'verified').length,
    unverified_count: shortlist.filter((c) => c.pd_claim === 'unverified').length,
    commercial_count: shortlist.filter((c) => c.pd_claim === 'not_claimed').length,
    items_snapshot: shortlist.map((c) => ({
      id: c.id,
      title: c.title,
      source_name: c.source_name,
      source_url: c.source_url,
      pd_claim: c.pd_claim,
      license_scope: c.license_scope,
      clearance_status: c.clearance_status || (c.pd_claim === 'verified' ? 'approved' : 'pending')
    })),
    status: 'signed'
  };

  store.saveSignedCertificate(record);

  return res.status(201).json({
    success: true,
    certificate: record,
    verify_url: `/api/legal-certificate/verify/${encodeURIComponent(certId)}`
  });
});

/**
 * GET /api/legal-certificate/verify/:certId
 * Verifies a signed Chain-of-Title certificate record
 */
router.get('/verify/:certId', (req: Request, res: Response) => {
  const { certId } = req.params;
  const record = store.getSignedCertificate(certId);
  if (!record) {
    return res.status(404).json({
      success: false,
      verified: false,
      error: `Signed certificate ${certId} not found.`
    });
  }

  return res.status(200).json({
    success: true,
    verified: record.status === 'signed',
    certificate: record
  });
});

export default router;
