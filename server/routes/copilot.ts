import { Router, Request, Response } from 'express';
import fetch from 'node-fetch';
import { MCP_TOOLS, handleMCPToolCall } from '../mcp-server';
import { INSTITUTIONAL_VAULTS } from '../library-catalog';

const router = Router();

interface ToolTraceItem {
  tool: string;
  arguments: Record<string, any>;
  summary: string;
  latency_ms: number;
}

/**
 * Deterministic multi-step planner when Gemini function-calling key is unavailable or as fallback.
 */
async function runDeterministicAgentPlan(prompt: string, projectId: string): Promise<{ reply: string; actions: ToolTraceItem[]; artifacts: any }> {
  const lower = prompt.toLowerCase();
  const actions: ToolTraceItem[] = [];
  const artifacts: any = { project_id: projectId };

  // 1. Check if user wants a new project created
  const createMatch = prompt.match(/(?:create|new|make)\s+(?:a\s+)?(?:project|bin)\s+(?:called|named)?\s*["']?([^"'\n,]+)["']?/i);
  let targetProjectId = projectId || 'default';
  if (createMatch && createMatch[1]) {
    const t0 = Date.now();
    const res = await handleMCPToolCall('create_project', { name: createMatch[1].trim() });
    const parsed = JSON.parse(res.content[0].text);
    targetProjectId = parsed.project?.id || targetProjectId;
    artifacts.created_project = parsed.project;
    actions.push({
      tool: 'create_project',
      arguments: { name: createMatch[1].trim() },
      summary: `Created production bin "${parsed.project?.name}" (${targetProjectId})`,
      latency_ms: Date.now() - t0
    });
  }

  // 2. Check if user wants script breakdown
  if (lower.includes('script') || lower.includes('scene ') || lower.includes('treatment')) {
    const t0 = Date.now();
    const res = await handleMCPToolCall('deconstruct_script_to_timeline', { script_text: prompt });
    const parsed = JSON.parse(res.content[0].text);
    artifacts.timeline = parsed;
    actions.push({
      tool: 'deconstruct_script_to_timeline',
      arguments: { script_text: prompt.slice(0, 80) + '...' },
      summary: `Deconstructed ${parsed.total_scenes || 2} scenes (${parsed.total_duration_formatted || '00:00:40:00'})`,
      latency_ms: Date.now() - t0
    });
  }

  // 3. Search archival footage if user asks to find/search/source/add clips
  if (lower.includes('find') || lower.includes('search') || lower.includes('source') || lower.includes('clip') || lower.includes('footage') || actions.length === 0) {
    const t0 = Date.now();
    const searchRes = await handleMCPToolCall('search_archival_footage', {
      shot_query: prompt,
      license_type: lower.includes('public domain') ? 'public_domain' : undefined
    });
    const parsed = JSON.parse(searchRes.content[0].text);
    const candidates = parsed.candidates || [];
    artifacts.candidates = candidates;
    actions.push({
      tool: 'search_archival_footage',
      arguments: { shot_query: prompt },
      summary: `Sourced ${candidates.length} candidates across ${INSTITUTIONAL_VAULTS.length} institutional vaults in ${parsed.execution_time_ms}ms`,
      latency_ms: Date.now() - t0
    });

    // Auto-add top 2-3 clips if requested
    if (lower.includes('add') || lower.includes('shortlist') || lower.includes('bin') || lower.includes('save')) {
      const countMatch = prompt.match(/\b([1-5])\b/);
      const toAdd = Math.min(candidates.length, countMatch ? parseInt(countMatch[1], 10) : 2);
      const addedClips: any[] = [];
      for (let i = 0; i < toAdd; i++) {
        const c = candidates[i];
        const tAdd = Date.now();
        await handleMCPToolCall('add_to_project_bin', {
          project_id: targetProjectId,
          id: c.id,
          title: c.title,
          source_name: c.source_name,
          source_url: c.source_url || c.archive_url,
          pd_claim: c.pd_claim,
          price: c.price,
          thumbnail_url: c.thumbnail_url,
          preview_video_url: c.preview_video_url
        });
        addedClips.push(c);
        actions.push({
          tool: 'add_to_project_bin',
          arguments: { project_id: targetProjectId, id: c.id, title: c.title },
          summary: `Added "${c.title.slice(0, 36)}..." to bin & synced to Premiere Pro`,
          latency_ms: Date.now() - tAdd
        });
      }
      artifacts.added_clips = addedClips;
    }
  }

  // 4. Audit Chain-of-Title if requested
  if (lower.includes('audit') || lower.includes('legal') || lower.includes('rights') || lower.includes('clearance')) {
    const t0 = Date.now();
    const auditRes = await handleMCPToolCall('audit_chain_of_title', { project_id: targetProjectId });
    const parsed = JSON.parse(auditRes.content[0].text);
    artifacts.audit = parsed;
    actions.push({
      tool: 'audit_chain_of_title',
      arguments: { project_id: targetProjectId },
      summary: `Audited ${parsed.total_clips} clips: ${parsed.verified_public_domain} verified PD, E&O ready: ${parsed.eo_clearance_ready}`,
      latency_ms: Date.now() - t0
    });
  }

  // 5. Export NLE Cutlist if requested
  if (lower.includes('export') || lower.includes('xml') || lower.includes('fcpxml') || lower.includes('edl') || lower.includes('cue')) {
    const fmt = lower.includes('fcpxml') || lower.includes('davinci')
      ? 'fcpxml'
      : lower.includes('edl')
      ? 'edl'
      : lower.includes('cue')
      ? 'cuesheet'
      : 'premiere_xml';
    const t0 = Date.now();
    const expRes = await handleMCPToolCall('export_nle_cutlist', { project_id: targetProjectId, format: fmt });
    const parsed = JSON.parse(expRes.content[0].text);
    artifacts.export = parsed;
    actions.push({
      tool: 'export_nle_cutlist',
      arguments: { project_id: targetProjectId, format: fmt },
      summary: `Prepared ${fmt.toUpperCase()} export (${parsed.clip_count} clips): ${parsed.download_url}`,
      latency_ms: Date.now() - t0
    });
  }

  const reply = `Executed ${actions.length} MCP tool step(s) autonomously:\n` +
    actions.map((a, i) => `${i + 1}. **${a.tool}** (${a.latency_ms}ms) — ${a.summary}`).join('\n');

  return { reply, actions, artifacts };
}

/**
 * POST /api/copilot
 * Autonomous Agentic Producer powered by Gemini + 12 MCP Tools
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { prompt, project_id = 'default' } = req.body || {};
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'prompt is required.' });
    }

    const apiKey = process.env.GEMINI_API_KEY || '';
    const actions: ToolTraceItem[] = [];
    const artifacts: any = { project_id };

    if (apiKey && apiKey.trim().length > 10) {
      try {
        const toolDeclarations = MCP_TOOLS.map(t => ({
          name: t.name,
          description: t.description,
          parameters: t.inputSchema
        }));

        const gemRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `You are the CineVault Studio Autonomous AI Producer. Active project_id is "${project_id}". Fulfill the user's request by calling the appropriate CineVault MCP tools.\n\nUser request: ${prompt}`
                    }
                  ]
                }
              ],
              tools: [{ functionDeclarations: toolDeclarations }]
            })
          }
        );

        if (gemRes.ok) {
          const gemJson = (await gemRes.json()) as any;
          const parts = gemJson.candidates?.[0]?.content?.parts || [];
          const calls = parts.filter((p: any) => p.functionCall).map((p: any) => p.functionCall);
          const textPart = parts.find((p: any) => p.text)?.text;

          if (calls.length > 0) {
            for (const call of calls) {
              const t0 = Date.now();
              const result = await handleMCPToolCall(call.name, call.args || {});
              const textOut = result?.content?.[0]?.text || '{}';
              let parsed: any = {};
              try { parsed = JSON.parse(textOut); } catch {}
              if (parsed.candidates) artifacts.candidates = parsed.candidates;
              if (parsed.project) artifacts.created_project = parsed.project;
              if (parsed.download_url) artifacts.export = parsed;
              actions.push({
                tool: call.name,
                arguments: (call.args as Record<string, any>) || {},
                summary: `Completed ${call.name} (${textOut.length} bytes)`,
                latency_ms: Date.now() - t0
              });
            }
            const reply = textPart || `Executed ${actions.length} Gemini-planned MCP tool(s) for your request.`;
            return res.status(200).json({ success: true, engine: 'gemini-2.5-flash+mcp', reply, actions, artifacts });
          }
        }
      } catch (gemErr) {
        console.warn('[Copilot] Gemini function-calling fallback to deterministic planner:', gemErr);
      }
    }

    const planRes = await runDeterministicAgentPlan(prompt.trim(), project_id);
    return res.status(200).json({
      success: true,
      engine: 'cinevault-mcp-planner',
      ...planRes
    });
  } catch (err: any) {
    console.error('[Copilot] Error:', err);
    return res.status(500).json({ error: 'Copilot execution failed', message: err.message });
  }
});

export default router;
