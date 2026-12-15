import { Router, Request, Response } from 'express';
import { store, Candidate } from '../store';
import { parallelClient } from '../parallel-client';
import { syncBroadcaster } from '../sync-service';
import { escapeXml, isPublicDomainHost, sanitizeHttpUrl } from '../utils/security';
import { framesToSmpte, normalizeTimebase, smpteToFrames } from '../utils/smpte';
import { createZipBuffer } from '../utils/zip';

const router = Router();

function buildEdl(shortlist: Candidate[], fps: number): string {
  const { timebase } = normalizeTimebase(fps);
  let edl = `TITLE: CINEVAULT_ARCHIVAL_SHORTLIST\nFCM: NON-DROP FRAME\n\n`;
  let currentRecFrame = 3600 * timebase; // 01:00:00:00
  shortlist.forEach((clip, idx) => {
    const eventNum = String(idx + 1).padStart(3, '0');
    const reel = `REEL${String(idx + 1).padStart(2, '0')}`;
    const tcIn = clip.timecode_in || '00:00:00:00';
    const tcOut = clip.timecode_out || '00:00:30:00';
    const inFrames = smpteToFrames(tcIn, timebase);
    const outFrames = smpteToFrames(tcOut, timebase);
    const durFrames = outFrames > inFrames ? outFrames - inFrames : 30 * timebase;
    const recIn = framesToSmpte(currentRecFrame, timebase);
    const recOut = framesToSmpte(currentRecFrame + durFrames, timebase);
    currentRecFrame += durFrames;

    edl += `${eventNum}  ${reel}    V     C        ${tcIn} ${tcOut} ${recIn} ${recOut}\n`;
    edl += `* FROM CLIP NAME: ${clip.title}\n`;
    edl += `* SOURCE: ${clip.source_name} | RIGHTS: ${clip.license_scope || 'N/A'}\n`;
    edl += `* LUT: ${clip.lut_preset || 'Standard'} | ASPECT: ${clip.aspect_ratio || '16:9'}\n`;
    edl += `* PD RISK: ${(clip.pd_claim || 'unverified').toUpperCase()} | PRICE: ${clip.price || 'N/A'}\n`;
    edl += `* URL: ${clip.source_url}\n\n`;
  });
  return edl;
}

function buildFcpxml(shortlist: Candidate[], projectId: string, fps: number): string {
  const { timebase, fcpFrameDuration } = normalizeTimebase(fps);
  let offsetFrames = 0;
  let assetsXml = '';
  let spineXml = '';

  shortlist.forEach((clip, idx) => {
    const inF = smpteToFrames(clip.timecode_in || '00:00:00:00', timebase);
    const outF = smpteToFrames(clip.timecode_out || '00:00:30:00', timebase);
    const durF = outF > inF ? outF - inF : 30 * timebase;
    const safeTitle = escapeXml(clip.title);
    const safeUrl = escapeXml(clip.source_url);
    const metaComment = escapeXml(
      `Source: ${clip.source_name} | In: ${clip.timecode_in || '00:00:00:00'} | Out: ${clip.timecode_out || '00:00:30:00'} | LUT: ${clip.lut_preset || 'Standard'} | Aspect: ${clip.aspect_ratio || '16:9'} | Rights: ${clip.license_scope || 'N/A'} | PD: ${(clip.pd_claim || 'unverified').toUpperCase()}`
    );

    assetsXml += `    <asset id="asset-${idx + 1}" name="${safeTitle}" src="${safeUrl}" start="0/${timebase}s" duration="${Math.max(outF, durF)}/${timebase}s" hasVideo="1" format="r1">
      <metadata>
        <md key="com.apple.proapps.studio.comment" value="${metaComment}"/>
      </metadata>
    </asset>\n`;

    spineXml += `            <asset-clip name="${safeTitle}" ref="asset-${idx + 1}" offset="${offsetFrames}/${timebase}s" start="${inF}/${timebase}s" duration="${durF}/${timebase}s" tcFormat="NDF"/>\n`;
    offsetFrames += durF;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE fcpxml>
<fcpxml version="1.9">
  <resources>
    <format id="r1" name="FFVideoFormat1080p${timebase}" frameDuration="${fcpFrameDuration}" width="1920" height="1080"/>
${assetsXml}  </resources>
  <library>
    <event name="${escapeXml(`CineVault (${projectId})`)}">
      <project name="${escapeXml(`CineVault Sequence (${projectId})`)}">
        <sequence format="r1" duration="${offsetFrames}/${timebase}s" tcStart="0/${timebase}s" tcFormat="NDF">
          <spine>
${spineXml}          </spine>
        </sequence>
      </project>
    </event>
  </library>
</fcpxml>`;
}

function buildPremiereXmeml(shortlist: Candidate[], projectId: string, fps: number): string {
  const { timebase, ntsc } = normalizeTimebase(fps);
  let cursor = 0;
  let videoItems = '';
  let binClips = '';

  shortlist.forEach((clip, idx) => {
    const inF = smpteToFrames(clip.timecode_in || '00:00:00:00', timebase);
    const outF = smpteToFrames(clip.timecode_out || '00:00:30:00', timebase);
    const durF = outF > inF ? outF - inF : 30 * timebase;
    const startF = cursor;
    const endF = cursor + durF;
    cursor = endF;

    const safeTitle = escapeXml(clip.title);
    const safeSource = escapeXml(clip.source_name);
    const safeLut = escapeXml(clip.lut_preset || 'Standard');
    const safeAspect = escapeXml(clip.aspect_ratio || '16:9');
    const safeIn = escapeXml(clip.timecode_in || '00:00:00:00');
    const safeOut = escapeXml(clip.timecode_out || '00:00:30:00');
    const safePrice = escapeXml(clip.price || 'N/A');
    const safeScope = escapeXml(clip.license_scope || 'N/A');
    const safePd = escapeXml((clip.pd_claim || 'unverified').toUpperCase());
    const safeUrl = escapeXml(clip.source_url);
    const safeNotes = escapeXml(clip.notes || '');

    videoItems += `            <clipitem id="clipitem-${idx + 1}">
              <name>${safeTitle}</name>
              <duration>${durF}</duration>
              <rate><timebase>${timebase}</timebase><ntsc>${ntsc ? 'TRUE' : 'FALSE'}</ntsc></rate>
              <start>${startF}</start>
              <end>${endF}</end>
              <in>${inF}</in>
              <out>${outF}</out>
              <file id="file-${idx + 1}">
                <name>${safeTitle}</name>
                <pathurl>${safeUrl}</pathurl>
                <rate><timebase>${timebase}</timebase><ntsc>${ntsc ? 'TRUE' : 'FALSE'}</ntsc></rate>
                <duration>${Math.max(outF, durF)}</duration>
              </file>
              <comments>
                <mastercomment1>Source: ${safeSource} | LUT: ${safeLut}</mastercomment1>
                <mastercomment2>Aspect: ${safeAspect} | In: ${safeIn} Out: ${safeOut}</mastercomment2>
                <mastercomment3>Price: ${safePrice} | Rights: ${safeScope} | PD: ${safePd}</mastercomment3>
                <mastercomment4>URL: ${safeUrl}</mastercomment4>
              </comments>
            </clipitem>\n`;

    binClips += `          <clip id="clip-${idx + 1}">
            <name>${safeTitle}</name>
            <duration>${durF}</duration>
            <in>${inF}</in>
            <out>${outF}</out>
            <rate><timebase>${timebase}</timebase><ntsc>${ntsc ? 'TRUE' : 'FALSE'}</ntsc></rate>
            <logginginfo>
              <description>${safeNotes}</description>
              <scene>Archival</scene>
              <shottake>${idx + 1}</shottake>
            </logginginfo>
          </clip>\n`;
  });

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="4">
  <project>
    <name>${escapeXml(`CineVault Studio (${projectId})`)}</name>
    <children>
      <sequence id="seq-${escapeXml(projectId)}">
        <name>${escapeXml(`CineVault Assembly (${projectId})`)}</name>
        <duration>${cursor}</duration>
        <rate><timebase>${timebase}</timebase><ntsc>${ntsc ? 'TRUE' : 'FALSE'}</ntsc></rate>
        <media>
          <video>
            <track>
${videoItems}            </track>
          </video>
          <audio>
            <track/>
          </audio>
        </media>
      </sequence>
      <bin>
        <name>CineVault Archival Candidates</name>
        <children>
${binClips}        </children>
      </bin>
    </children>
  </project>
</xmeml>`;
}

function buildCueSheetCsv(shortlist: Candidate[], fps: number): string {
  const { timebase } = normalizeTimebase(fps);
  const header = 'Cue_Number,Clip_Title,Repository,Source_URL,Timecode_In,Timecode_Out,Duration_Frames,Statutory_Basis,License_Fee,LUT_Preset\n';
  const rows = shortlist
    .map((c, idx) => {
      const tcIn = c.timecode_in || '00:00:00:00';
      const tcOut = c.timecode_out || '00:00:30:00';
      const inF = smpteToFrames(tcIn, timebase);
      const outF = smpteToFrames(tcOut, timebase);
      const durF = outF > inF ? outF - inF : 30 * timebase;
      const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      return [
        esc(idx + 1),
        esc(c.title),
        esc(c.source_name),
        esc(c.source_url),
        esc(tcIn),
        esc(tcOut),
        esc(durF),
        esc(c.clearance_details?.copyright_status || c.pd_claim),
        esc(c.price || '$0.00'),
        esc(c.lut_preset || 'standard')
      ].join(',');
    })
    .join('\n');
  return header + rows;
}

/**
 * GET /api/shortlist
 * Returns all saved shortlisted candidates for a project
 */
router.get('/', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const projectId = (req.query.projectId as string) || 'default';
  const shortlist = store.getShortlist(projectId, ownerId);
  return res.status(200).json({
    success: true,
    project_id: projectId,
    count: shortlist.length,
    can_undo: store.hasBinUndo(projectId, ownerId),
    shortlist
  });
});

/**
 * POST /api/shortlist
 * Save a validated candidate to the project shortlist
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const ownerId = (req as any).user?.id || 'default';
    const body = req.body || {};
    const projectId = (req.query.projectId as string) || body.project_id || 'default';

    if (!body || typeof body.id !== 'string' || !body.id.trim() || typeof body.source_url !== 'string') {
      return res.status(400).json({
        error: 'Invalid candidate payload: "id" and "source_url" are required.'
      });
    }

    const safeUrl = sanitizeHttpUrl(body.source_url);
    if (!safeUrl) {
      return res.status(400).json({
        error: 'Invalid candidate payload: "source_url" must be a valid http(s) URL.'
      });
    }

    const pdClaim: Candidate['pd_claim'] =
      body.pd_claim === 'verified' && isPublicDomainHost(safeUrl)
        ? 'verified'
        : body.pd_claim === 'not_claimed'
          ? 'not_claimed'
          : isPublicDomainHost(safeUrl)
            ? 'verified'
            : 'unverified';

    const candidate: Candidate = {
      id: body.id.trim(),
      project_id: projectId,
      owner_id: ownerId,
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Archival Asset',
      source_name: typeof body.source_name === 'string' ? body.source_name : 'Unknown Repository',
      source_url: safeUrl,
      thumbnail_url: sanitizeHttpUrl(body.thumbnail_url) || null,
      preview_video_url: sanitizeHttpUrl(body.preview_video_url) || null,
      embed_url: sanitizeHttpUrl(body.embed_url) || null,
      price: typeof body.price === 'string' ? body.price : pdClaim === 'verified' ? '$0.00 (Public Domain)' : 'Check Source',
      price_numeric: typeof body.price_numeric === 'number' ? body.price_numeric : pdClaim === 'verified' ? 0 : null,
      license_scope: typeof body.license_scope === 'string' ? body.license_scope : 'Verification Required',
      resolution: typeof body.resolution === 'string' ? body.resolution : null,
      color_profile: typeof body.color_profile === 'string' ? body.color_profile : null,
      era: typeof body.era === 'string' ? body.era : null,
      duration: typeof body.duration === 'string' ? body.duration : null,
      duration_seconds: typeof body.duration_seconds === 'number' ? body.duration_seconds : null,
      timecode_in: typeof body.timecode_in === 'string' ? body.timecode_in : null,
      timecode_out: typeof body.timecode_out === 'string' ? body.timecode_out : null,
      lut_preset: typeof body.lut_preset === 'string' ? body.lut_preset : null,
      aspect_ratio: typeof body.aspect_ratio === 'string' ? body.aspect_ratio : null,
      pd_claim: pdClaim,
      relevance_score: typeof body.relevance_score === 'number' ? body.relevance_score : 0.85,
      notes: typeof body.notes === 'string' ? body.notes : '',
      clearance_details: body.clearance_details
    };

    const saved = store.addToShortlist(candidate, projectId, ownerId);

    if (body.auto_monitor !== false) {
      try {
        await parallelClient.monitorAdd(safeUrl, 'Price or license terms change');
        store.addMonitoredClip(saved, 'Price or availability change', ownerId);
      } catch (err) {
        console.warn('[Shortlist] Could not auto-register monitor:', err);
      }
    }

    const updatedList = store.getShortlist(projectId, ownerId);
    syncBroadcaster.broadcast('shortlist_added', {
      project_id: projectId,
      owner_id: ownerId,
      candidate: saved,
      total_count: updatedList.length,
      shortlist: updatedList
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
 * POST /api/shortlist/undo
 * Restores the previous bin snapshot for the project (FEAT-3)
 */
router.post('/undo', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const projectId = (req.body?.project_id as string) || (req.query.projectId as string) || 'default';
  const restored = store.undoLastBinSnapshot(projectId, ownerId);
  if (!restored) {
    return res.status(400).json({ success: false, error: 'Nothing to undo in this project bin.' });
  }
  syncBroadcaster.broadcast('shortlist_reordered', {
    project_id: projectId,
    owner_id: ownerId,
    shortlist: restored
  });
  return res.status(200).json({
    success: true,
    project_id: projectId,
    shortlist: restored,
    can_undo: store.hasBinUndo(projectId, ownerId)
  });
});

/**
 * PATCH /api/shortlist/:id
 * Allowlisted updates for timecodes, LUT preset, aspect ratio, or notes
 */
router.patch('/:id', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const { id } = req.params;
  const projectId = (req.query.projectId as string) || req.body?.project_id || 'default';
  const body = req.body || {};

  const allowedPatch: Partial<Candidate> = {};
  if (typeof body.timecode_in === 'string') allowedPatch.timecode_in = body.timecode_in;
  if (typeof body.timecode_out === 'string') allowedPatch.timecode_out = body.timecode_out;
  if (typeof body.lut_preset === 'string') allowedPatch.lut_preset = body.lut_preset;
  if (typeof body.aspect_ratio === 'string') allowedPatch.aspect_ratio = body.aspect_ratio;
  if (typeof body.notes === 'string') allowedPatch.notes = body.notes;
  if (typeof body.duration === 'string') allowedPatch.duration = body.duration;
  if (typeof body.duration_seconds === 'number') allowedPatch.duration_seconds = body.duration_seconds;

  const updated = store.updateShortlistItem(id, allowedPatch, projectId, ownerId);
  if (!updated) {
    return res.status(404).json({ error: `Candidate ${id} not found in project ${projectId}` });
  }
  syncBroadcaster.broadcast('shortlist_updated', {
    project_id: projectId,
    owner_id: ownerId,
    candidate: updated,
    shortlist: store.getShortlist(projectId, ownerId)
  });
  return res.status(200).json({ success: true, candidate: updated });
});

/**
 * POST /api/shortlist/reorder
 * Reorders clips in a project bin so NLE exports match editorial sequence
 */
router.post('/reorder', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const { ordered_ids, project_id = 'default' } = req.body || {};
  if (!Array.isArray(ordered_ids)) {
    return res.status(400).json({ error: 'ordered_ids array is required' });
  }
  const reordered = store.reorderShortlist(ordered_ids, project_id, ownerId);
  syncBroadcaster.broadcast('shortlist_reordered', {
    project_id,
    owner_id: ownerId,
    shortlist: reordered
  });
  return res.status(200).json({ success: true, shortlist: reordered });
});

/**
 * DELETE /api/shortlist/:id
 * Remove candidate from shortlist
 */
router.delete('/:id', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const { id } = req.params;
  const projectId = (req.query.projectId as string) || 'default';
  const removed = store.removeFromShortlist(id, projectId, ownerId);

  if (removed) {
    const updatedList = store.getShortlist(projectId, ownerId);
    syncBroadcaster.broadcast('shortlist_removed', {
      project_id: projectId,
      owner_id: ownerId,
      removed_id: id,
      total_count: updatedList.length,
      shortlist: updatedList
    });

    return res.status(200).json({
      success: true,
      message: `Candidate ${id} removed from shortlist`
    });
  }
  return res.status(404).json({
    error: `Candidate ${id} not found in shortlist`
  });
});

/**
 * ALL /api/shortlist/export
 * Supports: premiere_xml/xml, fcpxml, edl, cuesheet, csv, bundle (.zip), json
 */
router.all('/export', (req: Request, res: Response) => {
  const ownerId = (req as any).user?.id || 'default';
  const format = (req.query.format as string) || req.body?.format || 'json';
  const projectId = (req.query.projectId as string) || req.body?.projectId || 'default';
  const shortlist = store.getShortlist(projectId, ownerId);
  const proj = store.getProject(projectId, ownerId);
  const fps = proj?.frame_rate || 24;

  if (format === 'edl') {
    const edl = buildEdl(shortlist, fps);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_shortlist.edl"');
    return res.send(edl);
  }

  if (format === 'fcpxml') {
    const fcpxml = buildFcpxml(shortlist, projectId, fps);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_shortlist.fcpxml"');
    return res.send(fcpxml);
  }

  if (format === 'cuesheet') {
    const csv = buildCueSheetCsv(shortlist, fps);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_archival_cuesheet.csv"');
    return res.send(csv);
  }

  if (format === 'csv') {
    const header =
      'ID,Title,Source,URL,Price,License,PD_Claim,Resolution,Era,Color,LUT_Preset,Aspect_Ratio,Timecode_In,Timecode_Out,Relevance,Provenance,E&O_Rating\n';
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = shortlist
      .map((c) =>
        [
          esc(c.id),
          esc(c.title),
          esc(c.source_name),
          esc(c.source_url),
          esc(c.price || ''),
          esc(c.license_scope || ''),
          esc(c.pd_claim),
          esc(c.resolution || ''),
          esc(c.era || ''),
          esc(c.color_profile || ''),
          esc(c.lut_preset || 'Standard'),
          esc(c.aspect_ratio || '16:9'),
          esc(c.timecode_in || '00:00:00:00'),
          esc(c.timecode_out || '00:00:30:00'),
          esc(c.relevance_score),
          esc(c.clearance_details?.provenance || ''),
          esc(c.clearance_details?.eo_risk_rating || '')
        ].join(',')
      )
      .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_shortlist.csv"');
    return res.send(header + rows);
  }

  if (format === 'premiere_xml' || format === 'xml') {
    const xml = buildPremiereXmeml(shortlist, projectId, fps);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_premiere_sequence.xml"');
    return res.send(xml);
  }

  if (format === 'bundle') {
    const zipBuffer = createZipBuffer([
      { name: 'cinevault_premiere_sequence.xml', content: buildPremiereXmeml(shortlist, projectId, fps) },
      { name: 'cinevault_timeline.fcpxml', content: buildFcpxml(shortlist, projectId, fps) },
      { name: 'cinevault_timeline.edl', content: buildEdl(shortlist, fps) },
      { name: 'cinevault_cuesheet.csv', content: buildCueSheetCsv(shortlist, fps) },
      {
        name: 'chain_of_title_manifest.json',
        content: JSON.stringify(
          {
            project_id: projectId,
            frame_rate: fps,
            exported_at: new Date().toISOString(),
            clips: shortlist
          },
          null,
          2
        )
      }
    ]);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="cinevault_bundle_${projectId}.zip"`);
    return res.send(zipBuffer);
  }

  return res.status(200).json({
    success: true,
    format: 'json',
    frame_rate: fps,
    count: shortlist.length,
    shortlist
  });
});

export default router;
