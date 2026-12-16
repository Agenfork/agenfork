import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

// receipt.js is a browser script: load it as one and read what it defines.
const code = readFileSync(new URL('../receipt.js', import.meta.url), 'utf8');
const context = vm.createContext({ TextEncoder, crypto, Uint8Array });
const r = vm.runInContext(`${code};({MEMO,RECEIPTS,un58,to58,memoTx,sha256,parseReceipt})`, context);

const PAYER = '4ETf86tK7b4W72f27kNLJLgRWi9UfJjgH4koHGUXMFtn';
const receipt = {
  app: 'agenfork', v: 1, agent: 'Writer', blind: true, models: ['a/one:free', 'b/two:free'], merged: 'b/two:free',
  job_sha256: 'a'.repeat(64), delivery_sha256: 'b'.repeat(64), at: '2026-12-16T00:00:00.000Z',
};

test('base58 round-trips, leading zero bytes included', () => {
  assert.equal(r.to58(r.un58(PAYER)), PAYER);
  assert.deepEqual([...r.un58('1'.repeat(32))], Array(32).fill(0));
  assert.equal(r.to58(new Uint8Array(32)), '1'.repeat(32));
});

test('base58 rejects characters outside the alphabet', () => {
  assert.throws(() => r.un58('0OIl'), /not a valid/);
});

test('the receipts address is the hash it claims to be', () => {
  assert.equal(Buffer.from(r.un58(r.RECEIPTS)).toString('hex'), createHash('sha256').update('agenfork receipts v1').digest('hex'));
});

test('a transaction has one signer, three accounts and the exact text', () => {
  const text = JSON.stringify(receipt);
  const tx = Buffer.from(r.memoTx(PAYER, '1'.repeat(32), text));
  assert.equal(tx[0], 1);
  assert.deepEqual([...tx.subarray(65, 69)], [1, 0, 2, 3]);
  assert.equal(r.to58(tx.subarray(69, 101)), PAYER);
  assert.equal(r.to58(tx.subarray(101, 133)), r.RECEIPTS);
  assert.equal(r.to58(tx.subarray(133, 165)), r.MEMO);
  assert.equal(tx.subarray(-text.length).toString(), text);
  assert.ok(tx.length <= 1232, 'fits in one Solana packet');
});

test('sha256 matches Node', async () => {
  assert.equal(await r.sha256('héllo'), createHash('sha256').update('héllo').digest('hex'));
});

test('receipts are read with or without the length prefix', () => {
  const text = JSON.stringify(receipt);
  assert.equal(r.parseReceipt(text).merged, 'b/two:free');
  assert.equal(r.parseReceipt(`[${text.length}] ${text}`).merged, 'b/two:free');
});

test('malformed or foreign memos are ignored', () => {
  const bad = (change) => r.parseReceipt(JSON.stringify({ ...receipt, ...change }));
  assert.equal(r.parseReceipt('hello'), null);
  assert.equal(r.parseReceipt('null'), null);
  assert.equal(bad({ app: 'other' }), null);
  assert.equal(bad({ merged: 'not/in-the-fork' }), null);
  assert.equal(bad({ delivery_sha256: 'xyz' }), null);
});
