// Shared access for visitors who have not connected their own OpenRouter account.
// It only runs when OPENROUTER_API_KEY is set on the server, and only for free models.
export const config = { runtime: 'edge' };

const WINDOW_MS = 10 * 60 * 1000;
const MAX_CALLS = 16; // four forks per visitor every ten minutes, per server instance
const MAX_CHARS = 5000;
const seen = new Map();

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const fail = (status, message) => json(status, { error: { message } });

function limited(ip) {
  const now = Date.now();
  const calls = (seen.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (calls.length >= MAX_CALLS) return true;
  calls.push(now);
  seen.set(ip, calls);
  if (seen.size > 5000) seen.delete(seen.keys().next().value);
  return false;
}

export default async function handler(req) {
  const key = process.env.OPENROUTER_API_KEY;
  if (req.method === 'GET') return json(200, { ready: !!key });
  if (req.method !== 'POST') return fail(405, 'Use POST.');
  if (!key) return fail(503, 'Shared access is off. Connect your own OpenRouter account.');

  const origin = req.headers.get('origin');
  if (!origin || new URL(origin).host !== new URL(req.url).host) return fail(403, 'This endpoint only serves this site.');

  let body;
  try {
    body = await req.json();
  } catch {
    return fail(400, 'Invalid JSON.');
  }
  const { model, messages } = body || {};
  if (typeof model !== 'string' || !/^[\w.-]+\/[\w.-]+:free$/.test(model)) return fail(403, 'Shared access covers free models only.');
  const valid =
    Array.isArray(messages) &&
    messages.length === 2 &&
    messages[0]?.role === 'system' &&
    messages[1]?.role === 'user' &&
    messages.every((m) => typeof m.content === 'string');
  if (!valid) return fail(400, 'Expected one system message and one user message.');
  if (messages.reduce((n, m) => n + m.content.length, 0) > MAX_CHARS) return fail(413, 'The job is too long.');
  if (limited((req.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim())) return fail(429, 'Too many runs.');

  const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    signal: req.signal,
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}`, 'X-Title': 'AgenFork' },
    body: JSON.stringify({
      model,
      messages: messages.map(({ role, content }) => ({ role, content })),
      stream: true,
      max_tokens: 2000,
    }),
  });
  if (!upstream.ok) return fail(upstream.status === 429 ? 429 : 502, 'This model is not available right now.');
  return new Response(upstream.body, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
}
