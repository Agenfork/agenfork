import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { afterEach, test } from 'node:test';
import handler from '../api/fork.js';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

const KEY = 'Bearer test-key-not-real';
const post = (body, headers = { authorization: KEY }) =>
  handler(new Request('https://example.test/api/fork', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }));
const lines = async (res) => (await res.text()).trim().split('\n').map((l) => JSON.parse(l));
const hash = (s) => createHash('sha256').update(s).digest('hex');
const answer = (text) => Response.json({ choices: [{ message: { content: text } }] });

function mock(reply) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push({ url, auth: init.headers.authorization, body });
    return reply(body.model);
  };
  return calls;
}

test('four models get the same job and names come last', async () => {
  const calls = mock((m) => answer('from ' + m.length));
  const res = await post({ agent: 'writer', job: '  Say hi  ' });
  assert.equal(res.status, 200);
  const out = await lines(res);
  assert.deepEqual(out.map((l) => l.type), ['start', 'delivery', 'delivery', 'delivery', 'delivery', 'done']);
  assert.ok(out.slice(0, -1).every((l) => !('model' in l) && !JSON.stringify(l).includes('/')));
  assert.deepEqual(Object.values(out.at(-1).models).sort(), [...globalThis.DEFAULT_MODELS].sort());
  assert.equal(out.at(-1).job_sha256, hash('Say hi'));
  for (const d of out.filter((l) => l.type === 'delivery')) assert.equal(d.sha256, hash(d.text));
  assert.equal(calls.length, 4);
  for (const c of calls) {
    assert.equal(c.url, 'https://openrouter.ai/api/v1/chat/completions');
    assert.equal(c.auth, KEY);
    assert.match(c.body.messages[0].content, /^You are Writer/);
    assert.equal(c.body.messages[1].content, 'Say hi');
  }
});

test('one failing model does not stop the others', async () => {
  mock((m) => (m === 'a/one' ? new Response('', { status: 429 }) : answer('ok')));
  const out = await lines(await post({ job: 'x', models: ['a/one', 'b/two'] }));
  assert.equal(out.filter((l) => l.type === 'delivery').length, 1);
  assert.match(out.find((l) => l.type === 'error').message, /Rate limit/);
  assert.equal(out.at(-1).type, 'done');
});

test('own instructions and open review', async () => {
  const calls = mock(() => answer('ok'));
  const out = await lines(await post({ job: 'x', instructions: 'Answer with one haiku.', models: ['a/one', 'b/two'], blind: false }));
  assert.equal(calls[0].body.messages[0].content, 'Answer with one haiku.');
  assert.ok(out.filter((l) => l.type === 'delivery').every((l) => l.model));
});

test('bad requests never reach OpenRouter', async () => {
  const calls = mock(() => answer('ok'));
  const bad = [
    'not json', [], {}, { job: ' ' }, { job: 'x'.repeat(4001) }, { job: 'x', agent: 'Nobody' }, { job: 'x', agent: 'Writer', instructions: 'Both at the same time' },
    { job: 'x', instructions: 'short' }, { job: 'x', models: ['a/one'] }, { job: 'x', models: ['a/one', 'a/one'] }, { job: 'x', models: ['https://evil.test', 'a/one'] }, { job: 'x', blind: 'no' },
  ];
  for (const b of bad) assert.equal((await post(b)).status, 400, JSON.stringify(b).slice(0, 60));
  assert.equal((await post({ job: 'x' }, {})).status, 401);
  assert.equal((await post({ job: 'x', pad: 'y'.repeat(50_000) })).status, 413);
  assert.equal(calls.length, 0);
});

test('GET lists the agents and the default models', async () => {
  const j = await (await handler(new Request('https://example.test/api/fork'))).json();
  assert.ok(j.agents.some((a) => a.name === 'Auditor'));
  assert.equal(j.default_models.length, 4);
});
