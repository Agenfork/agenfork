import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const code = readFileSync(new URL('../card.js', import.meta.url), 'utf8');
const { pickText, joinNames, wrapWords } = vm.runInContext(`${code};({pickText,joinNames,wrapWords})`, vm.createContext({}));

test('the post names the pick and the other models', () => {
  const t = pickText({ winner: 'GLM 5.3', others: ['Gemma 4', 'Nemotron 3'], blind: true });
  assert.match(t, /^I picked GLM 5\.3 without seeing its name\./);
  assert.match(t, /Gemma 4 and Nemotron 3\./);
});

test('an open review is never called blind', () => {
  assert.doesNotMatch(pickText({ winner: 'GLM 5.3', others: [], blind: false }), /without seeing|blind/);
});

test('the post fits on X even with very long names', () => {
  const long = 'Very Long Model Name '.repeat(8).trim();
  assert.ok(pickText({ winner: long, others: [long, long, long], blind: true }).length <= 280);
});

test('names are joined as a sentence', () => {
  assert.equal(joinNames([]), '');
  assert.equal(joinNames(['A']), 'A');
  assert.equal(joinNames(['A', 'B', 'C']), 'A, B and C');
});

test('words wrap without losing any', () => {
  const ctx = { measureText: (s) => ({ width: s.length * 10 }) };
  const lines = wrapWords(ctx, 'Nemotron 3 Ultra 550B', 120);
  assert.equal([...lines].join(' '), 'Nemotron 3 Ultra 550B');
  assert.ok(lines.length > 1);
});
