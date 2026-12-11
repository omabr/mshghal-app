// طلبيات الزي المدرسي والمهني، الحركات (إرسال/استلام/تسليم)، وعروض الأسعار
import { h, icon, sheet, field, input, numInput, select, toast, ask, askText, more, empty, chip, fmt, round, today, fdate, match, sumObj, sizeGrid, sizesText, cleanSizes, imageToDataURL, addDays, daysSince } from './core.js';
import { S, all, active, get, insert, update, nextNo, uid, settings } from './db.js';
import { ORDER_KIND, MOVE_KIND, QUOTE_STATUS, orderCalc, orderMoves, orderStatus, isLate, isDone, orderNo, availFor, cancelBreaks, orderMaterials, lineLabel, partyName, wsName, wtName, ptName, ptSizes, sewId, finishTypes, itemLabel, colorName, quoteTotal, quoteStatus, userName } from './logic.js';
import { pageHead, btn, guard, can, go, docPreview, table, zero, menuSheet, segTabs, searchBox, row, avatar } from './ui.js';
import { partyCombo, ptCombo, colorCombo, wsCombo, colorDot, formSheet, pieceTypeForm } from './forms.js';
import { matLines, checkOut, stockOut, stockBack, reverseStock } from './pages-inv.js';

const secOf = kind => (kind === 'pro' ? 'pro' : 'school');
export function defaultSeason(kind) {
  const d = new Date(), y = d.getFullYear();
  if (kind === 'pro') return String(y);
  return d.getMonth() >= 5 ? `${y}/${y + 1}` : `${y - 1}/${y}`;
}
function custAvatar(id) {
  const p = get('parties', id);
  return h('div', { class: 'av' }, p?.logo ? h('img', { src: p.logo, alt: '' }) : icon(p?.kind === 'org' ? 'brief' : 'school'));
}
function progress(t) {
  const del = t.ordered ? Math.min(100, (t.delivered / t.ordered) * 100) : 0;
  const rdy = t.ordered ? Math.min(100 - del, (t.ready / t.ordered) * 100) : 0;
  return h('div', { class: 'prog', title: `مسلّم ${fmt(t.delivered)} · جاهز ${fmt(t.ready)} من ${fmt(t.ordered)}` }, h('i', { class: 'p1', style: { width: del + '%' } }), h('i', { class: 'p2', style: { width: rdy + '%' } }));
}

// ===================== قائمة الطلبيات =====================
const ost = { school: { st: 'open', q: '' }, pro: { st: 'open', q: '' } };
export function renderOrders(root, kind) {
  const K = ORDER_KIND[kind], st = ost[kind];
  const ed = can(secOf(kind), 'edit');
  const list = all('orders').filter(o => o.kind === kind && !o.archived);
  const groups = { open: list.filter(o => !isDone(o)), late: list.filter(isLate), done: list.filter(isDone) };
  root.append(pageHead({ title: K.label, ic: K.icon, actions: [btn(kind === 'pro' ? 'الجهات' : 'المدارس', 'building', () => go('setup-' + K.cust)), ...(ed ? [btn('طلبية جديدة', 'plus', () => orderForm(kind), 'primary')] : [])] }));
  const tabs = [['open', 'مفتوحة', groups.open.length], ...(groups.late.length ? [['late', 'متأخرة', groups.late.length]] : []), ['done', 'مكتملة', groups.done.length]];
  if (st.st === 'late' && !groups.late.length) st.st = 'open';
  root.append(segTabs(tabs, st.st, k => { st.st = k; root.innerHTML = ''; renderOrders(root, kind); }));
  root.append(h('div', { class: 'toolbar' }, searchBox(st.q, `ابحث باسم ${K.custLabel} أو رقم الطلبية…`, v => { st.q = v; draw(); })));
  const box = h('div'); root.append(box);
  const draw = () => {
    box.innerHTML = '';
    const rows = groups[st.st].filter(o => !st.q || match(`${orderNo(o)} ${o.no} ${partyName(o.customer_id)} ${o.season || ''}`, st.q))
      .sort((a, b) => (isLate(b) - isLate(a)) || String(a.due || '9').localeCompare(String(b.due || '9')) || b.no - a.no);
    if (!rows.length) { box.append(h('div', { class: 'card' }, empty(K.icon, 'ما في طلبيات هون', null, ed && st.st === 'open' ? btn('طلبية جديدة', 'plus', () => orderForm(kind), 'primary') : null))); return; }
    box.append(h('div', { class: 'grid g2' }, rows.map(orderCard)));
  };
  draw();
}
// وين معظم قطع الطلبية هلأ
export function orderWhere(o, c = orderCalc(o)) {
  const t = c.tot;
  if (!t.ordered && !t.delivered) return null;
  if (t.ordered && t.delivered >= t.ordered) return ['مسلّمة كاملة', 'ok'];
  const b = [];
  if (c.hasMat || t.recvSew) b.push(['عند الخياطة', t.atSew]);
  b.push(['عندنا قبل التشطيب', t.atUs]);
  for (const [sid, n] of Object.entries(t.atFin)) b.push(['عند ال' + wtName(sid), n]);
  b.push(['جاهزة عندنا', t.ready]);
  const top = b.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0];
  if (!top) return c.hasMat ? ['عند الخياطة', ''] : ['لسا ما بلّشت', ''];
  return [top[0] + ' · ' + fmt(top[1]), top[0].startsWith('جاهزة') ? 'acc' : ''];
}
export function orderCard(o) {
  const c = orderCalc(o), late = isLate(o), w = orderWhere(o, c);
  const pct = c.tot.ordered ? Math.round((c.tot.delivered / c.tot.ordered) * 100) : 0;
  return h('a', { class: 'card oc', href: '#order-' + o.id },
    h('div', { class: 'oc-h' }, custAvatar(o.customer_id), h('div', { class: 'lt' }, h('b', null, partyName(o.customer_id)), h('span', null, `${orderNo(o)}${o.due ? ' · التسليم ' + fdate(o.due) : ''}`)),
      late ? chip('متأخرة', 'bad') : o.status === 'cancelled' ? chip('ملغاة', 'bad') : null),
    progress(c.tot),
    h('div', { class: 'oc-f' }, w ? h('span', { class: 'chip ' + w[1] }, icon('pin'), w[0]) : h('span'), h('span', { class: 'num' }, pct + '% مسلّم')));
}

// ===================== نموذج الطلبية =====================
// آخر تصميم لنفس القطعة عند نفس الزبون (بنتذكره تلقائياً)
function lastDesign(customerId, ptId) {
  const os = all('orders').filter(o => o.customer_id === customerId).sort((a, b) => b.no - a.no);
  for (const o of os) { const l = (o.lines || []).find(x => x.piece_type_id === ptId && ((x.stages || []).length || x.design || x.image)); if (l) return l; }
  return null;
}
function lineEditor(kind, l, onRemove, idx, ctx = {}) {
  const box = h('div', { class: 'lbox' });
  const draw = () => {
    box.innerHTML = '';
    const pt = get('piece_types', l.piece_type_id);
    const cfgs = pt?.configs || [];
    const fins = finishTypes();
    const stBox = h('div', { class: 'pick' }, fins.map(t => {
      const i = (l.stages || []).indexOf(t.id);
      return h('button', { type: 'button', class: i >= 0 ? 'on' : '', onclick() { l.stages = i >= 0 ? l.stages.filter(x => x !== t.id) : [...(l.stages || []), t.id]; draw(); } }, i >= 0 && l.stages.length > 1 ? h('span', { class: 'o' }, i + 1) : null, t.name);
    }));
    const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: guard(async e => { const f = e.target.files[0]; if (f) { l.image = await imageToDataURL(f, 480); draw(); } }) });
    const hasSt = (l.stages || []).length > 0;
    box.append(
      h('div', { class: 'lbox-h' }, h('span', { class: 'chip acc' }, String(idx + 1)), h('b', null, pt ? lineLabel(l) : 'قطعة'), h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': 'حذف', onclick: onRemove }, icon('trash'))),
      h('div', { class: 'two', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,220px),1fr))', gap: '10px' } },
        field('القطعة', ptCombo(kind, l.piece_type_id, v => {
          l.piece_type_id = v; l.config = null;
          const prev = v && ctx.customer && ctx.customer() ? lastDesign(ctx.customer(), v) : null;
          if (prev && !(l.stages || []).length && !l.design) { l.stages = [...(prev.stages || [])]; l.design = prev.design || ''; l.image = prev.image || null; if (prev.color_id && !l.color_id) l.color_id = prev.color_id; toast('جبنا التصميم والتشطيب من آخر طلبية لنفس الزبون', 'ok'); }
          draw();
        })),
        field('اللون', colorCombo(l.color_id, v => (l.color_id = v)))),
      cfgs.length ? field('التشكيلة', h('div', { class: 'pick' },
        cfgs.map(c => h('button', { type: 'button', class: l.config === c ? 'on' : '', onclick() { l.config = l.config === c ? null : c; draw(); } }, c)))) : null,
      pt ? field('الكميات', sizeGrid({ sizes: ptSizes(pt.id), value: l.sizes, onChange: v => (l.sizes = v) })) : null,
      pt && fins.length ? field('بعد الخياطة بتروح على', stBox) : null,
      pt ? more(hasSt ? 'التصميم وخيارات أكثر' : 'خيارات أكثر',
        hasSt ? field('ملاحظات التصميم', h('textarea', { class: 'inp', value: l.design || '', placeholder: 'مكان الشعار، المقاس، لون الخيط…', oninput(e) { l.design = e.target.value; } })) : null,
        hasSt ? h('div', { class: 'row-g' }, l.image ? h('img', { src: l.image, style: { width: '64px', height: '64px', objectFit: 'contain', borderRadius: '12px', border: '1px solid var(--line)' } }) : null,
          h('button', { type: 'button', class: 'btn ghost sm', onclick: () => file.click() }, icon('upload'), l.image ? 'تغيير الصورة' : 'صورة التصميم'), l.image ? h('button', { type: 'button', class: 'btn ghost sm', onclick() { l.image = null; draw(); } }, 'إزالة') : null, file) : null,
        h('button', { type: 'button', class: 'btn ghost sm', onclick: guard(() => addConfig(pt, l, draw)) }, icon('plus'), 'تشكيلة جديدة لهاي القطعة')) : null);
  };
  draw();
  return box;
}
async function addConfig(pt, l, redraw) {
  const v = await askText('تشكيلة جديدة لـ ' + pt.name, { label: 'اسم التشكيلة', ok: 'إضافة' });
  if (!v) return;
  await update('piece_types', pt.id, { configs: [...new Set([...(pt.configs || []), v])] });
  l.config = v; redraw();
}
export function orderForm(kind, o = {}) {
  const K = ORDER_KIND[kind];
  const st = { customer_id: o.customer_id || null, season: o.season || defaultSeason(kind), date: o.date || today(), due: o.due || '', notes: o.notes || '', lines: JSON.parse(JSON.stringify(o.lines || [{ id: uid().slice(0, 8), piece_type_id: null, config: null, color_id: null, sizes: {}, stages: [], design: '' }])) };
  const linesBox = h('div', { class: 'stack' });
  const drawLines = () => {
    linesBox.innerHTML = '';
    st.lines.forEach((l, i) => linesBox.append(lineEditor(kind, l, guard(async () => {
      if (o.id && orderMoves(o.id).some(m => !m.cancelled && (m.lines || []).some(x => x.line_id === l.id))) { toast('هاي القطعة عليها حركات، ما بتنحذف', 'warn'); return; }
      st.lines.splice(i, 1); drawLines();
    }), i, { customer: () => st.customer_id })));
    linesBox.append(h('button', { type: 'button', class: 'btn soft block', onclick() { st.lines.push({ id: uid().slice(0, 8), piece_type_id: null, config: null, color_id: null, sizes: {}, stages: [], design: '' }); drawLines(); } }, icon('plus'), 'إضافة قطعة'));
  };
  drawLines();
  const body = h('div', { class: 'form' },
    h('div', { class: 'two' }, field(K.custLabel, partyCombo(K.cust, st.customer_id, v => (st.customer_id = v))),
      field('موعد التسليم', input({ type: 'date', value: st.due, onchange(e) { st.due = e.target.value; } }))),
    field('القطع', linesBox),
    more('تفاصيل إضافية',
      h('div', { class: 'two' }, field('الموسم', input({ value: st.season, oninput(e) { st.season = e.target.value; } })),
        field('تاريخ الطلبية', input({ type: 'date', value: st.date, onchange(e) { st.date = e.target.value; } }))),
      field('ملاحظات', h('textarea', { class: 'inp', value: st.notes, oninput(e) { st.notes = e.target.value; } }))));
  return formSheet(o.id ? 'تعديل الطلبية' : K.one + ' جديدة', body, async () => {
    if (!st.customer_id) throw new Error('اختار ' + K.custLabel);
    const lines = st.lines.filter(l => l.piece_type_id).map(l => ({ ...l, sizes: cleanSizes(l.sizes) }));
    if (!lines.length) throw new Error('أضف قطعة واحدة على الأقل');
    const row = { kind, customer_id: st.customer_id, season: st.season, date: st.date, due: st.due || null, notes: st.notes, lines };
    let saved;
    if (o.id) saved = await update('orders', o.id, row);
    else saved = await insert('orders', { no: nextNo('orders', x => x.kind === kind), status: 'open', quote_id: o.quote_id || null, ...row });
    toast('تم الحفظ');
    if (!o.id) go('order-' + saved.id);
    return saved.id;
  }, { wide: true });
}

// ===================== صفحة الطلبية =====================
const otab = { v: 'pcs' };
const openLines = new Set();
export function renderOrder(root, id) {
  const o = get('orders', id);
  if (!o) { root.append(empty('box', 'الطلبية غير موجودة', null)); return; }
  const ed = can(secOf(o.kind), 'edit') && o.status !== 'cancelled';
  const c = orderCalc(o), [stl, stc] = orderStatus(o), t = c.tot;
  const cust = get('parties', o.customer_id);
  root.append(pageHead({ title: partyName(o.customer_id), sub: `${orderNo(o)} · ${o.season || ''}${o.due ? ' · التسليم ' + fdate(o.due) : ''}`, img: cust?.logo, ic: o.kind === 'pro' ? 'brief' : 'school',
    actions: ed ? [btn('تسجيل حركة', 'bolt', () => movePicker(o), 'primary')] : [],
    menu: [ed && ['تعديل الطلبية', 'edit', () => orderForm(o.kind, o)], ['طباعة الملخص', 'printer', () => docPreview(orderDoc(o))],
      cust && ['صفحة ' + (o.kind === 'pro' ? 'الجهة' : 'المدرسة'), 'building', () => go('party-' + cust.id)],
      can(secOf(o.kind), 'edit') && ['تكرار الطلبية لموسم جديد', 'repeat', () => duplicateOrder(o)],
      ed && ['خيارات أخرى (إغلاق، إلغاء، أرشفة)', 'dots', () => orderMore(o)]] }));
  root.append(tracker(o, c, ed));
  root.append(segTabs([['pcs', 'القطع'], ['moves', 'الحركات', c.moves.length], ['mats', 'المواد']], otab.v, k => { otab.v = k; root.innerHTML = ''; renderOrder(root, id); }));
  if (otab.v === 'pcs') root.append(piecesView(o, c));
  if (otab.v === 'moves') root.append(movesView(o, c));
  if (otab.v === 'mats') root.append(matsView(o, c));
  if (o.notes && otab.v === 'pcs') root.append(h('div', { class: 'small muted', style: { margin: '14px 4px' } }, 'ملاحظات: ', o.notes));
}
// ===================== تتبع الطلبية =====================
function stepsOf(o, c) {
  const sew = sewId(), t = c.tot, S = c.stages || {};
  const pct = (a, b) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0);
  const steps = [{ k: 'mat', l: 'المواد', p: c.hasMat || t.recvSew ? 100 : 0, sub: c.hasMat ? 'انبعتت' : 'لسا' }];
  steps.push({ k: 'sew', l: 'الخياطة', p: pct(S[sew]?.recv || 0, S[sew]?.need || t.ordered), sub: `${fmt(S[sew]?.recv || 0)} من ${fmt(S[sew]?.need || t.ordered)}` });
  for (const f of finishTypes()) if (S[f.id]) steps.push({ k: f.id, l: f.name, p: pct(S[f.id].recv, S[f.id].need), sub: `${fmt(S[f.id].recv)} من ${fmt(S[f.id].need)}` });
  steps.push({ k: 'del', l: 'التسليم', p: pct(t.delivered, t.ordered), sub: `${fmt(t.delivered)} من ${fmt(t.ordered)}` });
  return steps;
}
// الخطوة الجاية: شو لازم ينعمل هلأ على هاي الطلبية
function nextSteps(o, c) {
  const sew = sewId(), t = c.tot, out = [];
  const waiting = {}, atFin = t.atFin || {};
  for (const L of c.lines) L.stages.forEach((sid, i) => { if (i > 0) for (const p of Object.values(L.per)) waiting[sid] = (waiting[sid] || 0) + Math.max(0, p.atUs[i - 1]); });
  if (!c.hasMat && !t.recvSew) out.push(['ابعت القماش والكلف لمشغل الخياطة', 'mat_out', sew, null]);
  for (const [sid, n] of Object.entries(waiting)) if (n > 0) out.push([`ابعت ${fmt(n)} قطعة لل${wtName(sid)}`, 'send', sid, n]);
  if (t.ready > 0) out.push([`سلّم ${fmt(t.ready)} قطعة جاهزة`, 'deliver', null, t.ready]);
  if ((c.hasMat || t.recvSew) && t.atSew > 0) out.push([`استلم من الخياطة (باقي ${fmt(t.atSew)})`, 'recv', sew, null]);
  for (const [sid, n] of Object.entries(atFin)) if (n > 0) out.push([`استلم من ال${wtName(sid)} (عندهم ${fmt(n)})`, 'recv', sid, null]);
  return out;
}
function tracker(o, c, ed) {
  const t = c.tot, [stl, stc] = orderStatus(o), late = isLate(o);
  const steps = stepsOf(o, c);
  const curIdx = steps.findIndex(x => x.p < 100);
  const R = 15, C = 2 * Math.PI * R;
  const stepEl = (x, i) => {
    const done = x.p >= 100, cur = i === curIdx;
    return h('div', { class: 'tk-s' + (done ? ' done' : cur ? ' cur' : '') },
      h('div', { class: 'tk-c', html: done
        ? `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16" fill="currentColor"/><path d="m11.5 18.5 4.5 4.5 8.5-9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
        : `<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="${R}" fill="#fff" stroke="#E6E2D9" stroke-width="3.5"/><circle cx="18" cy="18" r="${R}" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${(C * x.p) / 100} ${C}" transform="rotate(-90 18 18)"/><text x="18" y="22" text-anchor="middle" font-size="10" font-weight="600" fill="#17202A">${x.p}%</text></svg>` }),
      h('b', null, x.l), h('span', { class: 'num' }, x.sub));
  };
  const nx = o.status === 'cancelled' || isDone(o) ? [] : nextSteps(o, c);
  const where = orderWhere(o, c);
  return h('div', { class: 'card track' },
    h('div', { class: 'tk-h' },
      h('div', null, h('div', { class: 'small muted' }, 'وين الطلبية هلأ'), h('b', null, where ? where[0] : '—')),
      h('div', { class: 'row-g' }, late ? chip(`متأخرة ${daysSince(o.due)} يوم`, 'bad') : null, chip(stl, stc))),
    h('div', { class: 'tk-steps' }, steps.flatMap((x, i) => [i ? h('i', { class: 'tk-l' + (steps[i - 1].p >= 100 ? ' done' : '') }) : null, stepEl(x, i)])),
    nx.length && ed ? h('div', { class: 'tk-next' },
      h('div', { class: 'small muted' }, 'الخطوة الجاية'),
      h('button', { class: 'btn primary block', onclick: () => moveForm(o, nx[0][1], nx[0][2], { prefill: nx[0][3] != null }) }, icon('bolt'), nx[0][0]),
      nx.length > 1 ? h('div', { class: 'tk-more' }, nx.slice(1, 4).map(([l, k, sid, n]) => h('button', { class: 'link-btn', onclick: () => moveForm(o, k, sid, { prefill: n != null }) }, icon('chevL'), l))) : null) : null,
    o.status !== 'cancelled' && isDone(o) ? h('div', { class: 'alert info', style: { marginTop: '12px' } }, icon('check'), 'الطلبية مكتملة') : null);
}
export function movePicker(o) {
  const sew = sewId();
  const fins = finishTypes().filter(f => (o.lines || []).some(l => (l.stages || []).includes(f.id)));
  const it = (label, k, st) => [label, MOVE_KIND[k].icon, () => moveForm(o, k, st)];
  menuSheet('تسجيل حركة', null, [
    ['الخياطة', [it('إرسال قماش وكلف لمشغل', 'mat_out', sew), it('استلام قطع من الخياطة', 'recv', sew)]],
    ...fins.map(f => ['ال' + f.name, [it('إرسال قطع لل' + f.name, 'send', f.id), it('استلام قطع من ال' + f.name, 'recv', f.id)]]),
    ['التسليم', [it('تسليم لل' + (o.kind === 'pro' ? 'جهة' : 'مدرسة'), 'deliver', null), it('مرتجع أو تبديل مقاس من ' + (o.kind === 'pro' ? 'الجهة' : 'المدرسة'), 'creturn', null)]],
    ['غير ذلك', [it('إرجاع قطع معيبة لمشغل', 'rework', null), it('مرتجع مواد من مشغل', 'mat_back', null)]],
  ]);
}
function flowOf(L) {
  const T = L.tot;
  const steps = [['عند الخياطة', T.atSew, '']];
  if (L.stages.length > 1) steps.push(['عندنا', T.atUs, '']);
  L.stages.slice(1).forEach(st => steps.push(['عند ال' + wtName(st), T.atFin[st] || 0, '']));
  steps.push(['جاهز', T.ready, 'on'], ['مسلّم', T.delivered, 'ok']);
  const out = [];
  steps.forEach(([l, v, cls], i) => { if (i) out.push(h('span', { class: 'ar' }, '←')); out.push(h('div', { class: 'st ' + (v ? cls : '') }, h('b', { class: 'num' }, fmt(v)), h('span', null, l))); });
  return h('div', { class: 'flow' }, out);
}
function piecesView(o, c) {
  if (!c.lines.length) return h('div', { class: 'card' }, empty('shirt', 'ما في قطع بالطلبية', null));
  return h('div', { class: 'stack' }, c.lines.map(L => {
    const open = openLines.has(L.line.id);
    const body = h('div', { class: 'card lcard' },
      h('div', { class: 'lcard-h' }, colorDot(L.line.color_id), h('b', null, lineLabel(L.line)), h('span', { class: 'small muted num' }, fmt(L.tot.ordered) + ' قطعة')),
      flowOf(L),
      h('button', { class: 'link-btn', onclick() { open ? openLines.delete(L.line.id) : openLines.add(L.line.id); const nb = piecesView(o, orderCalc(get('orders', o.id))); body.closest('.stack').replaceWith(nb); } }, icon(open ? 'chevR' : 'chevL'), open ? 'إخفاء التفاصيل' : 'التفاصيل حسب المقاس'),
      open ? sizesTable(L) : null,
      open && (L.line.design || L.line.image) ? h('div', { class: 'small' }, 'التصميم: ', L.line.design || '', L.line.image ? h('img', { src: L.line.image, style: { display: 'block', maxWidth: '140px', marginTop: '6px', borderRadius: '10px' } }) : null) : null);
    return body;
  }));
}
function sizesTable(L) {
  const fins = L.stages.slice(1);
  const head = ['المقاس', 'المطلوب', 'عند الخياطة', ...(fins.length ? ['عندنا'] : []), ...fins.map(f => 'عند ال' + wtName(f)), 'جاهز', 'مسلّم', 'المتبقي'];
  const rows = Object.keys(L.per).map(s => {
    const p = L.per[s];
    const atUs = p.atUs.reduce((a, b) => a + Math.max(0, b), 0);
    return [h('b', null, s === '-' ? 'العدد' : s), zero(p.ordered), zero(Math.max(0, p.atWs[0])), ...(fins.length ? [zero(atUs)] : []), ...fins.map(f => zero(p.fin[f] || 0)), h('span', { class: 'hi' }, fmt(Math.max(0, p.ready))), zero(p.del), zero(Math.max(0, p.ordered - p.del))];
  });
  return table(head, rows, { numCols: head.map((_, i) => i).filter(i => i > 0) });
}
function moveSummary(m) {
  if (m.kind === 'mat_out' || m.kind === 'mat_back') return (m.lines || []).map(l => `${itemLabel(l.item_id)} ${fmt(l.qty)}${l.source === 'external' ? ' (خارجي)' : ''}`).join(' · ');
  const o = get('orders', m.order_id);
  return (m.lines || []).map(l => { const line = (o?.lines || []).find(x => x.id === l.line_id); return `${line ? ptName(line.piece_type_id) : '؟'} ${fmt(sumObj(l.sizes))}`; }).join(' · ');
}
function movesView(o) {
  const ms = orderMoves(o.id);
  if (!ms.length) return h('div', { class: 'card' }, empty('layers', 'ما في حركات بعد', 'ابدأ بـ «تسجيل حركة» ← إرسال قماش لمشغل الخياطة'));
  return h('div', { class: 'card list' }, ms.map(m => {
    const K = MOVE_KIND[m.kind];
    const stg = m.stage_id && !['mat_out', 'deliver', 'creturn'].includes(m.kind) && m.stage_id !== sewId() ? ' · ' + wtName(m.stage_id) : '';
    return row({ onclick: () => moveDetail(m), dim: m.cancelled, av: avatar(K.icon, K.color),
      title: K.short + stg + (m.cancelled ? ' (ملغاة)' : ''), sub: [m.workshop_id ? wsName(m.workshop_id) : m.person, moveSummary(m)].filter(Boolean).join(' · '), end: h('span', { class: 'small muted' }, fdate(m.date)) });
  }));
}
function matsView(o, c) {
  const mats = orderMaterials(o);
  if (!mats.length) return h('div', { class: 'card' }, empty('roll', 'ما انبعتت مواد لهاي الطلبية', null));
  const pieces = c.tot.recvSew;
  return h('div', null, h('div', { class: 'card list' }, mats.map(m => {
    const it = get('items', m.item_id);
    return row({ av: avatar(it?.cat === 'fabric' ? 'roll' : 'button'), title: itemLabel(it),
      sub: [m.stock ? `مخزون ${fmt(m.stock)}` : null, m.external ? `خارجي ${fmt(m.external)}` : null, m.back ? `رجع ${fmt(m.back)}` : null, pieces && it?.cat === 'fabric' ? `${fmt(round(m.used / pieces))} للقطعة` : null].filter(Boolean).join(' · '),
      end: h('b', { class: 'num' }, `${fmt(m.used)} ${it?.unit || ''}`) });
  })), h('div', { class: 'small muted', style: { margin: '10px 4px' } }, `الرقم = المستهلك (المرسل − المرتجع). القطع المستلمة من الخياطة: ${fmt(pieces)}`));
}
// نسخ الطلبية بنفس القطع والمقاسات لموسم جديد
function duplicateOrder(o) {
  const lines = (o.lines || []).map(l => ({ ...JSON.parse(JSON.stringify(l)), id: uid().slice(0, 8) }));
  return orderForm(o.kind, { customer_id: o.customer_id, season: defaultSeason(o.kind), notes: '', lines });
}
function orderMore(o) {
  const s = sheet({ title: 'خيارات الطلبية', small: true, body: h('div', { class: 'stack', style: { gap: '8px' } },
    o.status === 'closed' || o.status === 'cancelled'
      ? btn('إعادة فتح الطلبية', 'refresh', guard(async () => { await update('orders', o.id, { status: 'open' }); s.close(); toast('تم'); }))
      : btn('إغلاق كمكتملة', 'check', guard(async () => { if (await ask('إغلاق الطلبية كمكتملة حتى لو في قطع متبقية؟')) { await update('orders', o.id, { status: 'closed' }); s.close(); toast('تم'); } })),
    o.status !== 'cancelled' ? btn('إلغاء الطلبية', 'x', guard(async () => { if (await ask('إلغاء الطلبية؟ الحركات بتضل محفوظة.', { danger: true, ok: 'إلغاء' })) { await update('orders', o.id, { status: 'cancelled' }); s.close(); toast('تم الإلغاء'); } }), 'danger') : null,
    btn(o.archived ? 'إرجاع من الأرشيف' : 'أرشفة', 'archive', guard(async () => { await update('orders', o.id, { archived: !o.archived }); s.close(); toast('تم'); }))) });
}
function orderDoc(o) {
  const c = orderCalc(o);
  return {
    title: 'ملخص طلبية', no: orderNo(o), date: today(), partyLabel: ORDER_KIND[o.kind].custLabel, party: partyName(o.customer_id),
    meta: [['الموسم', o.season || '—'], ['موعد التسليم', fdate(o.due)]],
    head: ['القطعة', 'المقاسات', 'المطلوب', 'مسلّم', 'جاهز', 'المتبقي'], numCols: [2, 3, 4, 5],
    rows: c.lines.map(L => [lineLabel(L.line), sizesText(L.line.sizes), fmt(L.tot.ordered), fmt(L.tot.delivered), fmt(L.tot.ready), fmt(Math.max(0, L.tot.ordered - L.tot.delivered))]),
    foot: ['المجموع', '', fmt(c.tot.ordered), fmt(c.tot.delivered), fmt(c.tot.ready), fmt(Math.max(0, c.tot.ordered - c.tot.delivered))],
    notes: o.notes, sigs: ['المحاسب', 'المدير'],
  };
}

// ===================== نموذج الحركة =====================
export function moveForm(o, kind, stageId, opts = {}) {
  const sew = sewId();
  const K = MOVE_KIND[kind];
  const toCust = kind === 'deliver' || kind === 'creturn';
  const st = { kind, stage_id: stageId ?? null, workshop_id: null, date: today(), person: '', notes: '', pieces: {}, mats: [] };
  const fins = finishTypes();
  const usedFins = () => fins.filter(f => (o.lines || []).some(l => (l.stages || []).includes(f.id)));
  if (kind === 'rework' && !st.stage_id) st.stage_id = sew;
  if (kind === 'mat_out') { st.stage_id = sew; st.mats = [{ item_id: null, source: 'stock', qty: 0, rolls: [] }]; }
  if (kind === 'mat_back') st.mats = [];
  // المشغل الافتراضي: نفس المشغل اللي اشتغل على هاي المرحلة بهاي الطلبية
  const guessWs = () => {
    const ms = orderMoves(o.id).filter(m => !m.cancelled && m.workshop_id);
    const hit = kind === 'recv' && st.stage_id === sew ? ms.find(m => m.kind === 'mat_out') : ms.find(m => m.stage_id === st.stage_id && (m.kind === 'send' || m.kind === 'recv'));
    if (hit) return hit.workshop_id;
    const list = active('workshops').filter(w => (w.types || []).includes(st.stage_id));
    return list.length === 1 ? list[0].id : null;
  };
  if (!toCust && kind !== 'mat_back') st.workshop_id = guessWs();
  const body = h('div', { class: 'form' });
  const draw = () => {
    body.innerHTML = '';
    const cur = get('orders', o.id); o = cur;
    const c = orderCalc(cur);
    const stageChoices = kind === 'recv' || kind === 'rework' ? [{ id: sew, name: 'الخياطة' }, ...usedFins()] : kind === 'send' ? usedFins() : [];
    if (stageChoices.length > 1) body.append(field('المرحلة', h('div', { class: 'pick' }, stageChoices.map(sc => h('button', { type: 'button', class: st.stage_id === sc.id ? 'on' : '', onclick() { st.stage_id = sc.id; st.workshop_id = guessWs(); st.pieces = {}; draw(); } }, sc.name)))));
    if (!toCust) {
      const typeFilter = kind === 'mat_out' || kind === 'mat_back' ? null : st.stage_id;
      body.append(field('المشغل', wsCombo(typeFilter, st.workshop_id, v => { st.workshop_id = v; })));
    }
    if (kind === 'mat_out') body.append(field('القماش والكلف', matLines({ lines: st.mats, mode: 'out', external: true })));
    else if (kind === 'mat_back') {
      const sent = [...new Set(orderMoves(cur.id).filter(m => !m.cancelled && m.kind === 'mat_out').flatMap(m => (m.lines || []).filter(l => l.source !== 'external').map(l => l.item_id)))];
      if (!sent.length) body.append(h('div', { class: 'alert warn' }, icon('alert'), 'ما انبعت مواد من المخزون لهاي الطلبية.'));
      else body.append(field('المواد الراجعة', matLines({ lines: st.mats, mode: 'back', allowedItems: sent })));
    } else {
      const relevant = c.lines.filter(L => toCust || st.stage_id === sew ? true : L.stages.includes(st.stage_id));
      if (kind === 'send' && !st.stage_id) body.append(h('div', { class: 'alert warn' }, icon('alert'), 'ما في قطع محتاجة تطريز أو طباعة. حددها من تعديل الطلبية.'));
      else if (!relevant.length) body.append(h('div', { class: 'alert warn' }, icon('alert'), 'ما في قطع بهاي المرحلة.'));
      if (kind === 'creturn') body.append(h('div', { class: 'alert info' }, icon('info'), 'سجّل القطع اللي رجعت. للتبديل: سجّل المرتجع هون، وبعدها سلّم المقاس الجديد من «تسليم».'));
      const lbl = { recv: 'باقي عند المشغل', send: 'جاهز للإرسال', deliver: 'جاهز للتسليم', rework: 'متاح', creturn: 'مسلّم' }[kind];
      if (opts.prefill && !st._pre) { st._pre = true; relevant.forEach(L => { const av = availFor(L, kind, toCust ? null : st.stage_id); if (sumObj(av) > 0) st.pieces[L.line.id] = { ...av }; }); }
      relevant.forEach(L => {
        const av = availFor(L, kind, toCust ? null : st.stage_id);
        const tot = sumObj(av);
        body.append(h('div', { class: 'lbox' },
          h('div', { class: 'lbox-h' }, colorDot(L.line.color_id), h('b', null, lineLabel(L.line)),
            tot > 0 ? h('button', { type: 'button', class: 'btn soft sm', onclick() { st.pieces[L.line.id] = { ...av }; draw(); } }, `الكل (${fmt(tot)})`) : h('span', { class: 'small muted' }, `${lbl}: 0`)),
          sizeGrid({ sizes: moveSizes(L), value: st.pieces[L.line.id] || {}, avail: av, onChange: v => (st.pieces[L.line.id] = v) })));
      });
      if (relevant.length) body.append(h('div', { class: 'small muted' }, `الرقم الأخضر = ${lbl}`));
      if (kind === 'recv') body.append(h('button', { type: 'button', class: 'link-btn', onclick: guard(async () => { await addUnexpected(cur); draw(); }) }, icon('plus'), 'استلمت قطعة مش بالطلبية؟'));
    }
    body.append(more('التاريخ والاسم والملاحظات',
      h('div', { class: 'two' },
        field('التاريخ', input({ type: 'date', value: st.date, onchange(e) { st.date = e.target.value; } })),
        field(toCust ? 'اسم المستلم' : kind === 'recv' || kind === 'mat_back' ? 'اسم المسلّم' : 'اسم المستلم', input({ value: st.person, oninput(e) { st.person = e.target.value; } }))),
      field('ملاحظات', h('textarea', { class: 'inp', value: st.notes, oninput(e) { st.notes = e.target.value; } }))));
  };
  draw();
  const title = K.label + (st.stage_id && ['send', 'recv'].includes(kind) && st.stage_id !== sew ? ' (' + wtName(st.stage_id) + ')' : '');
  return formSheet(title, body, async () => {
    const cur = get('orders', o.id);
    if (!toCust && kind !== 'mat_back' && !st.workshop_id) throw new Error('اختار المشغل');
    let lines;
    if (kind === 'mat_out' || kind === 'mat_back') {
      lines = st.mats.filter(l => l.item_id).map(l => ({ item_id: l.item_id, source: l.source || 'stock', supplier: l.supplier || null, qty: round(+l.qty || 0), rolls: (l.rolls || []).filter(r => +r.qty).map(r => ({ roll_id: r.roll_id, qty: +r.qty })) }));
      lines.forEach(l => { if (l.rolls.length) l.qty = round(l.rolls.reduce((a, r) => a + r.qty, 0)); });
      if (!lines.length || !lines.some(l => l.qty > 0)) throw new Error('أضف المواد والكميات');
      if (kind === 'mat_out' && !(await checkOut(lines))) return null;
    } else {
      const c = orderCalc(cur);
      lines = Object.entries(st.pieces).map(([line_id, sizes]) => ({ line_id, sizes: cleanSizes(sizes) })).filter(l => sumObj(l.sizes) > 0);
      if (!lines.length) throw new Error('اكتب عدد القطع');
      const over = [];
      for (const l of lines) {
        const L = c.lines.find(x => x.line.id === l.line_id); if (!L) continue;
        const av = availFor(L, kind, toCust ? null : st.stage_id);
        for (const [s, q] of Object.entries(l.sizes)) if (q > (av[s] || 0)) over.push(`${lineLabel(L.line)} مقاس ${s === '-' ? '' : s}: ${fmt(q)} والمتاح ${fmt(av[s] || 0)}`);
      }
      if (over.length) {
        if (kind === 'recv') { if (!(await ask('استلمت أكثر من المتوقع:\n' + over.join('\n') + '\n\nتكمل؟', { title: 'تنبيه', ok: 'كمّل' }))) return null; }
        else throw new Error('الكمية أكبر من المتاح: ' + over[0]);
      }
    }
    const mv = await insert('order_moves', { no: nextNo('order_moves'), order_id: cur.id, kind, stage_id: toCust ? null : st.stage_id, workshop_id: toCust ? null : st.workshop_id, date: st.date, person: st.person, notes: st.notes, cancelled: false, lines });
    if (kind === 'mat_out') await stockOut(lines, { kind: 'to_workshop', ref_table: 'order_moves', ref_id: mv.id, date: st.date });
    if (kind === 'mat_back') await stockBack(lines, { kind: 'return', ref_table: 'order_moves', ref_id: mv.id, date: st.date, note: 'بواقي من ' + wsName(st.workshop_id) });
    toast('تم التسجيل');
    setTimeout(() => moveDetail(get('order_moves', mv.id)), 250);
    return mv.id;
  }, { wide: true });
}
// المقاسات اللي إلها علاقة بالسطر بس (مطلوبة أو عليها حركة) بترتيب مجموعة المقاسات
function moveSizes(L) {
  const grp = ptSizes(L.line.piece_type_id), keys = Object.keys(L.per);
  if (!keys.length) return grp;
  return [...grp.filter(s => keys.includes(s)), ...keys.filter(s => !grp.includes(s))];
}
async function addUnexpected(o) {
  const l = { id: uid().slice(0, 8), piece_type_id: null, config: null, color_id: null, sizes: {}, stages: [], design: '' };
  const box = lineEditor(o.kind, l, () => {}, (o.lines || []).length);
  const id = await formSheet('قطعة مش بالطلبية', h('div', { class: 'form' }, h('div', { class: 'alert info' }, icon('info'), 'رح تنضاف للطلبية بكمية مطلوبة صفر، وبعدها بتسجل استلامها.'), box), async () => {
    if (!l.piece_type_id) throw new Error('اختار نوع القطعة');
    await update('orders', o.id, { lines: [...(o.lines || []), { ...l, sizes: {} }] });
    return l.id;
  });
  return id;
}
export function moveDetail(m) {
  if (!m) return;
  const o = get('orders', m.order_id);
  const K = MOVE_KIND[m.kind];
  const spec = moveDoc(m);
  const ed = can(secOf(o?.kind), 'edit');
  const s = sheet({
    title: `${K.label} #${m.no}`, wide: true,
    body: h('div', { class: 'stack' },
      m.cancelled ? h('div', { class: 'alert bad' }, icon('x'), 'هاي الحركة ملغاة') : null,
      h('dl', { class: 'kv' }, h('dt', null, 'الطلبية'), h('dd', null, `${orderNo(o)} · ${partyName(o?.customer_id)}`), m.workshop_id ? [h('dt', null, 'المشغل'), h('dd', null, wsName(m.workshop_id))] : null,
        h('dt', null, 'التاريخ'), h('dd', null, fdate(m.date)), m.person ? [h('dt', null, 'الاسم'), h('dd', null, m.person)] : null, m.created_by && userName(m.created_by) ? [h('dt', null, 'سجّلها'), h('dd', null, userName(m.created_by))] : null),
      table(spec.head, spec.rows, { numCols: spec.numCols, foot: spec.foot }),
      m.notes ? h('div', { class: 'small' }, 'ملاحظات: ', m.notes) : null),
    actions: [
      ed && !m.cancelled ? h('button', { class: 'btn danger', onclick: guard(async () => {
        if (!['mat_out', 'mat_back'].includes(m.kind) && o && cancelBreaks(o, m.id)) { toast('في حركات بعدها معتمدة عليها (مثلاً انبعتت أو تسلّمت). الغِ الأحدث أولاً.', 'warn'); return; }
        if (!(await ask('إلغاء الحركة؟' + (['mat_out', 'mat_back'].includes(m.kind) ? ' الكميات بترجع للمخزون كما كانت.' : ''), { danger: true, ok: 'إلغاء الحركة' }))) return;
        await update('order_moves', m.id, { cancelled: true });
        if (['mat_out', 'mat_back'].includes(m.kind)) await reverseStock(m.id);
        s.close(); toast('تم الإلغاء');
      }) }, icon('x'), 'إلغاء الحركة') : null,
      h('button', { class: 'btn primary', onclick() { s.close(); docPreview(spec); } }, icon('printer'), 'طباعة / مشاركة'),
    ],
  });
}
const DOC_TITLE = { mat_out: 'سند إرسال مواد', mat_back: 'سند مرتجع مواد', recv: 'سند استلام قطع', send: 'سند إرسال قطع', rework: 'سند إرجاع لإعادة العمل', deliver: 'سند تسليم', creturn: 'سند مرتجع من الزبون' };
function moveDoc(m) {
  const o = get('orders', m.order_id) || {};
  const K = ORDER_KIND[o.kind] || ORDER_KIND.school;
  const base = { title: DOC_TITLE[m.kind] + (m.stage_id && ['send', 'recv', 'rework'].includes(m.kind) ? ' - ' + wtName(m.stage_id) : ''), no: m.no, date: m.date, notes: m.notes };
  const meta = [['الطلبية', `${orderNo(o)} · ${partyName(o.customer_id)}`]];
  if (m.person) meta.push(['الاسم', m.person]);
  if (m.kind === 'mat_out' || m.kind === 'mat_back') {
    return { ...base, partyLabel: 'المشغل', party: wsName(m.workshop_id), meta, head: ['#', 'الصنف', 'الكمية', 'الوحدة', 'المصدر / الأثواب'], numCols: [0, 2],
      rows: (m.lines || []).map((l, i) => { const it = get('items', l.item_id); return [i + 1, itemLabel(it), fmt(l.qty), it?.unit || '', l.source === 'external' ? 'شراء خارجي' + (l.supplier ? ' - ' + l.supplier : '') : (l.rolls || []).map(r => '#' + (get('rolls', r.roll_id)?.code ?? '') + ' (' + fmt(r.qty) + ')').join('، ') || 'مخزون']; }) };
  }
  const rows = (m.lines || []).map((l, i) => { const line = (o.lines || []).find(x => x.id === l.line_id) || {}; return [i + 1, lineLabel(line), sizesText(l.sizes), fmt(sumObj(l.sizes))]; });
  const total = (m.lines || []).reduce((a, l) => a + sumObj(l.sizes), 0);
  const spec = { ...base, meta, head: ['#', 'القطعة', 'المقاسات', 'العدد'], numCols: [0, 3], rows, foot: ['', 'المجموع', '', fmt(total)] };
  if (m.kind === 'deliver' || m.kind === 'creturn') { spec.partyLabel = K.custLabel; spec.party = partyName(o.customer_id); spec.meta = [['الطلبية', orderNo(o)], ...(m.person ? [['المستلم', m.person]] : [])]; }
  else { spec.partyLabel = 'المشغل'; spec.party = wsName(m.workshop_id); }
  if (m.kind === 'send') {
    const designs = (m.lines || []).map(l => (o.lines || []).find(x => x.id === l.line_id)).filter(x => x && (x.design || x.image));
    if (designs.length) spec.notes = [m.notes, ...designs.map(x => `${lineLabel(x)}: ${x.design || ''}`)].filter(Boolean).join('\n');
    spec.image = designs.find(x => x.image)?.image || get('parties', o.customer_id)?.logo || null;
  }
  return spec;
}

// ===================== عروض الأسعار =====================
const qst = { st: 'open', q: '' };
export function renderQuotes(root) {
  const ed = can('quotes', 'edit');
  const list = all('quotes').filter(q => !q.archived);
  root.append(pageHead({ title: 'عروض الأسعار', ic: 'quote', actions: ed ? [btn('عرض جديد', 'plus', () => quoteForm(), 'primary')] : [] }));
  const isOpen = q => ['مسودة', 'مرسل'].includes(quoteStatus(q)[0]);
  const grp = { open: isOpen, closed: q => !isOpen(q) };
  root.append(segTabs([['open', 'قيد المتابعة', list.filter(grp.open).length], ['closed', 'منتهية', list.filter(grp.closed).length]], qst.st, k => { qst.st = k; root.innerHTML = ''; renderQuotes(root); }));
  root.append(h('div', { class: 'toolbar' }, searchBox(qst.q, 'ابحث بالاسم أو الرقم…', v => { qst.q = v; draw(); })));
  const box = h('div'); root.append(box);
  const draw = () => {
    box.innerHTML = '';
    const rows = list.filter(q => grp[qst.st](q) && (!qst.q || match(`${q.no} ${partyName(q.customer_id)}`, qst.q))).sort((a, b) => b.no - a.no);
    if (!rows.length) { box.append(h('div', { class: 'card' }, empty('quote', 'ما في عروض هون', null, ed && qst.st === 'open' ? btn('عرض جديد', 'plus', () => quoteForm(), 'primary') : null))); return; }
    box.append(h('div', { class: 'card list' }, rows.map(q => {
      const [l, c] = quoteStatus(q);
      return row({ href: '#quote-' + q.id, av: custAvatar(q.customer_id), title: partyName(q.customer_id), sub: `عرض #${q.no} · ${fdate(q.date)} · ${fmt(quoteTotal(q))}`, end: chip(l, c) });
    })));
  };
  draw();
}
export function quoteForm(q = {}) {
  const st = { kind: q.kind || 'school', customer_id: q.customer_id || null, date: q.date || today(), valid_days: q.valid_days ?? (settings().quote_valid_days || 15), terms: q.terms ?? (settings().quote_terms || ''), notes: q.notes || '', lines: JSON.parse(JSON.stringify(q.lines || [{ piece_type_id: null, config: null, color_id: null, sizes_text: '', qty: '', price: '' }])) };
  const body = h('div', { class: 'form' });
  const totEl = h('b', { class: 'num' });
  const updTot = () => { totEl.textContent = fmt(st.lines.reduce((a, l) => a + (+l.qty || 0) * (+l.price || 0), 0)); };
  const draw = () => {
    body.innerHTML = '';
    const K = ORDER_KIND[st.kind];
    body.append(
      field('القسم', h('div', { class: 'pick' }, [['school', 'مدرسي'], ['pro', 'مهني']].map(([v, l]) => h('button', { type: 'button', class: st.kind === v ? 'on' : '', onclick() { if (st.kind !== v) { st.kind = v; st.customer_id = null; draw(); } } }, l)))),
      field(K.custLabel, partyCombo(K.cust, st.customer_id, v => (st.customer_id = v))));
    const lb = h('div', { class: 'stack' });
    st.lines.forEach((l, i) => {
      const pt = get('piece_types', l.piece_type_id);
      const lt = h('b', { class: 'num' }, fmt((+l.qty || 0) * (+l.price || 0)));
      lb.append(h('div', { class: 'lbox' },
        h('div', { class: 'lbox-h' }, h('span', { class: 'chip acc' }, String(i + 1)), h('b', null, pt ? lineLabel(l) : 'بند'), h('button', { type: 'button', class: 'icon-btn sm', onclick() { st.lines.splice(i, 1); draw(); } }, icon('trash'))),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,200px),1fr))', gap: '10px' } },
          field('نوع القطعة', ptCombo(st.kind, l.piece_type_id, v => { l.piece_type_id = v; l.config = null; const np = get('piece_types', v); if (np?.price && !(+l.price)) l.price = np.price; draw(); })),
          field('اللون', colorCombo(l.color_id, v => (l.color_id = v)))),
        pt && (pt.configs || []).length ? field('التشكيلة', select([{ v: '', l: 'بدون' }, ...pt.configs.map(c => ({ v: c, l: c }))], l.config || '', v => (l.config = v || null))) : null,
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,130px),1fr))', gap: '10px' } },
          field('المقاسات', input({ value: l.sizes_text || '', placeholder: 'مثال: 6 - 16', oninput(e) { l.sizes_text = e.target.value; } })),
          field('الكمية', numInput({ value: l.qty, oninput(e) { l.qty = e.target.value; lt.textContent = fmt((+l.qty || 0) * (+l.price || 0)); updTot(); } })),
          field('سعر القطعة', numInput({ value: l.price, oninput(e) { l.price = e.target.value; lt.textContent = fmt((+l.qty || 0) * (+l.price || 0)); updTot(); } }))),
        h('div', { class: 'small' }, 'المجموع: ', lt)));
    });
    lb.append(h('button', { type: 'button', class: 'btn soft block', onclick() { st.lines.push({ piece_type_id: null, config: null, color_id: null, sizes_text: '', qty: '', price: '' }); draw(); } }, icon('plus'), 'إضافة بند'));
    body.append(field('البنود', lb), h('div', { class: 'hero', style: { margin: 0, padding: '14px 16px' } }, h('span', { class: 'hl' }, 'المجموع الكلي'), h('b', { class: 'num', style: { fontSize: '20px' } }, totEl)),
      more('التاريخ والصلاحية والشروط',
        h('div', { class: 'two' }, field('التاريخ', input({ type: 'date', value: st.date, onchange(e) { st.date = e.target.value; } })), field('صالح لمدة (يوم)', numInput({ value: st.valid_days, oninput(e) { st.valid_days = +e.target.value || 0; } }))),
        field('الشروط', h('textarea', { class: 'inp', value: st.terms, oninput(e) { st.terms = e.target.value; } })),
        field('ملاحظات', h('textarea', { class: 'inp', value: st.notes, oninput(e) { st.notes = e.target.value; } }))));
    updTot();
  };
  draw();
  return formSheet(q.id ? `تعديل عرض #${q.no}` : 'عرض سعر جديد', body, async () => {
    if (!st.customer_id) throw new Error('اختار الزبون');
    const lines = st.lines.filter(l => l.piece_type_id).map(l => ({ ...l, qty: +l.qty || 0, price: +l.price || 0 }));
    if (!lines.length) throw new Error('أضف بند واحد على الأقل');
    const row = { kind: st.kind, customer_id: st.customer_id, date: st.date, valid_days: st.valid_days, terms: st.terms, notes: st.notes, lines };
    const saved = q.id ? await update('quotes', q.id, row) : await insert('quotes', { no: nextNo('quotes'), status: 'draft', order_id: null, ...row });
    toast('تم الحفظ'); if (!q.id) go('quote-' + saved.id);
    return saved.id;
  }, { wide: true });
}
function quoteDoc(q) {
  return {
    title: 'عرض سعر', no: q.no, date: q.date, partyLabel: q.kind === 'pro' ? 'السادة' : 'السادة / مدرسة', party: partyName(q.customer_id),
    meta: [['صالح لغاية', fdate(addDays(q.date, +q.valid_days || 0))]],
    head: ['#', 'الصنف', 'المقاسات', 'الكمية', 'السعر', 'المجموع'], numCols: [0, 3, 4, 5],
    rows: (q.lines || []).map((l, i) => [i + 1, lineLabel(l), l.sizes_text || '—', fmt(l.qty), fmt(l.price), fmt(l.qty * l.price)]),
    total: 'المجموع الكلي: ' + fmt(quoteTotal(q)), notes: q.notes, terms: q.terms, sigs: ['الختم والتوقيع', 'اعتماد الزبون'],
  };
}
export function renderQuote(root, id) {
  const q = get('quotes', id);
  if (!q) { root.append(empty('quote', 'غير موجود', null)); return; }
  const ed = can('quotes', 'edit');
  const [l, c] = quoteStatus(q);
  const primary = q.order_id ? btn('فتح الطلبية', 'eye', () => go('order-' + q.order_id), 'primary') : ed ? btn('تحويل لطلبية', 'swap', guard(() => convertQuote(q)), 'primary') : null;
  const menu = [['طباعة / مشاركة', 'printer', () => docPreview(quoteDoc(q))]];
  if (ed) {
    menu.push(['تعديل العرض', 'edit', () => quoteForm(q)]);
    if (!q.order_id) [['sent', 'تم إرسال العرض', 'send'], ['accepted', 'الزبون وافق', 'check'], ['rejected', 'الزبون رفض', 'x']].forEach(([k, t, ic]) => { if (q.status !== k) menu.push([t, ic, guard(async () => { await update('quotes', q.id, { status: k }); toast('تم'); })]); });
  }
  root.append(pageHead({ title: partyName(q.customer_id), sub: `عرض سعر #${q.no} · ${q.kind === 'pro' ? 'مهني' : 'مدرسي'}`, ic: 'quote', img: get('parties', q.customer_id)?.logo, actions: primary ? [primary] : [], menu }));
  root.append(h('div', { class: 'hero' },
    h('div', null, h('div', { class: 'hv num' }, fmt(quoteTotal(q))), h('div', { class: 'hl' }, 'المجموع الكلي')),
    h('div', { class: 'hs' }, chip(l, c), h('span', null, 'صالح لغاية ', fdate(addDays(q.date, +q.valid_days || 0))))));
  root.append(h('div', { class: 'card list' }, (q.lines || []).map(x => row({ av: avatar('shirt'), title: lineLabel(x), sub: `${x.sizes_text ? 'مقاسات ' + x.sizes_text + ' · ' : ''}${fmt(x.qty)} قطعة × ${fmt(x.price)}`, end: h('b', { class: 'num' }, fmt(x.qty * x.price)) }))));
  if (q.terms) root.append(h('div', { class: 'small muted', style: { margin: '14px 4px', whiteSpace: 'pre-wrap' } }, 'الشروط: ', q.terms));
}
async function convertQuote(q) {
  if (!(await ask('رح تنفتح طلبية جديدة بنفس البنود، وبعدها بتوزع الكميات على المقاسات. نكمل؟', { ok: 'تحويل' }))) return;
  const lines = (q.lines || []).map(l => {
    const sizes = ptSizes(l.piece_type_id);
    return { id: uid().slice(0, 8), piece_type_id: l.piece_type_id, config: l.config || null, color_id: l.color_id || null, sizes: sizes.length ? {} : { '-': +l.qty || 0 }, stages: [], design: l.sizes_text ? 'المقاسات حسب العرض: ' + l.sizes_text + ' — الكمية ' + fmt(l.qty) : '' };
  });
  const o = await insert('orders', { no: nextNo('orders', x => x.kind === q.kind), kind: q.kind, customer_id: q.customer_id, season: defaultSeason(q.kind), date: today(), due: null, status: 'open', notes: 'من عرض السعر #' + q.no, quote_id: q.id, lines });
  await update('quotes', q.id, { status: 'accepted', order_id: o.id });
  toast('تم إنشاء الطلبية — وزّع الكميات على المقاسات');
  go('order-' + o.id);
  setTimeout(() => orderForm(q.kind, get('orders', o.id)), 400);
}
