// أدوات عامة: بناء العناصر، الأيقونات، البحث العربي، النوافذ، الرسائل، البحث الذكي، شبكة المقاسات
export const ICONS = {
  home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  box:'<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  cart:'<circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.4 12h12.1L22 7H6"/>',
  school:'<path d="M22 9 12 4 2 9l10 5 10-5z"/><path d="M6 11v5c3 2.6 9 2.6 12 0v-5M22 9v6"/>',
  brief:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/>',
  quote:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/>',
  chart:'<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  sliders:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  chevL:'<path d="m15 18-6-6 6-6"/>',
  chevR:'<path d="m9 18 6-6-6-6"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  printer:'<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
  truck:'<path d="M1 6h13v10H1zM14 10h4l3 3v3h-7"/><circle cx="5.5" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/>',
  inbox:'<path d="M12 3v11M7.5 9.5 12 14l4.5-4.5"/><path d="M3 14h5l1.5 3h5L16 14h5v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  send:'<path d="M12 14V3M7.5 7.5 12 3l4.5 4.5"/><path d="M3 14h5l1.5 3h5L16 14h5v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  trash:'<path d="M3 7h18M8 7V4h8v3M6 7l1 13h10l1-13"/>',
  archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 13.5a6.5 6.5 0 0 1 3.5 6.5"/>',
  logout:'<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l-5-5 5-5M5 12h12"/>',
  roll:'<ellipse cx="7" cy="12" rx="4" ry="8"/><path d="M7 4h10c2.2 0 4 3.6 4 8s-1.8 8-4 8H7"/><ellipse cx="7" cy="12" rx="1.3" ry="2.6"/>',
  button:'<circle cx="12" cy="12" r="9"/><circle cx="9.7" cy="9.7" r="1"/><circle cx="14.3" cy="9.7" r="1"/><circle cx="9.7" cy="14.3" r="1"/><circle cx="14.3" cy="14.3" r="1"/>',
  shirt:'<path d="M8 3 3 6l2 5 3-1v11h8V10l3 1 2-5-5-3a4 4 0 0 1-8 0z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  sheet:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 12h8M8 16h8M12 12v8"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  tag:'<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  ruler:'<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
  building:'<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-5h6v5M9 11h.01M15 11h.01"/>',
  refresh:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  db:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  palette:'<path d="M12 3a9 9 0 0 0 0 18c1.4 0 2-1 1.6-2.1-.5-1.3.4-2.4 1.7-2.4H18a3 3 0 0 0 3-3c0-5.5-4-10.5-9-10.5z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  phone:'<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  wrench:'<path d="M14.7 6.3a4 4 0 0 0 5 5L22 14l-8 8-2.3-2.3a4 4 0 0 0-5-5L3 11l3-3 2.3 2.3a4 4 0 0 0 5-5z"/>',
  swap:'<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  whats:'<path d="M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.6z"/><path d="M9 9.5c.4 2.3 2.2 4.1 4.5 4.6l1.2-1.2 2 1-.4 1.6c-3.8.4-7.7-3.5-7.3-7.3L10.6 7.8l1 2z"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h10"/>',
  dots:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  download:'<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>',
  pin:'<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  bell:'<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  bolt:'<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
  repeat:'<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
  eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  cash:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9v6M18 9v6"/>',
};

// append الأصلي بيكتب null/false كنص؛ هون بنتجاهلهم عشان الشروط داخل الواجهة
const nativeAppend = Element.prototype.append;
Element.prototype.append = function (...nodes) { return nativeAppend.apply(this, nodes.flat(Infinity).filter(n => n != null && n !== false && n !== '')); };

export function icon(name, cls = '') {
  const s = document.createElement('span');
  s.className = 'ic ' + cls;
  s.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  return s;
}

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  let selVal;
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'value' && tag === 'select') selVal = v;
    else if (k === 'type' || k === 'list' || k.includes('-') || k === 'for') el.setAttribute(k, v === true ? '' : v);
    else if (k in el) { try { el[k] = v; } catch { el.setAttribute(k, v); } }
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, kids);
  if (selVal != null) el.value = selVal;
  return el;
}
export function append(el, kids) {
  for (const k of [kids].flat(Infinity)) {
    if (k == null || k === false || k === '') continue;
    el.append(k instanceof Node ? k : String(k));
  }
  return el;
}
export const $ = (s, r = document) => r.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- البحث العربي ----------
export function norm(s) {
  return String(s ?? '').toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ').trim();
}
export function match(text, q) {
  const t = norm(text);
  return norm(q).split(' ').filter(Boolean).every(p => t.includes(p));
}

// ---------- أرقام وتواريخ ----------
export const round = n => Math.round((+n || 0) * 1000) / 1000;
export const fmt = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
export const sumObj = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0);
export function ymd(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export const today = () => ymd();
export function fdate(s) {
  if (!s) return '—';
  const [y, m, d] = String(s).slice(0, 10).split('-');
  return d ? `${d}/${m}/${y}` : s;
}
export function daysSince(s) {
  if (!s) return 0;
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  const a = new Date(y, m - 1, d), b = new Date(); b.setHours(0, 0, 0, 0);
  return Math.round((b - a) / 86400000);
}
export function addDays(s, n) {
  const [y, m, d] = String(s).slice(0, 10).split('-').map(Number);
  const x = new Date(y, m - 1, d); x.setDate(x.getDate() + n); return ymd(x);
}
export function cleanSizes(o) {
  const r = {};
  for (const [k, v] of Object.entries(o || {})) if (+v) r[k] = +v;
  return r;
}

// ---------- رسائل سريعة ----------
let toastBox;
export function toast(msg, type = 'ok') {
  if (!toastBox) { toastBox = h('div', { class: 'toasts' }); document.body.append(toastBox); }
  const t = h('div', { class: 'toast ' + type }, icon(type === 'ok' ? 'check' : type === 'bad' ? 'x' : 'alert'), msg);
  toastBox.append(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; }, 2600);
  setTimeout(() => t.remove(), 3000);
}

// ---------- النوافذ المنزلقة ----------
const stackS = [];
document.addEventListener('keydown', e => { if (e.key === 'Escape' && stackS.length) stackS[stackS.length - 1].close(); });
export function sheet({ title, body, actions, wide, small, onClose }) {
  const bodyEl = h('div', { class: 'sh-body' }, body);
  const foot = actions ? h('div', { class: 'sh-foot' }, actions) : null;
  const panel = h('div', { class: 'sheet' + (wide ? ' wide' : '') + (small ? ' small' : ''), role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'sh-head' }, h('h3', null, title), h('button', { class: 'icon-btn sm', 'aria-label': 'إغلاق', onclick: () => api.close() }, icon('x'))),
    bodyEl, foot);
  const back = h('div', { class: 'sh-back' }, panel);
  back.addEventListener('mousedown', e => { if (e.target === back) api.close(); });
  document.body.append(back);
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => back.classList.add('open'));
  let closed = false;
  const api = {
    panel, body: bodyEl, foot,
    close() {
      if (closed) return; closed = true;
      const i = stackS.indexOf(api); if (i >= 0) stackS.splice(i, 1);
      back.classList.remove('open');
      setTimeout(() => back.remove(), 200);
      if (!stackS.length) document.body.style.overflow = '';
      onClose && onClose();
    },
    setBody(content) { bodyEl.innerHTML = ''; append(bodyEl, [content]); },
    setActions(a) { if (foot) { foot.innerHTML = ''; append(foot, [a]); } },
  };
  stackS.push(api);
  return api;
}
export function ask(msg, { ok = 'تأكيد', danger = false, title = 'تأكيد' } = {}) {
  return new Promise(res => {
    let done = false;
    const s = sheet({
      title, small: true, body: h('p', { class: 'ask-msg' }, msg),
      actions: [
        h('button', { class: 'btn ghost', onclick() { done = true; s.close(); res(false); } }, 'إلغاء'),
        h('button', { class: 'btn ' + (danger ? 'danger' : 'primary'), onclick() { done = true; s.close(); res(true); } }, ok),
      ],
      onClose() { if (!done) res(false); },
    });
  });
}
export function askText(title, { label = '', value = '', required = true, ok = 'حفظ' } = {}) {
  return new Promise(res => {
    let done = false;
    const inp = h('input', { class: 'inp', value });
    const s = sheet({
      title, small: true, body: field(label, inp),
      actions: [
        h('button', { class: 'btn ghost', onclick() { done = true; s.close(); res(null); } }, 'إلغاء'),
        h('button', { class: 'btn primary', onclick() { if (required && !inp.value.trim()) { inp.focus(); return; } done = true; s.close(); res(inp.value.trim()); } }, ok),
      ],
      onClose() { if (!done) res(null); },
    });
    setTimeout(() => inp.focus(), 250);
  });
}

// ---------- حقول ----------
export function field(label, control, { hint, req } = {}) {
  return h('div', { class: 'fld' }, label ? h('label', null, label, req ? h('span', { class: 'req' }, ' *') : null) : null, control, hint ? h('div', { class: 'hint' }, hint) : null);
}
export function input(attrs = {}) { return h('input', { class: 'inp', ...attrs }); }
export function numInput(attrs = {}) { return h('input', { class: 'inp', type: 'number', inputmode: 'decimal', step: 'any', min: 0, ...attrs }); }
export function select(options, value, onchange, attrs = {}) {
  return h('select', { class: 'inp', value: value ?? '', onchange: e => onchange && onchange(e.target.value), ...attrs },
    options.map(o => h('option', { value: o.v }, o.l)));
}
export function seg(options, value, onchange) {
  const el = h('div', { class: 'seg' });
  const draw = () => { el.innerHTML = ''; options.forEach(o => el.append(h('button', { type: 'button', class: o.v === value ? 'on' : '', onclick() { value = o.v; draw(); onchange(o.v); } }, o.l))); };
  draw(); return el;
}
// تفاصيل إضافية مطوية (لتخفيف النماذج)
export function more(label, ...content) {
  return h('details', { class: 'more' }, h('summary', null, h('span', null, label), icon('chevL', 'mc')), h('div', { class: 'more-b' }, content));
}
export function empty(ic, title, text, action) {
  return h('div', { class: 'empty' }, h('div', { class: 'ei' }, icon(ic)), h('b', null, title), text ? h('div', null, text) : null, action ? h('div', { style: { marginTop: '14px' } }, action) : null);
}
export function chip(text, cls = '') { return h('span', { class: 'chip ' + cls }, text); }

// ---------- البحث الذكي (Autocomplete) ----------
export function combo({ options, value = '', onChange, placeholder = 'اكتب للبحث…', onCreate, createLabel = 'إضافة', autofocus }) {
  let cur = value, open = false, active = 0;
  const inp = h('input', { class: 'inp', placeholder, autocomplete: 'off', enterkeyhint: 'search' });
  const box = h('div', { class: 'combo-list', hidden: true });
  const clear = h('button', { type: 'button', class: 'combo-x', 'aria-label': 'مسح', onmousedown: e => e.preventDefault(), onclick() { set(''); inp.value = ''; inp.focus(); render(); } }, icon('x'));
  const wrap = h('div', { class: 'combo' }, h('div', { class: 'combo-in' }, icon('search', 'combo-ic'), inp, clear), box);
  const labelOf = id => (options().find(o => o.id === id) || {}).label || '';
  function set(id, silent) {
    cur = id || ''; inp.value = labelOf(cur); wrap.classList.toggle('has', !!cur);
    if (!silent && onChange) onChange(cur);
  }
  function render() {
    const q = inp.value.trim(), all = options();
    const showing = cur && inp.value === labelOf(cur);
    let list = q && !showing ? all.filter(o => match(o.label + ' ' + (o.sub || '') + ' ' + (o.search || ''), q)) : all;
    list = list.slice(0, 50);
    box.innerHTML = '';
    list.forEach((o, i) => box.append(h('button', {
      type: 'button', class: 'combo-opt' + (i === active ? ' act' : '') + (o.id === cur ? ' sel' : ''),
      onmousedown: e => e.preventDefault(), onclick() { set(o.id); close(); },
    }, h('span', { class: 'co-l' }, o.label), o.sub ? h('span', { class: 'co-s' }, o.sub) : null)));
    if (onCreate && q && !showing && !all.some(o => norm(o.label) === norm(q)))
      box.append(h('button', { type: 'button', class: 'combo-opt add', onmousedown: e => e.preventDefault(), onclick: create }, icon('plus'), `${createLabel} «${q}»`));
    if (!box.children.length) box.append(h('div', { class: 'combo-empty' }, 'لا توجد نتائج'));
    box.hidden = false; open = true;
  }
  async function create() {
    const q = inp.value.trim(); close();
    const id = await onCreate(q);
    if (id) set(id); else inp.value = labelOf(cur);
  }
  function close() { box.hidden = true; open = false; }
  inp.addEventListener('focus', () => { active = -1; render(); });
  inp.addEventListener('input', () => { active = 0; render(); });
  inp.addEventListener('keydown', e => {
    if (!open) return;
    const opts = [...box.querySelectorAll('.combo-opt')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      active = e.key === 'ArrowDown' ? Math.min(active + 1, opts.length - 1) : Math.max(active - 1, 0);
      opts.forEach((o, i) => o.classList.toggle('act', i === active));
      opts[active]?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') { e.preventDefault(); (opts[active] || opts[0])?.click(); }
    else if (e.key === 'Escape') { e.stopPropagation(); close(); }
  });
  inp.addEventListener('blur', () => setTimeout(() => {
    close();
    if (!inp.value.trim()) { if (cur) set(''); }
    else if (inp.value !== labelOf(cur)) inp.value = labelOf(cur);
  }, 160));
  set(value, true);
  if (autofocus) setTimeout(() => inp.focus(), 280);
  wrap.getValue = () => cur;
  wrap.setValue = id => set(id, true);
  return wrap;
}

// ---------- شبكة المقاسات ----------
export function sizeGrid({ sizes, value = {}, onChange, avail }) {
  const keys = [...new Set([...(sizes && sizes.length ? sizes : []), ...Object.keys(value || {})])];
  if (!keys.length) keys.push('-');
  const v = { ...value };
  const total = h('b', { class: 'num' });
  const upd = (fire) => { total.textContent = fmt(sumObj(v)); if (fire && onChange) onChange(cleanSizes(v)); };
  const grid = h('div', { class: 'sz-grid' + (keys.length === 1 ? ' one' : '') }, keys.map(k => {
    const inp = h('input', { class: 'inp', type: 'number', inputmode: 'numeric', min: 0, value: v[k] || '', placeholder: '0', 'aria-label': k === '-' ? 'العدد' : 'مقاس ' + k, oninput() { v[k] = +inp.value || 0; upd(true); } });
    const a = avail ? (avail[k] || 0) : null;
    return h('label', { class: 'sz-cell' }, h('span', { class: 'sz-k' }, k === '-' ? 'العدد' : k), inp,
      avail ? h('span', { class: 'sz-a' + (a <= 0 ? ' z' : '') }, 'متاح ' + fmt(a)) : null);
  }));
  upd(false);
  return h('div', { class: 'sz' }, grid, keys.length > 1 ? h('div', { class: 'sz-tot' }, 'المجموع: ', total) : null);
}
export const sizeLabel = k => (k === '-' ? 'العدد' : k);
export function sizesText(o) {
  const e = Object.entries(o || {}).filter(([, v]) => +v);
  if (!e.length) return '—';
  if (e.length === 1 && e[0][0] === '-') return fmt(e[0][1]);
  return e.map(([k, v]) => `${k}: ${fmt(v)}`).join(' · ');
}

// تحميل مكتبة خارجية عند الحاجة فقط
const loaded = {};
export function loadScript(src) {
  if (!loaded[src]) loaded[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('تعذر تحميل ' + src));
    document.head.append(s);
  });
  return loaded[src];
}

// تصغير صورة إلى data URL (للشعارات والتصاميم)
export function imageToDataURL(file, max = 240) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const webp = c.toDataURL('image/webp', 0.82);
        res(webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = rej; img.src = r.result;
    };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
