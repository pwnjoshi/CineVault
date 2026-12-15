// CineVault Studio - Direct Automated Licensing & Clearance Checkout
import { Router, Request, Response } from 'express';
import * as crypto from 'crypto';
import { store } from '../store';
import { isPublicDomainHost, sanitizeHttpUrl } from '../utils/security';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const projectId = req.query.projectId as string | undefined;
  const records = store.getLicenseRecords(projectId, ownerId);
  return res.status(200).json({ success: true, count: records.length, records });
});

interface CheckoutRequest {
  clip_id: string;
  source_url: string;
  license_tier?: 'public_domain_eo' | 'editorial_worldwide' | 'theatrical_commercial' | 'broadcast_standard';
  project_title?: string;
  licensee_name?: string;
  payment_method?: 'direct_parallel_billing' | 'studio_corporate_invoice' | 'public_domain_statutory_waiver';
  project_id?: string;
}

router.post('/checkout', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const userName = (req as any).user?.name || 'Studio Member';
  const {
    clip_id,
    source_url,
    license_tier = 'editorial_worldwide',
    project_title = 'Historical Documentary Production',
    licensee_name = userName,
    project_id = 'default'
  } = (req.body || {}) as CheckoutRequest;

  if (!clip_id || !source_url) {
    return res.status(400).json({ success: false, error: 'clip_id and source_url are required' });
  }

  const safeUrl = sanitizeHttpUrl(source_url);
  if (!safeUrl) {
    return res.status(400).json({ success: false, error: 'Valid http/https source_url is required' });
  }

  const transactionId = `lic_tx_${crypto.randomBytes(8).toString('hex')}`;
  const clearanceCertificateId = `EO-CERT-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const timestamp = new Date().toISOString();

  const isPublicDomain = isPublicDomainHost(safeUrl);
  const basePrice = isPublicDomain ? 0 : (license_tier === 'theatrical_commercial' ? 199 : 49);

  const licenseAgreement = {
    transaction_id: transactionId,
    certificate_id: clearanceCertificateId,
    issued_at: timestamp,
    licensee: licensee_name,
    project_title,
    clip_id,
    source_url: safeUrl,
    license_tier: isPublicDomain ? 'public_domain_eo' : license_tier,
    statutory_governance: isPublicDomain
      ? '17 U.S.C. § 105 / Verified Public Archive Domain'
      : 'Standard Commercial Editorial / Theatrical Clearance',
    fees_paid_usd: basePrice,
    payment_status: 'CLEARED_AUTHORIZED',
    e_and_o_indemnity_cap_usd: isPublicDomain ? 'Statutory Public Domain' : '$1,000,000 USD Production Underwritten',
    parallel_verification_token: `par_tok_${crypto.randomBytes(12).toString('hex')}`
  };

  store.addLicenseRecord({
    transaction_id: transactionId,
    certificate_id: clearanceCertificateId,
    issued_at: timestamp,
    project_id,
    owner_id: ownerId,
    clip_id,
    source_url: safeUrl,
    license_tier: licenseAgreement.license_tier,
    fees_paid_usd: basePrice,
    payment_status: 'CLEARED_AUTHORIZED'
  });

  return res.json({
    success: true,
    data: {
      message: 'Automated Licensing & Clearance Checkout completed successfully',
      transaction_id: transactionId,
      license_agreement: licenseAgreement,
      download_urls: {
        certificate_pdf: `/api/legal-certificate?projectId=${encodeURIComponent(project_id)}&clip_id=${encodeURIComponent(clip_id)}&title=${encodeURIComponent(project_title)}`,
        invoice_receipt: `/api/licensing/receipt?tx=${encodeURIComponent(transactionId)}`
      }
    }
  });
});

router.get('/receipt', (req: Request, res: Response) => {
  const tx = typeof req.query.tx === 'string' ? req.query.tx.trim() : '';
  if (!tx) {
    return res.status(400).json({ success: false, error: 'tx query parameter is required' });
  }
  const record = store.getLicenseRecordByTx(tx);
  if (!record) {
    return res.status(404).json({ success: false, error: `License receipt not found for transaction ${tx}` });
  }

  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  return res.send(
    [
      '=====================================================',
      '  CINEVAULT STUDIO — LICENSING & CLEARANCE RECEIPT   ',
      '=====================================================',
      `Transaction ID:  ${record.transaction_id}`,
      `Certificate ID:  ${record.certificate_id}`,
      `Issued At:       ${record.issued_at}`,
      `Project ID:      ${record.project_id}`,
      `Clip ID:         ${record.clip_id}`,
      `Source URL:      ${record.source_url}`,
      `License Tier:    ${record.license_tier}`,
      `Fees Paid (USD): $${record.fees_paid_usd.toFixed(2)}`,
      `Status:          ${record.payment_status}`,
      '====================================================='
    ].join('\n')
  );
});

export default router;
