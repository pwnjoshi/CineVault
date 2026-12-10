import { Router, Request, Response } from 'express';
import { store } from '../store';

const router = Router();

/**
 * GET /api/projects
 * Lists all production workspaces/projects
 */
router.get('/', (req: Request, res: Response) => {
  const projects = store.getProjects().map(p => ({
    ...p,
    clip_count: store.getShortlist(p.id).length
  }));
  return res.status(200).json({
    success: true,
    count: projects.length,
    projects
  });
});

/**
 * POST /api/projects
 * Creates a new production workspace/project
 */
router.post('/', (req: Request, res: Response) => {
  const { name, client, frame_rate } = req.body || {};
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Project name is required.' });
  }
  const proj = store.createProject(name, client, Number(frame_rate) || 24);
  return res.status(201).json({
    success: true,
    project: { ...proj, clip_count: 0 }
  });
});

/**
 * DELETE /api/projects/:id
 * Deletes a non-default production workspace
 */
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  if (id === 'default') {
    return res.status(400).json({ error: 'Cannot delete the default production workspace.' });
  }
  const deleted = store.deleteProject(id);
  if (!deleted) {
    return res.status(404).json({ error: `Project ${id} not found.` });
  }
  return res.status(200).json({ success: true, deleted_id: id });
});

export default router;
