import { parseSocials } from './social.js';
import { cleanTpl, cleanSty, styleVars, TEMPLATE_CSS } from './looks.js';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function theme(c) {
  return /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#7a4a21';
}

function fmtPrice(p) {
  const n = Number(p);
  const v = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return v + ' ج.م';
}

const BASE_CSS = `
* { margin: 0; padding: 0; box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body {
  font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
  background: #faf6f0; color: #2b2118; min-height: 100vh;
}
a { color: inherit; }
.qrdl { margin-top: 10px; display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
.qrdl-btn { background: #fff; color: #7a4a21; border: 1px solid #e3d7c8; border-radius: 999px; padding: 9px 16px; font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit; }
.dir { max-width: 480px; margin: 0 auto; padding: 0 20px 40px; }
.dir h2 { font-size: 19px; color: #2b2118; margin-bottom: 12px; text-align: center; }
.dir ul { list-style: none; }
.dir .mgroup { background: #fff; border-radius: 14px; padding: 12px 16px; margin-bottom: 10px; box-shadow: 0 1px 3px rgba(60,40,20,.06); }
.dir .mname { font-weight: 800; color: #7a4a21; font-size: 15px; margin-bottom: 6px; }
.dir .mlink { display: block; padding: 6px 0; font-size: 15px; text-decoration: none; border-bottom: 1px solid #f0e9df; }
.dir .mlink:last-child { border-bottom: none; }
.dir .mlink::before { content: '↗ '; color: #b09a80; }
.dir .mtag { font-size: 12px; color: #6f6252; }
`;

export function renderMenu(data, origin, opts) {
  opts = opts || {};
  const { merchant, categories } = data;
  const c = theme(merchant.theme_color);
  const tpl = cleanTpl(opts.tpl || merchant.tpl);
  const sty = cleanSty(opts.sty || merchant.sty);
  const sample = !!opts.sample;
  const menuUrl = origin + '/m/' + merchant.slug;
  const jsonMenuUrl = JSON.stringify(menuUrl);
  const desc = merchant.tagline || ('المنيو الإلكترونية لـ ' + merchant.name + ': تصفح الأصناف والأسعار مباشرة من هاتفك، دون تطبيقات.');
  const ogImage = merchant.logo_file_id ? (origin + '/img/logo/' + merchant.id) : (origin + '/logo.png');
  const waNum = /^\d{10,15}$/.test(merchant.whatsapp || '') ? merchant.whatsapp : '';
  const socials = parseSocials(merchant.socials);
  const socialUrls = Object.values(socials);
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: merchant.name,
    url: menuUrl,
    description: desc,
    ...(merchant.logo_file_id ? { image: ogImage, logo: ogImage } : {}),
    ...(socialUrls.length ? { sameAs: socialUrls } : {}),
    hasMenu: {
      '@type': 'Menu',
      url: menuUrl,
      inLanguage: 'ar',
      hasMenuSection: categories.map(cat => ({
        '@type': 'MenuSection',
        name: cat.name,
        hasMenuItem: cat.items.map(it => ({
          '@type': 'MenuItem',
          name: it.name,
          ...(it.description ? { description: it.description } : {}),
          offers: { '@type': 'Offer', price: String(it.price), priceCurrency: 'EGP', availability: it.available ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' }
        }))
      }))
    }
  };
  const ldJson = JSON.stringify(ld).replace(/</g, '\\u003c');

  const catsNav = categories.map((cat, i) =>
    `<a class="chip${i === 0 ? ' active' : ''}" href="#cat-${cat.id}">${esc(cat.name)}</a>`).join('');

  const WA_ICON = '<svg viewBox="0 0 24 24" width="30" height="30" fill="#fff" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';
  const SOCIAL_META = {
    instagram: { label: 'انستجرام', color: '#E1306C', icon: '<svg viewBox="0 0 24 24" width="22" height="22" fill="#E1306C" aria-hidden="true"><path d="M12 0C8.74 0 8.333.015 7.053.072 5.775.132 4.905.333 4.14.63c-.789.306-1.459.717-2.126 1.384S.935 3.35.63 4.14C.333 4.905.131 5.775.072 7.053.012 8.333 0 8.74 0 12s.015 3.667.072 4.947c.06 1.277.261 2.148.558 2.913.306.788.717 1.459 1.384 2.126.667.666 1.336 1.079 2.126 1.384.766.296 1.636.499 2.913.558C8.333 23.988 8.74 24 12 24s3.667-.015 4.947-.072c1.277-.06 2.148-.262 2.913-.558.788-.306 1.459-.718 2.126-1.384.666-.667 1.079-1.335 1.384-2.126.296-.765.499-1.636.558-2.913.06-1.28.072-1.687.072-4.947s-.015-3.667-.072-4.947c-.06-1.277-.262-2.149-.558-2.913a5.89 5.89 0 00-1.384-2.126A5.847 5.847 0 0019.86.63C19.095.333 18.225.131 16.947.072 15.667.012 15.26 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.071 1.17.055 1.805.249 2.227.415.562.217.96.477 1.382.896.419.42.679.819.896 1.381.164.422.36 1.057.413 2.227.057 1.266.07 1.646.07 4.85s-.015 3.585-.074 4.85c-.061 1.17-.256 1.805-.421 2.227-.224.562-.479.96-.899 1.382-.419.419-.824.679-1.38.896-.42.164-1.065.36-2.235.413-1.274.057-1.649.07-4.859.07-3.211 0-3.586-.015-4.859-.074-1.171-.061-1.816-.256-2.236-.421-.569-.224-.96-.479-1.379-.899-.421-.419-.69-.824-.9-1.38-.165-.42-.359-1.065-.42-2.235-.045-1.26-.061-1.649-.061-4.844 0-3.196.016-3.586.061-4.861.061-1.17.255-1.814.42-2.234.21-.57.479-.96.9-1.381.419-.419.81-.689 1.379-.898.42-.166 1.051-.361 2.221-.421 1.275-.045 1.65-.06 4.859-.06l.045.03zm0 3.678a6.162 6.162 0 100 12.324 6.162 6.162 0 100-12.324zM12 16c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zm7.846-10.405a1.441 1.441 0 01-2.88 0 1.44 1.44 0 012.88 0z"/></svg>' },
    facebook: { label: 'فيسبوك', color: '#1877F2', icon: '<svg viewBox="0 0 24 24" width="22" height="22" fill="#1877F2" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>' },
    tiktok: { label: 'تيك توك', color: '#000000', icon: '<svg viewBox="0 0 24 24" width="22" height="22" fill="#000" aria-hidden="true"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"/></svg>' },
    x: { label: 'إكس', color: '#000000', icon: '<svg viewBox="0 0 24 24" width="20" height="20" fill="#000" aria-hidden="true"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>' }
  };
  const socialsHtml = socialUrls.length ? `<div class="socials">${Object.keys(socials).map(p => {
    const meta = SOCIAL_META[p];
    return meta ? `<a href="${esc(socials[p])}" target="_blank" rel="noopener" aria-label="${meta.label}" title="${meta.label}">${meta.icon}</a>` : '';
  }).join('')}</div>` : '';
  const waUrl = waNum ? 'https://wa.me/' + waNum : '';
  const waFab = waNum ? `<a class="wafab" href="${esc(waUrl)}" target="_blank" rel="noopener" aria-label="تواصل عبر واتساب" title="تواصل عبر واتساب">${WA_ICON}</a>` : '';

  const catsHtml = categories.map(cat => `
    <section class="cat" id="cat-${cat.id}">
      <h2>${esc(cat.name)}</h2>
      <div class="items">
        ${cat.items.map(it => `
        <div class="item${it.available ? '' : ' off'}">
          ${it.has_photo ? `<img class="iph" src="${sample ? '/p.svg?n=' + (it.id % 4) : '/img/item/' + it.id}" alt="" loading="lazy">` : ''}
          <div class="item-info">
            <div class="item-name">${esc(it.name)}</div>
            ${it.description ? `<div class="item-desc">${esc(it.description)}</div>` : ''}
          </div>
          <div class="price">${fmtPrice(it.price)}</div>
        </div>`).join('')}
      </div>
    </section>`).join('');

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" type="image/png" href="/logo.png">
<title>${esc(merchant.name)} | المنيو</title>
<meta name="description" content="${esc(desc)}">
${sample ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${esc(menuUrl)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(merchant.name)} | المنيو">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(menuUrl)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:locale" content="ar_AR">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">${ldJson}</script>
<style>
${BASE_CSS}
${styleVars(sty, c)}
body { font-family: var(--ff); background: var(--bg); color: var(--tx); }
.topbar { background: ${c}; color: #fff; padding: 28px 16px 20px; text-align: center; border-radius: 0 0 24px 24px; }
.logo {
  width: 64px; height: 64px; border-radius: 50%; background: #fff; color: ${c};
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 30px; font-weight: 700; margin-bottom: 10px;
}
.logo-img { object-fit: cover; }
.iph { width: 56px; height: 56px; border-radius: 12px; object-fit: cover; flex-shrink: 0; margin-left: 10px; }
.topbar h1 { font-size: 24px; margin-bottom: 4px; }
.tagline { font-size: 14px; opacity: .92; }
.hours { font-size: 12px; opacity: .8; margin-top: 6px; }
.searchwrap { padding: 12px 20px 0; }
.q { width: 100%; padding: 11px 14px; border: 1px solid var(--bd); border-radius: 999px; font-size: 15px; font-family: inherit; background: var(--cd); color: var(--tx); }
.q:focus { outline: 2px solid var(--hc); }
.chips {
  position: sticky; top: 0; z-index: 10; background: var(--bg);
  display: flex; gap: 8px; overflow-x: auto; padding: 12px 16px;
  scrollbar-width: none;
}
.chips::-webkit-scrollbar { display: none; }
.chip {
  flex: 0 0 auto; padding: 8px 16px; border-radius: 999px;
  background: var(--cd); border: 1px solid var(--bd); color: var(--tx); text-decoration: none;
  font-size: 14px; font-weight: 600;
}
.chip.active { background: ${c}; color: #fff; border-color: ${c}; }
.cat { padding: 4px 16px 8px; max-width: 640px; margin: 0 auto; }
.cat h2 { font-size: 18px; margin: 14px 0 10px; color: var(--hc); }
.items { display: flex; flex-direction: column; gap: 10px; }
.item {
  background: var(--cd); border-radius: 14px; padding: 14px 16px;
  display: flex; align-items: center; justify-content: space-between; gap: 12px;
  box-shadow: 0 1px 3px var(--sh);
}
.item.off .item-name { text-decoration: line-through; }
.item.off .item-name, .item.off .price, .item.off .item-desc { color: var(--mu); }
.item-name { font-size: 16px; font-weight: 600; }
.item-desc { font-size: 13px; color: var(--ds); margin-top: 3px; }
.price {
  flex: 0 0 auto; font-weight: 700; font-size: 15px; color: var(--hc);
  background: var(--pb); padding: 6px 12px; border-radius: 999px;
}
.share { max-width: 640px; margin: 26px auto 0; padding: 0 16px 30px; text-align: center; }
.share h3 { font-size: 15px; margin-bottom: 12px; color: var(--mu); }
.share img { width: 160px; height: 160px; background: #fff; padding: 8px; border-radius: 16px; box-shadow: 0 1px 4px rgba(60,40,20,.08); }
.share .link { font-size: 12px; color: var(--mu); margin-top: 10px; word-break: break-all; direction: ltr; }
.footer { text-align: center; padding: 14px; font-size: 12px; color: var(--mu); }
.footer a { color: var(--hc); text-decoration: none; font-weight: 600; }
.socials { display: flex; gap: 12px; justify-content: center; margin: 26px auto 0; padding: 0 16px; }
.socials a { width: 44px; height: 44px; border-radius: 50%; background: #fff; display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 1px 4px rgba(60,40,20,.12); text-decoration: none; }
.wafab { position: fixed; bottom: 18px; left: 18px; z-index: 60; width: 56px; height: 56px; border-radius: 50%; background: #25d366; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 12px rgba(0,0,0,.25); text-decoration: none; }
${TEMPLATE_CSS}
</style>
</head>
<body class="t-${tpl} s-${sty}">
<header class="topbar">
  ${merchant.logo_file_id ? `<img class="logo logo-img" src="/img/logo/${merchant.id}" alt="">` : `<div class="logo">${esc(merchant.logo_letter || merchant.name.charAt(0))}</div>`}
  <h1>${esc(merchant.name)}</h1>
  ${merchant.tagline ? `<div class="tagline">${esc(merchant.tagline)}</div>` : ''}
  ${merchant.hours ? `<div class="hours">🕐 ${esc(merchant.hours)}</div>` : ''}
</header>
<main>
<div class="searchwrap"><input id="q" class="q" type="search" placeholder="ابحث عن صنف…"></div>
<nav class="chips">${catsNav}</nav>
${catsHtml}
<div class="share">
  <h3>شارك المنيو</h3>
  <img id="qrimg" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="160" height="160" alt="QR المنيو">
  <div class="link">${esc(menuUrl)}</div>
  <div class="qrdl">
    <button class="qrdl-btn" id="dlPng" type="button">تحميل QR بصيغة PNG ⬇</button>
    <button class="qrdl-btn" id="dlSvg" type="button">تحميل QR بصيغة SVG ⬇</button>
  </div>
</div>
${socialsHtml}
<script src="/qr.js"></script>
<script>
(function() {
  document.getElementById('q').addEventListener('input', function() {
    var v = this.value.trim();
    document.querySelectorAll('.item').forEach(function(el) {
      el.style.display = !v || el.textContent.includes(v) ? '' : 'none';
    });
    document.querySelectorAll('.cat').forEach(function(c) {
      var any = !v || Array.prototype.some.call(c.querySelectorAll('.item'), function(el) { return el.style.display !== 'none'; });
      c.style.display = any ? '' : 'none';
    });
  });
  var url = ${jsonMenuUrl};
  var q = qrcode(0, 'M'); q.addData(url); q.make();
  document.getElementById('qrimg').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }));
  function dl(name, href) { var a = document.createElement('a'); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  document.getElementById('dlPng').onclick = function() {
    var n = q.getModuleCount(), cell = 12, m = 4, size = (n + m * 2) * cell;
    var c = document.createElement('canvas'); c.width = c.height = size;
    var x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, size, size); x.fillStyle = '#000000';
    for (var r = 0; r < n; r++) for (var col = 0; col < n; col++) if (q.isDark(r, col)) x.fillRect((col + m) * cell, (r + m) * cell, cell, cell);
    dl('fastmenu-qr.png', c.toDataURL('image/png'));
  };
  document.getElementById('dlSvg').onclick = function() {
    dl('fastmenu-qr.svg', 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(q.createSvgTag({ cellSize: 12, margin: 4 })));
  };
})();
</script>
</main>
<footer class="footer">هذا المنيو يعمل على <a href="${esc(origin)}"><img src="/logo.png" alt="" style="width:16px;height:16px;vertical-align:-3px"> فاست مينو</a>، من هاتفك دون برمجيات</footer>
${waFab}
</body>
</html>`;
}

export function renderLanding(origin, directory) {
  const demo = origin + '/m/demo';
  const homeDesc = 'فاست مينو: منيو إلكتروني برمز QR لأصحاب الكافيهات والمطاعم في مصر. عدل الأصناف والأسعار من هاتفك في ثوان، والزبون يمسح الرمز فيرى منيو محدثة دائما، دون تطبيقات.';
  const homeLd = JSON.stringify([
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'فاست مينو', alternateName: 'Fast Menu', url: origin, inLanguage: 'ar' },
    { '@context': 'https://schema.org', '@type': 'Organization', name: 'فاست مينو', url: origin, logo: origin + '/logo.png' }
  ]).replace(/</g, '\\u003c');
  const rows = Array.isArray(directory) ? directory : [];
  const hasDemo = rows.some(r => r.slug === 'demo');
  const demoBtn = hasDemo ? '<br><a class="btn btn2" href="' + esc(demo) + '">شاهد منيو تجريبية ☕</a>' : '';
  const groups = [];
  const seen = {};
  for (const row of rows) {
    const key = row.telegram_user_id || ('x' + row.slug);
    if (!seen[key]) { seen[key] = { rows: [] }; groups.push(seen[key]); }
    seen[key].rows.push(row);
  }
  const dirName = row => esc(row.name) + (row.slug === 'demo' ? ' <span class="mtag">(تجريبي)</span>' : '');
  let dirHtml = '';
  if (groups.length) {
    const parts = groups.map(g => {
      const list = g.rows.map(row => '<a class="mlink" href="' + esc(origin + '/m/' + row.slug) + '">' + dirName(row) + '</a>').join('');
      if (g.rows.length === 1) return '<div class="mgroup">' + list + '</div>';
      const oldest = g.rows[g.rows.length - 1];
      return '<div class="mgroup"><div class="mname">' + dirName(oldest) + '</div>' + list + '</div>';
    }).join('');
    dirHtml = '<div class="dir"><h2>التجار والقوائم</h2><ul>' + parts + '</ul></div>';
  }
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" type="image/png" href="/logo.png">
<title>فاست مينو | منيو QR من هاتفك</title>
<meta name="google-site-verification" content="RJ9tKtaRZuX53ZyzTto9WYygzJ08rvuwbOWzJlk5lMY" />
<meta name="description" content="${esc(homeDesc)}">
<link rel="canonical" href="${esc(origin + '/')}">
<meta property="og:type" content="website">
<meta property="og:title" content="فاست مينو | منيو QR من هاتفك">
<meta property="og:description" content="${esc(homeDesc)}">
<meta property="og:url" content="${esc(origin + '/')}">
<meta property="og:image" content="${esc(origin + '/logo.png')}">
<meta property="og:locale" content="ar_AR">
<meta name="twitter:card" content="summary">
<script type="application/ld+json">${homeLd}</script>
<meta name="description" content="فاست مينو: منيو QR لمطعمك أو مقهاك، تعدله من هاتفك دون برمجيات.">
<style>
${BASE_CSS}
.hero { text-align: center; padding: 60px 20px 40px; }
.brand { width: 110px; height: 110px; margin-bottom: 14px; }
.badge { display: inline-block; background: #7a4a21; color: #fff; border-radius: 999px; padding: 6px 18px; font-size: 13px; font-weight: 600; margin-bottom: 18px; }
h1 { font-size: 30px; color: #2b2118; margin-bottom: 10px; }
.sub { font-size: 16px; color: #6b5c4c; line-height: 1.8; max-width: 420px; margin: 0 auto 26px; }
.btn {
  display: inline-block; background: #7a4a21; color: #fff; text-decoration: none;
  padding: 14px 34px; border-radius: 999px; font-size: 16px; font-weight: 700;
}
.btn2 { background: #fff; color: #7a4a21; margin-top: 10px; box-shadow: 0 1px 3px rgba(60,40,20,.12); }
.features { max-width: 480px; margin: 40px auto 0; padding: 0 20px 50px; display: flex; flex-direction: column; gap: 12px; }
.feat { background: #fff; border-radius: 14px; padding: 16px 18px; font-size: 15px; box-shadow: 0 1px 3px rgba(60,40,20,.06); }
.feat b { display: block; margin-bottom: 4px; color: #7a4a21; }
</style>
</head>
<body>
<main>
<div class="hero">
  <img class="brand" src="/logo.png" alt="فاست مينو">
  <div class="badge">⚡ فاست مينو</div>
  <h1>منيو QR من هاتفك</h1>
  <p class="sub">الأسعار والأصناف تتغير، والمنيو الورقي يصبح قديما وطباعته مكلفة.<br>فاست مينو يحل هذه المشكلة لأصحاب الكافيهات والمطاعم: منيو إلكتروني يمسحه الزبون فيفتح فورا في متصفحه، وأنت تعدل الأصناف والأسعار من هاتفك في ثوان، دون برمجيات ودون تطبيقات.</p>
  <a class="btn" href="https://t.me/fast_menue_bot">ابدأ الآن من تليجرام ✈️</a>
  ${demoBtn}
</div>
<div class="features">
  <div class="feat"><b>تحديث فوري</b>عدل صنفا أو سعرا، فيظهر للزبون في اللحظة نفسها.</div>
  <div class="feat"><b>بدون تحميل</b>يفتح الزبون المنيو من المتصفح مباشرة، دون تطبيقات.</div>
  <div class="feat"><b>QR جاهز للطباعة</b>اطبعه وضعه على الطاولة أو الواجهة.</div>
</div>
${dirHtml}
</main>
<footer class="footer" style="text-align:center;padding:14px;font-size:12px;color:#6f6252;">فاست مينو © 2026</footer>
</body>
</html>`;
}

export function renderNotFound() {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="icon" type="image/png" href="/logo.png">
<title>المنيو غير موجود</title>
<meta name="robots" content="noindex">
<style>${BASE_CSS}
.box { text-align: center; padding: 80px 20px; }
h1 { font-size: 22px; margin-bottom: 8px; }
p { color: #6b5c4c; }
</style>
</head>
<body><div class="box"><h1>هذا المنيو غير موجود 🤔</h1><p>تأكد من الرابط أو امسح رمز QR مجددا.</p></div></body>
</html>`;
}
