import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const code = readFileSync(new URL('../agent.js', import.meta.url), 'utf8');
const context = vm.createContext({ TextEncoder, TextDecoder, atob, btoa, Uint8Array });
const { cleanAgent, encodeAgent, decodeAgent, AGENT_LIMITS } = vm.runInContext(`${code};({cleanAgent,encodeAgent,decodeAgent,AGENT_LIMITS})`, context);

const agent = { name: 'Haiku Poet', about: 'Writes haiku', rules: 'You are a poet. Answer with one haiku.', job: 'A poem about 雪 & café\nTwo lines 🚀' };
const plain = (x) => JSON.parse(JSON.stringify(x));

test('an agent survives the trip through a link, in any language', () => {
  const link = encodeAgent(agent);
  assert.match(link, /^[\w-]+$/);
  assert.deepEqual(plain(decodeAgent(link)), agent);
});

test('the largest agent still fits in a link', () => {
  const big = { name: 'A'.repeat(AGENT_LIMITS.name), about: 'é'.repeat(AGENT_LIMITS.about), rules: '雪'.repeat(AGENT_LIMITS.rules), job: '雪'.repeat(AGENT_LIMITS.job) };
  assert.deepEqual(plain(decodeAgent(encodeAgent(big))), big);
});

test('limits and required fields are enforced', () => {
  assert.equal(cleanAgent({ ...agent, name: '' }), null);
  assert.equal(cleanAgent({ ...agent, name: 'A'.repeat(25) }), null);
  assert.equal(cleanAgent({ ...agent, rules: 'short' }), null);
  assert.equal(cleanAgent({ ...agent, rules: 'x'.repeat(1501) }), null);
  assert.equal(cleanAgent({ ...agent, rules: 42 }), null);
});

test('names cannot carry markup or start with a symbol', () => {
  for (const name of ['<img src=x>', '__proto__', '"quoted"', ' . ']) assert.equal(cleanAgent({ ...agent, name }), null, name);
});

test('hidden and direction-changing characters are removed', () => {
  const a = cleanAgent({ ...agent, name: 'Wri\u200bter', rules: 'Visible rules only\u202e\u0007 here' });
  assert.equal(a.name, 'Writer');
  assert.equal(a.rules, 'Visible rules only here');
});

test('broken links are refused', () => {
  for (const bad of ['', 'a', '%%%', 'bm90IGpzb24', btoa('[]'), btoa('{"name":"x"}'), 'A'.repeat(20000), null]) assert.equal(decodeAgent(bad), null);
});
