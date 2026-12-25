// Stickers for the words people type, from KLIPY (docs.klipy.com). It runs in the main process, so the key stays out of the pages.
//
// Their rules: asked for from the person's own computer, shown in the order they come, and loaded from the address they give,
// as it is, never from a copy of ours.
const API = 'https://api.klipy.com/api/v1';
const MOST = 8; // the fewest they'll send
const PLACE = /^https:\/\/static\d?\.klipy\.com\/[\w\-./%?=&~+,:@]{1,400}$/;
const SMALL = ['sm', 'xs', 'md', 'hd']; // sizes, the best one for an emote first
const TYPES = ['webp', 'gif', 'png'];

// The address to show an item from, or ''.
function addressOf(item) {
  for (const size of SMALL) {
    for (const type of TYPES) {
      const url = item?.file?.[size]?.[type]?.url;
      if (typeof url === 'string' && PLACE.test(url)) return url;
    }
  }
  return '';
}
// What came back, as [{ url }]. Ads and anything we can't show are left out.
function readStickers(answer) {
  const items = Array.isArray(answer?.data?.data) ? answer.data.data : Array.isArray(answer?.data) ? answer.data : [];
  return items.map((item) => ({ url: addressOf(item) })).filter(({ url }) => url).slice(0, MOST);
}
// who: a made-up id for this computer, which they ask for. Resolves to null if it didn't work.
async function findStickers(key, text, who, get = fetch) {
  const q = String(text ?? '').trim().slice(0, 40);
  if (!key || !q) return null;
  const asked = new URLSearchParams({ q, page: 1, per_page: MOST, customer_id: who, content_filter: 'high', format_filter: 'webp,gif' });
  try {
    const answer = await get(`${API}/${encodeURIComponent(key)}/stickers/search?${asked}`, { signal: AbortSignal.timeout(8000) });
    return answer.ok ? readStickers(await answer.json()) : null;
  } catch {
    return null;
  }
}

// A word someone typed, on a list of its own (docs/words.sql), so the popular ones can get a drawn icon. Just the word: not who, nor
// which group. Without the list, nothing happens.
async function noteWord({ supabaseUrl, supabaseKey }, word, send = fetch) {
  const text = String(word ?? '').trim().toLowerCase().slice(0, 20);
  if (!supabaseUrl || !supabaseKey || !text) return;
  try {
    await send(`${supabaseUrl}/rest/v1/typed_words`, {
      method: 'POST',
      headers: { apikey: supabaseKey, 'content-type': 'application/json', prefer: 'return=minimal' },
      body: JSON.stringify({ word: text }),
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    // another time
  }
}

module.exports = { findStickers, readStickers, noteWord };
