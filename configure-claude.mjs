import { readFile, writeFile, copyFile, access } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Accept an explicit config path so this also works with other Claude installations.
const configPath = resolve(process.argv[2] || join(process.env.LOCALAPPDATA,
  'Claude-Data', 'claude_pzs8sxrjxfjjc', 'claude_desktop_config.json'));
const nodePath = join(process.env.LOCALAPPDATA, 'Programs', 'codex-bridge-node', 'node.exe');
await access(nodePath);
const config = JSON.parse(await readFile(configPath, 'utf8'));
const backupPath = `${configPath}.before-codex-${Date.now()}.bak`;
await copyFile(configPath, backupPath);
config.mcpServers ??= {};
config.mcpServers['codex-sdk'] = {
  ...config.mcpServers['codex-sdk'],
  command: nodePath,
  args: [fileURLToPath(new URL('./server.mjs', import.meta.url))],
};
await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
const saved = JSON.parse(await readFile(configPath, 'utf8'));
if (saved.mcpServers['codex-sdk'].command !== nodePath) throw new Error('Configuration verification failed');
console.log(JSON.stringify({ configured: configPath, backup: backupPath, server: 'codex-sdk' }, null, 2));
