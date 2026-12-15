import { Router, Request, Response } from 'express';
import { geminiAgentClient } from '../gemini-agent-client';
import { findSimilarCuratedClips } from '../library-catalog';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  try {
    const { image_base64, prompt_hint } = req.body || {};
    if (!image_base64 || typeof image_base64 !== 'string') {
      return res.status(400).json({ error: 'image_base64 is required (as a base64-encoded string).' });
    }

    console.log('[ImageSearch] Processing visual moodboard image analysis');
    const result = await geminiAgentClient.analyzeMoodboardImage(image_base64, prompt_hint || '');

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (err: any) {
    console.error('[ImageSearch] Error:', err);
    return res.status(500).json({ error: 'Failed to process image search', message: err.message || String(err) });
  }
});

/**
 * POST /api/image-search/similar
 * Finds visually & thematically similar archival shots (FEAT-6)
 */
router.post('/similar', (req: Request, res: Response) => {
  const { id, title, era, color_profile, notes, tags } = req.body || {};
  if (!title && !notes && !Array.isArray(tags)) {
    return res.status(400).json({ error: 'At least title, notes, or tags is required to find similar shots.' });
  }

  const matches = findSimilarCuratedClips({ title, era, color_profile, notes, tags }, id, 6);
  const candidates = matches.map((m) => ({
    id: m.id,
    title: m.title,
    source_name: m.source,
    source_url: m.url,
    thumbnail_url: m.thumbnail || null,
    preview_video_url: m.preview_video_url || null,
    price: m.price,
    license_scope: m.license_scope,
    resolution: m.resolution,
    color_profile: m.color_profile || 'Archival',
    era: m.era || 'Archival',
    duration: m.duration,
    pd_claim: m.pd_claim,
    relevance_score: m.score || 0.85,
    notes: m.excerpt
  }));

  return res.status(200).json({
    success: true,
    count: candidates.length,
    candidates
  });
});

export default router;
