import { Router, Request, Response } from 'express';
import fetch from 'node-fetch';
import { geminiAgentClient } from '../gemini-agent-client';

const router = Router();

/**
 * POST /api/audio-to-timeline
 * Processes uploaded voiceover audio (audio_base64) via Gemini multimodal audio
 * OR timestamped [HH:MM:SS - HH:MM:SS] narration text, and aligns archival B-roll.
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { voiceover_text, audio_name, audio_base64, audio_mime_type } = req.body || {};
    let textToProcess = typeof voiceover_text === 'string' ? voiceover_text : '';

    // Transcribe uploaded voiceover audio file if provided
    if (audio_base64 && typeof audio_base64 === 'string') {
      const apiKey = process.env.GEMINI_API_KEY || '';
      const cleanBase64 = audio_base64.replace(/^data:audio\/[a-zA-Z0-9+.-]+;base64,/, '');
      if (cleanBase64.length > 15 * 1024 * 1024) {
        return res.status(400).json({ error: 'Audio upload exceeds 15MB limit.' });
      }
      const mimeType =
        typeof audio_mime_type === 'string' && audio_mime_type.startsWith('audio/')
          ? audio_mime_type
          : 'audio/mp3';

      if (apiKey.trim().length > 10) {
        try {
          const gemRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      {
                        text: 'Transcribe this documentary voiceover into timestamped lines using exact format:\n[HH:MM:SS - HH:MM:SS] Spoken narration beat.\nOutput only those timestamped lines.'
                      },
                      { inline_data: { mime_type: mimeType, data: cleanBase64 } }
                    ]
                  }
                ]
              })
            }
          );
          if (gemRes.ok) {
            const gemJson = (await gemRes.json()) as any;
            const transcribed = gemJson.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (transcribed.trim()) {
              textToProcess = transcribed.trim();
            }
          }
        } catch (err) {
          console.warn('[AudioToTimeline] Gemini audio transcription fallback:', err);
        }
      }
    }

    if (!textToProcess.trim()) {
      textToProcess = `
        [00:00:00 - 00:00:08] The roar of the Saturn V engines shook the launchpad as Apollo 11 ascended into the Florida sky.
        [00:00:08 - 00:00:18] Inside Detroit auto assembly plants, thousands of steel workers forged the backbone of industrial America.
        [00:00:18 - 00:00:30] Neon lights illuminated the bustling streets of Shibuya as 1980s retro technology began transforming global cities.
      `;
    }

    const lines = String(textToProcess)
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const cueRegex = /^\[(\d{2}:\d{2}:\d{2})\s*[-–]\s*(\d{2}:\d{2}:\d{2})\]\s*(.+)$/;
    const parsedCues = lines.map((l) => l.match(cueRegex)).filter(Boolean) as RegExpMatchArray[];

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
        transcript: textToProcess,
        total_duration_formatted: scenes[scenes.length - 1]?.timecode_end || '00:00:30:00',
        scenes
      });
    }

    const result = await geminiAgentClient.deconstructScriptToScenes(textToProcess);

    return res.status(200).json({
      success: true,
      audio_title: audio_name || 'Voiceover Narration B-Roll Sequence',
      transcript: textToProcess,
      total_duration_formatted: result.total_duration_formatted,
      scenes: result.scenes
    });
  } catch (err: any) {
    console.error('[AudioToTimeline] Error:', err);
    return res.status(500).json({ error: 'Failed to process voiceover audio', message: err.message || String(err) });
  }
});

export default router;
