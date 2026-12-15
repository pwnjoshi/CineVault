import { Router, Request, Response } from 'express';
import fetch from 'node-fetch';
import { MCP_TOOLS, handleMCPToolCall } from '../mcp-server';
import { INSTITUTIONAL_VAULTS } from '../library-catalog';
import { store } from '../store';
import { isPublicDomainHost } from '../utils/security';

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
async function runDeterministicAgentPlan(
  prompt: string,
  projectId: string,
  confirmUnverified: boolean = false
): Promise<{ reply: string; actions: ToolTraceItem[]; artifacts: any; requires_approval?: boolean }> {
  const lower = prompt.toLowerCase();
  const actions: ToolTraceItem[] = [];
  const artifacts: any = { project_id: projectId };
  let requiresApproval = false;

  const createMatch = prompt.match(/(?:create|new|make)\s+(?:a\s+)?(?:project|bin)\s+(?:called|named)?\s*["']?([^"'\n,]+)["']?/i);
  let targetProjectId = projectId || 'default';
  if (createMatch && createMatch[1]) {
    const t0 = Date.now();
    const res = await handleMCPToolCall('create_project', { name: createMatch[1].trim() });
    const parsed = JSON.parse(res.content[0].text);
    if (parsed.project?.id) {
      targetProjectId = parsed.project.id;
      artifacts.created_project = parsed.project;
    }
    actions.push({
      tool: 'create_project',
      arguments: { name: createMatch[1].trim() },
      summary: `Created project bin "${createMatch[1].trim()}" (${targetProjectId})`,
      latency_ms: Date.now() - t0
    });
  }

  if (lower.includes('script') || lower.includes('treatment') || lower.includes('narration')) {
    const t0 = Date.now();
    const res = await handleMCPToolCall('deconstruct_script_to_timeline', { script_text: prompt });
    const parsed = JSON.parse(res.content[0].text);
    artifacts.script_timeline = parsed;
    actions.push({
      tool: 'deconstruct_script_to_timeline',
      arguments: { script_text: prompt.slice(0, 80) + '...' },
      summary: `Deconstructed ${parsed.total_scenes || 2} scenes (${parsed.total_duration_formatted || '00:00:40:00'})`,
      latency_ms: Date.now() - t0
    });
  }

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

    if (lower.includes('add') || lower.includes('shortlist') || lower.includes('bin') || lower.includes('save')) {
      const countMatch = prompt.match(/\b([1-5])\b/);
      const toAdd = Math.min(candidates.length, countMatch ? parseInt(countMatch[1], 10) : 2);
      const addedClips: any[] = [];
      const gatedClips: any[] = [];

      for (let i = 0; i < toAdd; i++) {
        const c = candidates[i];
        const isPd = c.pd_claim === 'verified' && isPublicDomainHost(c.source_url);
        if (!isPd && !confirmUnverified) {
          gatedClips.push(c);
          requiresApproval = true;
          continue;
        }
        const tAdd = Date.now();
        await handleMCPToolCall('add_to_project_bin', {
          project_id: targetProjectId,
          id: c.id,
          title: c.title,
          source_name: c.source_name,
          source_url: c.source_url,
          pd_claim: c.pd_claim,
          price: c.price,
          thumbnail_url: c.thumbnail_url,
          preview_video_url: c.preview_video_url
        });
        addedClips.push(c.title);
        actions.push({
          tool: 'add_to_project_bin',
          arguments: { project_id: targetProjectId, title: c.title },
          summary: `Added "${c.title.slice(0, 42)}..." to bin ${targetProjectId}`,
          latency_ms: Date.now() - tAdd
        });
      }
      artifacts.added_clips = addedClips;
      if (gatedClips.length > 0) {
        artifacts.pending_approval_clips = gatedClips;
      }
    }
  }

  if (lower.includes('export') || lower.includes('xml') || lower.includes('fcpxml') || lower.includes('edl') || lower.includes('cue')) {
    const fmt = lower.includes('fcpxml')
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

  const reply =
    (requiresApproval
      ? 'Approval required: one or more matched clips are commercial or unverified public domain. Confirm to add them to your bin.\n\n'
      : '') +
    `Executed ${actions.length} MCP tool step(s):\n` +
    actions.map((a, i) => `${i + 1}. **${a.tool}** (${a.latency_ms}ms) — ${a.summary}`).join('\n');

  return { reply, actions, artifacts, requires_approval: requiresApproval };
}

/**
 * POST /api/copilot
 * Multi-turn Agentic Producer powered by Gemini functionResponse loop + MCP Tools + Approval Gates
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const ownerId = (req as any).user?.id || 'default';
    const { prompt, project_id = 'default', history = [], confirm_unverified = false } = req.body || {};
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'prompt is required.' });
    }

    const apiKey = process.env.GEMINI_API_KEY || '';
    const actions: ToolTraceItem[] = [];
    const artifacts: any = { project_id };
    let requiresApproval = false;

    if (apiKey && apiKey.trim().length > 10) {
      try {
        const toolDeclarations = MCP_TOOLS.map((t) => ({
          name: t.name,
          description: t.description,
          parameters: t.inputSchema
        }));

        const contents: any[] = [];
        if (Array.isArray(history)) {
          for (const turn of history.slice(-6)) {
            if (turn && (turn.role === 'user' || turn.role === 'model') && typeof turn.text === 'string') {
              contents.push({ role: turn.role, parts: [{ text: turn.text }] });
            }
          }
        }
        contents.push({
          role: 'user',
          parts: [
            {
              text: `You are the CineVault Studio Autonomous AI Producer. Active project_id is "${project_id}". Always inspect pd_claim before adding clips; only add non-public-domain clips if confirm_unverified=${Boolean(confirm_unverified)}.\n\nUser request: ${prompt}`
            }
          ]
        });

        const MAX_STEPS = 5;
        let finalReply = '';

        for (let step = 0; step < MAX_STEPS; step++) {
          const gemRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents,
                tools: [{ functionDeclarations: toolDeclarations }]
              })
            }
          );

          if (!gemRes.ok) break;
          const gemJson = (await gemRes.json()) as any;
          const modelContent = gemJson.candidates?.[0]?.content;
          const parts = modelContent?.parts || [];
          const calls = parts.filter((p: any) => p.functionCall).map((p: any) => p.functionCall);
          const textPart = parts.find((p: any) => p.text)?.text;

          if (modelContent) contents.push(modelContent);

          if (calls.length === 0) {
            if (textPart) finalReply = textPart;
            break;
          }

          const functionResponses: any[] = [];
          for (const call of calls) {
            const args = (call.args as Record<string, any>) || {};
            if (
              call.name === 'add_to_project_bin' &&
              !confirm_unverified &&
              (args.pd_claim !== 'verified' || !isPublicDomainHost(args.source_url))
            ) {
              requiresApproval = true;
              artifacts.pending_approval_clips = [...(artifacts.pending_approval_clips || []), args];
              functionResponses.push({
                functionResponse: {
                  name: call.name,
                  response: {
                    blocked: true,
                    reason: 'Requires user approval before adding commercial/unverified clip to bin.'
                  }
                }
              });
              continue;
            }

            const t0 = Date.now();
            const result = await handleMCPToolCall(call.name, args);
            const textOut = result?.content?.[0]?.text || '{}';
            let parsed: any = {};
            try {
              parsed = JSON.parse(textOut);
            } catch {}
            if (parsed.candidates) artifacts.candidates = parsed.candidates;
            if (parsed.project) artifacts.created_project = parsed.project;
            if (parsed.download_url) artifacts.export = parsed;

            actions.push({
              tool: call.name,
              arguments: args,
              summary: `Completed ${call.name} (${textOut.length} bytes)`,
              latency_ms: Date.now() - t0
            });
            functionResponses.push({
              functionResponse: { name: call.name, response: parsed }
            });
          }

          contents.push({ role: 'user', parts: functionResponses });
        }

        if (actions.length > 0 || finalReply) {
          return res.status(200).json({
            success: true,
            engine: 'gemini-2.5-flash+mcp-multiturn',
            reply: finalReply || `Executed ${actions.length} Gemini-planned MCP tool(s).`,
            actions,
            artifacts,
            requires_approval: requiresApproval,
            can_undo: store.hasBinUndo(project_id, ownerId)
          });
        }
      } catch (gemErr) {
        console.warn('[Copilot] Gemini function-calling fallback to deterministic planner:', gemErr);
      }
    }

    const planRes = await runDeterministicAgentPlan(prompt.trim(), project_id, Boolean(confirm_unverified));
    return res.status(200).json({
      success: true,
      engine: 'cinevault-mcp-planner',
      ...planRes,
      can_undo: store.hasBinUndo(project_id, ownerId)
    });
  } catch (err: any) {
    console.error('[Copilot] Error:', err);
    return res.status(500).json({ error: 'Copilot execution failed', message: err.message });
  }
});

export default router;
