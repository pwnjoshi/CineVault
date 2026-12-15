const PD_HOST_SUFFIXES = [
  'archives.gov',
  'loc.gov',
  'nasa.gov',
  'archive.org',
  'commons.wikimedia.org',
  'noaa.gov',
  'usgs.gov',
  'dvidshub.net',
  'nps.gov',
  'nist.gov',
  'nsf.gov',
  'fnal.gov',
  'nlm.nih.gov',
  'si.edu',
  'esa.int',
  'eso.org',
  'cds.cern.ch',
  'openverse.org'
];

const MEDIA_PROXY_HOST_SUFFIXES = [
  ...PD_HOST_SUFFIXES,
  'us.archive.org',
  'upload.wikimedia.org',
  'images-assets.nasa.gov',
  'commondatastorage.googleapis.com'
];

export function escapeHtml(value: unknown): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value: unknown): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function sanitizeHttpUrl(rawUrl: unknown, fallback: string = ''): string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return fallback;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function matchesDomainSuffix(hostname: string, suffixes: string[]): boolean {
  const host = hostname.toLowerCase();
  return suffixes.some((suffix) => host === suffix || host.endsWith('.' + suffix));
}

export function isPublicDomainHost(rawUrl: unknown): boolean {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    return matchesDomainSuffix(parsed.hostname, PD_HOST_SUFFIXES);
  } catch {
    return false;
  }
}

export function isPrivateOrLocalHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h === '127.0.0.1' ||
    h === '::1' ||
    h === '0.0.0.0' ||
    h.endsWith('.local') ||
    h.endsWith('.internal')
  ) {
    return true;
  }
  if (/^(10\.|192\.168\.|169\.254\.|127\.)/.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(h)) return true;
  return false;
}

export function isAllowedMediaProxyUrl(rawUrl: unknown): boolean {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (isPrivateOrLocalHostname(parsed.hostname)) return false;
    return matchesDomainSuffix(parsed.hostname, MEDIA_PROXY_HOST_SUFFIXES);
  } catch {
    return false;
  }
}
