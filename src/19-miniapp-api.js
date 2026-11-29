import { cleanTpl, cleanSty, isTpl, isSty } from './looks.js';
import { sendPhotoToChat } from './images.js';
import { cleanText } from './sanitize.js';
import { cleanWhatsApp, cleanSocial, parseSocials } from './social.js';
const JSONH = { 'content-type': 'application/json; charset=utf-8' };
function json(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: JSONH });
}

async function validateInitData(initData, botToken) {
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;
    params.delete('hash');
    const checkString = [...params.entries()].map(([k, v]) => k + '=' + v).sort().join('\n');
    const enc = new TextEncoder();
    const k1 = await crypto.subtle.importKey('raw', enc.encode('WebAppData'), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const secret = await crypto.subtle.sign('HMAC', k1, enc.encode(botToken));
    const k2 = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const sig = await crypto.subtle.sign('HMAC', k2, enc.encode(checkString));
    const hex = [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
    if (hex !== hash) return null;
    const authDate = Number(params.get('auth_date') || 0);
    if (!authDate || Math.abs(Date.now() / 1000 - authDate) > 86400) return null;
    return JSON.parse(params.get('user') || 'null');
  } catch (e) {
    return null;
  }
}

export async function handleMiniApi(env, request) {
  let body = {};
  try { body = await request.json(); } catch (e) { return json({ error: 'bad_request' }, 400); }
  const user = await validateInitData(body.initData || '', env.TELEGRAM_BOT_TOKEN);
  if (!user || !user.id) return json({ error: 'auth' }, 401);
  const { results: mine } = await env.DB.prepare('SELECT * FROM merchants WHERE telegram_user_id = ?').bind(String(user.id)).all();
  if (!mine.length) return json({ error: 'not_linked' }, 403);
  let merchant = mine[0];
  if (body.merchant) {
    const found = mine.find(m => m.slug === String(body.merchant));
    if (!found) return json({ error: 'not_linked' }, 403);
    merchant = found;
  }
  const mid = merchant.id;
  const LEVEL_NAMES = ['أساسية', 'مميزة', 'أعمال'];
  const lvlRow = await env.DB.prepare('SELECT level FROM accounts WHERE telegram_user_id = ?').bind(String(user.id)).first();
  const levelName = LEVEL_NAMES[Math.min(lvlRow && lvlRow.level >= 0 ? lvlRow.level : 0, LEVEL_NAMES.length - 1)];
  const a = body.action || 'state';

  if (a !== 'state' && !(await rateOk(env, user.id))) {
    return json({ error: 'rate_limited' }, 429);
  }

  if (a === 'upload_item_photo' || a === 'upload_logo') {
    const b64 = String(body.image || '');
    if (b64.length < 100 || b64.length > 7 * 1024 * 1024) return json({ error: 'bad_image' }, 400);
    let bytes;
    try { bytes = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0)); } catch (e) { return json({ error: 'bad_image' }, 400); }
    if (a === 'upload_item_photo') {
      const itemId = Number(body.item_id);
      const own = await env.DB.prepare('SELECT id, name FROM items WHERE id = ? AND merchant_id = ?').bind(itemId, mid).first();
      if (!own) return json({ error: 'bad_input' }, 400);
      const fileId = await sendPhotoToChat(env, user.id, bytes, '📷 صورة الصنف: ' + own.name);
      if (!fileId) return json({ error: 'tg_failed' }, 502);
      await env.DB.prepare('UPDATE items SET photo_file_id = ? WHERE id = ?').bind(fileId, itemId).run();
      return json({ ok: true });
    }
    const fileId = await sendPhotoToChat(env, user.id, bytes, '🖼 شعار المنيو: ' + merchant.name);
    if (!fileId) return json({ error: 'tg_failed' }, 502);
    await env.DB.prepare('UPDATE merchants SET logo_file_id = ? WHERE id = ?').bind(fileId, mid).run();
    return json({ ok: true });
  }

  if (a === 'state') {
    const { results: cats } = await env.DB.prepare('SELECT id, name, sort FROM categories WHERE merchant_id = ? ORDER BY sort, id').bind(mid).all();
    const { results: items } = await env.DB.prepare('SELECT id, category_id, name, description, price, available, sort, photo_file_id FROM items WHERE merchant_id = ? ORDER BY sort, id').bind(mid).all();
    return json({ merchant: { id: merchant.id, slug: merchant.slug, name: merchant.name, has_logo: merchant.logo_file_id ? 1 : 0, tagline: merchant.tagline, hours: merchant.hours, logo_letter: merchant.logo_letter, theme_color: merchant.theme_color, tpl: cleanTpl(merchant.tpl), sty: cleanSty(merchant.sty), listed: merchant.listed ? 1 : 0, views: merchant.views || 0, whatsapp: merchant.whatsapp || '', socials: parseSocials(merchant.socials) }, menus: mine.map(m => ({ slug: m.slug, name: m.name, listed: m.listed ? 1 : 0 })), level_name: levelName, categories: cats, items });
  }

  if (a === 'set_look') {
    const tpl = isTpl(body.tpl) ? body.tpl : cleanTpl(merchant.tpl);
    const sty = isSty(body.sty) ? body.sty : cleanSty(merchant.sty);
    await env.DB.prepare('UPDATE merchants SET tpl = ?, sty = ? WHERE id = ?').bind(tpl, sty, mid).run();
    return json({ ok: true, tpl, sty });
  }

  if (a === 'update_merchant') {
    const color = /^#[0-9a-fA-F]{6}$/.test(body.theme_color || '') ? body.theme_color : merchant.theme_color;
    const name = cleanText(body.name || merchant.name, 60) || merchant.name;
    let wa = merchant.whatsapp || '';
    if (body.whatsapp != null) {
      const raw = String(body.whatsapp).trim();
      if (raw) {
        wa = cleanWhatsApp(raw);
        if (!wa) return json({ error: 'bad_whatsapp' }, 400);
      } else wa = '';
    }
    let soc = merchant.socials || '';
    if (body.socials != null) {
      const out = {};
      for (const p of ['instagram', 'facebook', 'tiktok', 'x']) {
        const v = body.socials[p];
        if (v == null || String(v).trim() === '') continue;
        const u = cleanSocial(p, v);
        if (!u) return json({ error: 'bad_social', platform: p }, 400);
        out[p] = u;
      }
      soc = JSON.stringify(out);
    }
    await env.DB.prepare('UPDATE merchants SET name = ?, tagline = ?, hours = ?, logo_letter = ?, theme_color = ?, whatsapp = ?, socials = ? WHERE id = ?')
      .bind(name, cleanText(body.tagline, 120), cleanText(body.hours, 80), [...name][0] || 'م', color, wa, soc, mid).run();
    return json({ ok: true });
  }

  if (a === 'remove_logo') {
    await env.DB.prepare('UPDATE merchants SET logo_file_id = NULL WHERE id = ?').bind(mid).run();
    return json({ ok: true });
  }

  if (a === 'remove_item_photo') {
    const id = Number(body.item_id);
    await env.DB.prepare('UPDATE items SET photo_file_id = NULL WHERE id = ? AND merchant_id = ?').bind(id, mid).run();
    return json({ ok: true });
  }

  if (a === 'add_category') {
    const name = cleanText(body.name, 60);
    if (!name) return json({ error: 'name_required' }, 400);
    const max = await env.DB.prepare('SELECT COALESCE(MAX(sort), 0) AS m FROM categories WHERE merchant_id = ?').bind(mid).first();
    const ins = await env.DB.prepare('INSERT INTO categories (merchant_id, name, sort) VALUES (?, ?, ?)').bind(mid, name, max.m + 1).run();
    return json({ ok: true, id: ins.meta.last_row_id });
  }

  if (a === 'delete_category') {
    const cid = Number(body.category_id);
    await env.DB.prepare('DELETE FROM items WHERE category_id = ? AND merchant_id = ?').bind(cid, mid).run();
    await env.DB.prepare('DELETE FROM categories WHERE id = ? AND merchant_id = ?').bind(cid, mid).run();
    return json({ ok: true });
  }

  if (a === 'add_item') {
    const cid = Number(body.category_id);
    const own = await env.DB.prepare('SELECT id FROM categories WHERE id = ? AND merchant_id = ?').bind(cid, mid).first();
    const name = cleanText(body.name, 80);
    const price = Number(body.price);
    if (!own || !name || !(price > 0) || price >= 1000000) return json({ error: 'bad_input' }, 400);
    const max = await env.DB.prepare('SELECT COALESCE(MAX(sort), 0) AS m FROM items WHERE category_id = ? AND merchant_id = ?').bind(cid, mid).first();
    const ins = await env.DB.prepare('INSERT INTO items (merchant_id, category_id, name, description, price, sort) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(mid, cid, name, cleanText(body.description, 160), price, max.m + 1).run();
    return json({ ok: true, id: ins.meta.last_row_id });
  }

  if (a === 'update_item') {
    const id = Number(body.id);
    const own = await env.DB.prepare('SELECT id, category_id FROM items WHERE id = ? AND merchant_id = ?').bind(id, mid).first();
    if (!own) return json({ error: 'not_found' }, 404);
    const name = cleanText(body.name, 80);
    const price = Number(body.price);
    if (!name || !(price > 0) || price >= 1000000) return json({ error: 'bad_input' }, 400);
    let cid = own.category_id;
    if (body.category_id != null) {
      const ncid = Number(body.category_id);
      const cat = await env.DB.prepare('SELECT id FROM categories WHERE id = ? AND merchant_id = ?').bind(ncid, mid).first();
      if (!cat) return json({ error: 'bad_input' }, 400);
      cid = ncid;
    }
    await env.DB.prepare('UPDATE items SET name = ?, description = ?, price = ?, available = ?, category_id = ? WHERE id = ? AND merchant_id = ?')
      .bind(name, cleanText(body.description, 160), price, body.available ? 1 : 0, cid, id, mid).run();
    return json({ ok: true });
  }

  if (a === 'delete_item') {
    await env.DB.prepare('DELETE FROM items WHERE id = ? AND merchant_id = ?').bind(Number(body.id), mid).run();
    return json({ ok: true });
  }

  return json({ error: 'unknown_action' }, 400);
}

// Simple fixed-window limiter: at most 60 mutating actions per user per minute.
async function rateOk(env, userId) {
  const key = String(userId) + ':' + new Date().toISOString().slice(0, 16);
  await env.DB.prepare('INSERT INTO rate_limit (key, count) VALUES (?, 1) ON CONFLICT(key) DO UPDATE SET count = count + 1').bind(key).run();
  const row = await env.DB.prepare('SELECT count FROM rate_limit WHERE key = ?').bind(key).first();
  return !row || row.count <= 60;
}
