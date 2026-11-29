// Fixed enums for menu page looks: 3 templates (layout) x 7 styles (colors/type).
export const TEMPLATES = [
  { key: 'classic', name: 'كلاسيكي', hint: 'بطاقات مرتبة، الشكل المعتاد' },
  { key: 'modern', name: 'عصري بصور كبيرة', hint: 'بطاقات بصور كبيرة، عمودان' },
  { key: 'simple', name: 'بسيط', hint: 'قائمة خفيفة بلا بطاقات' }
];

export const STYLES = [
  { key: 'default', name: 'دافئ', sw: '#faf6f0' },
  { key: 'night', name: 'ليلي', sw: '#1c1917' },
  { key: 'fresh', name: 'منعش', sw: '#f1f8f2' },
  { key: 'rose', name: 'وردي', sw: '#fdf2f4' },
  { key: 'ocean', name: 'بحري', sw: '#eef5fa' },
  { key: 'paper', name: 'ورقي', sw: '#f7f1e3' },
  { key: 'mono', name: 'أبيض وأسود', sw: '#ffffff' }
];

export function cleanTpl(v) { return TEMPLATES.some(t => t.key === v) ? v : 'classic'; }
export function cleanSty(v) { return STYLES.some(s => s.key === v) ? v : 'default'; }
export function isTpl(v) { return TEMPLATES.some(t => t.key === v); }
export function isSty(v) { return STYLES.some(s => s.key === v); }

// Variables: bg page, tx text, cd card, bd border, ds description, mu muted,
// hc heading/price accent (null = theme color), pb price pill bg (null = theme tint), ff font.
const SANS = "'Segoe UI', Tahoma, Arial, sans-serif";
const VARS = {
  default: { bg: '#faf6f0', tx: '#2b2118', cd: '#ffffff', bd: '#e3d7c8', ds: '#7d7268', mu: '#6f6252', sh: 'rgba(60,40,20,.06)', ff: SANS },
  night:   { bg: '#1c1917', tx: '#f5ede2', cd: '#2a2623', bd: '#4a423b', ds: '#cdbfae', mu: '#cdbfae', sh: 'rgba(0,0,0,.4)', hc: '#f0c987', pb: '#3b332b', ff: SANS },
  fresh:   { bg: '#f1f8f2', tx: '#1d2b21', cd: '#ffffff', bd: '#c9dccd', ds: '#587060', mu: '#4f6656', sh: 'rgba(30,70,40,.07)', ff: SANS },
  rose:    { bg: '#fdf2f4', tx: '#3a1f27', cd: '#ffffff', bd: '#ecc9d2', ds: '#80555f', mu: '#7a4f59', sh: 'rgba(120,40,60,.07)', ff: SANS },
  ocean:   { bg: '#eef5fa', tx: '#14283a', cd: '#ffffff', bd: '#c3d6e5', ds: '#52687b', mu: '#4b6073', sh: 'rgba(20,60,100,.07)', ff: SANS },
  paper:   { bg: '#f7f1e3', tx: '#2e2a1f', cd: '#fffdf6', bd: '#d9cfb4', ds: '#6e6650', mu: '#675f49', sh: 'rgba(80,70,30,.08)', ff: "Georgia, 'Times New Roman', 'Noto Naskh Arabic', serif" },
  mono:    { bg: '#ffffff', tx: '#111111', cd: '#ffffff', bd: '#cfcfcf', ds: '#555555', mu: '#555555', sh: 'rgba(0,0,0,.08)', hc: '#111111', pb: '#efefef', ff: "'Helvetica Neue', Arial, Tahoma, sans-serif" }
};

export function styleVars(sty, c) {
  const v = VARS[cleanSty(sty)];
  return `:root{--bg:${v.bg};--tx:${v.tx};--cd:${v.cd};--bd:${v.bd};--ds:${v.ds};--mu:${v.mu};--sh:${v.sh};--hc:${v.hc || c};--pb:${v.pb || c + '14'};--ff:${v.ff};--c:${c};color-scheme:${cleanSty(sty) === 'night' ? 'dark' : 'light'}}`;
}

// Layout CSS per template (applied via body class t-<key>); uses the variables above.
export const TEMPLATE_CSS = `
.t-modern .topbar { padding: 36px 16px 28px; border-radius: 0 0 36px 36px; }
.t-modern .logo { width: 76px; height: 76px; font-size: 36px; }
.t-modern .topbar h1 { font-size: 27px; }
.t-modern .cat { max-width: 720px; }
.t-modern .items { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
@media (max-width: 340px) { .t-modern .items { grid-template-columns: 1fr; } }
.t-modern .item { flex-direction: column; align-items: stretch; justify-content: flex-start; padding: 0 0 14px; border-radius: 20px; overflow: hidden; gap: 6px; }
.t-modern .item > .item-info, .t-modern .item > .price { margin: 0 14px; }
.t-modern .item > .price { align-self: flex-start; margin-top: auto; }
.t-modern .item > .iph { width: 100%; height: auto; aspect-ratio: 4 / 3; border-radius: 0; margin: 0 0 6px; }
.t-modern .item:not(:has(.iph)) { padding-top: 14px; }
.t-simple .topbar { background: transparent; color: var(--tx); border-radius: 0; border-bottom: 3px solid var(--c); padding: 22px 16px 16px; }
.t-simple .logo { background: var(--c); color: #fff; width: 52px; height: 52px; font-size: 24px; }
.t-simple .topbar h1 { font-size: 22px; }
.t-simple .chips { background: var(--bg); }
.t-simple .chip { background: transparent; border: 0; border-radius: 0; border-bottom: 2px solid transparent; padding: 8px 6px; }
.t-simple .chip.active { background: transparent; color: var(--hc); border-color: var(--hc); }
.t-simple .items { gap: 0; }
.t-simple .item { background: transparent; box-shadow: none; border-radius: 0; border-bottom: 1px dashed var(--bd); padding: 12px 2px; }
.t-simple .iph { width: 44px; height: 44px; border-radius: 50%; }
.t-simple .price { background: transparent; padding: 0; border-radius: 0; font-size: 15px; }
.t-simple .cat h2 { font-size: 16px; letter-spacing: .5px; border-bottom: 1px solid var(--bd); padding-bottom: 6px; margin-bottom: 4px; }
`;
