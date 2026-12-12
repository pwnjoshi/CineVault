import { Router, Request, Response } from 'express';
import { store, Candidate } from '../store';
import { parallelClient } from '../parallel-client';
import { syncBroadcaster } from '../sync-service';

const router = Router();

function smpteToFrames(tc: string | null | undefined, fps: number = 24): number {
  if (!tc) return 0;
  const parts = tc.split(':').map(Number);
  if (parts.length !== 4 || parts.some(isNaN)) return 0;
  const [hh, mm, ss, ff] = parts;
  return ((hh * 3600) + (mm * 60) + ss) * fps + ff;
}

function framesToSmpte(totalFrames: number, fps: number = 24): string {
  const safe = Math.max(0, Math.round(totalFrames));
  const ff = safe % fps;
  const totalSec = Math.floor(safe / fps);
  const ss = totalSec % 60;
  const mm = Math.floor(totalSec / 60) % 60;
  const hh = Math.floor(totalSec / 3600);
  return [hh, mm, ss, ff].map(n => String(n).padStart(2, '0')).join(':');
}

/**
 * GET /api/shortlist
 * Returns all saved shortlisted candidates for a project
 */
router.get('/', (req: Request, res: Response) => {
  const projectId = (req.query.projectId as string) || 'default';
  const shortlist = store.getShortlist(projectId);
  return res.status(200).json({
    success: true,
    project_id: projectId,
    count: shortlist.length,
    shortlist
  });
});

/**
 * POST /api/shortlist
 * Save a candidate to the project shortlist and auto-register with Parallel Monitor
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const candidate: Candidate = req.body;
    const projectId = (req.query.projectId as string) || candidate.project_id || 'default';

    if (!candidate || !candidate.id || !candidate.source_url) {
      return res.status(400).json({
        error: 'Invalid candidate payload: "id" and "source_url" are required.'
      });
    }

    const saved = store.addToShortlist(candidate, projectId);

    if (req.body.auto_monitor !== false) {
      try {
        await parallelClient.monitorAdd(candidate.source_url, 'Price or license terms change');
        store.addMonitoredClip(saved, 'Price or availability change');
      } catch (err) {
        console.warn('[Shortlist] Could not auto-register monitor:', err);
      }
    }

    // Real-time broadcast to all connected Premiere Pro panels and web workspaces
    syncBroadcaster.broadcast('shortlist_added', {
      project_id: projectId,
      candidate: saved,
      total_count: store.getShortlist(projectId).length,
      shortlist: store.getShortlist(projectId)
    });

    return res.status(201).json({
      success: true,
      message: 'Candidate added to project shortlist',
      candidate: saved
    });
  } catch (err: any) {
    console.error('[Shortlist] Error adding candidate:', err);
    return res.status(500).json({
      error: 'Failed to add candidate to shortlist',
      message: err.message || String(err)
    });
  }
});

/**
 * PATCH /api/shortlist/:id
 * Update timecodes, LUT preset, or aspect ratio on a shortlisted clip
 */
router.patch('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const projectId = (req.query.projectId as string) || req.body?.project_id || 'default';
  const updated = store.updateShortlistItem(id, req.body || {}, projectId);
  if (!updated) {
    return res.status(404).json({ error: `Candidate ${id} not found in project ${projectId}` });
  }
  syncBroadcaster.broadcast('shortlist_updated', {
    project_id: projectId,
    candidate: updated,
    shortlist: store.getShortlist(projectId)
  });
  return res.status(200).json({ success: true, candidate: updated });
});

/**
 * POST /api/shortlist/reorder
 * Reorders clips in a project bin so NLE exports match editorial sequence
 */
router.post('/reorder', (req: Request, res: Response) => {
  const { ordered_ids, project_id = 'default' } = req.body || {};
  if (!Array.isArray(ordered_ids)) {
    return res.status(400).json({ error: 'ordered_ids array is required' });
  }
  const reordered = store.reorderShortlist(ordered_ids, project_id);
  syncBroadcaster.broadcast('shortlist_reordered', {
    project_id,
    shortlist: reordered
  });
  return res.status(200).json({ success: true, shortlist: reordered });
});

/**
 * DELETE /api/shortlist/:id
 * Remove candidate from shortlist
 */
router.delete('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const projectId = (req.query.projectId as string) || 'default';
  const removed = store.removeFromShortlist(id, projectId);

  if (removed) {
    syncBroadcaster.broadcast('shortlist_removed', {
      project_id: projectId,
      removed_id: id,
      total_count: store.getShortlist(projectId).length,
      shortlist: store.getShortlist(projectId)
    });

    return res.status(200).json({
      success: true,
      message: `Candidate ${id} removed from shortlist`
    });
  } else {
    return res.status(404).json({
      error: `Candidate ${id} not found in shortlist`
    });
  }
});

/**
/**
 * ALL /api/shortlist/export
 * Formats shortlist for NLE import (supports both GET query and POST body):
 * - premiere_xml (Adobe Premiere Pro FCP XML)
 * - fcpxml (Final Cut Pro X / DaVinci Resolve)
 * - edl (Standard CMX 3600 Edit Decision List)
 * - csv (Spreadsheet)
 * - json (Structured metadata)
 */
router.all('/export', (req: Request, res: Response) => {
  const format = (req.query.format as string) || req.body?.format || 'json';
  const projectId = (req.query.projectId as string) || req.body?.projectId || 'default';
  const shortlist = store.getShortlist(projectId);

  // 1. CMX 3600 EDL Export
  if (format === 'edl') {
    let edl = `TITLE: CINEVAULT_ARCHIVAL_SHORTLIST\nFCM: NON-DROP FRAME\n\n`;
    let currentRecFrame = 86400; // 01:00:00:00 at 24fps
    shortlist.forEach((clip, idx) => {
      const eventNum = String(idx + 1).padStart(3, '0');
      const reel = `REEL${String(idx + 1).padStart(2, '0')}`;
      const tcIn = clip.timecode_in || '00:00:00:00';
      const tcOut = clip.timecode_out || '00:00:30:00';
      const inFrames = smpteToFrames(tcIn, 24);
      const outFrames = smpteToFrames(tcOut, 24);
      const durFrames = outFrames > inFrames ? (outFrames - inFrames) : 720;
      const recIn = framesToSmpte(currentRecFrame, 24);
      const recOut = framesToSmpte(currentRecFrame + durFrames, 24);
      currentRecFrame += durFrames;

      edl += `${eventNum}  ${reel}    V     C        ${tcIn} ${tcOut} ${recIn} ${recOut}\n`;
      edl += `* FROM CLIP NAME: ${clip.title}\n`;
      edl += `* SOURCE: ${clip.source_name} | RIGHTS: ${clip.license_scope || 'N/A'}\n`;
      edl += `* LUT: ${clip.lut_preset || 'Standard'} | ASPECT: ${clip.aspect_ratio || '16:9'}\n`;
      edl += `* PD RISK: ${clip.pd_claim.toUpperCase()} | PRICE: ${clip.price || 'N/A'}\n`;
      edl += `* URL: ${clip.source_url}\n\n`;
    });

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_shortlist.edl"');
    return res.send(edl);
  }

  // 2. Final Cut Pro X XML (FCPXML) for DaVinci Resolve / FCP
  if (format === 'fcpxml') {
    let fcpxml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.9">
  <resources>
    <format id="r1" name="FFVideoFormat1080p24" frameDuration="1001/24000s" width="1920" height="1080"/>
  </resources>
  <library>
    <event name="CineVault Archival Shortlist">
`;
    shortlist.forEach((clip, idx) => {
      const inF = smpteToFrames(clip.timecode_in || '00:00:00:00', 24);
      const outF = smpteToFrames(clip.timecode_out || '00:00:30:00', 24);
      const durF = outF > inF ? (outF - inF) : 720;
      fcpxml += `      <asset id="asset-${idx + 1}" name="${clip.title.replace(/[<&>]/g, '')}" src="${clip.source_url}" start="${inF}/24s" duration="${durF}/24s" format="r1">
        <metadata>
          <md key="com.apple.proapps.studio.comment" value="Source: ${clip.source_name} | In: ${clip.timecode_in || '00:00:00:00'} | Out: ${clip.timecode_out || '00:00:30:00'} | LUT: ${clip.lut_preset || 'Standard'} | Aspect: ${clip.aspect_ratio || '16:9'} | Rights: ${clip.license_scope} | PD: ${clip.pd_claim.toUpperCase()}"/>
        </metadata>
      </asset>
`;
    });
    fcpxml += `    </event>
  </library>
</fcpxml>`;

    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_shortlist.fcpxml"');
    return res.send(fcpxml);
  }

  // 3. Broadcast Archival Cue Sheet Export
  if (format === 'cuesheet') {
    const header = 'Cue_Number,Clip_Title,Repository,Source_URL,Timecode_In,Timecode_Out,Duration_Frames,Statutory_Basis,License_Fee,LUT_Preset\n';
    const rows = shortlist.map((c, idx) => {
      const tcIn = c.timecode_in || '00:00:00:00';
      const tcOut = c.timecode_out || '00:00:30:00';
      const inF = smpteToFrames(tcIn, 24);
      const outF = smpteToFrames(tcOut, 24);
      const durF = outF > inF ? (outF - inF) : 720;
      return `"${idx + 1}","${c.title.replace(/"/g, '""')}","${c.source_name}","${c.source_url}","${tcIn}","${tcOut}","${durF}","${c.clearance_details?.copyright_status || c.pd_claim}","${c.price || '$0.00'}","${c.lut_preset || 'standard'}"`;
    }).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_archival_cuesheet.csv"');
    return res.send(header + rows);
  }

  // 4. CSV Spreadsheet Export
  if (format === 'csv') {
    const header = 'ID,Title,Source,URL,Price,License,PD_Claim,Resolution,Era,Color,LUT_Preset,Aspect_Ratio,Timecode_In,Timecode_Out,Relevance,Provenance,E&O_Rating\n';
    const rows = shortlist.map(c => 
      `"${c.id}","${c.title.replace(/"/g, '""')}","${c.source_name}","${c.source_url}","${c.price || ''}","${c.license_scope || ''}","${c.pd_claim}","${c.resolution || ''}","${c.era || ''}","${c.color_profile || ''}","${c.lut_preset || 'Standard'}","${c.aspect_ratio || '16:9'}","${c.timecode_in || '00:00:00:00'}","${c.timecode_out || '00:00:30:00'}","${c.relevance_score}","${c.clearance_details?.provenance || ''}","${c.clearance_details?.eo_risk_rating || ''}"`
    ).join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_shortlist.csv"');
    return res.send(header + rows);
  }

  // 5. Adobe Premiere Pro XML Export
  if (format === 'premiere_xml' || format === 'xml') {
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="4">
  <project>
    <name>CineVault Shortlist (${projectId})</name>
    <children>
      <bin>
        <name>CineVault Archival Candidates</name>
        <children>
`;
    shortlist.forEach((clip, idx) => {
      const inF = smpteToFrames(clip.timecode_in || '00:00:00:00', 24);
      const outF = smpteToFrames(clip.timecode_out || '00:00:30:00', 24);
      const durF = outF > inF ? (outF - inF) : 1440;
      xml += `          <clip id="clip-${idx + 1}">
            <name>${clip.title.replace(/[<&>]/g, '')}</name>
            <duration>${durF}</duration>
            <in>${inF}</in>
            <out>${outF}</out>
            <rate><timebase>24</timebase></rate>
            <comments>
              <mastercomment1>Source: ${clip.source_name} | LUT: ${clip.lut_preset || 'Standard'}</mastercomment1>
              <mastercomment2>Aspect: ${clip.aspect_ratio || '16:9'} | In: ${clip.timecode_in || '00:00:00:00'} Out: ${clip.timecode_out || '00:00:30:00'}</mastercomment2>
              <mastercomment3>Price: ${clip.price || 'N/A'} | Rights: ${clip.license_scope || 'N/A'} | PD: ${clip.pd_claim.toUpperCase()}</mastercomment3>
              <mastercomment4>URL: ${clip.source_url}</mastercomment4>
            </comments>
            <logginginfo>
              <description>${(clip.notes || '').replace(/[<&>]/g, '')}</description>
              <scene>Archival</scene>
              <shottake>${idx + 1}</shottake>
            </logginginfo>
          </clip>
`;
    });
    xml += `        </children>
      </bin>
    </children>
  </project>
</xmeml>`;
    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_premiere_bin.xml"');
    return res.send(xml);
  }

  return res.status(200).json({
    success: true,
    format: 'json',
    count: shortlist.length,
    shortlist
  });
});

export default router;
