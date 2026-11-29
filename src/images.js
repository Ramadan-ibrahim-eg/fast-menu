// Telegram-hosted images: D1 stores file_ids only; the worker resolves and proxies with long cache.
export async function serveImage(env, ctx, request, kind, id) {
  const cache = caches.default;
  const cacheKey = new Request(request.url + '?v2', request);
  const cached = await cache.match(cacheKey);
  if (cached) return cached;
  let row = null;
  if (kind === 'item') {
    row = await env.DB.prepare('SELECT i.photo_file_id AS f, m.listed AS l FROM items i JOIN merchants m ON m.id = i.merchant_id WHERE i.id = ?').bind(id).first();
  } else {
    row = await env.DB.prepare('SELECT logo_file_id AS f, listed AS l FROM merchants WHERE id = ?').bind(id).first();
  }
  if (!row || !row.f || !row.l) return new Response('not found', { status: 404 });
  const fr = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/getFile?file_id=' + encodeURIComponent(row.f));
  const fj = await fr.json();
  if (!fj.ok || !fj.result || !fj.result.file_path) {
    if (fr.status === 400) ctx.waitUntil(clearBrokenFileId(env, kind, id));
    return new Response('not found', { status: 404 });
  }
  const up = await fetch('https://api.telegram.org/file/bot' + env.TELEGRAM_BOT_TOKEN + '/' + fj.result.file_path);
  if (!up.ok || !up.body) return new Response('not found', { status: 404 });
  const res = new Response(up.body, {
    headers: {
      'content-type': ((up.headers.get('content-type') || '').startsWith('image/') ? up.headers.get('content-type') : 'image/jpeg'),
      'cache-control': 'public, max-age=31536000, immutable'
    }
  });
  ctx.waitUntil(cache.put(cacheKey, res.clone()));
  return res;
}

export async function sendPhotoToChat(env, chatId, bytes, caption) {
  const fd = new FormData();
  fd.append('chat_id', String(chatId));
  fd.append('photo', new Blob([bytes], { type: 'image/jpeg' }), 'photo.jpg');
  if (caption) fd.append('caption', caption);
  const r = await fetch('https://api.telegram.org/bot' + env.TELEGRAM_BOT_TOKEN + '/sendPhoto', { method: 'POST', body: fd });
  const j = await r.json();
  if (!j.ok || !j.result || !j.result.photo || !j.result.photo.length) return null;
  const sizes = j.result.photo;
  return sizes[sizes.length - 1].file_id;
}

// Telegram says this file_id is permanently invalid: forget it so the menu
// stops asking for a broken image (the merchant can simply re-send the photo).
async function clearBrokenFileId(env, kind, id) {
  if (kind === 'item') {
    await env.DB.prepare('UPDATE items SET photo_file_id = NULL WHERE id = ?').bind(id).run();
  } else {
    await env.DB.prepare('UPDATE merchants SET logo_file_id = NULL WHERE id = ?').bind(id).run();
  }
}
