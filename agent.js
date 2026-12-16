// Custom agents: check one, and turn it into a link and back.
// Plain functions with no page access, so they can be tested with Node (see test/agent.test.mjs).

const AGENT_LIMITS = { name: 24, about: 90, rules: 1500, job: 1000 };

// Links can come from anyone, so nothing is used before it passes here.
function cleanAgent(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  for (const key of Object.keys(AGENT_LIMITS)) {
    const value = raw[key] ?? '';
    if (typeof value !== 'string') return null;
    out[key] = value.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim();
    if (out[key].length > AGENT_LIMITS[key]) return null;
  }
  out.name = out.name.replace(/\s+/g, ' ');
  out.about = out.about.replace(/\s+/g, ' ');
  if (!/^[\p{L}\p{N}][\p{L}\p{N} .'&-]*$/u.test(out.name) || out.rules.length < 10) return null;
  return out;
}

function encodeAgent(agent) {
  const a = cleanAgent(agent);
  if (!a) throw Error('This agent is not valid.');
  const bytes = new TextEncoder().encode(JSON.stringify([a.name, a.about, a.rules, a.job]));
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeAgent(code) {
  if (typeof code !== 'string' || code.length > 16000 || !/^[\w-]+$/.test(code)) return null;
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const list = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!Array.isArray(list) || list.length !== 4) return null;
    const [name, about, rules, job] = list;
    return cleanAgent({ name, about, rules, job });
  } catch {
    return null;
  }
}
