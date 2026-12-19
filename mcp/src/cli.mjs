#!/usr/bin/env node
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { createServer, readConfig } from './server.mjs';

try {
  const config = readConfig();
  if(config.inference && !config.key) throw new Error('Missing local key');
  const handle = serveStdio(() => createServer({config}), {
    onerror:() => process.stderr.write('SealedIn MCP transport error. Private diagnostics omitted.\n'),
  });
  const stop = () => { void handle.close().finally(()=>process.exit(0)); };
  process.once('SIGINT',stop); process.once('SIGTERM',stop);
} catch {
  process.stderr.write('SealedIn MCP could not start. Check SEALEDIN_KEY and local inference limit settings.\n');
  process.exitCode = 1;
}
