import { randomUUID } from 'node:crypto';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { createThread, workspace } from './codex.mjs';

const server = new McpServer({ name: 'codex-sdk', version: '1.0.0' });
const jobs = new Map();
const reply = (value, isError = false) => ({
  content: [{ type: 'text', text: JSON.stringify(value, null, 2) }],
  isError,
});

server.registerTool('codex_start', {
  description: 'Delegate a task to Codex using the local Codex SDK and existing sign-in. Returns a jobId immediately; use codex_status to retrieve the result. Include all necessary context: this does not inherit the Claude conversation. Defaults to read-only. Set allowEdits only when the user requested changes to the configured project. Supply a previous threadId to continue a Codex conversation.',
  inputSchema: {
    prompt: z.string().min(1),
    threadId: z.string().uuid().optional(),
    allowEdits: z.boolean().default(false),
  },
}, async ({ prompt, threadId, allowEdits }) => {
  if ([...jobs.values()].some(job => job.status === 'running')) {
    return reply({ error: 'A Codex task is already running. Check its status before starting another.' }, true);
  }
  const thread = createThread({ threadId, allowEdits });
  const jobId = randomUUID();
  const job = { jobId, status: 'running', threadId: thread.id, workspace, allowEdits };
  if (jobs.size >= 50) jobs.delete(jobs.keys().next().value);
  jobs.set(jobId, job);
  void thread.run(prompt, { signal: AbortSignal.timeout(600_000) }).then(result => {
    Object.assign(job, { status: 'completed', threadId: thread.id, response: result.finalResponse, usage: result.usage });
  }).catch(error => {
    Object.assign(job, { status: 'failed', threadId: thread.id, error: error.message });
  });
  return reply(job);
});

server.registerTool('codex_status', {
  description: 'Wait up to 20 seconds for a Codex job and return its status, response, conversation threadId, and token usage. If still running, call again. Job records last until Claude restarts; retain the returned threadId to resume later.',
  inputSchema: { jobId: z.string().uuid() },
  annotations: { readOnlyHint: true },
}, async ({ jobId }) => {
  const job = jobs.get(jobId);
  if (!job) return reply({ error: 'Unknown jobId. Job records are cleared when the MCP server restarts.' }, true);
  const deadline = Date.now() + 20_000;
  while (job.status === 'running' && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  return reply(job, job.status === 'failed');
});

await server.connect(new StdioServerTransport());
