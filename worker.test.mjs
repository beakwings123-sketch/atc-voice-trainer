// Cloudflare Worker tests for atc-voice-trainer
// Run with: node worker.test.mjs
import worker from './worker.js';

const ORIGIN = 'https://beakwings123-sketch.github.io';
const results = [];
let groqMode = 'ok';

globalThis.fetch = async (url) => {
  const u = String(url);
  if (!u.includes('api.groq.com')) return new Response('unexpected fetch', { status: 590 });
  if (groqMode === 'ok') return new Response(JSON.stringify({ text: 'Shandong Airlines 218, cleared to Shanghai Pudong via WUXI 2 departure, runway 36L.' }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  if (groqMode === '429') return new Response(JSON.stringify({ error: { message: 'Rate limit exceeded' } }), { status: 429, headers: { 'Content-Type': 'application/json' } });
  if (groqMode === '401') return new Response(JSON.stringify({ error: { message: 'Invalid API key' } }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  return new Response('<html>502 Bad Gateway</html>', { status: 502 });
};

const call = (path, { method = 'GET', origin = ORIGIN, token, headers = {}, body, env } = {}) => {
  const h = { Origin: origin, ...headers };
  if (token) h['X-App-Token'] = token;
  const e = { ALLOWED_ORIGIN: ORIGIN, APP_TOKEN: 'tok123', GROQ_API_KEY: 'test-key', ...(env || {}) };
  return worker.fetch(new Request('https://worker.example.com' + path, { method, headers: h, body }), e);
};

const check = (name, cond, detail = '') => {
  results.push({ name, pass: !!cond });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -> ' + detail : ''}`);
};

const baseFd = new FormData();
baseFd.append('file', new File([new Uint8Array([1, 2, 3, 4, 5])], 'pilot-answer.webm', { type: 'audio/webm' }));
baseFd.append('mode', 'atc');
const form = () => { const fd = new FormData(); for (const [k, v] of baseFd.entries()) fd.append(k, v); return fd; };

// /health does not check Groq (known behaviour; the app now uses /diagnostic for readiness)
let r = await call('/health', { env: { APP_TOKEN: '' } });
let j = await r.json();
check('GET /health returns 200 ok', r.status === 200 && j.ok === true, `${r.status}`);

// /diagnostic reports configuration without leaking secrets
r = await call('/diagnostic', { token: 'tok123' });
j = await r.json();
check('/diagnostic returns 200 and flags Groq configured', r.status === 200 && j.groq_configured === true && /test-key/.test(JSON.stringify(j)) === false, `${r.status} ${JSON.stringify(j)}`);
r = await call('/diagnostic', { env: { GROQ_API_KEY: '', APP_TOKEN: '' } });
j = await r.json();
check('/diagnostic reports missing GROQ_API_KEY without returning it', r.status === 200 && j.groq_configured === false && !('GROQ_API_KEY' in j), `${r.status} ${JSON.stringify(j)}`);

// /transcribe without Groq key
r = await call('/transcribe', { method: 'POST', token: 'tok123', body: new FormData(), env: { GROQ_API_KEY: '' } });
j = await r.json().catch(() => ({}));
check('/transcribe without GROQ_API_KEY returns 500 + clear error', r.status === 500 && /missing the GROQ_API_KEY/.test(j.error || ''), `${r.status} ${j.error}`);

// APP_TOKEN enforcement
r = await call('/transcribe', { method: 'POST', headers: { 'X-App-Token': 'wrong' }, body: new FormData() });
j = await r.json().catch(() => ({}));
check('/transcribe with wrong APP_TOKEN returns 401', r.status === 401 && /Unauthorized/.test(j.error || ''), `${r.status} ${j.error}`);

// wrong origin: JSON + CORS echo so the browser can show the real reason
r = await call('/transcribe', { method: 'POST', origin: 'https://evil.example', body: new FormData() });
j = await r.json().catch(() => ({}));
check('wrong Origin returns 403 JSON', r.status === 403 && /Origin not allowed/.test(j.error || ''), `${r.status} ${j.error}`);
check('wrong Origin response echoes the request origin for diagnostics', r.headers.get('access-control-allow-origin') === 'https://evil.example', String(r.headers.get('access-control-allow-origin')));

// happy path
const fd = form();
groqMode = 'ok';
r = await call('/transcribe', { method: 'POST', token: 'tok123', body: fd });
j = await r.json().catch(() => ({}));
check('/transcribe happy path returns 200 + text', r.status === 200 && typeof j.text === 'string' && j.text.length > 0, `${r.status}`);
check('response exposes CORS allow-origin for the app origin', r.headers.get('access-control-allow-origin') === ORIGIN, String(r.headers.get('access-control-allow-origin')));

// Groq 429 / 401 pass through with upstreamStatus
groqMode = '429';
r = await call('/transcribe', { method: 'POST', token: 'tok123', body: fd });
j = await r.json().catch(() => ({}));
check('/transcribe passes Groq 429 through with upstreamStatus', r.status === 429 && j.upstreamStatus === 429 && /Rate limit/.test(j.error || ''), `${r.status} upstream=${j.upstreamStatus}`);
groqMode = '401';
r = await call('/transcribe', { method: 'POST', token: 'tok123', body: fd });
j = await r.json().catch(() => ({}));
check('/transcribe passes Groq 401 through', r.status === 401 && /Invalid API key/.test(j.error || ''), `${r.status}`);

// non-JSON upstream
groqMode = 'html';
r = await call('/transcribe', { method: 'POST', token: 'tok123', body: fd });
j = await r.json().catch(() => ({}));
check('/transcribe with non-JSON upstream returns JSON error', r.status === 502 && typeof j.error === 'string', `${r.status}`);

// early content-length rejection (headers lie; worker should not parse the body)
r = await call('/transcribe', { method: 'POST', token: 'tok123', headers: { 'Content-Length': String(30 * 1024 * 1024) }, body: new FormData() });
j = await r.json().catch(() => ({}));
check('oversized Content-Length rejected before parsing (413)', r.status === 413 && /24 MB/.test(j.error || ''), `${r.status} ${j.error}`);

// recording duration guard
r = await call('/transcribe', { method: 'POST', token: 'tok123', headers: { 'X-Recording-Duration': '121' }, body: form() });
j = await r.json().catch(() => ({}));
check('recording duration above 120 seconds is rejected (413)', r.status === 413 && /120-second limit/.test(j.error || ''), `${r.status} ${j.error}`);

// Cloudflare rate-limit binding can reject a request
r = await call('/transcribe', { method: 'POST', token: 'tok123', body: form(), env: { TRANSCRIBE_LIMITER: { limit: async () => ({ success: false }) } } });
j = await r.json().catch(() => ({}));
check('TRANSCRIBE_LIMITER binding rejection returns 429', r.status === 429 && /rate limit/i.test(j.error || ''), `${r.status} ${j.error}`);

// Deepgram token missing secret
r = await call('/deepgram-token', { method: 'POST', token: 'tok123', env: { DEEPGRAM_API_KEY: '' } });
j = await r.json().catch(() => ({}));
check('/deepgram-token without DEEPGRAM_API_KEY returns 500', r.status === 500 && /missing the DEEPGRAM_API_KEY/.test(j.error || ''), `${r.status}`);

// preflight
r = await call('/transcribe', { method: 'OPTIONS', headers: { 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'X-App-Token, Content-Type' } });
check('OPTIONS preflight returns 204 with allowed headers', r.status === 204 && r.headers.get('access-control-allow-headers')?.includes('X-App-Token'), `${r.status}`);

const failed = results.filter(x => !x.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) process.exitCode = 1;
