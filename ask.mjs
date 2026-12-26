import { createThread } from './codex.mjs';

const prompt = process.argv.slice(2).join(' ');
if (!prompt) {
  console.error('Usage: node ask.mjs "Your task for Codex"');
  process.exitCode = 1;
} else {
  try {
    const thread = createThread();
    const result = await thread.run(prompt, { signal: AbortSignal.timeout(180_000) });
    console.log(JSON.stringify({ threadId: thread.id, response: result.finalResponse, usage: result.usage }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
