// Public API: one job, up to four models, names hidden until the last line.
// The caller brings an OpenRouter key. It is forwarded to OpenRouter and never stored or logged.
import '../agents.js';

export const config = { runtime: 'edge' };

const URL_OR = 'https://openrouter.ai/api/v1/chat/completions';
const TIMEOUT_MS = 120_000;
const LIMITS = { job: 4000, instructions: 1500, models: 4, body: 40_000 };
const MODEL_ID = /^[\w.-]{1,60}\/[\w.-]{1,90}(:[\w-]{1,20})?$/;

const HEADERS = {
  'cache-control': 'no-store',
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'authorization, content-type',
};
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...HEADERS, 'content-type': 'application/json' } });
const fail = (status, message) => json(status, { error: { message } });

const sha256 = async (text) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');

function shuffle(list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Returns { job, system, models, blind } or { problem }.
function read(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { problem: 'Send a JSON object.' };
  const { agent, instructions, models = globalThis.DEFAULT_MODELS, blind = true } = body;
  const job = typeof body.job === 'string' ? body.job.trim() : '';
  if (!job) return { problem: '"job" is required.' };
  if (job.length > LIMITS.job) return { problem: `"job" is limited to ${LIMITS.job} characters.` };
  if (typeof blind !== 'boolean') return { problem: '"blind" must be true or false.' };
  if (agent !== undefined && instructions !== undefined) return { problem: 'Use "agent" or "instructions", not both.' };

  let system = null;
  if (instructions !== undefined) {
    system = typeof instructions === 'string' ? instructions.trim() : '';
    if (system.length < 10 || system.length > LIMITS.instructions) return { problem: `"instructions" must have 10 to ${LIMITS.instructions} characters.` };
  } else if (agent !== undefined) {
    const found = globalThis.AGENTS.find(([name]) => name.toLowerCase() === String(agent).toLowerCase());
    if (!found) return { problem: `Unknown agent. Use one of: ${globalThis.AGENTS.map(([name]) => name).join(', ')}.` };
    system = found[2];
  }

  const valid = Array.isArray(models) && models.length >= 2 && models.length <= LIMITS.models && models.every((m) => typeof m === 'string' && MODEL_ID.test(m));
  if (!valid || new Set(models).size !== models.length) return { problem: '"models" must be two to four different OpenRouter model ids.' };
  return { job, system, models, blind };
}

async function ask(model, { job, system }, authorization, signal) {
  const res = await fetch(URL_OR, {
    method: 'POST',
    signal,
    headers: { 'content-type': 'application/json', authorization, 'X-Title': 'AgenFork' },
    body: JSON.stringify({ model, messages: [...(system ? [{ role: 'system', content: system }] : []), { role: 'user', content: job }], max_tokens: 3000 }),
  });
  if (res.status === 401) throw Error('OpenRouter refused this key.');
  if (res.status === 402) throw Error('Not enough OpenRouter credits.');
  if (res.status === 429) throw Error('Rate limit reached for this model.');
  if (!res.ok) throw Error(`OpenRouter answered ${res.status} for this model.`);
  const text = (await res.json())?.choices?.[0]?.message?.content;
  if (typeof text !== 'string' || !text.trim()) throw Error('The model sent an empty answer.');
  return text.trim();
}

export default async function handler(req) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: HEADERS });
  if (req.method === 'GET') {
    return json(200, {
      usage: 'POST {"job": "..."} with your OpenRouter key in the Authorization header.',
      docs: 'https://github.com/Agenfork/agenfork#api',
      agents: globalThis.AGENTS.map(([name, about]) => ({ name, about })),
      default_models: globalThis.DEFAULT_MODELS,
    });
  }
  if (req.method !== 'POST') return fail(405, 'Use POST.');

  const authorization = req.headers.get('authorization') || '';
  if (!/^Bearer \S{10,300}$/.test(authorization)) return fail(401, 'Send your OpenRouter key: "Authorization: Bearer ...".');

  let body;
  try {
    const raw = await req.text();
    if (raw.length > LIMITS.body) return fail(413, 'The request is too large.');
    body = JSON.parse(raw);
  } catch {
    return fail(400, 'Invalid JSON.');
  }
  const order = read(body);
  if (order.problem) return fail(400, order.problem);

  const entries = shuffle(order.models).map((model, i) => ({ id: 'ABCD'[i], model }));
  const stop = new AbortController();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (line) => {
        if (!stop.signal.aborted) controller.enqueue(encoder.encode(JSON.stringify(line) + '\n'));
      };
      send({ type: 'start', ids: entries.map((e) => e.id) });
      await Promise.all(
        entries.map(async ({ id, model }) => {
          const began = Date.now();
          const name = order.blind ? {} : { model };
          try {
            const text = await ask(model, order, authorization, AbortSignal.any([stop.signal, AbortSignal.timeout(TIMEOUT_MS)]));
            send({ type: 'delivery', id, ...name, text, ms: Date.now() - began, sha256: await sha256(text) });
          } catch (e) {
            send({ type: 'error', id, ...name, message: e?.name === 'TimeoutError' ? 'The model took too long.' : e?.message || 'The call failed.' });
          }
        }),
      );
      send({ type: 'done', models: Object.fromEntries(entries.map((e) => [e.id, e.model])), job_sha256: await sha256(order.job) });
      if (!stop.signal.aborted) controller.close();
    },
    cancel() {
      stop.abort();
    },
  });
  return new Response(stream, { headers: { ...HEADERS, 'content-type': 'application/x-ndjson; charset=utf-8', 'x-accel-buffering': 'no' } });
}
