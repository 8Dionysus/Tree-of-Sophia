// A small MCP server over stdio (newline-delimited JSON-RPC 2.0), without a library: the kit must start in a
// fraction of a second on any machine with Node and carry nothing it does not use.

export const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];

/** Tool names agents accept are [A-Za-z0-9_-]{1,64}; the Tree names its tools with dots (tos.space.look). */
export const wireName = name => String(name).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64);

export const text = (value, isError = false) =>
  ({content: [{type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value)}], ...(isError ? {isError: true} : {})});

/**
 * serve({info, instructions, listTools, callTool, listPrompts, getPrompt}) on process stdin/stdout.
 * Returns {notifyToolsChanged()} for tools that appear and leave with the page.
 */
export function serve(handlers, {input = process.stdin, output = process.stdout, log = () => {}} = {}) {
  let buffer = '';
  let ready = false;
  const send = message => output.write(JSON.stringify(message) + '\n');
  const reply = (id, result) => send({jsonrpc: '2.0', id, result});
  const fail = (id, code, message) => send({jsonrpc: '2.0', id, error: {code, message}});

  async function handle(message) {
    const {id, method, params = {}} = message;
    if (id === undefined || id === null) {
      if (method === 'notifications/initialized') ready = true;
      return;
    }
    try {
      switch (method) {
        case 'initialize': {
          const version = PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[0];
          return reply(id, {protocolVersion: version, serverInfo: handlers.info,
            capabilities: {tools: {listChanged: true}, prompts: {listChanged: false}}, instructions: handlers.instructions});
        }
        case 'ping': return reply(id, {});
        case 'tools/list': return reply(id, {tools: await handlers.listTools()});
        case 'tools/call': return reply(id, await handlers.callTool(params.name, params.arguments ?? {}));
        case 'prompts/list': return reply(id, {prompts: await handlers.listPrompts()});
        case 'prompts/get': return reply(id, await handlers.getPrompt(params.name, params.arguments ?? {}));
        case 'resources/list': return reply(id, {resources: []});
        default: return fail(id, -32601, `Method not found: ${method}`);
      }
    } catch (error) {
      log(`${method}: ${error?.stack ?? error}`);
      if (method === 'tools/call') return reply(id, text({error: String(error?.message ?? error)}, true));
      return fail(id, -32603, String(error?.message ?? error));
    }
  }

  input.setEncoding('utf8');
  input.on('data', chunk => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      let message;
      try { message = JSON.parse(line); } catch { fail(null, -32700, 'Parse error'); continue; }
      for (const one of Array.isArray(message) ? message : [message]) void handle(one);
    }
  });
  return {
    notifyToolsChanged() { if (ready) send({jsonrpc: '2.0', method: 'notifications/tools/list_changed'}); },
  };
}
