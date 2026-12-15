import { Router, Request, Response } from 'express';
import fetch from 'node-fetch';
import { isAllowedMediaProxyUrl } from '../utils/security';

const router = Router();

/**
 * GET /api/media/stream?url=...
 * SSRF-safe domain-allowlisted media stream/proxy with HTTP Range support & CORS headers
 * for WebGL2 3D LUT canvas grading and Adobe Premiere Pro UXP ingest.
 */
async function proxyMedia(req: Request, res: Response, asAttachment: boolean) {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
  if (!isAllowedMediaProxyUrl(rawUrl)) {
    return res.status(403).json({
      success: false,
      error: 'ForbiddenMediaHost',
      message: 'Media proxy only permits verified institutional archive and public-domain media hosts.'
    });
  }

  try {
    const headers: Record<string, string> = {};
    if (typeof req.headers.range === 'string') {
      headers['Range'] = req.headers.range;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    const upstream = await fetch(rawUrl, { headers, signal: controller.signal });
    clearTimeout(timer);

    if (!upstream.ok && upstream.status !== 206) {
      return res.status(upstream.status).json({
        success: false,
        error: 'UpstreamMediaError',
        status: upstream.status
      });
    }

    const contentType = upstream.headers.get('content-type') || 'video/mp4';
    const contentLength = upstream.headers.get('content-length');
    const contentRange = upstream.headers.get('content-range');
    const acceptRanges = upstream.headers.get('accept-ranges') || 'bytes';

    res.status(upstream.status);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', acceptRanges);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    if (contentRange) res.setHeader('Content-Range', contentRange);
    if (asAttachment) {
      const filename =
        (typeof req.query.filename === 'string' && req.query.filename.replace(/[^a-zA-Z0-9._-]/g, '_')) ||
        'cinevault_proxy.mp4';
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    }

    if (upstream.body) {
      upstream.body.pipe(res);
    } else {
      const buf = await upstream.buffer();
      res.send(buf);
    }
  } catch (err: any) {
    return res.status(502).json({
      success: false,
      error: 'MediaProxyFailed',
      message: err.message || 'Failed to stream upstream archival media'
    });
  }
}

router.get('/stream', (req: Request, res: Response) => proxyMedia(req, res, false));
router.get('/proxy', (req: Request, res: Response) => proxyMedia(req, res, true));

export default router;
