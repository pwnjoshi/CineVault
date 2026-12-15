import { Router, Request, Response } from 'express';
import { geminiAgentClient } from '../gemini-agent-client';
import { escapeXml } from '../utils/security';
import { framesToSmpte, normalizeTimebase, smpteToFrames } from '../utils/smpte';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  try {
    const script_text = req.body?.script_text || req.body?.screenplay_excerpt;
    if (!script_text || typeof script_text !== 'string' || script_text.trim().length < 5) {
      return res.status(400).json({ error: 'script_text is required.' });
    }

    console.log('[ScriptToTimeline] Processing script length:', script_text.length);
    const result = await geminiAgentClient.deconstructScriptToScenes(script_text);

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (err: any) {
    console.error('[ScriptToTimeline] Error:', err);
    return res.status(500).json({ error: 'Failed to process script', message: err.message || String(err) });
  }
});

/**
 * POST /api/script-to-timeline/export
 * Exports generated Script Breakdown scenes as Premiere XML (<sequence>) or CMX 3600 EDL
 */
router.post('/export', (req: Request, res: Response) => {
  const scenes = Array.isArray(req.body?.scenes) ? req.body.scenes : [];
  const format = (req.body?.format as string) || 'premiere_xml';
  const fps = Number(req.body?.frame_rate) || 24;
  const { timebase, ntsc } = normalizeTimebase(fps);

  if (scenes.length === 0) {
    return res.status(400).json({ error: 'scenes array is required for script export.' });
  }

  if (format === 'edl') {
    let edl = `TITLE: CINEVAULT_SCRIPT_TIMELINE\nFCM: NON-DROP FRAME\n\n`;
    let recFrame = 3600 * timebase;
    scenes.forEach((scene: any, idx: number) => {
      const candidate = scene.selected_candidate || scene.candidates?.[0];
      const durSec = Number(scene.duration_seconds) || 15;
      const durF = Math.max(timebase, Math.round(durSec * timebase));
      const srcIn = candidate?.timecode_in || '00:00:00:00';
      const srcInF = smpteToFrames(srcIn, timebase);
      const srcOut = framesToSmpte(srcInF + durF, timebase);
      const recIn = framesToSmpte(recFrame, timebase);
      const recOut = framesToSmpte(recFrame + durF, timebase);
      recFrame += durF;

      const eventNum = String(idx + 1).padStart(3, '0');
      const reel = `SCN${String(idx + 1).padStart(2, '0')}`;
      edl += `${eventNum}  ${reel}    V     C        ${srcIn} ${srcOut} ${recIn} ${recOut}\n`;
      edl += `* FROM CLIP NAME: ${candidate?.title || scene.shot_cue || `Scene ${idx + 1}`}\n`;
      edl += `* SCRIPT BEAT: ${(scene.script_line || '').substring(0, 120)}\n`;
      if (candidate?.source_url) edl += `* URL: ${candidate.source_url}\n`;
      edl += `\n`;
    });

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cinevault_script_timeline.edl"');
    return res.send(edl);
  }

  let cursor = 0;
  let videoItems = '';
  scenes.forEach((scene: any, idx: number) => {
    const candidate = scene.selected_candidate || scene.candidates?.[0];
    const durSec = Number(scene.duration_seconds) || 15;
    const durF = Math.max(timebase, Math.round(durSec * timebase));
    const startF = cursor;
    const endF = cursor + durF;
    cursor = endF;

    const title = escapeXml(candidate?.title || scene.shot_cue || `Scene ${idx + 1}`);
    const url = escapeXml(candidate?.source_url || '');
    const cue = escapeXml(scene.shot_cue || '');
    const line = escapeXml(scene.script_line || '');

    videoItems += `            <clipitem id="script-clip-${idx + 1}">
              <name>${title}</name>
              <duration>${durF}</duration>
              <rate><timebase>${timebase}</timebase><ntsc>${ntsc ? 'TRUE' : 'FALSE'}</ntsc></rate>
              <start>${startF}</start>
              <end>${endF}</end>
              <in>0</in>
              <out>${durF}</out>
              ${url ? `<file id="script-file-${idx + 1}"><name>${title}</name><pathurl>${url}</pathurl></file>` : ''}
              <comments>
                <mastercomment1>Scene ${idx + 1} Cue: ${cue}</mastercomment1>
                <mastercomment2>Narration: ${line}</mastercomment2>
              </comments>
            </clipitem>\n`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="4">
  <project>
    <name>CineVault Script Breakdown Sequence</name>
    <children>
      <sequence id="seq-script-breakdown">
        <name>CineVault Script Assembly</name>
        <duration>${cursor}</duration>
        <rate><timebase>${timebase}</timebase><ntsc>${ntsc ? 'TRUE' : 'FALSE'}</ntsc></rate>
        <media>
          <video>
            <track>
${videoItems}            </track>
          </video>
          <audio><track/></audio>
        </media>
      </sequence>
    </children>
  </project>
</xmeml>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="cinevault_script_sequence.xml"');
  return res.send(xml);
});

export default router;
