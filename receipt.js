// Receipts on Solana devnet: build the transaction, read it back, check a delivery against it.
// Plain functions with no page access, so they can be tested with Node (see test/receipt.test.mjs).

const MEMO = 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
// Every receipt also lists this address, which makes all of them findable from the chain.
// It is the SHA-256 of "agenfork receipts v1". Nobody holds a key for it and it receives nothing.
const RECEIPTS = '7k5ep6oXdojxKpwF44kvS91wKvqMhpyGHsMcmeqTeNCa';

const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const un58 = (s) => {
  let n = 0n;
  for (const c of s) {
    const i = B58.indexOf(c);
    if (i < 0) throw Error('This is not a valid Solana address or signature.');
    n = n * 58n + BigInt(i);
  }
  const out = [];
  while (n) {
    out.unshift(Number(n & 255n));
    n >>= 8n;
  }
  for (const c of s) {
    if (c !== '1') break;
    out.unshift(0);
  }
  return Uint8Array.from(out);
};
const to58 = (bytes) => {
  let n = 0n;
  let s = '';
  for (const x of bytes) n = n * 256n + BigInt(x);
  while (n) {
    s = B58[Number(n % 58n)] + s;
    n /= 58n;
  }
  for (const x of bytes) {
    if (x) break;
    s = '1' + s;
  }
  return s;
};
const compact = (n) => (n < 128 ? [n] : [(n & 127) | 128, n >> 7]);

// Legacy transaction: one signer (the fee payer) and one instruction to the Memo program.
function memoTx(payer, blockhash, text) {
  const data = new TextEncoder().encode(text);
  return Uint8Array.from([
    1, ...new Uint8Array(64), // one empty signature, filled in by the wallet
    1, 0, 2, // one signer, two read-only accounts that do not sign
    3, ...un58(payer), ...un58(RECEIPTS), ...un58(MEMO),
    ...un58(blockhash),
    1, 2, 1, 0, ...compact(data.length), ...data, // program #2, account #0, the text
  ]);
}

const sha256 = async (text) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))]
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');

// Anyone can write a memo, so a receipt is only accepted when every field has the right shape.
function parseReceipt(memo) {
  let r;
  try {
    r = JSON.parse(String(memo).replace(/^\[\d+\]\s*/, ''));
  } catch {
    return null;
  }
  const hash = (x) => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x);
  const ok =
    r && r.app === 'agenfork' && typeof r.agent === 'string' && typeof r.merged === 'string' &&
    Array.isArray(r.models) && r.models.includes(r.merged) && hash(r.job_sha256) && hash(r.delivery_sha256);
  return ok ? r : null;
}
