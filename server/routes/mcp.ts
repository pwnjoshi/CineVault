import { Router, Request, Response } from 'express';
import { MCP_TOOLS, MCP_RESOURCES, handleMCPJsonRpc, handleMCPToolCall } from '../mcp-server';

const router = Router();

/**
 * GET /api/mcp/manifest
 * Returns full MCP server capabilities, tools, resources, and client config snippets
 */
router.get('/manifest', (req: Request, res: Response) => {
  const baseUrl = `${req.protocol}://${req.get('host')}`;
  res.status(200).json({
    success: true,
    server: {
      name: 'cinevault-studio-mcp',
      version: '2.0.0',
      protocol: 'MCP 2024-11-05 (JSON-RPC 2.0 over HTTP & stdio)',
      endpoint: `${baseUrl}/api/mcp`
    },
    tools_count: MCP_TOOLS.length,
    resources_count: MCP_RESOURCES.length,
    tools: MCP_TOOLS,
    resources: MCP_RESOURCES,
    client_config: {
      mcpServers: {
        'cinevault-studio': {
          command: 'node',
          args: ['server/dist/mcp-server.js'],
          httpUrl: `${baseUrl}/api/mcp`
        }
      }
    }
  });
});

/**
 * POST /api/mcp
 * Streamable HTTP JSON-RPC 2.0 MCP Endpoint
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const rpcReq = req.body;
    if (!rpcReq || !rpcReq.method) {
      return res.status(400).json({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request: "method" is required.' }
      });
    }
    const response = await handleMCPJsonRpc({
      jsonrpc: '2.0',
      id: rpcReq.id ?? 1,
      method: rpcReq.method,
      params: rpcReq.params
    });
    return res.status(200).json(response);
  } catch (err: any) {
    return res.status(500).json({
      jsonrpc: '2.0',
      id: req.body?.id ?? null,
      error: { code: -32603, message: err.message || 'MCP execution error' }
    });
  }
});

/**
 * POST /api/mcp/execute
 * Convenience REST wrapper for UI/Agent tool invocation
 */
router.post('/execute', async (req: Request, res: Response) => {
  try {
    const { tool, arguments: args } = req.body || {};
    if (!tool) return res.status(400).json({ error: 'tool name is required' });
    const result = await handleMCPToolCall(tool, args || {});
    return res.status(200).json({ success: true, tool, result });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
