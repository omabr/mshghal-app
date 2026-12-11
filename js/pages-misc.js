// الرئيسية، المشاغل، التقارير، الإعدادات، البحث العام
import { h, icon, sheet, field, input, numInput, select, seg, toast, ask, empty, chip, fmt, round, today, fdate, match, sumObj, sizesText, imageToDataURL, daysSince, addDays, combo } from './core.js';
import { S, all, active, get, update, upsertSettings, settings, fetchAudit, importAll, resetDemo, TABLES } from './db.js';
import { ORDER_KIND, MOVE_KIND, KIND_LABEL, STOCK_KIND, SALE_STATUS, orderCalc, orderMoves, orderStatus, isLate, isDone, orderNo, orderMaterials, lineLabel, partyName, wsName, wtName, ptName, sewId, finishTypes, itemLabel, itemQty, itemRolls, isLow, lowItems, workshopCalc, piecesByStage, quoteTotal, quoteStatus, userName, colorName } from './logic.js';
import { pageHead, btn, guard, can, isAdmin, go, docPreview, table, zero, exportXlsx, downloadBlob, PERM_SECTIONS, SECTIONS, segTabs, searchBox, row, avatar, menuSheet, contactBtns } from './ui.js';
import { saleForm, purchaseForm } from './pages-inv.js';
import { partyForm, partyCombo, itemCombo, workshopForm, wsCombo, pieceTypeForm, colorForm, sizeGroupForm, simpleNameForm, colorDot } from './forms.js';
import { orderCard, moveDetail, orderForm, quoteForm, movePicker } from './pages-orders.js';


// ===================== الرئيسية =====================
const TILE_DESC = { inventory: 'قماش وكلف وأثواب', sales: 'بيع للتجار', school: 'طلبيات المدارس', pro: 'طلبيات الجهات', quotes: 'للمدارس والجهات', workshops: 'خياطة، تطريز، طباعة', reports: 'وتصدير Excel', setup: 'البيانات والمستخدمين' };
export function renderHome(root) {
  const name = (S.profile?.full_name || '').split(' ')[0];
  const hr = new Date().getHours();
  root.append(h('div', { class: 'home-hero' },
    h('div', { class: 'd' }, new Date().toLocaleDateString('ar-JO-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' })),
    h('h1', null, (hr < 12 ? 'صباح الخير' : 'مساء الخير') + (name ? '، ' + name : '')),
    h('button', { class: 'search-pill', onclick: globalSearch }, icon('search'), 'ابحث عن صنف، طلبية، مدرسة، مشغل…')));
  const qa = [
    ['school', 'تسجيل حركة', 'bolt', 'sch', quickMove, () => can('school', 'edit') || can('pro', 'edit')],
    ['sales', 'بيع جديد', 'cart', 'sal', () => saleForm(), () => can('sales', 'edit')],
    ['inventory', 'وارد للمخزون', 'inbox', 'inv', () => purchaseForm(), () => can('inventory', 'edit')],
    ['quotes', 'عرض سعر', 'quote', 'quo', () => quoteForm(), () => can('quotes', 'edit')],
  ].filter(x => x[5]());
  if (qa.length) root.append(h('div', { class: 'qa', style: { gridTemplateColumns: `repeat(${qa.length},minmax(0,1fr))` } }, qa.map(([, l, ic, sec, fn]) => h('button', { 'data-sec': sec, onclick: fn }, h('span', { class: 'qi' }, icon(ic)), l))));
  const ob = onboarding(); if (ob) root.append(ob);
  root.append(h('div', { class: 'sec-t' }, h('h2', null, 'الأقسام')));
  root.append(h('div', { class: 'tiles' }, SECTIONS.filter(s => s.k !== 'home' && can(s.k)).map(s =>
    h('a', { class: 'tile', href: '#' + s.k, 'data-sec': s.sec }, h('div', { class: 'ti' }, icon(s.icon)), h('div', null, h('b', null, s.label), h('span', { class: 'd' }, TILE_DESC[s.k] || ''))))));
}
// خطوات البداية لحساب جديد
const OB_KEY = 'ghurza_ob_hide';
function onboarding() {
  try { if (localStorage.getItem(OB_KEY)) return null; } catch { /* */ }
  if (!isAdmin()) return null;
  const st = settings();
  const steps = [
    ['اسم المنشأة والشعار', !!st.name && !['اسم المنشأة', 'اسم منشأتك'].includes(st.name), () => go('setup-company')],
    ['أضف المشاغل', active('workshops').length > 0, () => workshopForm()],
    ['أضف المدارس والجهات', active('parties').some(p => p.kind === 'school' || p.kind === 'org'), () => go('setup-school')],
    ['أضف أصناف المخزون', active('items').length > 0, () => go('inventory')],
    ['افتح أول طلبية', all('orders').length > 0, () => orderForm('school')],
  ];
  const done = steps.filter(x => x[1]).length;
  if (done === steps.length) return null;
  const pct = done / steps.length, C = 2 * Math.PI * 19;
  const ring = h('div', { class: 'ring', html: `<svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="19" fill="none" stroke="#EDEAE3" stroke-width="5"/><circle cx="23" cy="23" r="19" fill="none" stroke="#0F6E6A" stroke-width="5" stroke-linecap="round" stroke-dasharray="${C * pct} ${C}" transform="rotate(-90 23 23)"/><text x="23" y="27" text-anchor="middle" font-size="12" font-weight="600" fill="#17202A">${done}/${steps.length}</text></svg>` });
  return h('div', { class: 'start' },
    h('div', { class: 'start-h' }, ring, h('div', { class: 'sp' }, h('b', null, 'خلّينا نجهّز التطبيق'), h('span', null, 'خطوات بسيطة وبتبلش شغلك')),
      h('button', { class: 'icon-btn sm', 'aria-label': 'إخفاء', title: 'إخفاء', onclick(e) { try { localStorage.setItem(OB_KEY, '1'); } catch { /* */ } e.currentTarget.closest('.start').remove(); } }, icon('x'))),
    steps.map(([l, ok, fn]) => h('button', { class: 'step' + (ok ? ' done' : ''), onclick: ok ? null : fn }, h('span', { class: 'ck' }, ok ? icon('check') : null), h('span', { class: 'sp' }, l), ok ? null : icon('chevL', 'go'))));
}
// إضافة سريعة (زر +)
export function quickAdd() {
  menuSheet('إضافة سريعة', null, [
    ['الطلبيات', [can('school', 'edit') || can('pro', 'edit') ? ['تسجيل حركة على طلبية', 'bolt', quickMove] : null,
      can('school', 'edit') ? ['طلبية مدرسية جديدة', 'school', () => orderForm('school')] : null,
      can('pro', 'edit') ? ['طلبية مهنية جديدة', 'brief', () => orderForm('pro')] : null].filter(Boolean)],
    ['المخزون والمبيعات', [can('sales', 'edit') ? ['بيع لتاجر', 'cart', () => saleForm()] : null,
      can('inventory', 'edit') ? ['وارد / شراء للمخزون', 'inbox', () => purchaseForm()] : null].filter(Boolean)],
    ['غير ذلك', [can('quotes', 'edit') ? ['عرض سعر', 'quote', () => quoteForm()] : null,
      can('workshops', 'edit') ? ['مشغل جديد', 'scissors', () => workshopForm()] : null].filter(Boolean)],
  ]);
}
// اختيار طلبية ثم نوع الحركة
export function quickMove() {
  const open = all('orders').filter(o => !o.archived && !isDone(o) && can(o.kind === 'pro' ? 'pro' : 'school', 'edit'));
  if (!open.length) { toast('ما في طلبيات مفتوحة. افتح طلبية أولاً', 'warn'); return; }
  const s = sheet({ title: 'على أي طلبية؟', small: true, body: h('div', { class: 'stack' },
    combo({ placeholder: 'ابحث باسم المدرسة أو الجهة أو الرقم…', autofocus: true,
      options: () => open.map(o => ({ id: o.id, label: partyName(o.customer_id), sub: `${orderNo(o)} · ${o.kind === 'pro' ? 'مهني' : 'مدرسي'} · ${orderStatus(o)[0]}` })),
      onChange: id => { if (id) { s.close(); setTimeout(() => movePicker(get('orders', id)), 200); } } }),
    h('div', { class: 'card list' }, open.slice(0, 8).map(o => row({ onclick() { s.close(); setTimeout(() => movePicker(o), 200); }, av: avatar(o.kind === 'pro' ? 'brief' : 'school'), title: partyName(o.customer_id), sub: `${orderNo(o)} · ${orderStatus(o)[0]}` })))) });
}

// ===================== التنبيهات =====================
let alMemo = { v: -1, r: [] };
export function computeAlerts() {
  if (alMemo.v === S.ver) return alMemo.r;
  const out = [];
  const t = today(), soon = addDays(t, 3);
  for (const o of all('orders')) {
    if (o.archived || isDone(o) || !can(o.kind === 'pro' ? 'pro' : 'school')) continue;
    if (isLate(o)) out.push(['bad', 'clock', 'طلبية متأخرة', `${partyName(o.customer_id)} · ${orderNo(o)} · متأخرة ${daysSince(o.due)} يوم`, '#order-' + o.id]);
    else if (o.due && o.due <= soon) out.push(['warn', 'calendar', 'موعد تسليم قريب', `${partyName(o.customer_id)} · ${orderNo(o)} · ${fdate(o.due)}`, '#order-' + o.id]);
  }
  if (can('workshops')) for (const w of active('workshops')) {
    const c = workshopCalc(w.id); const st = c.pieces.filter(p => p.stale);
    if (st.length) out.push(['warn', 'scissors', 'قطع طوّلت عند مشغل', `${w.name} · ${fmt(st.reduce((a, p) => a + p.n, 0))} قطعة من ${Math.max(...st.map(p => p.days))} يوم`, '#workshop-' + w.id]);
  }
  if (can('inventory')) for (const i of lowItems()) out.push(['warn', 'alert', 'صنف قرب يخلص', `${itemLabel(i)} · باقي ${fmt(itemQty(i.id))} ${i.unit || ''}`, '#item-' + i.id]);
  if (can('quotes')) for (const q of all('quotes')) if (!q.archived && q.status === 'sent' && daysSince(q.date) >= 5 && quoteStatus(q)[0] === 'مرسل') out.push(['info', 'quote', 'تابع عرض السعر', `${partyName(q.customer_id)} · عرض #${q.no} من ${daysSince(q.date)} يوم`, '#quote-' + q.id]);
  if (can('sales')) for (const x of all('sales')) if (!x.archived && x.status === 'draft') out.push(['info', 'cart', 'بيع مسودة', `${partyName(x.trader_id)} · #${x.no}`, '#sale-' + x.id]);
  if (isAdmin() && S.mode === 'cloud') { const n = all('profiles').filter(p => !p.active).length; if (n) out.push(['info', 'users', 'موظفين بانتظار التفعيل', `${n} حساب`, '#setup-users']); }
  alMemo = { v: S.ver, r: out };
  return out;
}
export function alertsSheet() {
  const list = computeAlerts();
  const col = { bad: ['var(--bad)', 'var(--bad-bg)'], warn: ['var(--warn)', 'var(--warn-bg)'], info: ['var(--c-rep)', 'var(--c-rep-bg)'] };
  const s = sheet({ title: 'التنبيهات', small: true, body: list.length
    ? h('div', { class: 'card', style: { overflow: 'hidden' } }, list.map(([lv, ic, t, d, href]) => h('a', { class: 'al-i', href, onclick: () => s.close() },
      h('span', { class: 'ad', style: { color: col[lv][0], background: col[lv][1] } }, icon(ic)), h('div', null, h('b', null, t), h('span', null, d)))))
    : empty('check', 'كل إشي تمام', 'ما في إشي بحاجة انتباهك هلأ') });
}

// ===================== صفحة الزبون / التاجر / المورد =====================
const ptab = { v: 'orders' };
export function renderParty(root, id) {
  const p = get('parties', id);
  if (!p) { root.append(empty('users', 'غير موجود', null)); return; }
  const isCust = p.kind === 'school' || p.kind === 'org';
  const ed = can('setup', 'edit') || can(p.kind === 'org' ? 'pro' : p.kind === 'school' ? 'school' : p.kind === 'trader' ? 'sales' : 'inventory', 'edit');
  const orders = all('orders').filter(o => o.customer_id === id && !o.archived);
  const quotes = all('quotes').filter(q => q.customer_id === id && !q.archived);
  const sales = all('sales').filter(x => x.trader_id === id && !x.archived);
  const kind = p.kind === 'org' ? 'pro' : 'school';
  root.append(pageHead({ title: p.name, sub: [KIND_LABEL[p.kind], p.contact, p.address].filter(Boolean).join(' · '), img: p.logo, ic: p.kind === 'school' ? 'school' : p.kind === 'org' ? 'brief' : p.kind === 'trader' ? 'cart' : 'truck',
    actions: isCust && can(kind, 'edit') ? [btn('طلبية جديدة', 'plus', () => orderForm(kind, { customer_id: id }), 'primary')] : p.kind === 'trader' && can('sales', 'edit') ? [btn('بيع جديد', 'plus', () => saleForm({ trader_id: id }), 'primary')] : [],
    menu: [ed && ['تعديل البيانات', 'edit', () => partyForm(p.kind, p)], isCust && can('quotes', 'edit') && ['عرض سعر جديد', 'quote', () => quoteForm({ kind, customer_id: id })], ed && [p.archived ? 'إرجاع من الأرشيف' : 'أرشفة', 'archive', guard(async () => { await update('parties', id, { archived: !p.archived }); toast('تم'); })]] }));
  const c = contactBtns(p.phone); if (c) root.append(c);
  if (isCust) {
    const open = orders.filter(o => !isDone(o));
    const tot = orders.reduce((a, o) => { const t = orderCalc(o).tot; a.o += t.ordered; a.d += t.delivered; return a; }, { o: 0, d: 0 });
    root.append(h('div', { class: 'hero' },
      h('div', null, h('div', { class: 'hv num' }, fmt(open.length)), h('div', { class: 'hl' }, 'طلبية مفتوحة')),
      h('div', { class: 'hs' }, h('span', null, 'سلّمنا ', h('b', { class: 'num' }, fmt(tot.d)), ' من ', h('b', { class: 'num' }, fmt(tot.o)), ' قطعة'), h('span', null, `${orders.length} طلبية · ${quotes.length} عرض سعر`))));
    root.append(segTabs([['orders', 'الطلبيات', orders.length], ['quotes', 'عروض الأسعار', quotes.length]], ptab.v === 'quotes' ? 'quotes' : 'orders', k => { ptab.v = k; root.innerHTML = ''; renderParty(root, id); }));
    if (ptab.v !== 'quotes') root.append(orders.length ? h('div', { class: 'grid g2' }, orders.sort((a, b) => b.no - a.no).map(orderCard)) : h('div', { class: 'card' }, empty('box', 'ما في طلبيات لسا', null)));
    else root.append(quotes.length ? h('div', { class: 'card list' }, quotes.sort((a, b) => b.no - a.no).map(q => row({ href: '#quote-' + q.id, av: avatar('quote'), title: `عرض #${q.no}`, sub: `${fdate(q.date)} · ${fmt(quoteTotal(q))}`, end: chip(...quoteStatus(q)) }))) : h('div', { class: 'card' }, empty('quote', 'ما في عروض أسعار', null)));
  } else if (p.kind === 'trader') {
    root.append(sales.length ? h('div', { class: 'card list' }, sales.sort((a, b) => b.no - a.no).map(x => row({ href: '#sale-' + x.id, av: avatar('cart'), title: `بيع #${x.no}`, sub: `${fdate(x.date)} · ${(x.lines || []).map(l => itemLabel(l.item_id)).join('، ')}`, end: chip(...(SALE_STATUS[x.status] || SALE_STATUS.draft)) }))) : h('div', { class: 'card' }, empty('cart', 'ما في مبيعات لهذا التاجر', null)));
  } else {
    const rolls = all('rolls').filter(r => r.supplier_id === id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    root.append(rolls.length ? h('div', { class: 'card list' }, rolls.slice(0, 100).map(r => row({ href: '#item-' + r.item_id, av: avatar('roll'), title: itemLabel(r.item_id), sub: `ثوب #${r.code} · ${fdate(r.date)}`, end: h('b', { class: 'num' }, fmt(r.qty)) }))) : h('div', { class: 'card' }, empty('truck', 'ما في مشتريات مسجّلة منه', null)));
  }
  if (p.notes) root.append(h('div', { class: 'small muted', style: { margin: '14px 4px' } }, 'ملاحظات: ', p.notes));
}

// ===================== المشاغل =====================
const wst = { t: 'all', q: '' };
export function renderWorkshops(root) {
  const ed = can('workshops', 'edit');
  const list = active('workshops');
  const types = active('workshop_types');
  root.append(pageHead({ title: 'المشاغل', ic: 'scissors', actions: ed ? [btn('مشغل جديد', 'plus', () => workshopForm(), 'primary')] : [] }));
  root.append(segTabs([['all', 'الكل'], ...types.map(t => [t.id, t.name])], wst.t, k => { wst.t = k; root.innerHTML = ''; renderWorkshops(root); }));
  root.append(h('div', { class: 'toolbar' }, searchBox(wst.q, 'ابحث عن مشغل…', v => { wst.q = v; draw(); })));
  const box = h('div'); root.append(box);
  const draw = () => {
    box.innerHTML = '';
    const rows = list.filter(w => (wst.t === 'all' || (w.types || []).includes(wst.t)) && (!wst.q || match(w.name + ' ' + (w.contact || ''), wst.q)));
    if (!rows.length) { box.append(h('div', { class: 'card' }, empty('scissors', 'ما في مشاغل', null, ed ? btn('مشغل جديد', 'plus', () => workshopForm(), 'primary') : null))); return; }
    box.append(h('div', { class: 'card list' }, rows.map(w => {
      const c = workshopCalc(w.id);
      const n = c.outNow + c.sewOrders.reduce((a, x) => a + x.remaining, 0);
      return row({ href: '#workshop-' + w.id, av: avatar('scissors'), title: w.name, sub: (w.types || []).map(wtName).join(' · '),
        end: n ? h('div', null, h('b', { class: 'num' }, fmt(n)), h('span', { class: 'small muted' }, 'قطعة عنده')) : h('span', { class: 'small muted' }, 'ما عنده شغل') });
    })));
  };
  draw();
}
const wtab = { v: 'now' };
export function renderWorkshop(root, id) {
  const w = get('workshops', id);
  if (!w) { root.append(empty('scissors', 'المشغل غير موجود', null)); return; }
  const ed = can('workshops', 'edit');
  const c = workshopCalc(id);
  const statementDoc = () => ({ title: 'كشف كميات مشغل', no: '—', date: today(), partyLabel: 'المشغل', party: w.name,
    head: ['الطلبية', 'القطعة', 'المرحلة', 'المقاسات', 'العدد', 'منذ'], numCols: [4],
    rows: c.pieces.map(p => [`${orderNo(p.order)} · ${partyName(p.order.customer_id)}`, p.line ? lineLabel(p.line) : '—', wtName(p.stage), sizesText(p.sizes), fmt(p.n), fdate(p.since)]),
    foot: ['', '', '', 'المجموع', fmt(c.outNow), ''], sigs: ['توقيع المشغل', 'توقيعنا'] });
  root.append(pageHead({ title: w.name, sub: (w.types || []).map(wtName).join(' · '),
    ic: 'scissors',
    menu: [['كشف الكميات', 'printer', () => docPreview(statementDoc())], ed && ['تعديل المشغل', 'edit', () => workshopForm(w)], ed && [w.archived ? 'إرجاع من الأرشيف' : 'أرشفة', 'archive', guard(async () => { await update('workshops', id, { archived: !w.archived }); toast('تم'); })]] }));
  const cb = contactBtns(w.phone); if (cb) root.append(cb);
  const sewRem = c.sewOrders.reduce((a, x) => a + x.remaining, 0);
  root.append(h('div', { class: 'hero' },
    h('div', null, h('div', { class: 'hv num' }, fmt(c.outNow + sewRem)), h('div', { class: 'hl' }, 'قطعة عنده الآن')),
    h('div', { class: 'hs' }, h('span', null, 'استلمنا منه ', h('b', { class: 'num' }, fmt(c.recvTotal))), c.reworkTotal ? h('span', null, 'إعادة عمل ', h('b', { class: 'num' }, fmt(c.reworkTotal))) : null,
      c.pieces.some(p => p.stale) ? chip('في قطع متأخرة عنده', 'bad') : null)));
  const mats = Object.entries(c.mats);
  const moves = all('order_moves').filter(m => m.workshop_id === id).sort((a, b) => String(b.date).localeCompare(String(a.date)));
  root.append(segTabs([['now', 'عنده الآن'], ['mats', 'المواد'], ['log', 'السجل']], wtab.v, k => { wtab.v = k; root.innerHTML = ''; renderWorkshop(root, id); }));
  if (wtab.v === 'now') {
    if (!c.pieces.length && !c.sewOrders.length) root.append(h('div', { class: 'card' }, empty('check', 'ما عنده شغل مفتوح', null)));
    if (c.sewOrders.length) root.append(h('div', { class: 'card list', style: { marginBottom: '12px' } }, c.sewOrders.map(x =>
      row({ href: '#order-' + x.order.id, av: avatar('scissors'), title: partyName(x.order.customer_id), sub: `${orderNo(x.order)} · خياطة · من ${fdate(x.since)}`, end: h('b', { class: 'num' }, fmt(x.remaining)) }))));
    if (c.pieces.length) root.append(h('div', { class: 'card list' }, c.pieces.map(p =>
      row({ href: '#order-' + p.order.id, av: avatar('shirt'), title: p.line ? lineLabel(p.line) : '—', sub: `${partyName(p.order.customer_id)} · ${wtName(p.stage)} · ${sizesText(p.sizes)}`,
        end: h('div', null, h('b', { class: 'num' }, fmt(p.n)), p.stale ? chip(p.days + ' يوم', 'bad') : h('span', { class: 'small muted' }, p.days + ' يوم')) }))));
  } else if (wtab.v === 'mats') {
    root.append(mats.length ? h('div', { class: 'card list' }, mats.map(([iid, m]) => { const it = get('items', iid); return row({ href: '#item-' + iid, av: avatar(it?.cat === 'fabric' ? 'roll' : 'button'), title: itemLabel(it), sub: `أرسلنا ${fmt(m.out)} · رجع ${fmt(m.back)}`, end: h('b', { class: 'num' }, `${fmt(round(m.out - m.back))} ${it?.unit || ''}`) }); }))
      : h('div', { class: 'card' }, empty('roll', 'ما استلم مواد', null)));
  } else {
    root.append(moves.length ? h('div', { class: 'card list' }, moves.slice(0, 150).map(m => { const o = get('orders', m.order_id); const K = MOVE_KIND[m.kind];
      return row({ onclick: () => moveDetail(m), dim: m.cancelled, av: avatar(K.icon, K.color), title: K.short + (m.stage_id && m.kind !== 'mat_out' ? ' · ' + wtName(m.stage_id) : ''), sub: o ? `${orderNo(o)} · ${partyName(o.customer_id)}` : '', end: h('span', { class: 'small muted' }, fdate(m.date)) }); }))
      : h('div', { class: 'card' }, empty('layers', 'ما في حركات', null)));
  }
}

// ===================== التقارير =====================
const REPORTS = [
  ['stock', 'المخزون الحالي', 'box', 'inv', 'كميات القماش والكلف'], ['item', 'حركة صنف', 'layers', 'inv', 'وارد وصادر خلال فترة'],
  ['pieces', 'وين القطع', 'shirt', 'sch', 'كل الطلبيات المفتوحة'], ['customer', 'تقرير مدرسة أو جهة', 'building', 'sch', 'المطلوب والمسلّم والمتبقي'],
  ['workshop', 'تقرير مشغل', 'scissors', 'wsh', 'كل حركات المشغل'], ['sales', 'المبيعات', 'cart', 'sal', 'بيع التجار خلال فترة'],
  ['fabric', 'استهلاك القماش', 'roll', 'inv', 'لكل طلبية ولكل قطعة'], ['quotes', 'عروض الأسعار', 'quote', 'quo', 'ونسبة القبول'],
];
const rp = { k: 'stock', from: addDays(today(), -30), to: today(), item: null, party: null, pkind: 'school', ws: null, cat: '' };
export function renderReports(root, id) {
  if (!REPORTS.some(r => r[0] === id)) {
    root.append(pageHead({ title: 'التقارير', ic: 'chart' }));
    root.append(h('div', { class: 'tiles sm' }, REPORTS.map(([k, l, ic, sec, d]) => h('a', { class: 'tile', href: '#reports-' + k, 'data-sec': sec }, h('div', { class: 'ti' }, icon(ic)), h('div', null, h('b', null, l), h('span', { class: 'd' }, d))))));
    return;
  }
  rp.k = id;
  const rerun = () => { root.innerHTML = ''; renderReports(root, id); };
  const filters = h('div', { class: 'card pad', style: { marginBottom: '14px' } });
  const period = () => h('div', { class: 'two', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,180px),1fr))', gap: '10px' } },
    field('من', input({ type: 'date', value: rp.from, onchange(e) { rp.from = e.target.value; rerun(); } })), field('إلى', input({ type: 'date', value: rp.to, onchange(e) { rp.to = e.target.value; rerun(); } })));
  let R = { head: [], rows: [], numCols: [], foot: null, note: null };
  const inP = d => (!rp.from || d >= rp.from) && (!rp.to || d <= rp.to);
  if (rp.k === 'stock') {
    filters.append(field('الفئة', seg([{ v: '', l: 'الكل' }, { v: 'fabric', l: 'قماش' }, { v: 'acc', l: 'كلف' }], rp.cat, v => { rp.cat = v; rerun(); })));
    const items = active('items').filter(i => !rp.cat || i.cat === rp.cat).sort((a, b) => a.cat.localeCompare(b.cat) || itemLabel(a).localeCompare(itemLabel(b), 'ar'));
    R = { head: ['الصنف', 'الفئة', 'الكمية', 'الوحدة', 'أثواب متوفرة', 'الحد الأدنى', 'الحالة'], numCols: [2, 4, 5],
      rows: items.map(i => [itemLabel(i), i.cat === 'fabric' ? 'قماش' : 'كلف', fmt(itemQty(i.id)), i.unit || '', i.cat === 'fabric' ? itemRolls(i.id, true).length : '', fmt(i.min_qty || 0), isLow(i) ? chip('قليل', 'bad') : chip('جيد', 'ok')]) };
  } else if (rp.k === 'item') {
    filters.append(h('div', { class: 'form' }, field('الصنف', itemCombo(rp.item, v => { rp.item = v; rerun(); })), period()));
    if (rp.item) {
      const ms = all('stock_moves').filter(m => m.item_id === rp.item).sort((a, b) => String(a.date).localeCompare(String(b.date)));
      const open = ms.filter(m => rp.from && m.date < rp.from).reduce((a, m) => a + +m.qty, 0);
      const inr = ms.filter(m => inP(m.date));
      const close = open + inr.reduce((a, m) => a + +m.qty, 0);
      R = { head: ['التاريخ', 'النوع', 'وارد', 'صادر', 'الثوب', 'ملاحظة'], numCols: [2, 3],
        rows: inr.map(m => [fdate(m.date), STOCK_KIND[m.kind] || m.kind, +m.qty > 0 ? fmt(m.qty) : '', +m.qty < 0 ? fmt(-m.qty) : '', m.roll_id ? '#' + (get('rolls', m.roll_id)?.code ?? '') : '', m.note && !String(m.note).startsWith('rev:') ? m.note : '']),
        note: `رصيد أول المدة: ${fmt(open)} · رصيد آخر المدة: ${fmt(close)}` };
    }
  } else if (rp.k === 'pieces') {
    const fins = finishTypes();
    const os = all('orders').filter(o => !o.archived && !isDone(o));
    R = { head: ['الطلبية', 'الزبون', 'المطلوب', 'عند الخياطة', 'عندنا قبل التشطيب', ...fins.map(f => 'عند ال' + f.name), 'جاهز', 'مسلّم'], numCols: [2, 3, 4, ...fins.map((_, i) => 5 + i), 5 + fins.length, 6 + fins.length],
      rows: os.map(o => { const t = orderCalc(o).tot; return [orderNo(o), partyName(o.customer_id), fmt(t.ordered), fmt(t.atSew), fmt(t.atUs), ...fins.map(f => fmt(t.atFin[f.id] || 0)), fmt(t.ready), fmt(t.delivered)]; }) };
    const T = os.map(o => orderCalc(o).tot);
    const s = k => fmt(T.reduce((a, t) => a + t[k], 0));
    R.foot = ['المجموع', '', s('ordered'), s('atSew'), s('atUs'), ...fins.map(f => fmt(T.reduce((a, t) => a + (t.atFin[f.id] || 0), 0))), s('ready'), s('delivered')];
  } else if (rp.k === 'customer') {
    filters.append(h('div', { class: 'form' }, field('القسم', seg([{ v: 'school', l: 'مدرسة' }, { v: 'pro', l: 'جهة مهنية' }], rp.pkind, v => { rp.pkind = v; rp.party = null; rerun(); })),
      field(rp.pkind === 'pro' ? 'الجهة' : 'المدرسة', partyCombo(rp.pkind === 'pro' ? 'org' : 'school', rp.party, v => { rp.party = v; rerun(); }))));
    if (rp.party) {
      const rows = [];
      for (const o of all('orders').filter(x => x.customer_id === rp.party && x.status !== 'cancelled')) {
        for (const L of orderCalc(o).lines) for (const [s, p] of Object.entries(L.per))
          rows.push([orderNo(o), o.season || '', lineLabel(L.line), s === '-' ? '—' : s, fmt(p.ordered), fmt(p.del), fmt(Math.max(0, p.ordered - p.del)), fmt(Math.max(0, p.ready))]);
      }
      R = { head: ['الطلبية', 'الموسم', 'القطعة', 'المقاس', 'المطلوب', 'مسلّم', 'المتبقي', 'جاهز عندنا'], numCols: [4, 5, 6, 7], rows };
    }
  } else if (rp.k === 'workshop') {
    filters.append(h('div', { class: 'form' }, field('المشغل', wsCombo(null, rp.ws, v => { rp.ws = v; rerun(); })), period()));
    if (rp.ws) {
      const ms = all('order_moves').filter(m => m.workshop_id === rp.ws && !m.cancelled && inP(m.date)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
      R = { head: ['التاريخ', 'رقم', 'الطلبية', 'الحركة', 'البيان', 'العدد / الكمية'], numCols: [1, 5],
        rows: ms.map(m => { const o = get('orders', m.order_id); const mat = ['mat_out', 'mat_back'].includes(m.kind);
          return [fdate(m.date), m.no, o ? `${orderNo(o)} · ${partyName(o.customer_id)}` : '', MOVE_KIND[m.kind].short + (m.stage_id && !mat ? ' · ' + wtName(m.stage_id) : ''),
            mat ? (m.lines || []).map(l => itemLabel(l.item_id)).join('، ') : (m.lines || []).map(l => { const line = (o?.lines || []).find(x => x.id === l.line_id); return `${line ? ptName(line.piece_type_id) : ''} (${sizesText(l.sizes)})`; }).join(' · '),
            fmt((m.lines || []).reduce((a, l) => a + (mat ? +l.qty || 0 : sumObj(l.sizes)), 0))]; }) };
      const c = workshopCalc(rp.ws);
      R.note = `الموجود عنده الآن للتشطيب: ${fmt(c.outNow)} قطعة`;
    }
  } else if (rp.k === 'sales') {
    filters.append(period());
    const rows = [];
    for (const s of all('sales').filter(x => ['confirmed', 'delivered'].includes(x.status) && inP(x.date)).sort((a, b) => String(a.date).localeCompare(String(b.date))))
      for (const l of s.lines || []) { const it = get('items', l.item_id); rows.push([fdate(s.date), s.no, partyName(s.trader_id), itemLabel(it), fmt(l.qty), it?.unit || '']); }
    R = { head: ['التاريخ', 'رقم', 'التاجر', 'الصنف', 'الكمية', 'الوحدة'], numCols: [1, 4], rows };
  } else if (rp.k === 'fabric') {
    const rows = [];
    for (const o of all('orders').filter(x => x.status !== 'cancelled')) {
      const c = orderCalc(o), pcs = c.tot.recvSew;
      for (const m of orderMaterials(o)) { const it = get('items', m.item_id); if (it?.cat !== 'fabric') continue; rows.push([orderNo(o), partyName(o.customer_id), itemLabel(it), `${fmt(m.used)} ${it.unit}`, fmt(pcs), pcs ? fmt(round(m.used / pcs)) : '—']); }
    }
    R = { head: ['الطلبية', 'الزبون', 'القماش', 'المستهلك', 'قطع مستلمة', 'لكل قطعة'], numCols: [4, 5], rows, note: 'المستهلك = المرسل (مخزون + خارجي) − المرتجع' };
  } else if (rp.k === 'quotes') {
    filters.append(period());
    const qs = all('quotes').filter(q => !q.archived && inP(q.date));
    const acc = qs.filter(q => q.status === 'accepted').length;
    R = { head: ['رقم', 'الزبون', 'القسم', 'التاريخ', 'المجموع', 'الحالة'], numCols: [0, 4],
      rows: qs.sort((a, b) => b.no - a.no).map(q => [q.no, partyName(q.customer_id), q.kind === 'pro' ? 'مهني' : 'مدرسي', fdate(q.date), fmt(quoteTotal(q)), chip(...quoteStatus(q))]),
      note: `عدد العروض ${qs.length} · المقبول ${acc} · نسبة القبول ${qs.length ? Math.round((acc / qs.length) * 100) : 0}%` };
  }
  const title = REPORTS.find(r => r[0] === rp.k)[1];
  root.append(pageHead({ title, actions: R.rows.length ? [btn('Excel', 'sheet', guard(() => exportXlsx(title + '-' + today(), R.head, R.foot ? [...R.rows, R.foot] : R.rows)), 'soft')] : [] }));
  if (filters.children.length) root.append(filters);
  root.append(h('div', { class: 'card' },
    R.note ? h('div', { class: 'small', style: { padding: '12px 16px 6px' } }, R.note) : null,
    R.rows.length ? table(R.head, R.rows, { numCols: R.numCols, foot: R.foot }) : h('div', { class: 'empty' }, R.head.length ? 'ما في بيانات بهالفترة' : 'اختار من فوق')));
}

// ===================== الإعدادات =====================
const stp = { q: '', pk: 'school' };
const SETUP = [
  ['company', 'المنشأة', 'building', 'set', 'الاسم والشعار والشروط'], ['school', 'المدارس', 'school', 'sch', 'بيانات المدارس وشعاراتها'],
  ['org', 'الجهات المهنية', 'brief', 'pro', 'شركات ومستشفيات ومصانع'], ['trader', 'التجار', 'cart', 'sal', 'زبائن المبيعات'],
  ['supplier', 'الموردين', 'truck', 'inv', 'اللي بنشتري منهم'], ['pt', 'أنواع القطع', 'shirt', 'sch', 'والتشكيلات والمقاسات'],
  ['basics', 'الألوان والمقاسات', 'palette', 'quo', 'والوحدات'], ['ws', 'أنواع شغل المشاغل', 'scissors', 'wsh', 'خياطة، تطريز، طباعة'],
  ['users', 'المستخدمين', 'users', 'rep', 'الموظفين وصلاحياتهم'], ['backup', 'النسخ الاحتياطي', 'db', 'set', 'تنزيل واسترجاع'], ['audit', 'سجل العمليات', 'clock', 'set', 'مين عمل شو ومتى'],
];
export function renderSetup(root, id) {
  const admin = isAdmin();
  const ed = can('setup', 'edit');
  const cur = SETUP.find(x => x[0] === id);
  if (!cur) {
    root.append(pageHead({ title: 'الإعدادات', ic: 'sliders' }));
    root.append(h('div', { class: 'tiles sm' }, SETUP.map(([k, l, ic, sec, d]) => h('a', { class: 'tile', href: '#setup-' + k, 'data-sec': sec }, h('div', { class: 'ti' }, icon(ic)), h('div', null, h('b', null, l), h('span', { class: 'd' }, d))))));
    return;
  }
  const isParty = ['school', 'org', 'trader', 'supplier'].includes(id);
  if (isParty && stp.pk !== id) { stp.pk = id; stp.q = ''; }
  const addAct = !ed ? [] : isParty ? [btn('إضافة', 'plus', () => partyForm(id), 'primary')] : id === 'pt' ? [btn('نوع قطعة', 'plus', () => pieceTypeForm(), 'primary')] : [];
  root.append(pageHead({ title: cur[1], actions: addAct }));
  const box = h('div'); root.append(box);
  const rerun = () => { root.innerHTML = ''; renderSetup(root, id); };
  const t = isParty ? 'parties' : id;
  if (t === 'company') {
    const s = settings();
    const f = { name: input({ value: s.name || '' }), phone: input({ value: s.phone || '' }), address: input({ value: s.address || '' }), terms: h('textarea', { class: 'inp', value: s.quote_terms || '' }), vd: numInput({ value: s.quote_valid_days ?? 15 }), sd: numInput({ value: s.stale_days ?? 10 }) };
    let logo = s.logo || null;
    const prev = h('div', { class: 'logo-sq', style: { width: '64px', height: '64px' } });
    const drawLogo = () => { prev.innerHTML = ''; prev.append(logo ? h('img', { src: logo, alt: '' }) : icon('scissors')); };
    drawLogo();
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: guard(async e => { const fl = e.target.files[0]; if (fl) { logo = await imageToDataURL(fl, 300); drawLogo(); } }) });
    box.append(h('div', { class: 'card pad form', style: { maxWidth: '720px' } },
      field('اسم المنشأة', f.name), field('الشعار', h('div', { class: 'row-g' }, prev, admin ? h('button', { class: 'btn ghost sm', onclick: () => file.click() }, icon('upload'), 'رفع شعار') : null, file)),
      h('div', { class: 'two' }, field('الهاتف', f.phone), field('العنوان', f.address)),
      field('الشروط الافتراضية لعروض الأسعار', f.terms),
      h('div', { class: 'two' }, field('صلاحية عرض السعر (يوم)', f.vd), field('نبهني إذا القطع ضلت عند المشغل أكثر من (يوم)', f.sd)),
      admin ? h('div', null, btn('حفظ', 'check', guard(async () => { await upsertSettings({ name: f.name.value.trim(), phone: f.phone.value.trim(), address: f.address.value.trim(), logo, quote_terms: f.terms.value, quote_valid_days: +f.vd.value || 15, stale_days: +f.sd.value || 10 }); toast('تم الحفظ'); }), 'primary')) : h('div', { class: 'alert info' }, icon('info'), 'التعديل للمدير بس')));
  } else if (t === 'parties') {
    const q = input({ value: stp.q, placeholder: 'ابحث…', oninput() { stp.q = q.value; draw(); } });
    box.append(h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon('search'), q)));
    const lb = h('div'); box.append(lb);
    const draw = () => {
      lb.innerHTML = '';
      const rows = all('parties').filter(p => p.kind === stp.pk && (!stp.q || match(p.name + ' ' + (p.contact || '') + ' ' + (p.phone || ''), stp.q))).sort((a, b) => a.archived - b.archived || a.name.localeCompare(b.name, 'ar'));
      lb.append(rows.length ? h('div', { class: 'card list' }, rows.map(p => h('a', { class: 'li', href: '#party-' + p.id, style: { opacity: p.archived ? '.55' : '1' } },
        h('div', { class: 'av' }, p.logo ? h('img', { src: p.logo, alt: '' }) : icon(p.kind === 'school' ? 'school' : p.kind === 'org' ? 'brief' : p.kind === 'trader' ? 'cart' : 'truck')),
        h('div', { class: 'lt' }, h('b', null, p.name, p.archived ? ' (مؤرشف)' : ''), h('span', null, [p.contact, p.phone, p.address].filter(Boolean).join(' · ') || '—')),
        icon('chevL', 'go')))) : h('div', { class: 'card' }, empty('users', 'ما في بيانات', null, ed ? btn('إضافة', 'plus', () => partyForm(stp.pk), 'primary') : null)));
    };
    draw();
  } else if (t === 'ws') {
    box.append(h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('h3', null, icon('scissors'), 'أنواع شغل المشاغل'), ed ? btn('نوع جديد', 'plus', () => simpleNameForm('workshop_types', 'نوع شغل جديد'), 'soft') : null),
      h('div', { class: 'list' }, all('workshop_types').map(t => h('div', { class: 'li' }, h('div', { class: 'lt' }, h('b', null, t.name), h('span', null, t.is_sewing ? 'المرحلة الأساسية: بتستلم قماش وبتسلّم قطع' : 'مرحلة تشطيب: بتستلم قطع وبترجعها')),
        ed ? h('button', { class: 'icon-btn sm', 'aria-label': 'تعديل', onclick: () => simpleNameForm('workshop_types', 'تعديل', t) }, icon('edit')) : null))),
      h('div', { class: 'small muted', style: { padding: '8px 16px 14px' } }, 'لإضافة أو تعديل المشاغل نفسها روح على صفحة «المشاغل».')));
  } else if (t === 'pt') {
    const rows = all('piece_types').sort((a, b) => a.archived - b.archived || a.name.localeCompare(b.name, 'ar'));
    box.append(h('div', { class: 'card list' }, rows.map(p => h('div', { class: 'li', style: { opacity: p.archived ? '.55' : '1' } },
      h('div', { class: 'av' }, icon('shirt')),
      h('div', { class: 'lt' }, h('b', null, p.name), h('span', null, [{ school: 'مدرسي', pro: 'مهني', both: 'مدرسي ومهني' }[p.scope], get('size_groups', p.size_group_id)?.name || 'بدون مقاسات', (p.configs || []).join('، ')].filter(Boolean).join(' · '))),
      ed ? h('div', { class: 'row-g' }, h('button', { class: 'icon-btn sm', 'aria-label': 'تعديل', onclick: () => pieceTypeForm(p) }, icon('edit')), h('button', { class: 'icon-btn sm', 'aria-label': 'أرشفة', onclick: guard(async () => { await update('piece_types', p.id, { archived: !p.archived }); toast('تم'); }) }, icon('archive'))) : null))));
  } else if (t === 'basics') {
    const g = h('div', { class: 'grid g3' }); box.append(g);
    g.append(h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('h3', null, icon('palette'), 'الألوان'), ed ? btn('لون', 'plus', () => colorForm(), 'soft') : null),
      h('div', { class: 'list' }, all('colors').map(c => h('div', { class: 'li', style: { opacity: c.archived ? '.5' : '1' } }, h('span', { class: 'sw', style: { background: c.hex, width: '22px', height: '22px' } }), h('div', { class: 'lt' }, h('b', null, c.name)),
        ed ? h('button', { class: 'icon-btn sm', 'aria-label': 'تعديل', onclick: () => colorForm(c) }, icon('edit')) : null)))));
    g.append(h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('h3', null, icon('ruler'), 'مجموعات المقاسات'), ed ? btn('مجموعة', 'plus', () => sizeGroupForm(), 'soft') : null),
      h('div', { class: 'list' }, all('size_groups').map(s => h('div', { class: 'li' }, h('div', { class: 'lt' }, h('b', null, s.name), h('span', null, (s.sizes || []).join('، '))),
        ed ? h('button', { class: 'icon-btn sm', 'aria-label': 'تعديل', onclick: () => sizeGroupForm(s) }, icon('edit')) : null)))));
    g.append(h('div', { class: 'card' }, h('div', { class: 'card-h' }, h('h3', null, icon('tag'), 'الوحدات'), ed ? btn('وحدة', 'plus', () => simpleNameForm('units', 'وحدة جديدة'), 'soft') : null),
      h('div', { class: 'list' }, all('units').map(u => h('div', { class: 'li' }, h('div', { class: 'lt' }, h('b', null, u.name)), ed ? h('button', { class: 'icon-btn sm', 'aria-label': 'تعديل', onclick: () => simpleNameForm('units', 'تعديل وحدة', u) }, icon('edit')) : null)))));
  } else if (t === 'users') {
    if (S.mode === 'demo') box.append(h('div', { class: 'alert info' }, icon('info'), 'إدارة المستخدمين بتشتغل بعد ربط التطبيق بقاعدة البيانات. أول حساب بيتسجل بيصير مدير، والموظفين بيسجلوا من شاشة الدخول وإنت بتفعّلهم من هون.'));
    else if (!admin) box.append(h('div', { class: 'alert info' }, icon('info'), 'إدارة المستخدمين للمدير بس.'));
    else {
      box.append(h('div', { class: 'alert info', style: { marginBottom: '12px' } }, icon('info'), 'الموظف بيسجّل حساب من شاشة الدخول، وبيضل موقوف لحد ما تفعّله من هون وتحدد صلاحياته.'));
      box.append(h('div', { class: 'card list' }, all('profiles').map(p => h('div', { class: 'li' }, h('div', { class: 'av' }, icon('user')),
        h('div', { class: 'lt' }, h('b', null, p.full_name || p.email), h('span', null, p.email)),
        h('div', { class: 'row-g' }, chip(p.role === 'admin' ? 'مدير' : 'موظف', 'acc'), chip(p.active ? 'مفعّل' : 'موقوف', p.active ? 'ok' : 'warn'), p.id !== S.user?.id ? h('button', { class: 'icon-btn sm', 'aria-label': 'تعديل', onclick: () => userForm(p) }, icon('edit')) : null)))));
    }
  } else if (t === 'backup') {
    const file = h('input', { type: 'file', accept: 'application/json,.json', hidden: true, onchange: guard(async e => {
      const f = e.target.files[0]; if (!f) return;
      const obj = JSON.parse(await f.text());
      if (!obj || !obj.items) throw new Error('الملف مش نسخة احتياطية صحيحة');
      if (!(await ask('الاستيراد بيضيف/بيحدّث كل البيانات من الملف. متأكد؟', { ok: 'استيراد' }))) return;
      await importAll(obj); toast('تم الاستيراد');
    }) });
    box.append(h('div', { class: 'grid g2' },
      h('div', { class: 'card pad stack' }, h('h3', null, 'تنزيل نسخة احتياطية'), h('div', { class: 'small muted' }, 'الخطة المجانية ما فيها نسخ احتياطي تلقائي، فنزّل نسخة كل أسبوع واحفظها على جهازك أو على Google Drive.'),
        h('div', null, btn('تنزيل النسخة', 'download', () => { const d = {}; TABLES.forEach(t => (d[t] = all(t))); downloadBlob(new Blob([JSON.stringify(d)], { type: 'application/json' }), `نسخة-احتياطية-${today()}.json`); }, 'primary'))),
      admin ? h('div', { class: 'card pad stack' }, h('h3', null, 'استرجاع من نسخة'), h('div', { class: 'small muted' }, 'اختار ملف النسخة الاحتياطية (.json).'), h('div', null, btn('اختيار ملف', 'upload', () => file.click()), file)) : null,
      S.mode === 'demo' ? h('div', { class: 'card pad stack' }, h('h3', null, 'البيانات التجريبية'), h('div', { class: 'small muted' }, 'رجّع البيانات التجريبية لأولها.'), h('div', null, btn('إعادة ضبط', 'refresh', guard(async () => { if (await ask('رح تنمسح كل تجاربك وترجع البيانات التجريبية. متأكد؟', { danger: true, ok: 'إعادة ضبط' })) { resetDemo(); toast('تم'); } }), 'danger'))) : null));
  } else if (t === 'audit') {
    if (S.mode === 'demo') { box.append(h('div', { class: 'alert info' }, icon('info'), 'سجل العمليات بيشتغل بعد ربط قاعدة البيانات: كل إضافة أو تعديل بتتسجل مع اسم الموظف والوقت.')); return; }
    if (!admin) { box.append(h('div', { class: 'alert info' }, icon('info'), 'للمدير بس.')); return; }
    const lb = h('div', { class: 'card' }, h('div', { class: 'empty' }, h('div', { class: 'spin' })));
    box.append(lb);
    const TL = { parties: 'زبون/مورد', items: 'صنف', rolls: 'ثوب', stock_moves: 'حركة مخزون', sales: 'بيع', orders: 'طلبية', order_moves: 'حركة طلبية', quotes: 'عرض سعر', workshops: 'مشغل', piece_types: 'نوع قطعة', colors: 'لون', size_groups: 'مقاسات', units: 'وحدة', workshop_types: 'نوع مشغل' };
    fetchAudit(300).then(rows => {
      lb.innerHTML = '';
      lb.append(rows.length ? h('div', { class: 'list' }, rows.map(r => h('div', { class: 'li' }, h('div', { class: 'lt' }, h('b', null, `${{ INSERT: 'إضافة', UPDATE: 'تعديل', DELETE: 'حذف' }[r.op] || r.op} ${TL[r.tbl] || r.tbl}`), h('span', null, r.data?.name || (r.data?.no ? '#' + r.data.no : '') || '')),
        h('div', { class: 'le small muted' }, userName(r.uid) || '—', h('div', { class: 'num' }, new Date(r.at).toLocaleString('en-GB')))))) : empty('clock', 'ما في عمليات', null));
    }).catch(e => { lb.innerHTML = ''; lb.append(h('div', { class: 'alert bad' }, e.message)); });
  }
}
function userForm(p) {
  const st = { full_name: p.full_name || '', role: p.role || 'staff', active: !!p.active, perms: { ...(p.perms || {}) } };
  const permRows = h('div', { class: 'card list', style: { boxShadow: 'none' } });
  const drawP = () => {
    permRows.innerHTML = '';
    PERM_SECTIONS.forEach(s => {
      const v = st.perms[s.k] ?? (s.k === 'setup' ? 'view' : 'edit');
      permRows.append(h('div', { class: 'li' }, h('div', { class: 'lt' }, h('b', null, s.label)), seg([{ v: 'none', l: 'مخفي' }, { v: 'view', l: 'عرض' }, { v: 'edit', l: 'تعديل' }], v, nv => (st.perms[s.k] = nv))));
    });
  };
  drawP();
  const body = h('div', { class: 'form' },
    field('الاسم', input({ value: st.full_name, oninput(e) { st.full_name = e.target.value; } })),
    h('div', { class: 'row-g' }, h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: st.active, onchange(e) { st.active = e.target.checked; } }), 'الحساب مفعّل'),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: st.role === 'admin', onchange(e) { st.role = e.target.checked ? 'admin' : 'staff'; } }), 'مدير (كل الصلاحيات)')),
    field('الصلاحيات لكل قسم (للموظف)', permRows));
  const s = sheet({ title: p.email, body, actions: [h('button', { class: 'btn ghost', onclick: () => s.close() }, 'إلغاء'), h('button', { class: 'btn primary', onclick: guard(async () => { await update('profiles', p.id, st); toast('تم الحفظ'); s.close(); }) }, icon('check'), 'حفظ')] });
}

// ===================== البحث العام =====================
export function globalSearch() {
  const inp = input({ placeholder: 'ابحث عن صنف، طلبية، مدرسة، تاجر، مشغل…', enterkeyhint: 'search' });
  const res = h('div', { class: 'stack', style: { marginTop: '12px' } });
  const s = sheet({ title: 'بحث', body: h('div', null, h('div', { class: 'search' }, icon('search'), inp), res) });
  const go2 = href => { s.close(); location.hash = href; };
  const run = () => {
    const q = inp.value.trim(); res.innerHTML = '';
    if (q.length < 2) { res.append(h('div', { class: 'small muted' }, 'اكتب حرفين أو أكثر')); return; }
    const groups = [
      ['الأصناف', active('items').filter(i => match(itemLabel(i), q)).slice(0, 8).map(i => [itemLabel(i), `${fmt(itemQty(i.id))} ${i.unit || ''}`, '#item-' + i.id, i.cat === 'fabric' ? 'roll' : 'button'])],
      ['الطلبيات', all('orders').filter(o => match(`${orderNo(o)} ${o.no} ${partyName(o.customer_id)} ${o.season || ''}`, q)).slice(0, 8).map(o => [partyName(o.customer_id), `${orderNo(o)} · ${orderStatus(o)[0]}`, '#order-' + o.id, o.kind === 'pro' ? 'brief' : 'school'])],
      ['المشاغل', active('workshops').filter(w => match(w.name, q)).slice(0, 6).map(w => [w.name, (w.types || []).map(wtName).join(' · '), '#workshop-' + w.id, 'scissors'])],
      ['المبيعات', all('sales').filter(x => match(`${x.no} ${partyName(x.trader_id)}`, q)).slice(0, 6).map(x => [`بيع #${x.no}`, partyName(x.trader_id), '#sale-' + x.id, 'cart'])],
      ['عروض الأسعار', all('quotes').filter(x => match(`${x.no} ${partyName(x.customer_id)}`, q)).slice(0, 6).map(x => [`عرض #${x.no}`, partyName(x.customer_id), '#quote-' + x.id, 'quote'])],
    ].filter(g => g[1].length);
    const parties = active('parties').filter(p => match(p.name, q)).slice(0, 6);
    if (!groups.length && !parties.length) { res.append(h('div', { class: 'empty' }, 'ما في نتائج')); return; }
    groups.forEach(([t, rows]) => res.append(h('div', null, h('div', { class: 'small muted b', style: { margin: '4px 4px 6px' } }, t),
      h('div', { class: 'card list' }, rows.map(([a, b, href, ic]) => h('button', { class: 'li', onclick: () => go2(href) }, h('div', { class: 'av' }, icon(ic)), h('div', { class: 'lt' }, h('b', null, a), h('span', null, b))))))));
    if (parties.length) res.append(h('div', null, h('div', { class: 'small muted b', style: { margin: '4px 4px 6px' } }, 'الزبائن والموردين'),
      h('div', { class: 'card list' }, parties.map(p => h('button', { class: 'li', onclick() { s.close(); location.hash = 'party-' + p.id; } }, h('div', { class: 'av' }, icon('users')), h('div', { class: 'lt' }, h('b', null, p.name), h('span', null, KIND_LABEL[p.kind])))))));
  };
  inp.addEventListener('input', run);
  run();
  setTimeout(() => inp.focus(), 250);
}
