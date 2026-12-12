import { Router, Request, Response } from 'express';
import { geminiAgentClient } from '../gemini-agent-client';

const router = Router();

/**
 * POST /api/audio-to-timeline
 * Processes voiceover audio transcripts or MP3 narration metadata,
 * extracts phrase timestamps, and automatically sources aligned B-roll archival clips.
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { voiceover_text, audio_name } = req.body;

    const textToProcess = voiceover_text || `
      [00:00:00 - 00:00:08] The roar of the Saturn V engines shook the launchpad as Apollo 11 ascended into the Florida sky.
      [00:00:08 - 00:00:18] Inside Detroit auto assembly plants, thousands of steel workers forged the backbone of industrial America.
      [00:00:18 - 00:00:30] Neon lights illuminated the bustling streets of Shibuya as 1980s retro technology began transforming global cities.
    `;

    console.log('[AudioToTimeline] Processing voiceover B-roll alignment for:', audio_name || 'Voiceover Track');

    // Parse [HH:MM:SS - HH:MM:SS] timestamped voiceover cues if present
    const lines = String(textToProcess)
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(Boolean);

    const cueRegex = /^\[(\d{2}:\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2}:\d{2})\]\s*(.+)$/;
    const parsedCues = lines.map(l => l.match(cueRegex)).filter(Boolean) as RegExpMatchArray[];

    if (parsedCues.length > 0) {
      const scenes = await Promise.all(
        parsedCues.map(async (m, idx) => {
          const startTc = `${m[1]}:00`;
          const endTc = `${m[2]}:00`;
          const narration = m[3].trim();
          const searchRes = await geminiAgentClient.orchestrateShotSearch(narration);
          return {
            scene_number: idx + 1,
            heading: `VOICEOVER CUE ${idx + 1}`,
            narration,
            timecode_start: startTc,
            timecode_end: endTc,
            visual_search_query: narration,
            candidates: searchRes.candidates.slice(0, 3)
          };
        })
      );

      return res.status(200).json({
        success: true,
        audio_title: audio_name || 'Voiceover Narration B-Roll Sequence',
        total_duration_formatted: scenes[scenes.length - 1]?.timecode_end || '00:00:30:00',
        scenes
      });
    }

    // Fallback to script deconstructor for un-timestamped narration prose
    const result = await geminiAgentClient.deconstructScriptToScenes(textToProcess);

    return res.status(200).json({
      success: true,
      audio_title: audio_name || 'Voiceover Narration B-Roll Sequence',
      total_duration_formatted: result.total_duration_formatted,
      scenes: result.scenes
    });
  } catch (err: any) {
    console.error('[AudioToTimeline] Error:', err);
    return res.status(500).json({ error: 'Failed to process voiceover audio', message: err.message || String(err) });
  }
});

export default router;
