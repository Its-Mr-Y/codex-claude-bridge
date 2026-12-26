# Codex SDK for Claude Desktop

This local MCP server lets Claude Desktop delegate tasks to Codex through the official JavaScript SDK. It uses the existing local Codex sign-in. No API key is stored in this project or in the Claude MCP configuration.

## Use it in Claude

1. Fully quit Claude Desktop using its Exit/Quit menu, including its system-tray process, then reopen it.
2. Start a new chat and look for the `codex-sdk` connection under tools or Settings > Developer.
3. Ask: **Use Codex to inspect PROJECT QUB3 and summarize its structure. Do not change files.**

Claude calls `codex_start`, then `codex_status` until the result is ready. For a follow-up, Claude can pass the returned `threadId` to `codex_start`. It must include relevant context from your Claude chat in the task prompt.

The working directory defaults to the parent of this folder: PROJECT QUB3. Tasks default to the Codex read-only sandbox. For requested project changes, Claude can set `allowEdits: true`, which selects the workspace-write sandbox. This is not a restriction on all connected external tools; those retain their own permissions. Interactive Codex approval prompts are disabled because this is a background connection.

Only one task runs at a time. Tasks have a ten-minute time limit. Job results remain in memory until the connection restarts, with the latest 50 retained. Codex conversations persist separately and can be resumed using their thread IDs.

## Run the SDK directly

From this folder in a terminal with Node.js available:

```powershell
node ask.mjs "Reply with a short greeting"
```

The output includes the response, thread ID, and token usage. The direct example is read-only and has a three-minute timeout.

## Maintenance and verification

```powershell
pnpm install --frozen-lockfile
node smoke-test.mjs
node configure-claude.mjs
```

The smoke test performs real model requests and checks MCP tool discovery, a response, and conversation continuation. The configuration script preserves other Claude settings and creates a backup before writing. It targets the detected Microsoft Store installation. For another installation, pass its configuration path as an argument.

Claude's configuration uses a standalone Node.js runtime at `%LOCALAPPDATA%\Programs\codex-bridge-node\node.exe`. This runtime is independent of Codex app updates. It was installed from the official Node.js Windows archive with its SHA256 checksum verified. Update this runtime separately when needed. The configuration script always selects this stable path, even when run using Codex's bundled Node.

To test the exact command and arguments saved in Claude's configuration, pass that configuration file to `node smoke-test.mjs "path-to-claude_desktop_config.json"`.

Optional MCP environment settings are `CODEX_WORKSPACE` for a different project directory and `CODEX_MODEL` for a model available to your account. Otherwise, the SDK uses your configured Codex model. Authenticate again with `codex login` if your existing session expires.

This connection delegates to local Codex. It does not automatically copy this desktop chat's history, every ChatGPT plugin, or every desktop-only tool into Claude. Available Codex tools depend on its local configuration.

## Remove the connection

Remove only the `codex-sdk` entry under `mcpServers` in Claude's configuration and restart Claude. The configuration script prints the file and backup locations.

References: [Codex SDK](https://learn.chatgpt.com/docs/codex-sdk), [local MCP connections in Claude Desktop](https://modelcontextprotocol.io/docs/develop/connect-local-servers).
