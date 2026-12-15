import { Router, Request, Response } from 'express';
import { store } from '../store';
import { parallelClient } from '../parallel-client';
import { sanitizeHttpUrl } from '../utils/security';

const router = Router();

/**
 * GET /api/monitor
 * Returns all active monitor clip tracking items for the authenticated user
 */
router.get('/', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const monitors = store.getMonitoredClips(ownerId);
  return res.status(200).json({
    success: true,
    count: monitors.length,
    monitors
  });
});

/**
 * POST /api/monitor
 * Register a clip candidate with the Monitor API
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const ownerId = (req as any).user?.id || 'default';
    const { candidate, watch_for = 'Price or availability change' } = req.body || {};

    if (!candidate || !candidate.id || !candidate.source_url) {
      return res.status(400).json({
        error: 'Invalid request: "candidate" object with id and source_url is required.'
      });
    }

    const safeUrl = sanitizeHttpUrl(candidate.source_url);
    if (!safeUrl) {
      return res.status(400).json({ error: 'Invalid source_url scheme.' });
    }

    const parResponse = await parallelClient.monitorAdd(safeUrl, watch_for);
    const item = store.addMonitoredClip({ ...candidate, source_url: safeUrl }, watch_for, ownerId);

    return res.status(201).json({
      success: true,
      message: 'Clip registered with Monitor API',
      monitor_item: item,
      parallel_response: parResponse
    });
  } catch (err: any) {
    console.error('[Monitor] Registration error:', err);
    return res.status(500).json({
      error: 'Failed to register monitor with Parallel API',
      message: err.message || String(err)
    });
  }
});

/**
 * POST /api/monitor/check-updates
 * Triggers a live HTTP HEAD re-verification scan of monitored clip URLs
 */
router.post('/check-updates', async (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const { monitor_id } = req.body || {};
  const updated = await store.checkUpdatesLive(monitor_id, ownerId);

  return res.status(200).json({
    success: true,
    message: `Scanned and verified ${updated.length} monitored clip(s)`,
    updated_count: updated.length,
    monitors: store.getMonitoredClips(ownerId)
  });
});

/**
 * POST /api/monitor/simulate-alert
 * Updates monitor price state
 */
router.post('/simulate-alert', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const { monitor_id, new_price, note } = req.body || {};

  if (!monitor_id) {
    return res.status(400).json({ error: 'Missing monitor_id parameter' });
  }

  const existing = store.getMonitoredClips(ownerId).find((m) => m.id === monitor_id);
  if (!existing) {
    return res.status(404).json({ error: `Monitor ID ${monitor_id} not found` });
  }

  const updated = store.simulatePriceAlert(
    monitor_id,
    new_price || '$59.00 (Flash 25% Discount Detected)',
    note || 'Monitor detected price change on archive source listing.'
  );

  return res.status(200).json({
    success: true,
    message: 'Monitor alert processed',
    monitor_item: updated
  });
});

/**
 * DELETE /api/monitor/:id
 * Deletes a monitored clip entry
 */
router.delete('/:id', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const { id } = req.params;
  const deleted = store.deleteMonitoredClip(id, ownerId);
  if (!deleted) {
    return res.status(404).json({ error: `Monitor ID ${id} not found` });
  }
  return res.status(200).json({ success: true, deleted_id: id });
});

export default router;
