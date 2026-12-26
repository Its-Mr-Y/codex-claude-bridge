import { Codex } from '@openai/codex-sdk';
import { fileURLToPath } from 'node:url';

export const workspace = process.env.CODEX_WORKSPACE || fileURLToPath(new URL('../', import.meta.url));
const codex = new Codex();

export function createThread({ threadId, allowEdits = false } = {}) {
  const options = {
    workingDirectory: workspace,
    skipGitRepoCheck: true,
    sandboxMode: allowEdits ? 'workspace-write' : 'read-only',
    approvalPolicy: 'never',
    ...(process.env.CODEX_MODEL ? { model: process.env.CODEX_MODEL } : {}),
  };
  return threadId ? codex.resumeThread(threadId, options) : codex.startThread(options);
}
