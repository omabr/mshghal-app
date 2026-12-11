// أدوات واجهة مشتركة: الأقسام والصلاحيات، رأس الصفحة، المستندات والطباعة، التصدير
import { h, icon, toast, sheet, loadScript, esc, fmt, fdate } from './core.js';
import { S, settings } from './db.js';

export const SECTIONS = [
  { k: 'home', label: 'الرئيسية', icon: 'home', sec: 'home' },
  { k: 'school', label: 'الزي المدرسي', icon: 'school', sec: 'sch' },
  { k: 'pro', label: 'الزي المهني', icon: 'brief', sec: 'pro' },
  { k: 'inventory', label: 'المخزون', icon: 'box', sec: 'inv' },
  { k: 'sales', label: 'التجار', icon: 'cart', sec: 'sal' },
  { k: 'quotes', label: 'عروض الأسعار', icon: 'quote', sec: 'quo' },
  { k: 'workshops', label: 'المشاغل', icon: 'scissors', sec: 'wsh' },
  { k: 'reports', label: 'التقارير', icon: 'chart', sec: 'rep', extra: true },
  { k: 'setup', label: 'الإعدادات', icon: 'sliders', sec: 'set', extra: true },
];
// «الحسابات والمصاري» تطبيق منفصل على نفس الموقع (erp/) — مخفي عن الموظف إلا إذا المدير فعّله
export const PERM_SECTIONS = [...SECTIONS.filter(s => s.k !== 'home'), { k: 'finance', label: 'الحسابات والمصاري', icon: 'cash', sec: 'rep', hint: 'الفواتير والقبض والشكات والأرباح' }];
export const permDefault = sec => (sec === 'setup' ? 'view' : sec === 'finance' ? 'none' : 'edit');
export const FIN_URL = 'erp/';

export function can(sec, lvl = 'view') {
  const p = S.profile; if (!p) return false;
  if (p.role === 'admin') return true;
  const v = (p.perms || {})[sec] ?? permDefault(sec);
  return lvl === 'view' ? v !== 'none' : v === 'edit';
}
export const isAdmin = () => S.profile?.role === 'admin';
export const go = hash => { location.hash = hash; };
export const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();

export function pageHead({ title, sub, actions = [], menu, ic, img }) {
  const m = (menu || []).filter(Boolean);
  return h('div', { class: 'ph' },
    h('div', { class: 'ph-t' }, ic || img ? h('div', { class: 'pi' }, img ? h('img', { src: img, alt: '' }) : icon(ic)) : null, h('div', null, h('h1', null, title), sub ? h('div', { class: 'sub' }, sub) : null)),
    h('div', { class: 'acts' }, actions, m.length ? h('button', { class: 'icon-btn round', 'aria-label': 'خيارات', title: 'خيارات', onclick: () => menuSheet('خيارات', m) }, icon('dots')) : null));
}
// قائمة خيارات منزلقة: items = [label, icon, fn, cls]
export function menuSheet(title, items, groups) {
  const mk = list => h('div', { class: 'menu' }, list.filter(Boolean).map(([l, ic, fn, cls]) =>
    h('button', { class: 'menu-i ' + (cls || ''), onclick() { s.close(); setTimeout(fn, 180); } }, h('span', { class: 'mi' }, icon(ic)), h('span', { class: 'sp' }, l), icon('chevL', 'chev'))));
  const body = groups ? h('div', { class: 'stack' }, groups.filter(g => g && g[1].length).map(([gt, list]) => h('div', null, h('div', { class: 'menu-gt' }, gt), mk(list)))) : mk(items);
  const s = sheet({ title, small: true, body });
  return s;
}
export function segTabs(items, cur, onPick) {
  return h('div', { class: 'tabs' }, items.map(([k, l, n]) => h('button', { class: 'tab' + (cur === k ? ' on' : ''), onclick: () => onPick(k) }, l, n != null ? h('span', { class: 'cnt' }, n) : null)));
}
export function searchBox(value, placeholder, oninput) {
  const q = h('input', { class: 'inp', value: value || '', placeholder, enterkeyhint: 'search', oninput: () => oninput(q.value) });
  return h('div', { class: 'search' }, icon('search'), q);
}
// سطر قائمة موحّد
export function row({ href, onclick, av, title, sub, end, dim }) {
  return h(href ? 'a' : onclick ? 'button' : 'div', { class: 'li', href, onclick, style: dim ? { opacity: '.55' } : null },
    av, h('div', { class: 'lt' }, h('b', null, title), sub ? h('span', null, sub) : null), end != null ? h('div', { class: 'le' }, end) : null);
}
export function avatar(ic, color, bg, img) {
  return h('div', { class: 'av', style: color ? { color, background: bg || 'var(--line2)' } : null }, img ? h('img', { src: img, alt: '' }) : icon(ic));
}
export function brandEl(full) {
  const st = settings();
  const biz = st.name && st.name !== 'اسم المنشأة' && st.name !== 'اسم منشأتك' ? st.name : 'من الثوب للتسليم';
  return h('div', { class: 'brand' }, h('img', { class: 'logo', src: 'icon.svg', alt: '' }), h('div', { class: 'wm' }, h('b', null, 'غُرزة'), h('small', null, biz)));
}
// رقم واتساب أردني بصيغة دولية
export function waNum(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = '962' + d.slice(1);
  return d;
}
export function contactBtns(phone) {
  if (!phone) return null;
  return h('div', { class: 'contact' },
    h('a', { class: 'btn ghost sm', href: 'tel:' + phone }, icon('phone'), h('span', { class: 'num' }, phone)),
    h('a', { class: 'btn wa sm', href: 'https://wa.me/' + waNum(phone), target: '_blank', rel: 'noopener' }, icon('whats'), 'واتساب'));
}
export function btn(label, ic, onclick, cls = 'ghost') {
  return h('button', { class: 'btn ' + cls, type: 'button', onclick }, ic ? icon(ic) : null, label);
}
export function guard(fn) {
  return async (...a) => {
    try { return await fn(...a); } catch (e) { console.error(e); toast(e.message || 'صار خطأ', 'bad'); }
  };
}

// ---------- المستندات (سندات وعروض أسعار) ----------
// spec: {title, no, date, partyLabel, party, meta:[[k,v]], head:[], rows:[[]], foot:[], notes, sigs:[], numCols:[i]}
export function docEl(spec) {
  const st = settings();
  const numCols = new Set(spec.numCols || []);
  return h('div', { class: 'doc' },
    h('div', { class: 'doc-h' },
      st.logo ? h('img', { src: st.logo, alt: '' }) : null,
      h('div', { class: 'dn' }, h('b', null, st.name || ''), h('div', null, [st.address, st.phone].filter(Boolean).join(' · '))),
      h('div', { class: 'dt' }, h('b', null, spec.title), h('div', null, 'رقم: ', h('span', { class: 'num' }, spec.no ?? '—')), h('div', null, 'التاريخ: ', fdate(spec.date)))),
    h('div', { class: 'meta' },
      spec.party ? h('div', null, h('b', null, (spec.partyLabel || 'الجهة') + ': '), spec.party) : null,
      (spec.meta || []).map(([k, v]) => h('div', null, h('b', null, k + ': '), v))),
    h('table', null,
      h('thead', null, h('tr', null, spec.head.map((c, i) => h('th', { class: numCols.has(i) ? 'n' : '' }, c)))),
      h('tbody', null, spec.rows.map(r => h('tr', null, r.map((c, i) => h('td', { class: numCols.has(i) ? 'n' : '' }, c ?? ''))))),
      spec.foot ? h('tfoot', null, h('tr', null, spec.foot.map((c, i) => h('td', { class: numCols.has(i) ? 'n' : '', style: { fontWeight: '700' } }, c ?? '')))) : null),
    spec.total ? h('div', { class: 'tot' }, spec.total) : null,
    spec.notes ? h('div', { style: { whiteSpace: 'pre-wrap', marginTop: '8px' } }, h('b', null, 'ملاحظات: '), spec.notes) : null,
    spec.terms ? h('div', { style: { whiteSpace: 'pre-wrap', marginTop: '8px', fontSize: '12.5px' } }, h('b', null, 'الشروط: '), spec.terms) : null,
    spec.image ? h('div', { style: { marginTop: '10px' } }, h('b', null, 'التصميم: '), h('img', { src: spec.image, style: { maxWidth: '160px', display: 'block', marginTop: '6px' } })) : null,
    h('div', { class: 'sig' }, (spec.sigs || ['توقيع المستلم', 'توقيع المسلّم']).map(s => h('div', null, s))));
}
export function docText(spec) {
  const st = settings();
  const lines = [`*${spec.title}* رقم ${spec.no ?? ''}`, `${st.name || ''}`, `التاريخ: ${fdate(spec.date)}`];
  if (spec.party) lines.push(`${spec.partyLabel || 'الجهة'}: ${spec.party}`);
  (spec.meta || []).forEach(([k, v]) => lines.push(`${k}: ${typeof v === 'string' ? v : v?.textContent || ''}`));
  lines.push('');
  spec.rows.forEach(r => lines.push('• ' + r.filter(x => x !== '' && x != null).map(x => typeof x === 'string' || typeof x === 'number' ? x : x.textContent).join(' | ')));
  if (spec.total) lines.push('', spec.total);
  if (spec.notes) lines.push('', 'ملاحظات: ' + spec.notes);
  return lines.join('\n');
}
export function docPreview(spec) {
  const el = docEl(spec);
  const text = docText(spec);
  const s = sheet({
    title: spec.title, wide: true, body: h('div', { style: { overflowX: 'auto' } }, el),
    actions: [
      h('a', { class: 'btn ghost', href: 'https://wa.me/?text=' + encodeURIComponent(text), target: '_blank', rel: 'noopener' }, icon('whats'), 'واتساب'),
      btn('PDF', 'share', guard(() => sharePdf(spec, docEl(spec)))),
      btn('طباعة', 'printer', () => printEl(docEl(spec)), 'primary'),
    ],
  });
  return s;
}
export function printEl(el) {
  const root = document.getElementById('print-root');
  root.innerHTML = ''; root.append(el);
  try { window.print(); } catch { /* */ }
  if (framed) toast('إذا ما فتحت الطباعة: هاي الميزة بتشتغل بعد ما تنشر التطبيق على موقعك', 'warn');
}
export async function sharePdf(spec, el) {
  toast('جاري تجهيز الملف…', 'ok');
  await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js');
  const holder = h('div', { style: { position: 'fixed', left: '-10000px', top: '0', width: '794px', background: '#fff' } }, el);
  document.body.append(holder);
  try {
    const name = `${spec.title}-${spec.no ?? ''}.pdf`.replace(/\s+/g, '-');
    const blob = await window.html2pdf().set({ margin: 10, filename: name, image: { type: 'jpeg', quality: 0.95 }, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'mm', format: 'a4' } }).from(el).outputPdf('blob');
    const file = new File([blob], name, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: spec.title }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    downloadBlob(blob, name);
  } finally { holder.remove(); }
}
export function downloadBlob(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  if (framed) toast('إذا ما نزل الملف: التحميل بشتغل بعد نشر التطبيق على موقعك', 'warn');
}

// ---------- تصدير Excel ----------
export async function exportXlsx(name, head, rows) {
  await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js');
  const X = window.XLSX;
  const ws = X.utils.aoa_to_sheet([head, ...rows.map(r => r.map(c => (c instanceof Node ? c.textContent : c)))]);
  ws['!cols'] = head.map(() => ({ wch: 18 }));
  const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] };
  X.utils.book_append_sheet(wb, ws, 'تقرير');
  const out = X.write(wb, { bookType: 'xlsx', type: 'array' });
  downloadBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), name + '.xlsx');
}

// جدول بسيط
export function table(head, rows, { numCols = [], foot } = {}) {
  const n = new Set(numCols);
  return h('div', { class: 'tbl-w' }, h('table', { class: 'tbl' },
    h('thead', null, h('tr', null, head.map((c, i) => h('th', { class: n.has(i) ? 'n' : '' }, c)))),
    h('tbody', null, rows.map(r => h('tr', null, r.map((c, i) => h('td', { class: n.has(i) ? 'n' : '' }, c ?? ''))))),
    foot ? h('tfoot', null, h('tr', null, foot.map((c, i) => h('td', { class: n.has(i) ? 'n' : '' }, c ?? '')))) : null));
}
export const zero = v => h('span', { class: +v ? '' : 'z' }, fmt(v));
export { esc };
