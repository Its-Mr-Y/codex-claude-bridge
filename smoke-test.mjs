import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const serverConfig = process.argv[2]
  ? JSON.parse(await readFile(process.argv[2], 'utf8')).mcpServers['codex-sdk']
  : {
  command: process.execPath,
  args: [fileURLToPath(new URL('./server.mjs', import.meta.url))],
};
const transport = new StdioClientTransport({
  ...serverConfig,
  stderr: 'inherit',
});
const client = new Client({ name: 'codex-bridge-smoke-test', version: '1.0.0' });
const call = async (name, args) => {
  const result = await client.callTool({ name, arguments: args });
  assert.ok(!result.isError, JSON.stringify(result));
  return JSON.parse(result.content[0].text);
};
async function finish(job) {
  while (job.status === 'running') job = await call('codex_status', { jobId: job.jobId });
  assert.equal(job.status, 'completed', job.error);
  return job;
}
try {
  await client.connect(transport);
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name).sort(), ['codex_start', 'codex_status']);
  const first = await finish(await call('codex_start', {
    prompt: 'Remember the token BRIDGE_4729. Reply only with BRIDGE_4729. Do not use any tools or read files.',
  }));
  assert.equal(first.response.trim(), 'BRIDGE_4729');
  assert.equal(first.allowEdits, false);
  const resumed = await finish(await call('codex_start', {
    prompt: 'Reply only with the token from my previous message. Do not use any tools or read files.',
    threadId: first.threadId,
  }));
  assert.equal(resumed.response.trim(), 'BRIDGE_4729');
  assert.equal(resumed.threadId, first.threadId);
  console.log('PASS: MCP handshake, tool discovery, real Codex response, read-only default, and conversation resume.');
} finally {
  await client.close();
}
