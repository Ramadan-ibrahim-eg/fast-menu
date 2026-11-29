import { TEMPLATES, STYLES } from './looks.js';

export function renderApp() {
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>إدارة المنيو | فاست مينو</title>
<link rel="icon" type="image/png" href="/logo.png">
<script src="https://telegram.org/js/telegram-web-app.js"></script>
<style>
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: 'Segoe UI', Tahoma, Arial, sans-serif; background: #faf6f0; color: #2b2118; padding-bottom: 40px; }
.header { background: var(--tc, #7a4a21); color: #fff; padding: 18px 16px; border-radius: 0 0 20px 20px; }
.header h1 { font-size: 20px; margin-bottom: 2px; }
.header .slug { font-size: 12px; opacity: .85; direction: ltr; text-align: right; }
.header .row { display: flex; gap: 8px; margin-top: 12px; }
.btn { border: 0; border-radius: 999px; padding: 10px 16px; font-size: 14px; font-weight: 700; cursor: pointer; font-family: inherit; }
.btn-light { background: #fff; color: var(--tc, #7a4a21); }
.btn-main { background: var(--tc, #7a4a21); color: #fff; width: 100%; padding: 12px; font-size: 15px; }
.btn-danger { background: #fbe9e7; color: #b3261e; font-size: 12px; padding: 6px 12px; }
.btn-mini { background: #f2ece4; color: #5c4f43; font-size: 12px; padding: 6px 12px; }
.section { max-width: 640px; margin: 14px auto 0; padding: 0 14px; }
.card { background: #fff; border-radius: 14px; padding: 14px; box-shadow: 0 1px 3px rgba(60,40,20,.06); margin-bottom: 10px; }
.cat-head { display: flex; align-items: center; justify-content: space-between; margin: 16px 0 8px; }
.cat-head h2 { font-size: 17px; color: var(--tc, #7a4a21); }
.item { background: #fff; border-radius: 14px; padding: 12px 14px; margin-bottom: 8px; box-shadow: 0 1px 3px rgba(60,40,20,.06); }
.item-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.item-name { font-weight: 600; font-size: 15px; }
.item-desc { font-size: 12px; color: #7d7268; margin-top: 2px; }
.item-price { font-weight: 700; color: var(--tc, #7a4a21); font-size: 14px; white-space: nowrap; }
.item-actions { display: flex; gap: 6px; margin-top: 8px; align-items: center; }
.avail { font-size: 12px; color: #5c8a3a; cursor: pointer; background: #eef5e9; border-radius: 999px; padding: 6px 12px; border: 0; font-family: inherit; font-weight: 600; }
.avail.off { color: #a05a2c; background: #f9efe6; }
.form { display: none; margin-top: 10px; border-top: 1px dashed #e5ddd2; padding-top: 10px; }
.form.open { display: block; }
label { display: block; font-size: 12px; color: #6b5c4c; margin: 8px 0 4px; }
input, select { width: 100%; padding: 10px 12px; border: 1px solid #ddd3c7; border-radius: 10px; font-size: 15px; font-family: inherit; background: #fdfcfa; }
input[type=color] { padding: 4px; height: 44px; }
.note { text-align: center; color: #6b5c4c; font-size: 14px; padding: 60px 24px; line-height: 1.9; }
.qrbox { display: none; text-align: center; margin-top: 12px; }
.qrbox.open { display: block; }
.qrbox img { width: 180px; height: 180px; background: #fff; padding: 8px; border-radius: 14px; }
.toast { position: fixed; bottom: 18px; right: 50%; transform: translateX(50%); background: #2b2118; color: #fff; padding: 10px 20px; border-radius: 999px; font-size: 13px; display: none; z-index: 50; }
.toast.show { display: block; }
h3.sec { font-size: 15px; margin: 20px 0 8px; color: #6b5c4c; }
.picker { display: flex; gap: 8px; flex-wrap: wrap; margin: 0 0 12px; }
.picker button { flex: 1 1 auto; background: #fff; color: #7a4a21; border: 1px solid #e3d7c8; border-radius: 999px; padding: 9px 12px; font-size: 13px; font-weight: 700; cursor: pointer; font-family: inherit; }
.picker button.on { background: var(--tc, #7a4a21); color: #fff; border-color: transparent; }
.privnote { font-size: 12px; color: #6f6252; text-align: center; margin-top: 6px; }
.qrdl { margin-top: 10px; display: flex; gap: 8px; justify-content: center; flex-wrap: wrap; }
.qrdl-btn { background: #fff; color: #7a4a21; border: 1px solid #e3d7c8; border-radius: 999px; padding: 9px 14px; font-size: 12px; font-weight: 700; cursor: pointer; font-family: inherit; }
</style>
</head>
<body>
<main>
<div id="loading" class="note">جار تجهيز المنيو… ⏳</div>
<div id="main" style="display:none">
  <div class="picker" id="picker" style="display:none"></div>
  <div class="header">
    <h1 id="mname"></h1>
    <div class="slug" id="mslug"></div>
    <div class="row">
      <button class="btn btn-light" id="openMenu">فتح المنيو 👁</button>
      <button class="btn btn-light" id="showQr">QR للطباعة</button>
    </div>
    <div class="privnote" id="privnote" style="display:none">منيو خاص: لا يعمل له رابط عام حتى ينشره صاحب الخدمة.</div>
    <div class="qrbox" id="qrbox"><img id="qrimg" alt="QR">
      <div class="qrdl">
        <button class="qrdl-btn" id="dlPng" type="button">تحميل PNG ⬇</button>
        <button class="qrdl-btn" id="dlSvg" type="button">تحميل SVG ⬇</button>
      </div>
    </div>
  </div>

  <div class="section">
    <h3 class="sec" id="toggleSettings" style="cursor:pointer">⚙ إعدادات المحل ▾</h3>
    <div class="card form" id="settingsForm">
      <label>اسم المحل</label><input id="f-name">
      <label>الشعار (جملة قصيرة)</label><input id="f-tagline">
      <label>مواعيد العمل</label><input id="f-hours">
      <label>حرف اللوجو</label><input id="f-letter" maxlength="2">
      <label>اللون الأساسي</label><input type="color" id="f-color">
      <label>قالب الصفحة</label><div class="picker" id="tplPick"></div>
      <label>النمط (الألوان والخط)</label><div class="picker" id="styPick"></div>
      <iframe id="pv" title="معاينة شكل المنيو" loading="lazy" style="width:100%;height:420px;border:1px solid #e3d7c8;border-radius:14px;background:#fff;margin-bottom:6px"></iframe>
      <label>رقم واتساب (زر تواصل عائم في المنيو، اتركه فارغا لإخفائه)</label><input id="f-wa" dir="ltr" placeholder="2015XXXXXXXX">
      <label>انستجرام (رابط)</label><input id="f-ig" dir="ltr" placeholder="instagram.com/...">
      <label>فيسبوك (رابط)</label><input id="f-fb" dir="ltr" placeholder="facebook.com/...">
      <label>تيك توك (رابط)</label><input id="f-tt" dir="ltr" placeholder="tiktok.com/@...">
      <label>إكس / تويتر (رابط)</label><input id="f-x" dir="ltr" placeholder="x.com/...">
      <div style="height:12px"></div>
      <div style="font-size:12px;color:#6f6252;margin-bottom:8px;line-height:1.7">الصور تخضع لإدارة تليجرام ولسنا طرفا في تخزينها؛ دورنا يقتصر على إظهارها أو إخفائها عن صفحاتنا.</div>
      <button class="btn btn-mini" id="logoBtn" style="width:100%;padding:12px;margin-bottom:10px">📷 تغيير شعار المحل</button>
      <div id="logoPrev" style="text-align:center;margin-bottom:8px"></div>
      <button class="btn btn-main" id="saveSettings">حفظ الإعدادات</button>
      <div class="privnote" id="levelLine" style="margin-top:10px"></div>
      <div id="viewsLine" style="font-size:12px;color:#6f6252;margin-top:4px"></div>
    </div>

    <h3 class="sec">الأقسام والأصناف</h3>
    <div id="cats"></div>

    <div class="card form" id="addCatForm">
      <label>اسم القسم الجديد</label><input id="f-newcat" placeholder="مثال: عصاير">
      <div style="height:10px"></div>
      <button class="btn btn-main" id="saveCat">حفظ القسم</button>
    </div>
    <button class="btn btn-mini" id="toggleAddCat" style="width:100%;padding:12px">+ إضافة قسم</button>
  </div>
</div>
<div id="notlinked" class="note" style="display:none">هذا الحساب غير مرتبط بأي منيو بعد 🤔<br>إذا كنت تاجرا، اطلب رابط الربط من صاحب الخدمة أو تواصل معه مباشرة:<br><a class="btn btn-light" style="display:block;margin:14px auto 8px;max-width:320px;text-decoration:none" href="https://t.me/ramadan2ibrahim">مراسلة صاحب الخدمة على تليجرام ✈️</a><a class="btn btn-light" style="display:block;margin:0 auto;max-width:320px;text-decoration:none" href="https://wa.me/201550046769">مراسلة صاحب الخدمة على واتساب 🟢</a></div>
<div id="needtg" class="note" style="display:none">هذه الصفحة تفتح من داخل تليجرام فقط.<br>افتح بوت فاست مينو واضغط زر الإدارة.</div>
<div class="toast" id="toast"></div>
<input type="file" id="filePick" accept="image/*" style="display:none">

</main>
<script src="/qr.js"></script>
<script>
var tg = window.Telegram && window.Telegram.WebApp;
var initData = tg && tg.initData ? tg.initData : '';
var state = null;
var menuUrl = '';
var currentSlug = '';

function $(id) { return document.getElementById(id); }
function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : String(s); return d.innerHTML; }
function toast(msg) { var t = $('toast'); t.textContent = msg; t.className = 'toast show'; setTimeout(function(){ t.className = 'toast'; }, 1800); }

function api(action, data) {
  data = data || {};
  data.action = action;
  data.initData = initData;
  if (currentSlug) data.merchant = currentSlug;
  return fetch('/api/miniapp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
    .then(function(r) { return r.json().then(function(j) { j._status = r.status; return j; }); });
}

function load() {
  return api('state').then(function(j) {
    $('loading').style.display = 'none';
    if (j.error === 'not_linked') { $('notlinked').style.display = 'block'; return; }
    if (j.error) { $('needtg').style.display = 'block'; return; }
    state = j;
    if (!currentSlug || !j.menus.some(function(m) { return m.slug === currentSlug; })) currentSlug = j.merchant.slug;
    renderPicker();
    renderAll();
  }).catch(function() { $('loading').textContent = 'حدثت مشكلة في الاتصال، حاول مجددا.'; });
}

function renderPicker() {
  var pk = $('picker');
  if (!state.menus || state.menus.length < 2) { pk.style.display = 'none'; return; }
  pk.style.display = 'flex';
  pk.innerHTML = '';
  state.menus.forEach(function(mn) {
    var b = document.createElement('button');
    b.textContent = mn.name + (mn.listed ? '' : ' (خاص)');
    if (mn.slug === currentSlug) b.className = 'on';
    b.onclick = function() { if (currentSlug !== mn.slug) { currentSlug = mn.slug; $('loading').style.display = 'block'; $('loading').textContent = 'جار التحميل… ⏳'; $('main').style.display = 'none'; load(); } };
    pk.appendChild(b);
  });
}

var TPLS = ${JSON.stringify(TEMPLATES.map(t => [t.key, t.name]))};
var STYS = ${JSON.stringify(STYLES.map(t => [t.key, t.name]))};
var look = { tpl: 'classic', sty: 'default' };
function drawLook(save) {
  function pick(id, list, k) {
    var el = $(id); el.innerHTML = '';
    list.forEach(function(p) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = p[1];
      if (look[k] === p[0]) { b.className = 'on'; b.setAttribute('aria-pressed', 'true'); } else b.setAttribute('aria-pressed', 'false');
      b.onclick = function() { look[k] = p[0]; drawLook(true); };
      el.appendChild(b);
    });
  }
  pick('tplPick', TPLS, 'tpl'); pick('styPick', STYS, 'sty');
  var c = ($('f-color').value || '#7a4a21').replace('#', '%23');
  $('pv').src = '/preview?tpl=' + look.tpl + '&sty=' + look.sty + '&c=' + c;
  if (save) api('set_look', { tpl: look.tpl, sty: look.sty }).then(function(j) { if (j.ok) toast('تم حفظ الشكل ✅'); });
}
function renderAll() {
  var m = state.merchant;
  document.documentElement.style.setProperty('--tc', m.theme_color || '#7a4a21');
  $('main').style.display = 'block';
  $('mname').textContent = m.name;
  menuUrl = 'https://www.fast-menu.workers.dev/m/' + m.slug;
  $('mslug').textContent = menuUrl;
  $('f-name').value = m.name || '';
  $('f-tagline').value = m.tagline || '';
  $('f-hours').value = m.hours || '';
  $('f-letter').value = m.logo_letter || '';
  $('f-color').value = /^#[0-9a-fA-F]{6}$/.test(m.theme_color || '') ? m.theme_color : '#7a4a21';
  look.tpl = m.tpl || 'classic'; look.sty = m.sty || 'default';
  drawLook(false);
  $('f-wa').value = m.whatsapp || '';
  var soc = m.socials || {};
  $('f-ig').value = soc.instagram || '';
  $('f-fb').value = soc.facebook || '';
  $('f-tt').value = soc.tiktok || '';
  $('f-x').value = soc.x || '';
  $('levelLine').textContent = 'مستوى العضوية: ' + (state.level_name || '');
  $('logoPrev').innerHTML = m.has_logo ? '<img src="/img/logo/' + m.id + '" style="width:56px;height:56px;border-radius:50%;object-fit:cover"><br><button class="btn btn-danger" onclick="removeLogo()" style="margin-top:6px;padding:6px 14px;font-size:12px">إزالة الشعار</button>' : '';
  $('viewsLine').textContent = 'عدد مرات فتح المنيو: ' + (m.views || 0);
  var isPriv = !m.listed;
  $('privnote').style.display = isPriv ? 'block' : 'none';
  $('openMenu').style.display = isPriv ? 'none' : '';
  $('showQr').style.display = isPriv ? 'none' : '';
  if (isPriv) $('qrbox').classList.remove('open');

  var html = '<div style="font-size:12px;color:#6f6252;margin:4px 0 12px;line-height:1.7">' + "الصور تخضع لإدارة تليجرام ولسنا طرفا في تخزينها؛ دورنا يقتصر على إظهارها أو إخفائها عن صفحاتنا. وتظهر نسخة من كل صورة مرفوعة في محادثتك مع البوت." + '</div>';
  state.categories.forEach(function(cat) {
    var items = state.items.filter(function(i) { return i.category_id === cat.id; });
    html += '<div class="cat-head"><h2>' + esc(cat.name) + '</h2>'
      + '<button class="btn btn-danger" onclick="delCategory(' + cat.id + ', \\'' + esc(cat.name).replace(/'/g, '') + '\\')">حذف القسم</button></div>';
    items.forEach(function(it) {
      html += '<div class="item">'
        + '<div class="item-top"><div><div class="item-name">' + esc(it.name) + '</div>'
        + (it.description ? '<div class="item-desc">' + esc(it.description) + '</div>' : '')
        + '</div><div class="item-price">' + it.price + ' ج.م</div>'
        + (it.photo_file_id ? '<img src="/img/item/' + it.id + '" style="width:44px;height:44px;border-radius:10px;object-fit:cover;margin:6px 0">' : '')
        + '</div>'
        + '<div class="item-actions">'
        + '<button class="avail' + (it.available ? '' : ' off') + '" onclick="toggleAvail(' + it.id + ')">' + (it.available ? 'متاح ✅' : 'موقوف ⛔') + '</button>'
        + '<button class="btn btn-mini" onclick="pickPhoto(' + it.id + ')">📷</button>'
        + '<button class="btn btn-mini" onclick="toggleEdit(' + it.id + ')">تعديل</button>'
        + '<button class="btn btn-danger" onclick="delItem(' + it.id + ')">حذف</button>'
        + '</div>'
        + '<div class="form" id="edit-' + it.id + '">'
        + '<label>الاسم</label><input id="e-name-' + it.id + '" value="' + esc(it.name) + '">'
        + '<label>الوصف</label><input id="e-desc-' + it.id + '" value="' + esc(it.description || '') + '">'
        + '<label>السعر</label><input id="e-price-' + it.id + '" type="number" min="0" step="0.25" value="' + it.price + '">'
        + '<label>القسم</label><select id="e-cat-' + it.id + '">'
        + state.categories.map(function(c) { return '<option value="' + c.id + '"' + (c.id === it.category_id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('')
        + '</select>'
        + '<div style="height:10px"></div>'
        + '<button class="btn btn-main" onclick="saveItem(' + it.id + ')">حفظ الصنف</button>'
        + (it.photo_file_id ? ' <button class="btn btn-danger" onclick="removePhoto(' + it.id + ')">إزالة الصورة</button>' : '')
        + '</div></div>';
    });
    html += '<div class="card">'
      + '<div style="font-size:13px;font-weight:700;margin-bottom:4px">إضافة صنف في ' + esc(cat.name) + '</div>'
      + '<label>الاسم</label><input id="a-name-' + cat.id + '">'
      + '<label>الوصف (اختياري)</label><input id="a-desc-' + cat.id + '">'
      + '<label>السعر</label><input id="a-price-' + cat.id + '" type="number" min="0" step="0.25">'
      + '<div style="height:10px"></div>'
      + '<button class="btn btn-main" onclick="addItem(' + cat.id + ')">إضافة الصنف</button>'
      + '</div>';
  });
  $('cats').innerHTML = html;
}

window.toggleEdit = function(id) { $('edit-' + id).classList.toggle('open'); };

window.toggleAvail = function(id) {
  var it = state.items.find(function(i) { return i.id === id; });
  api('update_item', { id: id, name: it.name, description: it.description, price: it.price, available: it.available ? 0 : 1 })
    .then(function() { toast(it.available ? 'تم إيقاف الصنف' : 'الصنف متاح مجددا'); load(); });
};

window.saveItem = function(id) {
  api('update_item', { id: id, name: $('e-name-' + id).value, description: $('e-desc-' + id).value, price: $('e-price-' + id).value, category_id: $('e-cat-' + id).value, available: state.items.find(function(i){return i.id===id;}).available })
    .then(function(j) { if (j.ok) { toast('تم الحفظ ✅'); load(); } else toast('راجع البيانات'); });
};

window.removePhoto = function(id) {
  api('remove_item_photo', { item_id: id }).then(function(j) { if (j.ok) { toast('أزيلت الصورة'); load(); } else toast('تعذرت الإزالة'); });
};

window.removeLogo = function() {
  api('remove_logo', {}).then(function(j) { if (j.ok) { toast('أزيل الشعار'); load(); } else toast('تعذرت الإزالة'); });
};

window.delItem = function(id) {
  if (!confirm('حذف هذا الصنف؟')) return;
  api('delete_item', { id: id }).then(function() { toast('تم الحذف'); load(); });
};

window.addItem = function(cid) {
  var name = $('a-name-' + cid).value.trim();
  var price = $('a-price-' + cid).value;
  if (!name || price === '') { toast('اكتب الاسم والسعر'); return; }
  api('add_item', { category_id: cid, name: name, description: $('a-desc-' + cid).value, price: price })
    .then(function(j) { if (j.ok) { toast('تمت الإضافة ✅'); load(); } else toast('راجع البيانات'); });
};

window.delCategory = function(cid, cname) {
  if (!confirm('حذف قسم "' + cname + '" وكل أصنافه؟')) return;
  api('delete_category', { category_id: cid }).then(function() { toast('تم حذف القسم'); load(); });
};

$('toggleAddCat').onclick = function() { $('addCatForm').classList.toggle('open'); };
$('saveCat').onclick = function() {
  var name = $('f-newcat').value.trim();
  if (!name) { toast('اكتب اسم القسم'); return; }
  api('add_category', { name: name }).then(function() { $('f-newcat').value = ''; toast('تمت إضافة القسم ✅'); load(); });
};
$('f-color').onchange = function() { drawLook(false); };
$('toggleSettings').onclick = function() { $('settingsForm').classList.toggle('open'); };
$('saveSettings').onclick = function() {
  api('update_merchant', { name: $('f-name').value, tagline: $('f-tagline').value, hours: $('f-hours').value, logo_letter: $('f-letter').value, theme_color: $('f-color').value, whatsapp: $('f-wa').value, socials: { instagram: $('f-ig').value, facebook: $('f-fb').value, tiktok: $('f-tt').value, x: $('f-x').value } })
    .then(function(j) {
      if (j.ok) { toast('تم حفظ الإعدادات ✅'); load(); }
      else if (j.error === 'bad_whatsapp') toast('رقم الواتساب غير صحيح؛ أرسله بالصيغة الدولية مثل 2015XXXXXXXX');
      else if (j.error === 'bad_social') { var names = { instagram: 'انستجرام', facebook: 'فيسبوك', tiktok: 'تيك توك', x: 'إكس' }; toast('رابط ' + (names[j.platform] || 'التواصل') + ' غير صحيح'); }
      else toast('راجع البيانات');
    });
};
$('openMenu').onclick = function() { if (tg && tg.openLink) tg.openLink(menuUrl); else window.open(menuUrl); };
$('showQr').onclick = function() {
  var box = $('qrbox');
  box.classList.toggle('open');
  if (box.classList.contains('open')) {
    $('qrimg').src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fmQr().createSvgTag({ cellSize: 4, margin: 2, scalable: true }));
  }
};

function fmQr() { var q = qrcode(0, 'M'); q.addData(menuUrl); q.make(); return q; }
function fmDl(name, href) { var a = document.createElement('a'); a.href = href; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
$('dlPng').onclick = function() {
  var q = fmQr(), n = q.getModuleCount(), cell = 12, mgn = 4, size = (n + mgn * 2) * cell;
  var c = document.createElement('canvas'); c.width = c.height = size;
  var x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, size, size); x.fillStyle = '#000000';
  for (var r = 0; r < n; r++) for (var col = 0; col < n; col++) if (q.isDark(r, col)) x.fillRect((col + mgn) * cell, (r + mgn) * cell, cell, cell);
  fmDl('fastmenu-qr.png', c.toDataURL('image/png'));
};
$('dlSvg').onclick = function() {
  fmDl('fastmenu-qr.svg', 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fmQr().createSvgTag({ cellSize: 12, margin: 4 })));
};

var pendingPhoto = 0;
function pickPhoto(itemId) { pendingPhoto = itemId; $('filePick').click(); }
$('logoBtn').onclick = function() { pendingPhoto = -1; $('filePick').click(); };
$('filePick').onchange = function() {
  var f = this.files && this.files[0];
  this.value = '';
  if (!f || !pendingPhoto) return;
  if (f.size > 5 * 1024 * 1024) { toast('الصورة أكبر من 5 ميجا'); return; }
  var rd = new FileReader();
  rd.onload = function() {
    var img = new Image();
    img.onload = function() {
      var max = 800, w = img.width, h = img.height;
      if (w > max || h > max) { if (w >= h) { h = Math.round(h * max / w); w = max; } else { w = Math.round(w * max / h); h = max; } }
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(img, 0, 0, w, h);
      var b64 = c.toDataURL('image/jpeg', 0.82).split(',')[1];
      var action = pendingPhoto === -1 ? 'upload_logo' : 'upload_item_photo';
      var data = { image: b64 };
      if (pendingPhoto !== -1) data.item_id = pendingPhoto;
      toast('جار رفع الصورة…');
      api(action, data).then(function(j) {
        if (j.ok) { toast('تمت إضافة الصورة ✅'); load(); }
        else toast('تعذر رفع الصورة، حاول مجددا');
      });
    };
    img.src = rd.result;
  };
  rd.readAsDataURL(f);
};

if (!initData) {
  $('loading').style.display = 'none';
  $('needtg').style.display = 'block';
} else {
  tg.ready(); tg.expand();
  load();
}
</script>
</body>
</html>`;
}
