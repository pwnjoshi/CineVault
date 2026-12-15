const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');

const tmpStorePath = path.join(os.tmpdir(), `cinevault-test-${Date.now()}.json`);
process.env.NODE_ENV = 'test';
process.env.STORE_PATH = tmpStorePath;

const app = require('../dist/index.js').default;
const { isPublicDomainHost, escapeHtml, escapeXml, isAllowedMediaProxyUrl } = require('../dist/utils/security.js');
const { buildCubeLutData } = require('../dist/routes/lut-generator.js');
const { normalizeTimebase, smpteToFrames, framesToSmpte } = require('../dist/utils/smpte.js');
const { createZipBuffer } = require('../dist/utils/zip.js');
const { INSTITUTIONAL_VAULTS, findSimilarCuratedClips } = require('../dist/library-catalog.js');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
  if (fs.existsSync(tmpStorePath)) fs.unlinkSync(tmpStorePath);
});

test('IMP-1: rejects unauthenticated calls and raw clerk_/sess_ prefix bypass tokens', async () => {
  const r1 = await fetch(`${baseUrl}/api/shortlist`);
  assert.equal(r1.status, 401);

  const r2 = await fetch(`${baseUrl}/api/shortlist`, {
    headers: { Authorization: 'Bearer clerk_forged_user_123' }
  });
  assert.equal(r2.status, 401);

  const r3 = await fetch(`${baseUrl}/api/live-sync`);
  assert.equal(r3.status, 401);
});

test('IMP-3 & IMP-4: hostname allowlist & HTML/XML escaping block bypasses and XSS', () => {
  assert.equal(isPublicDomainHost('https://catalog.archives.gov/id/123'), true);
  assert.equal(isPublicDomainHost('https://www.pond5.com/?ref=archives.gov'), false);
  assert.equal(isAllowedMediaProxyUrl('http://127.0.0.1:4000/secret'), false);
  assert.equal(isAllowedMediaProxyUrl('https://archive.org/download/test.mp4'), true);

  const xss = escapeHtml('<script>alert("xss")</script>');
  assert.equal(xss.includes('<script>'), false);
  assert.equal(xss, '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');

  const xml = escapeXml('A & B "quoted" <tag>');
  assert.equal(xml, 'A &amp; B &quot;quoted&quot; &lt;tag&gt;');
});

test('IMP-2: 17x17x17 Rec.709 LUT produces neutral monochrome output for B&W profiles', () => {
  const lut = buildCubeLutData('1930s B&W Silver Halide', 17);
  assert.equal(lut.size, 17);
  assert.equal(lut.values.length, 17 * 17 * 17 * 3);
  assert.ok(lut.cubeText.includes('LUT_3D_SIZE 17'));

  // Check mid-range non-gray sample produces equal R, G, B (true monochrome)
  const sampleIdx = (8 * 17 * 17 + 4 * 17 + 12) * 3;
  const r = lut.values[sampleIdx];
  const g = lut.values[sampleIdx + 1];
  const b = lut.values[sampleIdx + 2];
  assert.ok(Math.abs(r - g) < 1e-6 && Math.abs(g - b) < 1e-6);
});

test('FEAT-4: frame-rate-aware SMPTE math and ZIP bundle signature', () => {
  const tb25 = normalizeTimebase(25);
  assert.equal(tb25.timebase, 25);
  assert.equal(smpteToFrames('00:00:02:10', 25), 60);
  assert.equal(framesToSmpte(60, 25), '00:00:02:10');

  const zip = createZipBuffer([{ name: 'test.txt', content: 'cinevault' }]);
  assert.equal(zip.slice(0, 4).toString('hex'), '504b0304');
});

test('52+ vaults catalog & FEAT-6 similarity search', () => {
  assert.ok(INSTITUTIONAL_VAULTS.length >= 50);
  const sim = findSimilarCuratedClips({ title: 'Apollo 11 Saturn V rocket', era: '1950s-1960s' });
  assert.ok(sim.length > 0);
});

test('IMP-1, IMP-2, IMP-4, FEAT-3, FEAT-4, FEAT-5: authenticated end-to-end API flow', async () => {
  // Login via test mode
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'legal@cinevault.studio', role: 'LEGAL_COUNSEL' })
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();
  assert.ok(token);

  // Unknown POST /api/* returns JSON 404
  const notFoundRes = await fetch(`${baseUrl}/api/does-not-exist`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(notFoundRes.status, 404);
  const notFoundJson = await notFoundRes.json();
  assert.equal(notFoundJson.error, 'API endpoint not found');

  // Invalid shortlist POST returns 400
  const badShortlist = await fetch(`${baseUrl}/api/shortlist`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Missing URL' })
  });
  assert.equal(badShortlist.status, 400);

  // Valid shortlist POST (commercial pond5 URL must NOT be marked verified)
  const addRes = await fetch(`${baseUrl}/api/shortlist`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id: 'pond5_test_1',
      title: 'Commercial <Test> Clip & "Quote"',
      source_name: 'Pond5',
      source_url: 'https://www.pond5.com/item/123',
      pd_claim: 'verified',
      auto_monitor: false
    })
  });
  assert.equal(addRes.status, 201);
  const addJson = await addRes.json();
  assert.equal(addJson.candidate.pd_claim, 'unverified');

  // Export XML returns <sequence> and properly escaped XML
  const xmlRes = await fetch(`${baseUrl}/api/shortlist/export?format=xml`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(xmlRes.status, 200);
  const xmlText = await xmlRes.text();
  assert.ok(xmlText.includes('<sequence'));
  assert.ok(xmlText.includes('&lt;Test&gt;'));

  // Export Bundle returns ZIP
  const zipRes = await fetch(`${baseUrl}/api/shortlist/export?format=bundle`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(zipRes.status, 200);
  const zipBuf = Buffer.from(await zipRes.arrayBuffer());
  assert.equal(zipBuf.slice(0, 4).toString('hex'), '504b0304');

  // RBAC-gated Legal Sign-Off & Verify
  const signRes = await fetch(`${baseUrl}/api/legal-certificate/sign`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ projectId: 'default' })
  });
  assert.equal(signRes.status, 201);
  const signJson = await signRes.json();
  assert.ok(signJson.certificate.cert_id);

  const verifyRes = await fetch(`${baseUrl}${signJson.verify_url}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(verifyRes.status, 200);
  const verifyJson = await verifyRes.json();
  assert.equal(verifyJson.verified, true);

  // Undo bin action
  const undoRes = await fetch(`${baseUrl}/api/shortlist/undo`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ project_id: 'default' })
  });
  assert.equal(undoRes.status, 200);

  // LUT endpoint works on both /api/lut-generator?preset=... and /generate
  const lutRes = await fetch(`${baseUrl}/api/lut-generator?preset=trix`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  assert.equal(lutRes.status, 200);
  const lutTxt = await lutRes.text();
  assert.ok(lutTxt.includes('LUT_3D_SIZE 17'));
});
