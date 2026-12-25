const { test } = require('node:test');
const assert = require('node:assert/strict');
const { findStickers, readStickers, noteWord } = require('../stickers.js');

const at = (name) => `https://static.klipy.com/ii/abc/${name}.webp`;
const item = (name, sizes = ['hd', 'sm']) => ({ slug: name, file: Object.fromEntries(sizes.map((size) => [size, { webp: { url: at(`${name}-${size}`) } }])) });

test('stickers: the small size, in the order they came, and only from KLIPY', () => {
  assert.deepEqual(readStickers({ result: true, data: { data: [item('b'), item('a', ['hd'])] } }), [{ url: at('b-sm') }, { url: at('a-hd') }]);
  const bad = ['http://static.klipy.com/a.webp', 'https://static.klipy.com.evil.com/a.webp', 'https://evil.com/a.webp', 'https://static.klipy.com/a.webp" onerror="x', 'data:image/png;base64,AA', 5];
  assert.deepEqual(readStickers({ data: { data: bad.map((url) => ({ file: { sm: { webp: { url } } } })) } }), []);
  for (const nothing of [null, {}, { data: null }, { data: { data: [{ type: 'ad' }, null] } }]) assert.deepEqual(readStickers(nothing), []);
});

test('stickers: asks once, for something clean, and a failure is just nothing', async () => {
  let asked;
  const get = async (url) => ((asked = new URL(url)), { ok: true, json: async () => ({ data: { data: [item('a')] } }) });
  assert.deepEqual(await findStickers('KEY', ' mahjong & tea ', 'me', get), [{ url: at('a-sm') }]);
  assert.equal(asked.pathname, '/api/v1/KEY/stickers/search');
  assert.equal(asked.searchParams.get('q'), 'mahjong & tea');
  assert.equal(asked.searchParams.get('content_filter'), 'high');
  assert.equal(await findStickers('', 'tea', 'me', get), null);
  assert.equal(await findStickers('KEY', 'tea', 'me', async () => ({ ok: false })), null);
  assert.equal(await findStickers('KEY', 'tea', 'me', async () => { throw new Error('offline'); }), null);
});

test('typed words: only the word goes, and no list is no problem', async () => {
  let sent;
  const send = async (url, options) => (sent = { url, body: JSON.parse(options.body) });
  await noteWord({ supabaseUrl: 'https://x.supabase.co', supabaseKey: 'k' }, ' Mahjong ', send);
  assert.deepEqual(sent, { url: 'https://x.supabase.co/rest/v1/typed_words', body: { word: 'mahjong' } });
  await noteWord({ supabaseUrl: 'https://x.supabase.co', supabaseKey: 'k' }, 'tea', async () => { throw new Error('offline'); });
});
