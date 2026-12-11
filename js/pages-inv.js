// المخزون (قماش + كلف + أثواب) والمبيعات للتجار
import { h, icon, sheet, field, input, numInput, select, toast, ask, askText, more, empty, chip, fmt, round, today, fdate, match, sumObj } from './core.js';
import { S, all, active, get, insert, insertMany, update, nextNo, uid } from './db.js';
import { itemLabel, itemQty, itemRolls, rollQty, rollState, isLow, autoAlloc, nextRollCode, partyName, STOCK_KIND, SALE_STATUS, colorName } from './logic.js';
import { pageHead, btn, guard, can, go, docPreview, table, menuSheet, segTabs, searchBox, row, avatar } from './ui.js';
import { itemForm, itemCombo, partyCombo, colorDot, formSheet } from './forms.js';

// ===================== أدوات حركة المخزون =====================
export async function stockOut(lines, { kind, ref_table, ref_id, date, note }) {
  const rows = [];
  for (const l of lines) {
    if (l.source === 'external') continue;
    const it = get('items', l.item_id);
    if (it?.cat === 'fabric') for (const r of l.rolls || []) { if (+r.qty) rows.push({ date, item_id: l.item_id, roll_id: r.roll_id, qty: -round(r.qty), kind, ref_table, ref_id, note }); }
    else if (+l.qty) rows.push({ date, item_id: l.item_id, roll_id: null, qty: -round(l.qty), kind, ref_table, ref_id, note });
  }
  return insertMany('stock_moves', rows);
}
export async function stockBack(lines, { kind, ref_table, ref_id, date, note }) {
  const rows = [];
  for (const l of lines) {
    const it = get('items', l.item_id);
    if (it?.cat === 'fabric') {
      for (const r of l.rolls || []) {
        if (!+r.qty) continue;
        let rollId = r.roll_id;
        if (!rollId) { const nr = await insert('rolls', { code: nextRollCode(), item_id: l.item_id, qty: round(r.qty), supplier_id: null, date, notes: note || 'بواقي' }); rollId = nr.id; }
        rows.push({ date, item_id: l.item_id, roll_id: rollId, qty: round(r.qty), kind, ref_table, ref_id, note });
      }
    } else if (+l.qty) rows.push({ date, item_id: l.item_id, roll_id: null, qty: round(l.qty), kind, ref_table, ref_id, note });
  }
  return insertMany('stock_moves', rows);
}
export async function reverseStock(ref_id, note) {
  const ms = all('stock_moves').filter(m => m.ref_id === ref_id && m.kind !== 'reverse');
  const done = new Set(all('stock_moves').filter(m => m.kind === 'reverse' && m.ref_id === ref_id).map(m => m.note));
  const rows = ms.filter(m => !done.has('rev:' + m.id)).map(m => ({ date: today(), item_id: m.item_id, roll_id: m.roll_id, qty: -(+m.qty), kind: 'reverse', ref_table: m.ref_table, ref_id, note: 'rev:' + m.id }));
  return insertMany('stock_moves', rows);
}
// تحقق من توفر الكميات قبل الصرف
export async function checkOut(lines) {
  const needRoll = {}, needItem = {};
  for (const l of lines) {
    if (l.source === 'external') continue;
    const it = get('items', l.item_id); if (!it) throw new Error('اختار الصنف في كل سطر');
    if (it.cat === 'fabric') { if (!(l.rolls || []).some(r => +r.qty)) throw new Error('اختار الأثواب والكمية لـ ' + itemLabel(it)); for (const r of l.rolls) needRoll[r.roll_id] = (needRoll[r.roll_id] || 0) + (+r.qty || 0); }
    else { if (!(+l.qty > 0)) throw new Error('اكتب الكمية لـ ' + itemLabel(it)); needItem[it.id] = (needItem[it.id] || 0) + (+l.qty); }
  }
  for (const [rid, q] of Object.entries(needRoll)) { const left = rollQty(rid); if (q - left > 0.0001) throw new Error(`الثوب رقم ${get('rolls', rid)?.code} فيه ${fmt(left)} بس`); }
  const short = Object.entries(needItem).filter(([id, q]) => q - itemQty(id) > 0.0001);
  if (short.length) return ask(short.map(([id, q]) => `${itemLabel(id)}: المطلوب ${fmt(q)} والمتوفر ${fmt(itemQty(id))}`).join('\n') + '\n\nبدك تكمل والكمية تصير بالسالب؟', { ok: 'كمّل', danger: true, title: 'الكمية غير كافية' });
  return true;
}

// ===================== محرر أسطر المواد =====================
// mode: 'out' صرف (بيع/إرسال)، 'back' إرجاع للمخزون
export function matLines({ lines, mode = 'out', external = false, allowedItems = null }) {
  const box = h('div', { class: 'stack' });
  const draw = () => {
    box.innerHTML = '';
    lines.forEach((l, i) => box.append(lineBox(l, i)));
    box.append(h('button', { type: 'button', class: 'btn soft block', onclick() { lines.push({ item_id: null, source: 'stock', qty: 0, rolls: [] }); draw(); setTimeout(() => box.querySelectorAll('.combo input')[lines.length - 1]?.focus(), 50); } }, icon('plus'), lines.length ? 'إضافة صنف جانبي (كلف أو قماش)' : 'إضافة صنف'));
  };
  const lineBox = (l, i) => {
    const it = get('items', l.item_id);
    const inner = h('div', { class: 'stack', style: { gap: '10px' } });
    const drawInner = () => {
      inner.innerHTML = '';
      const it2 = get('items', l.item_id);
      if (!it2) return;
      if (external && mode === 'out') {
        inner.append(h('div', { class: 'pick' }, [['stock', 'من المخزون (ينخصم)'], ['external', 'شراء خارجي']].map(([v, t]) => h('button', { type: 'button', class: l.source === v ? 'on' : '', onclick() { l.source = v; l.rolls = []; drawInner(); } }, t))));
      }
      if (l.source === 'external') {
        const q = numInput({ value: l.qty || '', oninput() { l.qty = +q.value || 0; } });
        inner.append(h('div', { class: 'two', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(100%,160px),1fr))', gap: '10px' } },
          field(`الكمية (${it2.unit || ''})`, q), field('من وين انشرى', input({ value: l.supplier || '', placeholder: 'اسم المحل أو المورد', oninput(e) { l.supplier = e.target.value; } }))));
      } else if (it2.cat === 'fabric') {
        inner.append(mode === 'out' ? rollPicker(l, it2) : rollBack(l, it2));
      } else {
        const q = numInput({ value: l.qty || '', oninput() { l.qty = +q.value || 0; } });
        inner.append(field(`الكمية (${it2.unit || ''})`, q, { hint: mode === 'out' ? `المتوفر: ${fmt(itemQty(it2.id))} ${it2.unit || ''}` : null }));
      }
    };
    drawInner();
    const cb = allowedItems
      ? h('select', { class: 'inp', value: l.item_id || '', onchange(e) { l.item_id = e.target.value; l.rolls = []; l.qty = 0; drawInner(); } }, h('option', { value: '' }, 'اختر الصنف…'), allowedItems.map(id => h('option', { value: id }, itemLabel(id))))
      : itemCombo(l.item_id, v => { l.item_id = v; l.rolls = []; l.qty = 0; drawInner(); });
    return h('div', { class: 'lbox' },
      h('div', { class: 'lbox-h' }, h('span', { class: 'chip acc' }, String(i + 1)), h('b', null, it ? (it.cat === 'fabric' ? 'قماش' : 'كلف') : 'صنف'),
        h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': 'حذف السطر', onclick() { lines.splice(i, 1); draw(); } }, icon('trash'))),
      cb, inner);
  };
  draw();
  return box;
}
// اختيار الأثواب للصرف
function rollPicker(l, it) {
  l.rolls ||= [];
  const wrap = h('div', { class: 'stack', style: { gap: '8px' } });
  const tot = h('b', { class: 'num' });
  const want = numInput({ placeholder: 'الكمية المطلوبة' });
  const upd = () => { l.qty = round(l.rolls.reduce((a, r) => a + (+r.qty || 0), 0)); tot.textContent = `${fmt(l.qty)} ${it.unit}`; };
  const list = h('div', { class: 'list card', style: { boxShadow: 'none' } });
  const rolls = itemRolls(it.id, true);
  const drawList = () => {
    list.innerHTML = '';
    if (!rolls.length) { list.append(h('div', { class: 'empty', style: { padding: '14px' } }, 'ما في أثواب متوفرة من هذا الصنف')); return; }
    for (const r of rolls) {
      const cur = l.rolls.find(x => x.roll_id === r.id);
      const q = numInput({ value: cur?.qty || '', style: { maxWidth: '120px' }, oninput() { setQ(+q.value || 0); } });
      const full = h('input', { type: 'checkbox', checked: !!cur && Math.abs(cur.qty - r.left) < 0.0001, onchange() { setQ(full.checked ? r.left : 0); q.value = full.checked ? r.left : ''; } });
      function setQ(v) { const x = l.rolls.find(y => y.roll_id === r.id); if (v > 0) { if (x) x.qty = v; else l.rolls.push({ roll_id: r.id, qty: v }); } else l.rolls = l.rolls.filter(y => y.roll_id !== r.id); full.checked = Math.abs(v - r.left) < 0.0001; upd(); }
      list.append(h('div', { class: 'li', style: { padding: '9px 12px' } },
        h('label', { class: 'chk' }, full, h('span', null, 'كامل')),
        h('div', { class: 'lt' }, h('b', null, 'ثوب #' + r.code), h('span', null, `متبقي ${fmt(r.left)} ${it.unit} · ${fdate(r.date)}`)), q));
    }
  };
  drawList(); upd();
  return h('div', { class: 'stack', style: { gap: '8px' } },
    h('div', { class: 'row-g' }, h('div', { class: 'sp' }, want), h('button', { type: 'button', class: 'btn soft', onclick() { if (!(+want.value > 0)) { want.focus(); return; } l.rolls = autoAlloc(it.id, +want.value); drawList(); upd(); } }, 'توزيع تلقائي')),
    h('div', { class: 'small muted' }, 'التوزيع التلقائي بياخذ من الأثواب الأقدم أولاً، أو اختار بنفسك:'),
    list, h('div', { class: 'small' }, 'المجموع: ', tot));
}
// إرجاع قماش: لثوب موجود أو ثوب بواقي جديد
function rollBack(l, it) {
  l.rolls ||= [{ roll_id: '', qty: 0 }];
  const box = h('div', { class: 'stack', style: { gap: '8px' } });
  const opts = [{ v: '', l: '➕ ثوب جديد (بواقي)' }, ...itemRolls(it.id).map(r => ({ v: r.id, l: `ثوب #${r.code} (متبقي ${fmt(r.left)})` }))];
  const draw = () => {
    box.innerHTML = '';
    l.rolls.forEach((r, i) => {
      const q = numInput({ value: r.qty || '', placeholder: it.unit, oninput() { r.qty = +q.value || 0; l.qty = round(l.rolls.reduce((a, x) => a + (+x.qty || 0), 0)); } });
      box.append(h('div', { class: 'row-g' }, h('div', { class: 'sp' }, select(opts, r.roll_id, v => (r.roll_id = v))), h('div', { style: { width: '120px' } }, q),
        l.rolls.length > 1 ? h('button', { type: 'button', class: 'icon-btn sm', onclick() { l.rolls.splice(i, 1); draw(); } }, icon('x')) : null));
    });
    box.append(h('button', { type: 'button', class: 'btn ghost sm', onclick() { l.rolls.push({ roll_id: '', qty: 0 }); draw(); } }, icon('plus'), 'ثوب آخر'));
  };
  draw();
  return field(`الكمية الراجعة (${it.unit})`, box);
}

// ===================== صفحة المخزون =====================
const inv = { tab: 'fabric', q: '' };
export function renderInventory(root, sub) {
  const items = active('items');
  const fab = items.filter(i => i.cat === 'fabric'), acc = items.filter(i => i.cat === 'acc');
  const ed = can('inventory', 'edit');
  const addMenu = cat => ed ? [btn('إضافة', 'plus', () => menuSheet('إضافة للمخزون', [
    ['وارد / شراء (أثواب أو كلف)', 'inbox', () => purchaseForm()],
    ['صنف جديد', 'tag', guard(async () => { const id = await itemForm({}, { cat: cat || 'fabric' }); if (id) go('item-' + id); })],
    ['جرد صنف', 'layers', () => pickItem('جرد صنف', adjustForm)],
  ]), 'primary')] : [];
  // الصفحة الأولى: اختار قماش أو كلف
  if (!['fabric', 'acc', 'moves'].includes(sub)) {
    root.append(pageHead({ title: 'المخزون', ic: 'box', actions: addMenu() }));
    const lowN = l => l.filter(isLow).length;
    const card = (k, label, ic, list) => h('a', { class: 'btile wide', href: '#inventory-' + k, 'data-sec': 'inv' }, h('span', { class: 'ti' }, icon(ic)),
      h('div', null, h('b', null, label), h('span', { class: 'd' }, `${list.length} صنف`, lowN(list) ? h('em', null, ` · ${lowN(list)} قليل`) : null)), icon('chevL', 'go'));
    root.append(h('div', { class: 'big-tiles two' }, card('fabric', 'القماش', 'roll', fab), card('acc', 'الكلف', 'button', acc)));
    root.append(h('a', { class: 'link-row', href: '#inventory-moves' }, icon('layers'), 'سجل حركات المخزون', icon('chevL', 'go')));
    return;
  }
  inv.tab = sub;
  if (sub === 'moves') { root.append(pageHead({ title: 'حركات المخزون', ic: 'layers' })); root.append(movesList()); return; }
  root.append(pageHead({ title: sub === 'acc' ? 'الكلف' : 'القماش', ic: sub === 'acc' ? 'button' : 'roll', actions: addMenu(sub) }));
  root.append(h('div', { class: 'toolbar' }, searchBox(inv.q, 'ابحث بالاسم أو اللون…', v => { inv.q = v; drawList(); })));
  const listBox = h('div');
  root.append(listBox);
  const drawList = () => {
    listBox.innerHTML = '';
    const rows = (inv.tab === 'fabric' ? fab : acc).filter(i => !inv.q || match(itemLabel(i) + ' ' + (i.notes || ''), inv.q))
      .sort((a, b) => (isLow(b) - isLow(a)) || itemLabel(a).localeCompare(itemLabel(b), 'ar'));
    if (!rows.length) { listBox.append(h('div', { class: 'card' }, empty(inv.tab === 'fabric' ? 'roll' : 'button', 'ما في أصناف', inv.q ? 'جرّب كلمة بحث ثانية' : 'اضغط «إضافة» لتبدأ'))); return; }
    listBox.append(h('div', { class: 'card list' }, rows.map(i => {
      const qn = itemQty(i.id), low = isLow(i);
      const c = get('colors', i.color_id);
      return row({ href: '#item-' + i.id,
        av: h('div', { class: 'av', style: c ? { background: c.hex + '1f', color: ['#F4F4F4', '#D9C7A7'].includes(c.hex) ? '#8A91A2' : c.hex } : null }, icon(i.cat === 'fabric' ? 'roll' : 'button')),
        title: itemLabel(i), sub: i.cat === 'fabric' ? `${itemRolls(i.id, true).length} ثوب` : null,
        end: h('div', null, h('b', { class: 'num', style: { color: low || qn < 0 ? 'var(--bad)' : '' } }, fmt(qn)), h('span', { class: 'small muted' }, (i.unit || '') + (low ? ' · قليل' : ''))) });
    })));
  };
  drawList();
}
function movesList() {
  const ms = all('stock_moves').slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.created_at).localeCompare(String(a.created_at))).slice(0, 300);
  if (!ms.length) return h('div', { class: 'card' }, empty('layers', 'ما في حركات بعد', null));
  return h('div', { class: 'card list' }, ms.map(m => moveRow(m, true)));
}
function refText(m) {
  if (m.ref_table === 'sales') { const s = get('sales', m.ref_id); return s ? `بيع #${s.no} · ${partyName(s.trader_id)}` : ''; }
  if (m.ref_table === 'order_moves') { const om = get('order_moves', m.ref_id); const o = om && get('orders', om.order_id); return o ? `${o.kind === 'pro' ? 'هـ-' : 'م-'}${o.no} · ${partyName(o.customer_id)}` : ''; }
  return m.note && !String(m.note).startsWith('rev:') ? m.note : '';
}
function moveRow(m, withItem) {
  const pos = +m.qty > 0; const it = get('items', m.item_id); const r = m.roll_id && get('rolls', m.roll_id);
  const title = withItem ? itemLabel(it) : (STOCK_KIND[m.kind] || m.kind);
  const sub = [withItem ? STOCK_KIND[m.kind] : null, r ? 'ثوب #' + r.code : null, fdate(m.date), refText(m)].filter(Boolean).join(' · ');
  return row({ av: avatar(pos ? 'inbox' : 'send', pos ? 'var(--ok)' : 'var(--c-sal)', pos ? 'var(--ok-bg)' : 'var(--c-sal-bg)'), title, sub,
    end: h('b', { class: 'num', style: { color: pos ? 'var(--ok)' : 'var(--ink)' } }, (pos ? '+' : '') + fmt(m.qty)) });
}
function pickItem(title, then) {
  const s = sheet({ title, small: true, body: field('اختار الصنف', itemCombo(null, v => { if (v) { s.close(); setTimeout(() => then(get('items', v)), 200); } }, { autofocus: true })) });
}

// ---------- صفحة صنف ----------
const itab = { v: 'rolls' };
export function renderItem(root, id) {
  const it = get('items', id);
  if (!it) { root.append(empty('box', 'الصنف غير موجود', null)); return; }
  const ed = can('inventory', 'edit');
  const qn = itemQty(id), low = isLow(it);
  root.append(pageHead({ title: itemLabel(it), sub: (it.cat === 'fabric' ? 'قماش' : 'كلف') + (it.archived ? ' · مؤرشف' : ''),
    actions: ed ? [btn('وارد', 'inbox', () => purchaseForm(it.id), 'primary')] : [],
    menu: ed ? [['تعديل الصنف', 'edit', () => itemForm(it)], ['جرد / تسوية', 'layers', () => adjustForm(it)], [it.archived ? 'إرجاع من الأرشيف' : 'أرشفة الصنف', 'archive', guard(async () => {
      if (!it.archived && !(await ask('الصنف رح يختفي من القوائم والبحث، وحركاته بتضل محفوظة. متأكد؟', { ok: 'أرشفة' }))) return;
      await update('items', id, { archived: !it.archived }); toast('تم');
    })]] : [] }));
  const rolls = it.cat === 'fabric' ? itemRolls(id) : [];
  const avail = rolls.filter(r => r.left > 0.0001);
  root.append(h('div', { class: 'hero', style: low ? { background: 'var(--bad-bg)' } : null },
    h('div', null, h('div', { class: 'hv num', style: { color: low ? 'var(--bad)' : '' } }, fmt(qn), h('span', { style: { fontSize: '17px', fontWeight: '600', marginInlineStart: '6px' } }, it.unit || '')), h('div', { class: 'hl' }, 'الكمية المتوفرة')),
    h('div', { class: 'hs' }, it.cat === 'fabric' ? h('span', null, h('b', { class: 'num' }, avail.length), ' ثوب متوفر') : null, it.min_qty ? h('span', null, 'الحد الأدنى ', h('b', { class: 'num' }, fmt(it.min_qty))) : null, low ? chip('قربت تخلص', 'bad') : null)));
  const ms = all('stock_moves').filter(m => m.item_id === id).sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.created_at).localeCompare(String(a.created_at)));
  if (it.cat !== 'fabric') itab.v = 'moves';
  if (it.cat === 'fabric') root.append(segTabs([['rolls', 'الأثواب'], ['moves', 'الحركات']], itab.v, k => { itab.v = k; root.innerHTML = ''; renderItem(root, id); }));
  if (itab.v === 'rolls' && it.cat === 'fabric') {
    root.append(avail.length ? h('div', { class: 'card list' }, avail.map(r => {
      const [s, c] = rollState(r);
      return row({ av: avatar('roll'), title: 'ثوب #' + r.code, sub: `${fdate(r.date)}${r.supplier_id ? ' · ' + partyName(r.supplier_id) : r.notes ? ' · ' + r.notes : ''}`,
        end: h('div', null, h('b', { class: 'num' }, fmt(r.left)), h('span', { class: 'small muted' }, s === 'مفتوح' ? `من ${fmt(r.qty)}` : s)) });
    })) : h('div', { class: 'card' }, empty('roll', 'ما في أثواب متوفرة', null)));
  } else {
    root.append(ms.length ? h('div', { class: 'card list' }, ms.slice(0, 200).map(m => moveRow(m, false))) : h('div', { class: 'card' }, empty('layers', 'ما في حركات', null)));
  }
}
function stat(ic, val, label, color) {
  return h('div', { class: 'stat' }, h('div', { class: 'si' }, icon(ic)), h('div', { class: 'sv num', style: { color } }, val), h('div', { class: 'sl' }, label));
}

// ---------- وارد / شراء ----------
export function purchaseForm(itemId) {
  const st = { item_id: itemId || null, supplier_id: null, date: today(), n: 1, qtys: [''], qty: '', notes: '' };
  const box = h('div', { class: 'form' });
  const dt = input({ type: 'date', value: st.date, onchange() { st.date = dt.value; } });
  const notes = input({ placeholder: 'رقم الفاتورة أو ملاحظة', oninput() { st.notes = notes.value; } });
  const detail = h('div');
  const drawDetail = () => {
    detail.innerHTML = '';
    const it = get('items', st.item_id); if (!it) return;
    if (it.cat === 'fabric') {
      const n = numInput({ value: st.n, min: 1, step: 1, inputmode: 'numeric', style: { maxWidth: '110px' } });
      const same = numInput({ placeholder: `نفس ال${it.unit === 'يرد' ? 'طول' : 'وزن'} للكل` });
      const grid = h('div', { class: 'sz-grid' });
      const tot = h('b', { class: 'num' });
      const updTot = () => { tot.textContent = fmt(st.qtys.reduce((a, b) => a + (+b || 0), 0)) + ' ' + it.unit; };
      const drawGrid = () => {
        grid.innerHTML = '';
        st.qtys.forEach((v, i) => { const q = numInput({ value: v, placeholder: it.unit, oninput() { st.qtys[i] = q.value; updTot(); } }); grid.append(h('label', { class: 'sz-cell' }, h('span', { class: 'sz-k' }, 'ثوب ' + (i + 1)), q)); });
        updTot();
      };
      n.addEventListener('input', () => { const k = Math.max(1, Math.min(200, Math.floor(+n.value || 1))); st.n = k; st.qtys = Array.from({ length: k }, (_, i) => st.qtys[i] ?? ''); drawGrid(); });
      drawGrid();
      detail.append(h('div', { class: 'form' },
        h('div', { class: 'row-g', style: { alignItems: 'flex-end' } }, field('كم ثوب؟', n), h('div', { class: 'sp row-g' }, h('div', { class: 'sp' }, same), h('button', { type: 'button', class: 'btn soft', onclick() { if (+same.value > 0) { st.qtys = st.qtys.map(() => same.value); drawGrid(); } } }, 'عبّي الكل'))),
        field(`${it.unit === 'يرد' ? 'طول' : 'وزن'} كل ثوب (${it.unit})`, grid), h('div', { class: 'small' }, 'المجموع: ', tot)));
    } else {
      const q = numInput({ value: st.qty, oninput() { st.qty = q.value; } });
      detail.append(field(`الكمية (${it.unit || ''})`, q, { req: true }));
    }
  };
  box.append(field('الصنف', itemCombo(st.item_id, v => { st.item_id = v; drawDetail(); })),
    detail,
    more('المورد والتاريخ', field('المورد', partyCombo('supplier', null, v => (st.supplier_id = v))), field('التاريخ', dt), field('ملاحظات', notes)));
  drawDetail();
  return formSheet('وارد / شراء للمخزون', box, async () => {
    const it = get('items', st.item_id); if (!it) throw new Error('اختار الصنف');
    if (it.cat === 'fabric') {
      const qs = st.qtys.map(Number).filter(x => x > 0);
      if (!qs.length) throw new Error('اكتب وزن أو طول الأثواب');
      let code = nextRollCode();
      const rolls = await insertMany('rolls', qs.map(q => ({ code: code++, item_id: it.id, qty: q, supplier_id: st.supplier_id, date: st.date, notes: st.notes })));
      const batch = uid();
      await insertMany('stock_moves', rolls.map(r => ({ date: st.date, item_id: it.id, roll_id: r.id, qty: r.qty, kind: 'purchase', ref_table: 'rolls', ref_id: r.id, note: st.notes, supplier_id: st.supplier_id, batch_id: batch })));
      toast(`تمت إضافة ${rolls.length} ثوب`);
    } else {
      if (!(+st.qty > 0)) throw new Error('اكتب الكمية');
      await insert('stock_moves', { date: st.date, item_id: it.id, roll_id: null, qty: +st.qty, kind: 'purchase', ref_table: null, ref_id: null, note: [st.supplier_id ? partyName(st.supplier_id) : '', st.notes].filter(Boolean).join(' · '), supplier_id: st.supplier_id, batch_id: uid() });
      toast('تمت الإضافة');
    }
    return st.item_id;
  });
}

// ---------- جرد / تسوية ----------
export function adjustForm(it) {
  const reason = input({ placeholder: 'مثال: جرد آخر الشهر، تلف، فرق وزن' });
  const box = h('div', { class: 'form' });
  const vals = {};
  if (it.cat === 'fabric') {
    const rolls = itemRolls(it.id, true);
    box.append(h('div', { class: 'alert info' }, icon('info'), 'اكتب الكمية الفعلية لكل ثوب. اللي بتتركه فاضي ما بتغير.'));
    if (!rolls.length) box.append(h('div', { class: 'empty' }, 'ما في أثواب متوفرة'));
    else box.append(h('div', { class: 'card list', style: { boxShadow: 'none' } }, rolls.map(r => {
      const q = numInput({ placeholder: fmt(r.left), style: { maxWidth: '120px' }, oninput() { vals[r.id] = q.value; } });
      return h('div', { class: 'li' }, h('div', { class: 'lt' }, h('b', null, 'ثوب #' + r.code), h('span', null, `بالنظام: ${fmt(r.left)} ${it.unit}`)), q);
    })));
  } else {
    const q = numInput({ placeholder: fmt(itemQty(it.id)), oninput() { vals._ = q.value; } });
    box.append(field(`الكمية الفعلية (${it.unit || ''})`, q, { hint: `بالنظام: ${fmt(itemQty(it.id))}` }));
  }
  box.append(field('السبب', reason, { req: true }));
  return formSheet('جرد: ' + itemLabel(it), box, async () => {
    if (!reason.value.trim()) throw new Error('اكتب سبب التسوية');
    const rows = [];
    for (const [k, v] of Object.entries(vals)) {
      if (v === '' || v == null) continue;
      const cur = k === '_' ? itemQty(it.id) : rollQty(k);
      const diff = round(+v - cur);
      if (Math.abs(diff) > 0.0001) rows.push({ date: today(), item_id: it.id, roll_id: k === '_' ? null : k, qty: diff, kind: 'adjust', ref_table: null, ref_id: null, note: reason.value.trim() });
    }
    if (!rows.length) throw new Error('ما في أي فرق للتسوية');
    await insertMany('stock_moves', rows);
    toast('تم تسجيل التسوية');
    return it.id;
  });
}

// ===================== المبيعات =====================
const sal = { st: 'open', q: '' };
export function renderSales(root) {
  const ed = can('sales', 'edit');
  const list = all('sales').filter(s => !s.archived);
  root.append(pageHead({ title: 'التجار', ic: 'cart', actions: ed ? [btn('بيع جديد', 'plus', () => saleForm(), 'primary')] : [] }));
  const grp = { open: s => ['draft', 'confirmed'].includes(s.status), done: s => s.status === 'delivered', all: () => true };
  root.append(segTabs([['open', 'مفتوحة', list.filter(grp.open).length], ['done', 'مسلّمة', list.filter(grp.done).length], ['all', 'الكل', list.length]], sal.st, k => { sal.st = k; root.innerHTML = ''; renderSales(root); }));
  root.append(h('div', { class: 'toolbar' }, searchBox(sal.q, 'ابحث باسم التاجر أو الرقم…', v => { sal.q = v; draw(); })));
  const box = h('div'); root.append(box);
  const draw = () => {
    box.innerHTML = '';
    const rows = list.filter(s => grp[sal.st](s) && (!sal.q || match(`${s.no} ${partyName(s.trader_id)} ${(s.lines || []).map(l => itemLabel(l.item_id)).join(' ')}`, sal.q)))
      .sort((a, b) => String(b.date).localeCompare(String(a.date)) || b.no - a.no);
    if (!rows.length) { box.append(h('div', { class: 'card' }, empty('cart', 'ما في مبيعات هون', null, ed ? btn('بيع جديد', 'plus', () => saleForm(), 'primary') : null))); return; }
    box.append(h('div', { class: 'card list' }, rows.map(s => {
      const [stl, stc] = SALE_STATUS[s.status] || SALE_STATUS.draft;
      return row({ href: '#sale-' + s.id, av: avatar('cart'), title: partyName(s.trader_id), sub: `#${s.no} · ${fdate(s.date)} · ${(s.lines || []).length} صنف`, end: chip(stl, stc) });
    })));
  };
  draw();
}
export function saleForm(s = {}) {
  const st = { trader_id: s.trader_id || null, date: s.date || today(), notes: s.notes || '', lines: JSON.parse(JSON.stringify(s.lines || [{ item_id: null, source: 'stock', qty: 0, rolls: [] }])) };
  const dt = input({ type: 'date', value: st.date, onchange() { st.date = dt.value; } });
  const notes = h('textarea', { class: 'inp', value: st.notes, oninput() { st.notes = notes.value; } });
  const body = h('div', { class: 'form' },
    field('التاجر', partyCombo('trader', st.trader_id, v => (st.trader_id = v))),
    field('الأصناف', matLines({ lines: st.lines, mode: 'out' })),
    more('التاريخ والملاحظات', field('التاريخ', dt), field('ملاحظات', notes)));
  return new Promise(res => {
    let done = false;
    const save = confirmNow => guard(async () => {
      if (!st.trader_id) throw new Error('اختار التاجر');
      const lines = st.lines.filter(l => l.item_id);
      if (!lines.length) throw new Error('أضف صنف واحد على الأقل');
      for (const l of lines) { const it = get('items', l.item_id); if (it.cat !== 'fabric' && !(+l.qty > 0)) throw new Error('اكتب الكمية لـ ' + itemLabel(it)); }
      if (confirmNow && !(await checkOut(lines))) return;
      const row = { trader_id: st.trader_id, date: st.date, notes: st.notes, lines: lines.map(l => ({ item_id: l.item_id, qty: +l.qty || 0, rolls: (l.rolls || []).filter(r => +r.qty) })), status: confirmNow ? 'confirmed' : 'draft' };
      let saved;
      if (s.id) saved = await update('sales', s.id, row);
      else saved = await insert('sales', { no: nextNo('sales'), ...row });
      if (confirmNow) await stockOut(row.lines, { kind: 'sale', ref_table: 'sales', ref_id: saved.id, date: row.date });
      toast(confirmNow ? 'تم التأكيد والخصم من المخزون' : 'تم الحفظ كمسودة');
      done = true; sh.close(); res(saved.id); go('sale-' + saved.id);
    });
    const sh = sheet({ title: s.id ? `تعديل بيع #${s.no}` : 'بيع جديد', wide: true, body,
      actions: [h('button', { class: 'btn ghost', onclick: save(false) }, 'حفظ كمسودة'), h('button', { class: 'btn primary', onclick: save(true) }, icon('check'), 'تأكيد البيع')],
      onClose() { if (!done) res(null); } });
  });
}
function saleDoc(s) {
  return {
    title: 'سند بيع / تسليم بضاعة', no: s.no, date: s.date, partyLabel: 'التاجر', party: partyName(s.trader_id),
    head: ['#', 'الصنف', 'الكمية', 'الوحدة', 'الأثواب'], numCols: [0, 2],
    rows: (s.lines || []).map((l, i) => { const it = get('items', l.item_id); return [i + 1, itemLabel(it), fmt(l.qty), it?.unit || '', (l.rolls || []).map(r => '#' + (get('rolls', r.roll_id)?.code ?? '')).join('، ')]; }),
    notes: s.notes,
  };
}
export function renderSale(root, id) {
  const s = get('sales', id);
  if (!s) { root.append(empty('cart', 'غير موجود', null)); return; }
  const ed = can('sales', 'edit');
  const [stl, stc] = SALE_STATUS[s.status] || SALE_STATUS.draft;
  let primary = null;
  const menu = [['طباعة / مشاركة', 'printer', () => docPreview(saleDoc(s))]];
  if (ed) {
    if (s.status === 'draft') {
      primary = btn('تأكيد البيع', 'check', guard(async () => {
        if (!(s.lines || []).every(l => get('items', l.item_id)?.cat !== 'fabric' || (l.rolls || []).length)) { toast('حدد الأثواب أولاً', 'warn'); return saleForm(s); }
        if (!(await checkOut(s.lines))) return;
        await stockOut(s.lines, { kind: 'sale', ref_table: 'sales', ref_id: s.id, date: s.date });
        await update('sales', s.id, { status: 'confirmed' }); toast('تم التأكيد والخصم');
      }), 'primary');
      menu.push(['تعديل', 'edit', () => saleForm(s)]);
    }
    if (s.status === 'confirmed') primary = btn('تم التسليم', 'truck', guard(async () => { await update('sales', s.id, { status: 'delivered' }); toast('تم'); }), 'primary');
    if (['confirmed', 'delivered'].includes(s.status)) menu.push(['تسجيل مرتجع', 'undo', () => saleReturn(s)]);
    if (s.status !== 'cancelled') menu.push(['إلغاء البيع', 'x', guard(async () => {
      if (!(await ask(s.status === 'draft' ? 'إلغاء المسودة؟' : 'إلغاء البيع رح يرجّع الكميات للمخزون. متأكد؟', { ok: 'إلغاء البيع', danger: true }))) return;
      if (s.status !== 'draft') await reverseStock(s.id);
      await update('sales', s.id, { status: 'cancelled' }); toast('تم الإلغاء');
    }), 'danger']);
  }
  root.append(pageHead({ title: partyName(s.trader_id), sub: `بيع #${s.no} · ${fdate(s.date)}`, actions: primary ? [primary] : [], menu }));
  root.append(h('div', { class: 'hero' }, h('div', null, h('div', { class: 'hl' }, 'الحالة'), h('div', { style: { marginTop: '6px' } }, chip(stl, stc))), s.notes ? h('div', { class: 'hs' }, s.notes) : null));
  root.append(h('div', { class: 'card list' }, (s.lines || []).map(l => { const it = get('items', l.item_id);
    return row({ av: avatar(it?.cat === 'fabric' ? 'roll' : 'button'), title: itemLabel(it), sub: (l.rolls || []).map(r => `ثوب #${get('rolls', r.roll_id)?.code} (${fmt(r.qty)})`).join('، ') || null, end: h('b', { class: 'num' }, `${fmt(l.qty)} ${it?.unit || ''}`) }); })));
  const rets = all('stock_moves').filter(m => m.ref_id === s.id && m.kind === 'sale_return');
  if (rets.length) root.append(h('h3', { style: { margin: '18px 4px 10px' } }, 'المرتجعات'), h('div', { class: 'card list' }, rets.map(m => moveRow(m, true))));
}
function saleReturn(s) {
  const lines = (s.lines || []).map(l => ({ item_id: l.item_id, qty: 0, rolls: (l.rolls || []).map(r => ({ roll_id: r.roll_id, qty: 0 })) }));
  const box = h('div', { class: 'form' }, h('div', { class: 'alert info' }, icon('info'), 'اكتب الكمية اللي رجعها التاجر لكل صنف. بترجع للمخزون.'),
    lines.map(l => {
      const it = get('items', l.item_id);
      if (it?.cat === 'fabric') return h('div', { class: 'lbox' }, h('b', null, itemLabel(it)), l.rolls.map(r => { const q = numInput({ placeholder: it.unit, oninput() { r.qty = +q.value || 0; } }); return field(`ثوب #${get('rolls', r.roll_id)?.code}`, q); }));
      const q = numInput({ placeholder: it?.unit, oninput() { l.qty = +q.value || 0; } });
      return h('div', { class: 'lbox' }, field(itemLabel(it), q));
    }));
  return formSheet(`مرتجع من بيع #${s.no}`, box, async () => {
    lines.forEach(l => { if ((l.rolls || []).length) l.qty = l.rolls.reduce((a, r) => a + r.qty, 0); });
    if (!lines.some(l => +l.qty > 0)) throw new Error('اكتب كمية المرتجع');
    await stockBack(lines.map(l => ({ ...l, rolls: (l.rolls || []).filter(r => r.qty > 0) })), { kind: 'sale_return', ref_table: 'sales', ref_id: s.id, date: today(), note: 'مرتجع من ' + partyName(s.trader_id) });
    toast('تم تسجيل المرتجع'); return s.id;
  });
}
export { moveRow, stat };
