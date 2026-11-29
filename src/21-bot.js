import { TEMPLATES, STYLES, isTpl, isSty, cleanTpl, cleanSty } from './looks.js';
import { tg, appUrl, menuUrl } from './telegram.js';
import { cleanText } from './sanitize.js';
import { cleanWhatsApp, cleanSocial, parseSocials } from './social.js';

const BASE = 'https://www.fast-menu.workers.dev';

function getAdmin(env) {
  return env.OWNER_TG_ID ? String(env.OWNER_TG_ID) : null;
}

const OWNER_TG_URL = 'https://t.me/ramadan2ibrahim';

async function notifyAdmin(env, text) {
  const admin = await getAdmin(env);
  if (!admin) return;
  await tg(env, 'sendMessage', { chat_id: admin, text: text });
}
const OWNER_WA_URL = 'https://wa.me/201550046769';
function contactButtons() {
  return { reply_markup: { inline_keyboard: [
    [{ text: 'مراسلة صاحب الخدمة على تليجرام ✈️', url: OWNER_TG_URL }],
    [{ text: 'مراسلة صاحب الخدمة على واتساب 🟢', url: OWNER_WA_URL }]
  ] } };
}

const LEVELS = [{ name: 'أساسية', max: 1 }, { name: 'مميزة', max: 3 }, { name: 'أعمال', max: 10 }];
async function getAccountLevel(env, userId) {
  const row = await env.DB.prepare('SELECT level FROM accounts WHERE telegram_user_id = ?').bind(userId).first();
  const n = row && row.level >= 0 ? Math.min(row.level, LEVELS.length - 1) : 0;
  return LEVELS[n];
}

function appButton(text) {
  return { reply_markup: { inline_keyboard: [[{ text: text || 'فتح إدارة المنيو ⚡', web_app: { url: BASE + '/app' } }]] } };
}

export async function handleUpdate(env, update) {
  if (update.callback_query) return handleCallback(env, update.callback_query);
  const msg = update.message;
  if (!msg || !msg.from) return;
  if (msg.photo && msg.photo.length) return handlePhoto(env, msg);
  if (!msg.text) return;
  const chatId = msg.chat.id;
  const userId = String(msg.from.id);
  const text = msg.text.trim();

  if (text.startsWith('/start')) {
    const payload = (text.split(/\s+/)[1] || '').trim();
    if (payload) return linkMerchant(env, chatId, userId, payload, msg.from);
    return welcome(env, chatId, userId);
  }

  const admin = await getAdmin(env);
  const isAdmin = admin === userId;

  if (text.startsWith('/newmenu')) {
    return cmdNewMenu(env, chatId, userId, text, msg.from);
  }
  if (text.startsWith('/plan')) {
    if (!isAdmin) {
      if (admin) return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الأمر مخصص لصاحب الخدمة فقط. إذا كنت تاجرا، اطلب رابط الربط من صاحب الخدمة أو تواصل معه مباشرة:', ...contactButtons() });
      return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا يوجد مالك مسجل بعد. إذا كنت صاحب الخدمة، افتح رابط التسجيل الذي وصلك على واتساب (لمرة واحدة ولك وحدك)، ثم أعد إرسال الأمر.' });
    }
    return cmdPlan(env, chatId, text);
  }
  if (text.startsWith('/publish')) {
    if (!isAdmin) {
      return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الأمر مخصص لصاحب الخدمة فقط.', ...contactButtons() });
    }
    return cmdPublish(env, chatId, text);
  }
  if (text.startsWith('/new')) {
    if (!isAdmin) {
      if (admin) return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الأمر مخصص لصاحب الخدمة فقط. إذا كنت تاجرا، اطلب رابط الربط من صاحب الخدمة أو تواصل معه مباشرة:', ...contactButtons() });
      return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا يوجد مالك مسجل بعد. إذا كنت صاحب الخدمة، افتح رابط التسجيل الذي وصلك على واتساب (لمرة واحدة ولك وحدك)، ثم أعد إرسال الأمر.' });
    }
    return cmdNew(env, chatId, text);
  }
  if (text.startsWith('/list')) {
    if (!isAdmin) {
      if (admin) return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الأمر مخصص لصاحب الخدمة فقط. إذا كنت تاجرا، اطلب رابط الربط من صاحب الخدمة أو تواصل معه مباشرة:', ...contactButtons() });
      return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا يوجد مالك مسجل بعد. إذا كنت صاحب الخدمة، افتح رابط التسجيل الذي وصلك على واتساب (لمرة واحدة ولك وحدك)، ثم أعد إرسال الأمر.' });
    }
    return cmdList(env, chatId);
  }
  if (text.startsWith('/unpublish')) {
    if (!isAdmin) return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الأمر مخصص لصاحب الخدمة فقط.', ...contactButtons() });
    return cmdUnpublish(env, chatId, text);
  }
  if (text.startsWith('/delmenu')) {
    if (!isAdmin) return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الأمر مخصص لصاحب الخدمة فقط.', ...contactButtons() });
    return cmdDelMenu(env, chatId, userId, text);
  }
  if (text.startsWith('/unlink')) {
    if (!isAdmin) return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الأمر مخصص لصاحب الخدمة فقط.', ...contactButtons() });
    return cmdUnlink(env, chatId, text);
  }
  if (text.startsWith('/link')) {
    if (!isAdmin) {
      if (admin) return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الأمر مخصص لصاحب الخدمة فقط. إذا كنت تاجرا، اطلب رابط الربط من صاحب الخدمة أو تواصل معه مباشرة:', ...contactButtons() });
      return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا يوجد مالك مسجل بعد. إذا كنت صاحب الخدمة، افتح رابط التسجيل الذي وصلك على واتساب (لمرة واحدة ولك وحدك)، ثم أعد إرسال الأمر.' });
    }
    return cmdLinkSelf(env, chatId, userId, text, msg.from);
  }
  if (text.startsWith('/cancel')) {
    await clearState(env, userId);
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم الإلغاء ✅ لا توجد عملية جارية الآن.' });
  }
  if (text.startsWith('/menu')) return cmdMenu(env, chatId, userId);
  if (text.startsWith('/addcat')) return startFlow(env, chatId, userId, 'addcat');
  if (text.startsWith('/cats')) return startFlow(env, chatId, userId, 'cats');
  if (text.startsWith('/additem')) return startFlow(env, chatId, userId, 'additem');
  if (text.startsWith('/items')) return startFlow(env, chatId, userId, 'items');
  if (text.startsWith('/settings')) return startFlow(env, chatId, userId, 'settings');
  if (text.startsWith('/help') || text === '/whoami') {
    return welcome(env, chatId, userId);
  }
  if (text.startsWith('/')) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'لم أفهم هذا الأمر. أرسل /help.' });
  }
  const st = await getState(env, userId);
  if (st) return handleStep(env, chatId, userId, text, st);
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'لم أفهم هذا الأمر. أرسل /help.' });
}

function displayName(from) {
  const full = [from && from.first_name, from && from.last_name].filter(Boolean).join(' ').trim();
  if (full && from && from.username) return full + ' (@' + from.username + ')';
  if (full) return full;
  if (from && from.username) return '@' + from.username;
  return 'مجهول';
}

async function welcome(env, chatId, userId) {
  const admin = await getAdmin(env);
  if (admin === userId) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'مرحبا بك يا مالك فاست مينو 👋\n\nأوامرك:\n/new slug اسم المحل ، لإنشاء منيو جديد ورابط ربط للتاجر\n/list ، لعرض كل المنيوهات ومستوياتها\n/plan username رقم ، لضبط مستوى تاجر (0 أساسية ، 1 مميزة ، 2 أعمال)\n/publish slug ، لنشر منيو خاص وإظهاره للناس\n/unpublish slug ، لإعادة منيو إلى الخاص\n/unlink slug ، لفك ربط تاجر وإصدار رابط ربط جديد\n/delmenu slug ، لحذف منيو نهائيا (مع تأكيد)\n/link slug ، لربط نفسك بمنيو (للتجربة)\n/help ، لعرض هذه الأوامر في أي وقت' });
  }
  const m = await env.DB.prepare('SELECT slug, name FROM merchants WHERE telegram_user_id = ?').bind(userId).first();
  if (m) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'مرحبا بك 👋 حسابك مرتبط بمنيو "' + m.name + '".\n\nالمنيو الخاص بك يعمل هنا:\n' + menuUrl(m.slug) + '\n\nأوامر الإدارة (كلها تعمل خطوة بخطوة):\n/menu ، عرض منيوهاتي\n/additem ، إضافة صنف\n/addcat ، إضافة فئة\n/cats ، إدارة الأقسام (تسمية، ترتيب، حذف)\n/items ، إدارة الأصناف (سعر، توفر، حذف)\n/settings ، إعدادات المنيو (اسم، وصف، مواعيد، لون، واتساب، روابط تواصل)\n/newmenu slug ، إنشاء منيو إضافي ضمن مستواك\n/cancel ، إلغاء العملية الحالية\n\nولإضافة صورة لصنف: أرسل الصورة ومعها اسم الصنف في التعليق. و"لوجو" لشعار المحل.\nالصور تخضع لإدارة تليجرام ولسنا طرفا في تخزينها؛ دورنا يقتصر على إظهارها أو إخفائها عن صفحاتنا.\nأو افتح شاشة الإدارة من الزر أدناه.', ...appButton('إدارة المنيو ⚡') });
  }
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'مرحبا بك في فاست مينو ⚡\nمنيو إلكتروني لأصحاب الكافيهات والمطاعم: زبونك يمسح رمز QR فيرى منيو محدثة دائما، وأنت تعدلها من هاتفك في ثوان.\n\nكيف تبدأ؟\n1. تواصل مع صاحب الخدمة من الزر أدناه.\n2. يصلك رابط ربط لمحلك، افتحه هنا فيتربط حسابك.\n3. أضف أصنافك وأسعارك من شاشة الإدارة، واطبع رمز QR.', ...contactButtons() });
}

async function linkMerchant(env, chatId, userId, token, from) {
  const m = await env.DB.prepare('SELECT id, slug, name, link_used FROM merchants WHERE link_token = ?').bind(token).first();
  if (!m || m.link_used) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الرابط غير صالح أو استخدم من قبل 🤔 اطلب رابطا جديدا من صاحب الخدمة.' });
  }
  await env.DB.prepare('UPDATE merchants SET telegram_user_id = ?, telegram_username = ?, link_used = 1, link_token = NULL WHERE id = ?').bind(userId, (from && from.username) || null, m.id).run();
  await tg(env, 'setChatMenuButton', { chat_id: chatId, menu_button: { type: 'web_app', text: 'منيو ' + m.name, web_app: { url: BASE + '/app' } } });
  await notifyAdmin(env, '🔔 ربط جديد: الحساب ' + displayName(from) + ' (id: ' + userId + ') ارتبط بمنيو "' + m.name + '" (' + m.slug + ').');
  return tg(env, 'sendMessage', {
    chat_id: chatId,
    text: 'تم الربط ✅ أصبح حسابك مرتبطا بمنيو "' + m.name + '".\n\nالمنيو الخاص بك يعمل هنا:\n' + menuUrl(m.slug) + '\n\nافتح الإدارة من الزر أدناه، وعدل أصنافك وأسعارك في أي وقت، ويظهر التعديل فورا.',
    ...appButton('إدارة المنيو ⚡')
  });
}

async function cmdNew(env, chatId, text) {
  const parts = text.split(/\s+/);
  const slug = (parts[1] || '').toLowerCase();
  let name = parts.slice(2).join(' ').trim();
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'الصيغة: /new slug\nالـ slug حروف إنجليزية صغيرة وأرقام وشرطات فقط، ويمكنك إضافة اسم المحل بعده (وإن لم تكتب اسما، سنستخدم الـ slug ويمكنك تعديله لاحقا).\nمثال:\n/new cafe-nile كافيه النيل' });
  }
  name = cleanText(name, 60);
  if (!name) name = slug.replace(/-+/g, ' ');
  const exists = await env.DB.prepare('SELECT id FROM merchants WHERE slug = ?').bind(slug).first();
  if (exists) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الـ slug مستخدم من قبل، جرب اسما آخر.' });
  }
  const token = crypto.randomUUID().replace(/-/g, '');
  const letter = [...name][0] || 'م';
  const ins = await env.DB.prepare('INSERT INTO merchants (slug, name, logo_letter, link_token, link_used) VALUES (?, ?, ?, ?, 0)').bind(slug, name, letter, token).run();
  const mid = ins.meta.last_row_id;
  const cats = ['مشروبات', 'أكل', 'حلويات'];
  for (let i = 0; i < cats.length; i++) {
    await env.DB.prepare('INSERT INTO categories (merchant_id, name, sort) VALUES (?, ?, ?)').bind(mid, cats[i], i + 1).run();
  }
  const linkUrl = 'https://t.me/' + env.BOT_USERNAME + '?start=' + token;
  return tg(env, 'sendMessage', {
    chat_id: chatId,
    text: 'تم إنشاء منيو "' + name + '" ✅\n\nالمنيو (فارغ حتى يضيف التاجر):\n' + menuUrl(slug) + '\n\nرابط الربط (لمرة واحدة، أرسله للتاجر):\n' + linkUrl + '\n\nيفتحه التاجر داخل تليجرام فيرتبط حسابه بالمنيو، ويمكنه تغيير اسم المحل وباقي الإعدادات من شاشة الإدارة.'
  });
}

async function cmdList(env, chatId) {
  const { results } = await env.DB.prepare('SELECT slug, name, telegram_user_id, telegram_username, listed, views FROM merchants ORDER BY id').all();
  if (!results.length) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا توجد منيوهات بعد. أنشئ واحدا بـ /new' });
  }
  const accs = await env.DB.prepare('SELECT telegram_user_id, level FROM accounts').all();
  const lv = {};
  for (const a of accs.results) lv[a.telegram_user_id] = a.level;
  const lines = results.map(m => {
    let t = '• ' + m.name + ' (' + m.slug + ') ، ';
    t += m.telegram_user_id ? 'مربوط ✅ (' + (m.telegram_username ? '@' + m.telegram_username : 'id: ' + m.telegram_user_id) + ' ، مستوى: ' + LEVELS[Math.min(lv[m.telegram_user_id] || 0, LEVELS.length - 1)].name + ')' : 'غير مربوط بعد';
    if (!m.listed) t += ' ، خاص (بدون رابط)';
    t += ' ، مشاهدات: ' + (m.views || 0);
    return t + '\n' + (m.listed ? menuUrl(m.slug) : 'ينشر بـ /publish ' + m.slug);
  });
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'المنيوهات:\n\n' + lines.join('\n\n') });
}

async function cmdUnpublish(env, chatId, text) {
  const slug = (text.split(/\s+/)[1] || '').toLowerCase();
  const m = await env.DB.prepare('SELECT id, slug, name, listed FROM merchants WHERE slug = ?').bind(slug).first();
  if (!m) return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا يوجد منيو بهذا الـ slug.' });
  if (!m.listed) return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا المنيو خاص بالفعل (لا رابط عام له).' });
  await env.DB.prepare('UPDATE merchants SET listed = 0 WHERE id = ?').bind(m.id).run();
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم ✅ منيو "' + m.name + '" أصبح خاصا: لا يعمل رابطه العام ولا يظهر في الدليل. لإعادة نشره: /publish ' + m.slug });
}

async function cmdDelMenu(env, chatId, userId, text) {
  const slug = (text.split(/\s+/)[1] || '').toLowerCase();
  const m = await env.DB.prepare('SELECT id, slug, name FROM merchants WHERE slug = ?').bind(slug).first();
  if (!m) return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا يوجد منيو بهذا الـ slug.' });
  await setState(env, userId, { flow: 'odel', step: 'confirm', mid: m.id });
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'حذف منيو "' + m.name + '" نهائيا مع كل أقسامه وأصنافه؟ لا يمكن التراجع.', reply_markup: { inline_keyboard: [
    [{ text: 'نعم، احذف نهائيا 🗑', callback_data: 'od:yes' }, { text: 'تراجع', callback_data: 'x' }]
  ] } });
}

async function cmdUnlink(env, chatId, text) {
  const slug = (text.split(/\s+/)[1] || '').toLowerCase();
  const m = await env.DB.prepare('SELECT id, slug, name, telegram_user_id FROM merchants WHERE slug = ?').bind(slug).first();
  if (!m) return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا يوجد منيو بهذا الـ slug.' });
  if (!m.telegram_user_id) return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا المنيو غير مربوط أصلا.' });
  const token = crypto.randomUUID().replace(/-/g, '');
  await env.DB.prepare('UPDATE merchants SET telegram_user_id = NULL, telegram_username = NULL, link_used = 0, link_token = ? WHERE id = ?').bind(token, m.id).run();
  const linkUrl = 'https://t.me/' + env.BOT_USERNAME + '?start=' + token;
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم فك الربط ✅ منيو "' + m.name + '" لم يعد مرتبطا بأي حساب.\n\nرابط ربط جديد (لمرة واحدة):\n' + linkUrl });
}

async function cmdLinkSelf(env, chatId, userId, text, from) {
  const slug = (text.split(/\s+/)[1] || '').toLowerCase();
  const m = await env.DB.prepare('SELECT id, slug, name FROM merchants WHERE slug = ?').bind(slug).first();
  if (!m) return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا يوجد منيو بهذا الـ slug.' });
  await env.DB.prepare('UPDATE merchants SET telegram_user_id = ?, telegram_username = ?, link_used = 1, link_token = NULL WHERE id = ?').bind(userId, (from && from.username) || null, m.id).run();
  await tg(env, 'setChatMenuButton', { chat_id: chatId, menu_button: { type: 'web_app', text: 'منيو ' + m.name, web_app: { url: BASE + '/app' } } });
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم ربطك بمنيو "' + m.name + '" للتجربة ✅', ...appButton() });
}

async function cmdPlan(env, chatId, text) {
  const parts = text.split(/\s+/);
  const who = (parts[1] || '').replace(/^@/, '');
  const lvl = parseInt(parts[2], 10);
  if (!who || !(lvl >= 0 && lvl < LEVELS.length)) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'الصيغة: /plan username LEVEL\nLEVEL رقم المستوى: 0 أساسية (منيو واحد) ، 1 مميزة (3) ، 2 أعمال (10)\nusername هو اسم المستخدم في تليجرام أو slug أحد منيوهاته.\nمثال:\n/plan cafe-nile 1' });
  }
  const m = await env.DB.prepare('SELECT telegram_user_id, name FROM merchants WHERE telegram_username = ? OR slug = ?').bind(who, who.toLowerCase()).first();
  if (!m || !m.telegram_user_id) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'لم أجد تاجرا مربوطا بهذا الاسم. تأكد من اسم المستخدم أو الـ slug، وأن الحساب مربوط فعلا.' });
  }
  await env.DB.prepare('INSERT INTO accounts (telegram_user_id, level) VALUES (?, ?) ON CONFLICT(telegram_user_id) DO UPDATE SET level = excluded.level').bind(m.telegram_user_id, lvl).run();
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم ✅ مستوى حساب "' + m.name + '" أصبح ' + lvl + ' (' + LEVELS[lvl].name + ') ، الحد: ' + LEVELS[lvl].max + ' منيو.' });
}

async function cmdPublish(env, chatId, text) {
  const slug = (text.split(/\s+/)[1] || '').toLowerCase();
  const m = await env.DB.prepare('SELECT id, slug, name, listed FROM merchants WHERE slug = ?').bind(slug).first();
  if (!m) return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا يوجد منيو بهذا الـ slug.' });
  if (m.listed) return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا المنيو منشور بالفعل:\n' + menuUrl(m.slug) });
  await env.DB.prepare('UPDATE merchants SET listed = 1 WHERE id = ?').bind(m.id).run();
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم النشر ✅ منيو "' + m.name + '" أصبح عاما ويظهر في الدليل:\n' + menuUrl(m.slug) });
}

async function cmdNewMenu(env, chatId, userId, text, from) {
  const mine = await env.DB.prepare('SELECT id FROM merchants WHERE telegram_user_id = ?').bind(userId).all();
  if (!mine.results.length) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الأمر للتجار المربوطين. اطلب رابط الربط من صاحب الخدمة أولا.', ...contactButtons() });
  }
  const parts = text.split(/\s+/);
  const slug = (parts[1] || '').toLowerCase();
  let name = parts.slice(2).join(' ').trim();
  if (!/^[a-z0-9-]{2,40}$/.test(slug)) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'الصيغة: /newmenu slug\nالـ slug حروف إنجليزية صغيرة وأرقام وشرطات فقط، ويمكنك إضافة اسم المنيو بعده.\nمثال:\n/newmenu breakfast منيو الفطار' });
  }
  const level = await getAccountLevel(env, userId);
  if (mine.results.length >= level.max) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'مستوى عضويتك "' + level.name + '" يسمح بـ ' + (level.max === 1 ? 'منيو واحد' : level.max + ' منيوهات') + ' فقط، ولديك ' + mine.results.length + '.\nلرفع المستوى، تواصل مع صاحب الخدمة.', ...contactButtons() });
  }
  const exists = await env.DB.prepare('SELECT id FROM merchants WHERE slug = ?').bind(slug).first();
  if (exists) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الـ slug مستخدم من قبل، جرب اسما آخر.' });
  }
  name = cleanText(name, 60);
  if (!name) name = slug.replace(/-+/g, ' ');
  const letter = [...name][0] || 'م';
  const ins = await env.DB.prepare('INSERT INTO merchants (slug, name, logo_letter, telegram_user_id, telegram_username, link_used, listed) VALUES (?, ?, ?, ?, ?, 1, 0)').bind(slug, name, letter, userId, (from && from.username) || null).run();
  const mid = ins.meta.last_row_id;
  const cats = ['مشروبات', 'أكل', 'حلويات'];
  for (let i = 0; i < cats.length; i++) {
    await env.DB.prepare('INSERT INTO categories (merchant_id, name, sort) VALUES (?, ?, ?)').bind(mid, cats[i], i + 1).run();
  }
  await notifyAdmin(env, '🔔 منيو جديد من تاجر: "' + name + '" (' + slug + ') أنشأه ' + displayName(from) + '. خاص حتى تنشره بـ /publish ' + slug);
  return tg(env, 'sendMessage', {
    chat_id: chatId,
    text: 'تم إنشاء منيو "' + name + '" ✅\n\nهذا المنيو خاص: لا يظهر في الدليل العام ولا يعمل له رابط عام حتى ينشره صاحب الخدمة.\nعدله الآن من شاشة الإدارة (اختره من القائمة في الأعلى).',
    ...appButton('إدارة المنيو ⚡')
  });
}

async function handlePhoto(env, msg) {
  const chatId = msg.chat.id;
  const userId = String(msg.from.id);
  const fileId = msg.photo[msg.photo.length - 1].file_id;
  const caption = cleanText(msg.caption, 120);
  const { results: menus } = await env.DB.prepare('SELECT id, slug, name FROM merchants WHERE telegram_user_id = ?').bind(userId).all();
  if (!menus.length) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الحساب غير مرتبط بأي منيو بعد. اطلب رابط الربط من صاحب الخدمة.', ...contactButtons() });
  }
  if (!caption) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'أرسل الصورة ومعها تعليق: اسم الصنف كما هو مكتوب في الإدارة، أو "لوجو" لشعار المحل.\nولو عندك أكتر من منيو: "اسم الصنف | slug" أو "لوجو | slug".\n\nالصور تخضع لإدارة تليجرام ولسنا طرفا في تخزينها؛ دورنا يقتصر على إظهارها أو إخفائها عن صفحاتنا.' });
  }
  let scope = menus;
  let text = caption;
  if (caption.includes('|')) {
    const segs = caption.split('|').map(x => x.trim());
    text = segs[0];
    const m = menus.find(x => x.slug === segs[1].toLowerCase());
    if (!m) return tg(env, 'sendMessage', { chat_id: chatId, text: 'لا يوجد منيو بهذا الـ slug ضمن حسابك.' });
    scope = [m];
  }
  if (/^(لوجو|logo)$/i.test(text)) {
    if (scope.length > 1) return tg(env, 'sendMessage', { chat_id: chatId, text: 'لديك أكثر من منيو، حدد المقصود: لوجو | slug' });
    await env.DB.prepare('UPDATE merchants SET logo_file_id = ? WHERE id = ?').bind(fileId, scope[0].id).run();
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم ✅ تحديث شعار "' + scope[0].name + '".' });
  }
  const ids = scope.map(m => m.id);
  const ph = ids.map(() => '?').join(',');
  const { results: items } = await env.DB.prepare('SELECT i.id, i.name, i.merchant_id FROM items i WHERE i.merchant_id IN (' + ph + ')').bind(...ids).all();
  const exact = items.filter(it => it.name.trim() === text);
  const found = exact.length ? exact : items.filter(it => it.name.includes(text));
  if (!found.length) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'لم أجد صنفا بهذا الاسم في قوائمك. اكتب الاسم كما هو في شاشة الإدارة.' });
  }
  if (found.length > 1) {
    await setState(env, userId, { flow: 'photoitem', step: 'pick', fileId: fileId });
    const kb = found.slice(0, 10).map(it => [{ text: it.name + ' (' + (menus.find(m => m.id === it.merchant_id) || {}).name + ')', callback_data: 'pi:' + it.id }]).concat([[{ text: 'إلغاء ✖️', callback_data: 'x' }]]);
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'وجدت أكثر من صنف بهذا الاسم. اختر المقصود:', reply_markup: { inline_keyboard: kb } });
  }
  await env.DB.prepare('UPDATE items SET photo_file_id = ? WHERE id = ?').bind(fileId, found[0].id).run();
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم ✅ أضيفت الصورة للصنف "' + found[0].name + '". تظهر في المنيو فورا.' });
}

// ---------- BotFather-style step-by-step management flows ----------

async function getState(env, userId) {
  const row = await env.DB.prepare("SELECT state FROM chat_state WHERE telegram_user_id = ? AND updated_at >= datetime('now', '-15 minutes')").bind(userId).first();
  if (!row) {
    await env.DB.prepare('DELETE FROM chat_state WHERE telegram_user_id = ?').bind(userId).run();
    return null;
  }
  try { return JSON.parse(row.state); } catch (e) { return null; }
}
async function setState(env, userId, st) {
  await env.DB.prepare("INSERT INTO chat_state (telegram_user_id, state, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(telegram_user_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at").bind(userId, JSON.stringify(st)).run();
}
async function clearState(env, userId) {
  await env.DB.prepare('DELETE FROM chat_state WHERE telegram_user_id = ?').bind(userId).run();
}
async function myMenus(env, userId) {
  const { results } = await env.DB.prepare('SELECT id, slug, name, listed FROM merchants WHERE telegram_user_id = ? ORDER BY id').bind(userId).all();
  return results;
}
function edit(env, chatId, messageId, text, markup) {
  const p = { chat_id: chatId, message_id: messageId, text: text };
  if (markup) p.reply_markup = markup;
  return tg(env, 'editMessageText', p);
}
function menuPickMarkup(menus) {
  return { inline_keyboard: menus.map(m => [{ text: m.name, callback_data: 'm:' + m.id }]).concat([[{ text: 'إلغاء ✖️', callback_data: 'x' }]]) };
}

async function cmdMenu(env, chatId, userId) {
  const menus = await myMenus(env, userId);
  if (!menus.length) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الحساب غير مرتبط بأي منيو بعد. اطلب رابط الربط من صاحب الخدمة.', ...contactButtons() });
  }
  const kb = [];
  for (const m of menus) {
    if (m.listed) kb.push([{ text: 'فتح "' + m.name + '" ↗', url: menuUrl(m.slug) }]);
    else kb.push([{ text: m.name + ' (خاص، بدون رابط)', callback_data: 'noop' }]);
  }
  kb.push([{ text: 'فتح شاشة الإدارة ⚡', web_app: { url: BASE + '/app' } }]);
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'قوائمك (' + menus.length + '). المنيو الخاص لا يعمل له رابط حتى ينشره صاحب الخدمة.', reply_markup: { inline_keyboard: kb } });
}

// startFlow: common entry — resolve the menu first (ask when the merchant has several)
async function startFlow(env, chatId, userId, flow) {
  const menus = await myMenus(env, userId);
  if (!menus.length) {
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الحساب غير مرتبط بأي منيو بعد. اطلب رابط الربط من صاحب الخدمة.', ...contactButtons() });
  }
  if (menus.length > 1) {
    await setState(env, userId, { flow: flow, step: 'menu' });
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'على أي منيو تريد العمل؟', reply_markup: menuPickMarkup(menus) });
  }
  return flowStep(env, chatId, userId, { flow: flow, step: 'start', mid: menus[0].id }, null);
}

// flowStep: advance a flow non-interactively (after menu chosen or callback answered)
async function flowStep(env, chatId, userId, st, messageId) {
  const say = (text, markup) => {
    if (messageId) return edit(env, chatId, messageId, text, markup);
    return tg(env, 'sendMessage', { chat_id: chatId, text: text, ...(markup ? { reply_markup: markup } : {}) });
  };
  const m = await env.DB.prepare('SELECT id, slug, name, tagline, hours, theme_color, listed FROM merchants WHERE id = ?').bind(st.mid).first();
  if (!m) { await clearState(env, userId); return say('حدث خطأ: المنيو غير موجود. أعد المحاولة.'); }

  if (st.flow === 'addcat') {
    await setState(env, userId, { flow: 'addcat', step: 'name', mid: st.mid });
    return say('إضافة فئة إلى "' + m.name + '".\nأرسل اسم الفئة الجديدة (مثال: حلويات):');
  }

  if (st.flow === 'additem' && st.step === 'start') {
    const { results: cats } = await env.DB.prepare('SELECT id, name FROM categories WHERE merchant_id = ? ORDER BY sort').bind(st.mid).all();
    if (!cats.length) { await clearState(env, userId); return say('لا توجد فئات في "' + m.name + '" بعد. أنشئ فئة أولا بـ /addcat'); }
    await setState(env, userId, { flow: 'additem', step: 'cat', mid: st.mid });
    const kb = cats.map(c => [{ text: c.name, callback_data: 'c:' + c.id }]).concat([[{ text: 'إلغاء ✖️', callback_data: 'x' }]]);
    return say('إضافة صنف إلى "' + m.name + '".\nاختر الفئة:', { inline_keyboard: kb });
  }

  if (st.flow === 'items' && st.step === 'start') {
    const { results: items } = await env.DB.prepare('SELECT id, name, price, available, photo_file_id FROM items WHERE merchant_id = ? ORDER BY category_id, sort LIMIT 30').bind(st.mid).all();
    if (!items.length) { await clearState(env, userId); return say('لا توجد أصناف في "' + m.name + '" بعد. أضف صنفا بـ /additem'); }
    await setState(env, userId, { flow: 'items', step: 'pick', mid: st.mid });
    const kb = items.map(it => [{ text: (it.available ? '🟢 ' : '🔴 ') + it.name + ' ، ' + it.price + ' ج.م', callback_data: 'i:' + it.id }]).concat([[{ text: 'إلغاء ✖️', callback_data: 'x' }]]);
    return say('أصناف "' + m.name + '" (🟢 متاح ، 🔴 غير متاح). اختر صنفا لإدارته:', { inline_keyboard: kb });
  }

  if (st.flow === 'items' && st.step === 'picked') {
    const it = await env.DB.prepare('SELECT id, name, price, available, photo_file_id FROM items WHERE id = ? AND merchant_id = ?').bind(st.iid, st.mid).first();
    if (!it) { await clearState(env, userId); return say('هذا الصنف لم يعد موجودا.'); }
    await setState(env, userId, { flow: 'items', step: 'action', mid: st.mid, iid: st.iid });
    const rows = [
      [{ text: it.available ? 'اجعله غير متاح 🔴' : 'اجعله متاحا 🟢', callback_data: 'a:t' }],
      [{ text: 'تعديل السعر 💰', callback_data: 'a:p' }, { text: 'تعديل الاسم ✏️', callback_data: 'a:n' }],
      [{ text: 'أعلى ▲', callback_data: 'a:up' }, { text: 'أسفل ▼', callback_data: 'a:dn' }, { text: 'نقل لقسم آخر', callback_data: 'a:mv' }]
    ];
    if (it.photo_file_id) rows.push([{ text: 'إزالة الصورة 🗑📷', callback_data: 'a:rp' }]);
    rows.push([{ text: 'حذف الصنف 🗑', callback_data: 'a:d' }]);
    rows.push([{ text: 'إلغاء ✖️', callback_data: 'x' }]);
    return say('الصنف: ' + it.name + '\nالسعر: ' + it.price + ' ج.م\nالحالة: ' + (it.available ? 'متاح 🟢' : 'غير متاح 🔴'), { inline_keyboard: rows });
  }

  if (st.flow === 'cats' && st.step === 'start') {
    const { results: cats } = await env.DB.prepare('SELECT id, name FROM categories WHERE merchant_id = ? ORDER BY sort').bind(st.mid).all();
    if (!cats.length) { await clearState(env, userId); return say('لا توجد أقسام في "' + m.name + '" بعد. أنشئ قسما بـ /addcat'); }
    await setState(env, userId, { flow: 'cats', step: 'pick', mid: st.mid });
    const kb = cats.map(c => [{ text: c.name, callback_data: 'k:' + c.id }]).concat([[{ text: 'إلغاء ✖️', callback_data: 'x' }]]);
    return say('أقسام "' + m.name + '". اختر قسما لإدارته:', { inline_keyboard: kb });
  }

  if (st.flow === 'cats' && st.step === 'picked') {
    const c = await env.DB.prepare('SELECT id, name, (SELECT COUNT(*) FROM items i WHERE i.category_id = categories.id) AS n FROM categories WHERE id = ? AND merchant_id = ?').bind(st.cid, st.mid).first();
    if (!c) { await clearState(env, userId); return say('هذا القسم لم يعد موجودا.'); }
    await setState(env, userId, { flow: 'cats', step: 'action', mid: st.mid, cid: st.cid });
    const kb = { inline_keyboard: [
      [{ text: 'تغيير الاسم ✏️', callback_data: 'k:rn' }],
      [{ text: 'أعلى ▲', callback_data: 'k:up' }, { text: 'أسفل ▼', callback_data: 'k:dn' }],
      [{ text: 'حذف القسم 🗑', callback_data: 'k:del' }],
      [{ text: 'إلغاء ✖️', callback_data: 'x' }]
    ] };
    return say('القسم: ' + c.name + '\nعدد الأصناف: ' + c.n + '\n\nحذف القسم يحذف كل أصنافه.', kb);
  }

  if (st.flow === 'settings' && st.step === 'start') {
    await setState(env, userId, { flow: 'settings', step: 'field', mid: st.mid });
    const kb = { inline_keyboard: [
      [{ text: 'اسم المحل', callback_data: 's:name' }, { text: 'الوصف المختصر', callback_data: 's:tagline' }],
      [{ text: 'مواعيد العمل', callback_data: 's:hours' }, { text: 'لون المنيو', callback_data: 's:color' }],
      [{ text: 'زر واتساب 🟢', callback_data: 's:wa' }, { text: 'روابط التواصل 🔗', callback_data: 's:soc' }],
        [{ text: 'شكل الصفحة 🎨', callback_data: 's:look' }],
      [{ text: 'إلغاء ✖️', callback_data: 'x' }]
    ] };
    return say('إعدادات "' + m.name + '".\nماذا تريد أن تغير؟', kb);
  }
}

async function handleCallback(env, cq) {
  const chatId = cq.message.chat.id;
  const userId = String(cq.from.id);
  const messageId = cq.message.message_id;
  const data = cq.data || '';
  await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id });
  if (data === 'noop') return;
  if (data === 'x') {
    await clearState(env, userId);
    return edit(env, chatId, messageId, 'تم الإلغاء ✅');
  }
  const st = await getState(env, userId);
  if (!st) return edit(env, chatId, messageId, 'انتهت هذه العملية. ابدأ من جديد بالأمر المناسب.');

  if (data === 'skip') {
    if (st.flow === 'additem' && st.step === 'desc') return finishAddItem(env, chatId, userId, messageId, st, '');
    return edit(env, chatId, messageId, 'انتهت هذه العملية. ابدأ من جديد بالأمر المناسب.');
  }

  if (data === 'od:yes' && st.flow === 'odel') {
    const admin = await getAdmin(env);
    if (admin !== userId) { await clearState(env, userId); return edit(env, chatId, messageId, 'هذا الإجراء مخصص لصاحب الخدمة فقط.'); }
    const m = await env.DB.prepare('SELECT id, name FROM merchants WHERE id = ?').bind(st.mid).first();
    await env.DB.prepare('DELETE FROM items WHERE merchant_id = ?').bind(st.mid).run();
    await env.DB.prepare('DELETE FROM categories WHERE merchant_id = ?').bind(st.mid).run();
    await env.DB.prepare('DELETE FROM merchants WHERE id = ?').bind(st.mid).run();
    await clearState(env, userId);
    return edit(env, chatId, messageId, 'تم الحذف النهائي ✅ منيو "' + (m ? m.name : '') + '" وكل محتواه.');
  }

  if (data.startsWith('pi:') && st.flow === 'photoitem') {
    const iid = Number(data.slice(3));
    const own = await env.DB.prepare('SELECT i.id, i.name FROM items i JOIN merchants m ON m.id = i.merchant_id WHERE i.id = ? AND m.telegram_user_id = ?').bind(iid, userId).first();
    if (!own) { await clearState(env, userId); return edit(env, chatId, messageId, 'هذا الصنف لم يعد موجودا.'); }
    await env.DB.prepare('UPDATE items SET photo_file_id = ? WHERE id = ?').bind(st.fileId, iid).run();
    await clearState(env, userId);
    return edit(env, chatId, messageId, 'تم ✅ أضيفت الصورة للصنف "' + own.name + '". تظهر في المنيو فورا.');
  }

  if (data.startsWith('m:') && st.step === 'menu') {
    const mid = Number(data.slice(2));
    const menus = await myMenus(env, userId);
    if (!menus.some(x => x.id === mid)) return edit(env, chatId, messageId, 'هذا الاختيار غير متاح لحسابك.');
    return flowStep(env, chatId, userId, { flow: st.flow, step: 'start', mid: mid }, messageId);
  }

  if (data.startsWith('c:') && st.flow === 'additem' && st.step === 'cat') {
    const cid = Number(data.slice(2));
    const c = await env.DB.prepare('SELECT id FROM categories WHERE id = ? AND merchant_id = ?').bind(cid, st.mid).first();
    if (!c) return edit(env, chatId, messageId, 'هذه الفئة لم تعد موجودة. أعد المحاولة بـ /additem');
    await setState(env, userId, { flow: 'additem', step: 'name', mid: st.mid, cid: cid });
    return edit(env, chatId, messageId, 'أرسل اسم الصنف:');
  }

  if (data.startsWith('i:') && st.flow === 'items' && st.step === 'pick') {
    const iid = Number(data.slice(2));
    return flowStep(env, chatId, userId, { flow: 'items', step: 'picked', mid: st.mid, iid: iid }, messageId);
  }

  if (data.startsWith('a:') && st.flow === 'items' && st.step === 'action') {
    const op = data.slice(2);
    const it = await env.DB.prepare('SELECT id, name, price, available FROM items WHERE id = ? AND merchant_id = ?').bind(st.iid, st.mid).first();
    if (!it) { await clearState(env, userId); return edit(env, chatId, messageId, 'هذا الصنف لم يعد موجودا.'); }
    if (op === 't') {
      await env.DB.prepare('UPDATE items SET available = ? WHERE id = ?').bind(it.available ? 0 : 1, it.id).run();
      await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: it.available ? 'أصبح غير متاح' : 'أصبح متاحا' });
      return flowStep(env, chatId, userId, { flow: 'items', step: 'picked', mid: st.mid, iid: st.iid }, messageId);
    }
    if (op === 'rp') {
      await env.DB.prepare('UPDATE items SET photo_file_id = NULL WHERE id = ?').bind(it.id).run();
      await tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: 'أزيلت الصورة' });
      return flowStep(env, chatId, userId, { flow: 'items', step: 'picked', mid: st.mid, iid: st.iid }, messageId);
    }
    if (op === 'up' || op === 'dn') {
      const cur = await env.DB.prepare('SELECT id, category_id, sort FROM items WHERE id = ?').bind(it.id).first();
      const cmp = op === 'up' ? '<' : '>';
      const dir = op === 'up' ? 'DESC' : 'ASC';
      const other = await env.DB.prepare('SELECT id, sort FROM items WHERE category_id = ? AND merchant_id = ? AND sort ' + cmp + ' ? ORDER BY sort ' + dir + ' LIMIT 1').bind(cur.category_id, st.mid, cur.sort).first()
        || await env.DB.prepare('SELECT id, sort FROM items WHERE category_id = ? AND merchant_id = ? AND id != ? ORDER BY sort ' + (op === 'up' ? 'DESC' : 'ASC') + ' LIMIT 1').bind(cur.category_id, st.mid, cur.id).first();
      if (other && other.id !== cur.id) {
        await env.DB.prepare('UPDATE items SET sort = ? WHERE id = ?').bind(other.sort, cur.id).run();
        await env.DB.prepare('UPDATE items SET sort = ? WHERE id = ?').bind(cur.sort, other.id).run();
      }
      return flowStep(env, chatId, userId, { flow: 'items', step: 'picked', mid: st.mid, iid: st.iid }, messageId);
    }
    if (op === 'mv') {
      const { results: cats } = await env.DB.prepare('SELECT id, name FROM categories WHERE merchant_id = ? ORDER BY sort').bind(st.mid).all();
      const others = cats.filter(c => true);
      if (others.length < 2) return edit(env, chatId, messageId, 'لا يوجد قسم آخر لنقل الصنف إليه.');
      await setState(env, userId, { flow: 'items', step: 'moveto', mid: st.mid, iid: st.iid });
      const kb = others.map(c => [{ text: c.name, callback_data: 'mv:' + c.id }]).concat([[{ text: 'رجوع', callback_data: 'a:back' }]]);
      return edit(env, chatId, messageId, 'إلى أي قسم تنقل "' + it.name + '"؟', { inline_keyboard: kb });
    }
    if (op === 'p' || op === 'n') {
      await setState(env, userId, { flow: 'edititem', step: 'value', mid: st.mid, iid: st.iid, field: op === 'p' ? 'price' : 'name' });
      return edit(env, chatId, messageId, op === 'p' ? 'أرسل السعر الجديد لـ "' + it.name + '" (رقم فقط، مثال: 35):' : 'أرسل الاسم الجديد لـ "' + it.name + '":');
    }
    if (op === 'd') {
      await setState(env, userId, { flow: 'items', step: 'delconfirm', mid: st.mid, iid: st.iid });
      return edit(env, chatId, messageId, 'هل تريد فعلا حذف "' + it.name + '"؟ لا يمكن التراجع.', { inline_keyboard: [
        [{ text: 'نعم، احذف 🗑', callback_data: 'a:D' }, { text: 'تراجع', callback_data: 'a:back' }]
      ] });
    }
    if (op === 'back') {
      return flowStep(env, chatId, userId, { flow: 'items', step: 'picked', mid: st.mid, iid: st.iid }, messageId);
    }
    if (op === 'D') {
      await env.DB.prepare('DELETE FROM items WHERE id = ? AND merchant_id = ?').bind(st.iid, st.mid).run();
      await clearState(env, userId);
      return edit(env, chatId, messageId, 'تم الحذف ✅ لإدارة باقي الأصناف: /items');
    }
  }

  if (data.startsWith('a:') && st.flow === 'items' && st.step === 'delconfirm') {
    const op = data.slice(2);
    if (op === 'D') {
      await env.DB.prepare('DELETE FROM items WHERE id = ? AND merchant_id = ?').bind(st.iid, st.mid).run();
      await clearState(env, userId);
      return edit(env, chatId, messageId, 'تم الحذف ✅ لإدارة باقي الأصناف: /items');
    }
    if (op === 'back') {
      return flowStep(env, chatId, userId, { flow: 'items', step: 'picked', mid: st.mid, iid: st.iid }, messageId);
    }
  }

  if (data.startsWith('k:') && st.flow === 'cats') {
    if (st.step === 'pick') {
      const cid = Number(data.slice(2));
      return flowStep(env, chatId, userId, { flow: 'cats', step: 'picked', mid: st.mid, cid: cid }, messageId);
    }
    const op = data.slice(2);
    if (st.step === 'action') {
      if (op === 'rn') {
        await setState(env, userId, { flow: 'cats', step: 'rename', mid: st.mid, cid: st.cid });
        return edit(env, chatId, messageId, 'أرسل الاسم الجديد للقسم:');
      }
      if (op === 'up' || op === 'dn') {
        const cur = await env.DB.prepare('SELECT id, sort FROM categories WHERE id = ? AND merchant_id = ?').bind(st.cid, st.mid).first();
        if (cur) {
          const cmp = op === 'up' ? '<' : '>';
          const dir = op === 'up' ? 'DESC' : 'ASC';
          const other = await env.DB.prepare('SELECT id, sort FROM categories WHERE merchant_id = ? AND sort ' + cmp + ' ? ORDER BY sort ' + dir + ' LIMIT 1').bind(st.mid, cur.sort).first()
            || await env.DB.prepare('SELECT id, sort FROM categories WHERE merchant_id = ? AND id != ? ORDER BY sort ' + (op === 'up' ? 'DESC' : 'ASC') + ' LIMIT 1').bind(st.mid, cur.id).first();
          if (other && other.id !== cur.id) {
            await env.DB.prepare('UPDATE categories SET sort = ? WHERE id = ?').bind(other.sort, cur.id).run();
            await env.DB.prepare('UPDATE categories SET sort = ? WHERE id = ?').bind(cur.sort, other.id).run();
          }
        }
        return flowStep(env, chatId, userId, { flow: 'cats', step: 'picked', mid: st.mid, cid: st.cid }, messageId);
      }
      if (op === 'del') {
        await setState(env, userId, { flow: 'cats', step: 'delconfirm', mid: st.mid, cid: st.cid });
        return edit(env, chatId, messageId, 'هل تريد فعلا حذف هذا القسم وكل أصنافه؟ لا يمكن التراجع.', { inline_keyboard: [
          [{ text: 'نعم، احذف 🗑', callback_data: 'k:D' }, { text: 'تراجع', callback_data: 'k:back' }]
        ] });
      }
    }
    if (st.step === 'delconfirm') {
      if (op === 'D') {
        await env.DB.prepare('DELETE FROM items WHERE category_id = ? AND merchant_id = ?').bind(st.cid, st.mid).run();
        await env.DB.prepare('DELETE FROM categories WHERE id = ? AND merchant_id = ?').bind(st.cid, st.mid).run();
        await clearState(env, userId);
        return edit(env, chatId, messageId, 'تم الحذف ✅ لإدارة الأقسام: /cats');
      }
      if (op === 'back') {
        return flowStep(env, chatId, userId, { flow: 'cats', step: 'picked', mid: st.mid, cid: st.cid }, messageId);
      }
    }
  }

  if (data.startsWith('mv:') && st.flow === 'items' && st.step === 'moveto') {
    const cid = Number(data.slice(3));
    const c = await env.DB.prepare('SELECT id, name FROM categories WHERE id = ? AND merchant_id = ?').bind(cid, st.mid).first();
    if (!c) return edit(env, chatId, messageId, 'هذا القسم لم يعد موجودا.');
    const max = await env.DB.prepare('SELECT COALESCE(MAX(sort), 0) AS m FROM items WHERE category_id = ?').bind(cid).first();
    await env.DB.prepare('UPDATE items SET category_id = ?, sort = ? WHERE id = ? AND merchant_id = ?').bind(cid, max.m + 1, st.iid, st.mid).run();
    return flowStep(env, chatId, userId, { flow: 'items', step: 'picked', mid: st.mid, iid: st.iid }, messageId);
  }

  if (data.startsWith('s:') && st.flow === 'settings' && st.step === 'field') {
    const field = data.slice(2);
    const m = await env.DB.prepare('SELECT id, slug, name, tagline, hours, theme_color, whatsapp, socials, tpl, sty FROM merchants WHERE id = ?').bind(st.mid).first();
    if (!m) { await clearState(env, userId); return edit(env, chatId, messageId, 'المنيو غير موجود.'); }
    if (field === 'look' || field.startsWith('tp-') || field.startsWith('sy-')) {
      let tpl = cleanTpl(m.tpl), sty = cleanSty(m.sty);
      if (field.startsWith('tp-') && isTpl(field.slice(3))) tpl = field.slice(3);
      if (field.startsWith('sy-') && isSty(field.slice(3))) sty = field.slice(3);
      if (tpl !== cleanTpl(m.tpl) || sty !== cleanSty(m.sty)) await env.DB.prepare('UPDATE merchants SET tpl = ?, sty = ? WHERE id = ?').bind(tpl, sty, st.mid).run();
      const mk = (arr, cur, pre) => arr.map(x => ({ text: (x.key === cur ? '✓ ' : '') + x.name, callback_data: 's:' + pre + x.key }));
      const col = /^#[0-9a-fA-F]{6}$/.test(m.theme_color || '') ? m.theme_color : '#7a4a21';
      const kb = { inline_keyboard: [].concat(
        mk(TEMPLATES, tpl, 'tp-').map(b => [b]),
        [mk(STYLES, sty, 'sy-').slice(0, 4), mk(STYLES, sty, 'sy-').slice(4)],
        [[{ text: 'معاينة الشكل 👁', url: 'https://www.fast-menu.workers.dev/preview?tpl=' + tpl + '&sty=' + sty + '&c=' + encodeURIComponent(col) }],
         [{ text: 'رجوع ↩', callback_data: 's:back' }]]
      ) };
      return edit(env, chatId, messageId, 'شكل صفحة "' + m.name + '".\nاختر القالب ثم النمط؛ يحفظ الاختيار فورا ويظهر في المنيو.', kb);
    }
    if (field === 'soc') {
      const soc = parseSocials(m.socials);
      const mark = p => soc[p] ? ' ✓' : '';
      const kb = { inline_keyboard: [
        [{ text: 'انستجرام' + mark('instagram'), callback_data: 's:ig' }, { text: 'فيسبوك' + mark('facebook'), callback_data: 's:fb' }],
        [{ text: 'تيك توك' + mark('tiktok'), callback_data: 's:tt' }, { text: 'إكس / تويتر' + mark('x'), callback_data: 's:x' }],
        [{ text: 'رجوع ↩', callback_data: 's:back' }]
      ] };
      return edit(env, chatId, messageId, 'روابط التواصل الظاهرة أسفل المنيو. اختر المنصة لتعديل رابطها:', kb);
    }
    if (field === 'back') {
      const kb = { inline_keyboard: [
        [{ text: 'اسم المحل', callback_data: 's:name' }, { text: 'الوصف المختصر', callback_data: 's:tagline' }],
        [{ text: 'مواعيد العمل', callback_data: 's:hours' }, { text: 'لون المنيو', callback_data: 's:color' }],
        [{ text: 'زر واتساب 🟢', callback_data: 's:wa' }, { text: 'روابط التواصل 🔗', callback_data: 's:soc' }],
        [{ text: 'شكل الصفحة 🎨', callback_data: 's:look' }],
        [{ text: 'إلغاء ✖️', callback_data: 'x' }]
      ] };
      return edit(env, chatId, messageId, 'إعدادات "' + m.name + '".\nماذا تريد أن تغير؟', kb);
    }
    const labels = { name: 'اسم المحل', tagline: 'الوصف المختصر', hours: 'مواعيد العمل', color: 'لون المنيو', wa: 'زر واتساب', ig: 'انستجرام', fb: 'فيسبوك', tt: 'تيك توك', x: 'إكس' };
    if (!labels[field]) return edit(env, chatId, messageId, 'اختيار غير معروف.');
    await setState(env, userId, { flow: 'settings', step: 'value', mid: st.mid, field: field });
    const soc = parseSocials(m.socials);
    const socKey = { ig: 'instagram', fb: 'facebook', tt: 'tiktok', x: 'x' }[field];
    const cur = field === 'name' ? m.name : field === 'tagline' ? (m.tagline || 'لا يوجد') : field === 'hours' ? (m.hours || 'لا يوجد') : field === 'color' ? m.theme_color : field === 'wa' ? (m.whatsapp || 'لا يوجد (الزر مخفي)') : (socKey && soc[socKey] ? soc[socKey] : 'لا يوجد');
    const hint = field === 'color' ? '\nأرسل اللون بصيغة hex مثل #7a4a21' : field === 'wa' ? '\nأرسل الرقم بالصيغة الدولية مثل 2015XXXXXXXX ، أو أرسل 0 لإخفاء الزر.' : socKey ? '\nأرسل رابط الحساب كاملا، أو أرسل 0 للإزالة.' : '';
    return edit(env, chatId, messageId, labels[field] + ' الحالي: ' + cur + hint + '\nأرسل القيمة الجديدة:');
  }

  return edit(env, chatId, messageId, 'انتهت هذه العملية. ابدأ من جديد بالأمر المناسب.');
}

function toWesternDigits(s) {
  return s.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

async function handleStep(env, chatId, userId, text, st) {
  text = cleanText(text, 200);
  if (!text) return tg(env, 'sendMessage', { chat_id: chatId, text: 'النص غير صالح. أعد المحاولة أو أرسل /cancel للإلغاء.' });
  if (st.flow === 'cats' && st.step === 'rename') {
    const name = cleanText(text, 60);
    if (!name) return tg(env, 'sendMessage', { chat_id: chatId, text: 'الاسم غير صالح. أرسل الاسم الجديد:' });
    await env.DB.prepare('UPDATE categories SET name = ? WHERE id = ? AND merchant_id = ?').bind(name, st.cid, st.mid).run();
    await clearState(env, userId);
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم ✅ تغير اسم القسم إلى "' + name + '".\nلإدارة الأقسام: /cats' });
  }
  if (st.flow === 'addcat' && st.step === 'name') {
    if (text.length > 60) return tg(env, 'sendMessage', { chat_id: chatId, text: 'الاسم طويل جدا، اجعله أقل من 60 حرفا. أرسل الاسم:' });
    const cnt = await env.DB.prepare('SELECT COUNT(*) AS n FROM categories WHERE merchant_id = ?').bind(st.mid).first();
    await env.DB.prepare('INSERT INTO categories (merchant_id, name, sort) VALUES (?, ?, ?)').bind(st.mid, text, (cnt.n || 0) + 1).run();
    await clearState(env, userId);
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم ✅ أضيفت فئة "' + text + '". أضف صنفا فيها بـ /additem' });
  }

  if (st.flow === 'additem') {
    if (st.step === 'name') {
      if (text.length > 80) return tg(env, 'sendMessage', { chat_id: chatId, text: 'الاسم طويل جدا. أرسل اسم الصنف:' });
      await setState(env, userId, { ...st, step: 'price', name: text });
      return tg(env, 'sendMessage', { chat_id: chatId, text: 'أرسل سعر "' + text + '" بالجنيه (رقم فقط، مثال: 35):' });
    }
    if (st.step === 'price') {
      const p = parseFloat(toWesternDigits(text).replace(',', '.'));
      if (!(p > 0 && p < 1000000)) return tg(env, 'sendMessage', { chat_id: chatId, text: 'السعر غير صحيح. أرسل رقما فقط، مثال: 35' });
      await setState(env, userId, { ...st, step: 'desc', price: p });
      return tg(env, 'sendMessage', { chat_id: chatId, text: 'أرسل وصفا قصيرا للصنف (اختياري)، أو اضغط تخطي:', reply_markup: { inline_keyboard: [[{ text: 'تخطي ⏭', callback_data: 'skip' }]] } });
    }
    if (st.step === 'desc') {
      return finishAddItem(env, chatId, userId, null, st, text.length > 200 ? text.slice(0, 200) : text);
    }
  }

  if (st.flow === 'edititem' && st.step === 'value') {
    const it = await env.DB.prepare('SELECT id, name FROM items WHERE id = ? AND merchant_id = ?').bind(st.iid, st.mid).first();
    if (!it) { await clearState(env, userId); return tg(env, 'sendMessage', { chat_id: chatId, text: 'هذا الصنف لم يعد موجودا.' }); }
    if (st.field === 'price') {
      const p = parseFloat(toWesternDigits(text).replace(',', '.'));
      if (!(p > 0 && p < 1000000)) return tg(env, 'sendMessage', { chat_id: chatId, text: 'السعر غير صحيح. أرسل رقما فقط، مثال: 35' });
      await env.DB.prepare('UPDATE items SET price = ? WHERE id = ?').bind(p, st.iid).run();
      await clearState(env, userId);
      return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم ✅ سعر "' + it.name + '" أصبح ' + p + ' ج.م. يظهر في المنيو فورا.\nلإدارة الأصناف: /items' });
    }
    await env.DB.prepare('UPDATE items SET name = ? WHERE id = ?').bind(text, st.iid).run();
    await clearState(env, userId);
    return tg(env, 'sendMessage', { chat_id: chatId, text: 'تم ✅ تغير الاسم إلى "' + text + '".\nلإدارة الأصناف: /items' });
  }

  if (st.flow === 'settings' && st.step === 'value') {
    const labels = { name: 'اسم المحل', tagline: 'الوصف المختصر', hours: 'مواعيد العمل', color: 'لون المنيو', wa: 'زر واتساب', ig: 'انستجرام', fb: 'فيسبوك', tt: 'تيك توك', x: 'إكس' };
    let doneMsg = null;
    if (st.field === 'color') {
      const v = text.trim();
      if (!/^#[0-9a-fA-F]{6}$/.test(v)) return tg(env, 'sendMessage', { chat_id: chatId, text: 'صيغة اللون غير صحيحة. أرسل hex من 6 خانات مثل #7a4a21' });
      await env.DB.prepare('UPDATE merchants SET theme_color = ? WHERE id = ?').bind(v, st.mid).run();
    } else if (st.field === 'name') {
      if (text.length > 60) return tg(env, 'sendMessage', { chat_id: chatId, text: 'الاسم طويل جدا. أرسل الاسم الجديد:' });
      const letter = [...text][0] || 'م';
      await env.DB.prepare('UPDATE merchants SET name = ?, logo_letter = ? WHERE id = ?').bind(text, letter, st.mid).run();
    } else if (st.field === 'tagline') {
      await env.DB.prepare('UPDATE merchants SET tagline = ? WHERE id = ?').bind(text, st.mid).run();
    } else if (st.field === 'hours') {
      await env.DB.prepare('UPDATE merchants SET hours = ? WHERE id = ?').bind(text, st.mid).run();
    } else if (st.field === 'wa') {
      if (text === '0') {
        await env.DB.prepare('UPDATE merchants SET whatsapp = \'\' WHERE id = ?').bind(st.mid).run();
        doneMsg = 'تم ✅ أزيل رقم الواتساب واختفى الزر العائم من المنيو.';
      } else {
        const wa = cleanWhatsApp(text);
        if (!wa) return tg(env, 'sendMessage', { chat_id: chatId, text: 'الرقم غير صحيح. أرسله بالصيغة الدولية أرقاما فقط، مثال: 2015XXXXXXXX ، أو 0 للإزالة.' });
        await env.DB.prepare('UPDATE merchants SET whatsapp = ? WHERE id = ?').bind(wa, st.mid).run();
        doneMsg = 'تم ✅ حفظ رقم الواتساب. الزر العائم 🟢 يظهر الآن في المنيو الخاص بك ويفتح محادثة معك.';
      }
    } else if (['ig', 'fb', 'tt', 'x'].includes(st.field)) {
      const key = { ig: 'instagram', fb: 'facebook', tt: 'tiktok', x: 'x' }[st.field];
      const row = await env.DB.prepare('SELECT socials FROM merchants WHERE id = ?').bind(st.mid).first();
      const soc = parseSocials(row && row.socials);
      if (text === '0') {
        delete soc[key];
        doneMsg = 'تم ✅ أزيل رابط ' + labels[st.field] + ' من المنيو.';
      } else {
        const u = cleanSocial(key, text);
        if (!u) return tg(env, 'sendMessage', { chat_id: chatId, text: 'الرابط غير صحيح. أرسل رابط الحساب كاملا على المنصة نفسها (مثال: https://' + key + '.com/اسم_الحساب)، أو 0 للإزالة.' });
        soc[key] = u;
        doneMsg = 'تم ✅ حفظ رابط ' + labels[st.field] + '. يظهر أسفل المنيو الخاص بك.';
      }
      await env.DB.prepare('UPDATE merchants SET socials = ? WHERE id = ?').bind(JSON.stringify(soc), st.mid).run();
    }
    await clearState(env, userId);
    return tg(env, 'sendMessage', { chat_id: chatId, text: doneMsg || ('تم ✅ تحديث ' + (labels[st.field] || 'الإعداد') + '. يظهر في المنيو فورا.\nلمزيد من الإعدادات: /settings') });
  }

  await clearState(env, userId);
  return tg(env, 'sendMessage', { chat_id: chatId, text: 'انتهت العملية. أرسل /help لعرض الأوامر.' });
}

async function finishAddItem(env, chatId, userId, messageId, st, desc) {
  const cnt = await env.DB.prepare('SELECT COUNT(*) AS n FROM items WHERE category_id = ?').bind(st.cid).first();
  await env.DB.prepare('INSERT INTO items (merchant_id, category_id, name, description, price, available, sort) VALUES (?, ?, ?, ?, ?, 1, ?)').bind(st.mid, st.cid, st.name, desc || null, st.price, (cnt.n || 0) + 1).run();
  await clearState(env, userId);
  const text = 'تم ✅ أضيف "' + st.name + '" بسعر ' + st.price + ' ج.م. يظهر في المنيو فورا.\n\nلإضافة صورة له: أرسل الصورة ومعها اسمه في التعليق.';
  if (messageId) return edit(env, chatId, messageId, text);
  return tg(env, 'sendMessage', { chat_id: chatId, text: text });
}
