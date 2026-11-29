import { getMenu } from './db.js';
import logoDataUri from './logo.js';
import { handleUpdate } from './bot.js';
import { handleMiniApi } from './miniapp-api.js';
import { renderApp } from './miniapp-page.js';
import qrJs from './qrcodejs.js';
import { serveImage } from './images.js';
import { isTpl, isSty } from './looks.js';
import { renderLanding, renderMenu, renderNotFound } from './render.js';

const HTML = { 'content-type': 'text/html; charset=utf-8' };
const JSONH = { 'content-type': 'application/json; charset=utf-8' };

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/telegram/webhook' && request.method === 'POST') {
      if (request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.TELEGRAM_SECRET_TOKEN) {
        return new Response('forbidden', { status: 403 });
      }
      const update = await request.json();
      ctx.waitUntil(handleUpdate(env, update));
      return new Response('ok');
    }

    if (path === '/app') {
      return new Response(renderApp(), { headers: { ...HTML, 'x-robots-tag': 'noindex' } });
    }

    if (path === '/api/miniapp' && request.method === 'POST') {
      const apiRes = await handleMiniApi(env, request);
      apiRes.headers.set('x-robots-tag', 'noindex');
      return apiRes;
    }

    if (path === '/robots.txt') {
      return new Response('User-agent: *\nAllow: /\nDisallow: /app\nDisallow: /api/\n\nSitemap: https://www.fast-menu.workers.dev/sitemap.xml\n', { headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }

    if (path === '/sitemap.xml') {
      const { results: sm } = await env.DB.prepare(
        "SELECT m.slug, (SELECT COUNT(*) FROM items i WHERE i.merchant_id = m.id) AS items_count FROM merchants m WHERE m.listed = 1 ORDER BY m.id"
      ).all();
      const urls = ['<url><loc>https://www.fast-menu.workers.dev/</loc></url>']
        .concat(sm.filter(x => x.items_count > 0).map(x => '<url><loc>https://www.fast-menu.workers.dev/m/' + x.slug + '</loc></url>'));
      return new Response('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join('') + '</urlset>', { headers: { 'content-type': 'application/xml; charset=utf-8' } });
    }

    const imgMatch = path.match(/^\/img\/(item|logo)\/(\d+)$/);
    if (imgMatch) {
      return serveImage(env, ctx, request, imgMatch[1], Number(imgMatch[2]));
    }

    if (path === '/qr.js') {
      return new Response(qrJs, { headers: { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'public, max-age=86400' } });
    }

    if (path === '/logo.png') {
      const b64 = logoDataUri.split(',')[1];
      const bytes = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0));
      return new Response(bytes, { headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' } });
    }

    if (path === '/' || path === '') {
      const { results: rows } = await env.DB.prepare(
        "SELECT m.slug, m.name, m.tagline, m.created_at, m.telegram_user_id, (SELECT COUNT(*) FROM items i WHERE i.merchant_id = m.id) AS items_count FROM merchants m WHERE m.listed = 1 ORDER BY m.created_at DESC, m.id DESC"
      ).all();
      return new Response(renderLanding(url.origin, rows.filter(r => r.items_count > 0)), { headers: HTML });
    }

    if (path === '/preview') {
      const q = url.searchParams;
      const col = /^#[0-9a-fA-F]{6}$/.test(q.get('c') || '') ? q.get('c') : '#7a4a21';
      const it = (id, name, description, price, available, has_photo) => ({ id, name, description, price, available, has_photo });
      const data = { merchant: { id: 0, slug: 'sample', name: 'مقهى المثال', tagline: 'قهوة مختصة وحلويات يومية', logo_letter: 'م', logo_file_id: null, theme_color: col, hours: 'يوميا من 8 صباحا حتى 12 مساء', listed: 1, whatsapp: '', socials: '' },
        categories: [
          { id: 1, name: 'مشروبات ساخنة', items: [it(1, 'قهوة تركي', 'بن محوج وتحميص وسط', 35, 1, 1), it(2, 'كابتشينو', 'إسبريسو مع حليب مبخر', 55, 1, 1), it(3, 'شاي بالنعناع', '', 25, 0, 0)] },
          { id: 2, name: 'حلويات', items: [it(4, 'كنافة بالقشطة', 'تقدم ساخنة', 70, 1, 1), it(5, 'تشيز كيك', 'بصوص التوت', 85, 1, 1)] }
        ] };
      return new Response(renderMenu(data, url.origin, { tpl: isTpl(q.get('tpl')) ? q.get('tpl') : 'classic', sty: isSty(q.get('sty')) ? q.get('sty') : 'default', sample: true }), { headers: { ...HTML, 'x-robots-tag': 'noindex' } });
    }

    if (path === '/p.svg') {
      const n = Number(url.searchParams.get('n')) % 4 || 0;
      const g = [['#d9a066', '#8a5a2b'], ['#e8c4a0', '#b5651d'], ['#c9a27a', '#6b4423'], ['#f0d9b5', '#a0522d']][n];
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + g[0] + '"/><stop offset="1" stop-color="' + g[1] + '"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><circle cx="200" cy="150" r="70" fill="#fff" fill-opacity=".35"/></svg>';
      return new Response(svg, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' } });
    }

    const menuMatch = path.match(/^\/m\/([a-z0-9-]+)\/?$/);
    if (menuMatch) {
      const data = await getMenu(env.DB, menuMatch[1]);
      if (!data || !data.merchant.listed) return new Response(renderNotFound(), { status: 404, headers: HTML });
      ctx.waitUntil(env.DB.prepare('UPDATE merchants SET views = views + 1 WHERE id = ?').bind(data.merchant.id).run());
      return new Response(renderMenu(data, url.origin), { headers: HTML });
    }

    const apiMatch = path.match(/^\/api\/menu\/([a-z0-9-]+)$/);
    if (apiMatch) {
      const data = await getMenu(env.DB, apiMatch[1]);
      if (!data || !data.merchant.listed) return new Response(JSON.stringify({ error: 'not_found' }), { status: 404, headers: JSONH });
      return new Response(JSON.stringify(data), { headers: JSONH });
    }

    return new Response(renderNotFound(), { status: 404, headers: HTML });
  }
};
