// Contact + social links: normalize and strictly validate member-entered values.

function western(s) {
  return String(s == null ? '' : s).replace(/[٠-٩]/g, ch => String('٠١٢٣٤٥٦٧٨٩'.indexOf(ch)));
}

// Returns international digits only (e.g. 2015XXXXXXX), or '' when invalid.
export function cleanWhatsApp(s) {
  let d = western(s).replace(/[^\d]/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.length === 11 && d.startsWith('01')) d = '2' + d; // Egyptian local -> international
  return d.length >= 10 && d.length <= 15 ? d : '';
}

const SOCIAL_HOSTS = {
  instagram: ['instagram.com', 'www.instagram.com'],
  facebook: ['facebook.com', 'www.facebook.com', 'fb.com', 'm.facebook.com'],
  tiktok: ['tiktok.com', 'www.tiktok.com'],
  x: ['x.com', 'www.x.com', 'twitter.com', 'www.twitter.com']
};
export const SOCIAL_PLATFORMS = Object.keys(SOCIAL_HOSTS);

// Returns a clean https profile URL on the platform's own domain, or '' when invalid.
export function cleanSocial(platform, s) {
  const hosts = SOCIAL_HOSTS[platform];
  if (!hosts) return '';
  let t = String(s == null ? '' : s).trim().replace(/[\u0000-\u0020]/g, '');
  if (!t || t.length > 200) return '';
  if (!/^https?:\/\//i.test(t)) t = 'https://' + t;
  let u;
  try { u = new URL(t); } catch (e) { return ''; }
  if (u.protocol !== 'https:') return '';
  const host = u.hostname.toLowerCase();
  if (!hosts.includes(host)) return '';
  const path = u.pathname.replace(/\/+$/, '');
  if (!path || path.length > 150 || /[<>"'`]/.test(path)) return '';
  return 'https://' + host + path;
}

export function parseSocials(json) {
  try {
    const o = JSON.parse(json || '{}');
    const out = {};
    for (const p of SOCIAL_PLATFORMS) if (typeof o[p] === 'string' && o[p]) out[p] = o[p];
    return out;
  } catch (e) { return {}; }
}
