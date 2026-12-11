// الحسابات: المخزون والأثواب، مسار القطع في الطلبيات، حالة الطلبيات، أرصدة المشاغل
import { S, all, active, get, settings } from './db.js';
import { round, sumObj, today, daysSince, fdate, fmt } from './core.js';

// ---------- أسماء وتسميات ----------
export const KIND_LABEL = { school: 'مدرسة', org: 'جهة مهنية', trader: 'تاجر', supplier: 'مورد' };
export const ORDER_KIND = { school: { label: 'الزي المدرسي', one: 'طلبية مدرسية', cust: 'school', custLabel: 'المدرسة', sec: 'sch', icon: 'school' },
  pro: { label: 'الزي المهني', one: 'طلبية مهنية', cust: 'org', custLabel: 'الجهة', sec: 'pro', icon: 'brief' } };
export const MOVE_KIND = {
  mat_out: { label: 'إرسال مواد لمشغل', short: 'إرسال مواد', icon: 'send', color: 'var(--c-inv)' },
  mat_back: { label: 'مرتجع مواد من مشغل', short: 'مرتجع مواد', icon: 'undo', color: 'var(--c-inv)' },
  recv: { label: 'استلام قطع من مشغل', short: 'استلام قطع', icon: 'inbox', color: 'var(--c-sch)' },
  send: { label: 'إرسال قطع للتشطيب', short: 'إرسال للتشطيب', icon: 'send', color: 'var(--c-wsh)' },
  rework: { label: 'إرجاع قطع معيبة لإعادة العمل', short: 'إعادة عمل', icon: 'wrench', color: 'var(--bad)' },
  deliver: { label: 'تسليم للزبون', short: 'تسليم', icon: 'truck', color: 'var(--ok)' },
  creturn: { label: 'مرتجع من الزبون (تبديل مقاس)', short: 'مرتجع من الزبون', icon: 'undo', color: 'var(--warn)' },
};
export const SALE_STATUS = { draft: ['مسودة', ''], confirmed: ['مؤكدة', 'acc'], delivered: ['مسلّمة', 'ok'], cancelled: ['ملغاة', 'bad'] };
export const QUOTE_STATUS = { draft: ['مسودة', ''], sent: ['مرسل', 'info'], accepted: ['مقبول', 'ok'], rejected: ['مرفوض', 'bad'], expired: ['منتهي', 'warn'] };
export const STOCK_KIND = { purchase: 'شراء', to_workshop: 'إرسال لمشغل', return: 'مرتجع من مشغل', sale: 'طلب تاجر', sale_return: 'مرتجع من تاجر', adjust: 'تسوية جرد', reverse: 'إلغاء حركة' };

export const colorName = id => get('colors', id)?.name || '';
export const partyName = id => get('parties', id)?.name || '—';
export const wsName = id => get('workshops', id)?.name || '—';
export const wtName = id => get('workshop_types', id)?.name || '';
export const ptName = id => get('piece_types', id)?.name || 'صنف محذوف';
export function itemLabel(it) {
  if (typeof it === 'string') it = get('items', it);
  if (!it) return 'صنف محذوف';
  return [it.name, it.variant, colorName(it.color_id)].filter(Boolean).join(' - ');
}
export function lineLabel(l) {
  return [ptName(l.piece_type_id), l.config, colorName(l.color_id)].filter(Boolean).join(' · ');
}
export const sewId = () => (all('workshop_types').find(t => t.is_sewing) || {}).id || 'wt-sew';
export const finishTypes = () => active('workshop_types').filter(t => !t.is_sewing);
export function ptSizes(ptId) {
  const pt = get('piece_types', ptId);
  return pt?.size_group_id ? (get('size_groups', pt.size_group_id)?.sizes || []) : [];
}
export function userName(id) { const p = get('profiles', id); return p?.full_name || p?.email || ''; }

// ---------- المخزون ----------
let mm = { v: -1 };
function maps() {
  if (mm.v === S.ver) return mm;
  const item = {}, roll = {};
  for (const m of all('stock_moves')) {
    item[m.item_id] = (item[m.item_id] || 0) + (+m.qty || 0);
    if (m.roll_id) roll[m.roll_id] = (roll[m.roll_id] || 0) + (+m.qty || 0);
  }
  mm = { v: S.ver, item, roll };
  return mm;
}
export const itemQty = id => round(maps().item[id] || 0);
export const rollQty = id => round(maps().roll[id] || 0);
export function itemRolls(itemId, onlyAvail = false) {
  return all('rolls').filter(r => r.item_id === itemId && !r.archived)
    .map(r => ({ ...r, left: rollQty(r.id) }))
    .filter(r => !onlyAvail || r.left > 0.0001)
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || (a.code - b.code));
}
export function rollState(r) {
  const left = r.left ?? rollQty(r.id);
  if (left <= 0.0001) return ['خالص', ''];
  if (Math.abs(left - (+r.qty || 0)) < 0.0001) return ['كامل', 'ok'];
  return ['مفتوح', 'warn'];
}
export const isLow = it => (+it.min_qty || 0) > 0 && itemQty(it.id) <= +it.min_qty;
export const lowItems = () => active('items').filter(isLow);
export function itemOptions(filterCat) {
  return active('items').filter(i => !filterCat || i.cat === filterCat).map(i => {
    const q = itemQty(i.id);
    const rolls = i.cat === 'fabric' ? itemRolls(i.id, true).length : 0;
    return { id: i.id, label: itemLabel(i), sub: `${i.cat === 'fabric' ? 'قماش' : 'كلف'} · متوفر ${fmt(q)} ${i.unit || ''}${i.cat === 'fabric' ? ` · ${rolls} ثوب` : ''}` };
  });
}
export function nextRollCode() { let m = 0; for (const r of all('rolls')) m = Math.max(m, +r.code || 0); return m + 1; }
// توزيع كمية على الأثواب الأقدم أولاً
export function autoAlloc(itemId, qty) {
  let need = +qty || 0; const out = [];
  for (const r of itemRolls(itemId, true)) {
    if (need <= 0.0001) break;
    const q = Math.min(need, r.left); out.push({ roll_id: r.id, qty: round(q) }); need = round(need - q);
  }
  return out;
}

// ---------- الطلبيات ----------
const omCache = { v: -1, by: new Map() };
export function orderMoves(orderId) {
  if (omCache.v !== S.ver) {
    omCache.v = S.ver; omCache.by = new Map();
    for (const m of all('order_moves')) { if (!omCache.by.has(m.order_id)) omCache.by.set(m.order_id, []); omCache.by.get(m.order_id).push(m); }
  }
  return (omCache.by.get(orderId) || []).slice().sort((a, b) => String(b.date).localeCompare(String(a.date)) || (b.no - a.no));
}

const calcCache = new Map();
export function orderCalc(order, excludeId) {
  const ck = calcCache.get(order.id);
  if (!excludeId && ck && ck.v === S.ver && ck.o === order) return ck.r;
  const sew = sewId();
  const moves = orderMoves(order.id).filter(m => !m.cancelled && m.id !== excludeId);
  const agg = {};
  for (const m of moves) {
    if (!['recv', 'send', 'rework', 'deliver', 'creturn'].includes(m.kind)) continue;
    const st = m.kind === 'deliver' || m.kind === 'creturn' ? '_' : (m.stage_id || sew);
    for (const ln of m.lines || []) for (const [s, q] of Object.entries(ln.sizes || {})) {
      const a = (((agg[m.kind] ||= {})[st] ||= {})[ln.line_id] ||= {});
      a[s] = (a[s] || 0) + (+q || 0);
    }
  }
  const g = (k, st, l, s) => agg[k]?.[st]?.[l]?.[s] || 0;
  const T = { ordered: 0, atSew: 0, atUs: 0, atFin: {}, ready: 0, delivered: 0, rework: 0, recvSew: 0 };
  const ST = {};
  const lines = (order.lines || []).map(line => {
    const stages = [sew, ...(line.stages || []).filter(x => x !== sew)];
    const n = stages.length;
    const sizeSet = new Set(Object.keys(line.sizes || {}));
    for (const k of ['recv', 'send', 'rework', 'deliver', 'creturn']) for (const st of Object.keys(agg[k] || {})) for (const s of Object.keys(agg[k][st][line.id] || {})) sizeSet.add(s);
    const per = {};
    const L = { ordered: 0, atSew: 0, atUs: 0, atFin: {}, ready: 0, delivered: 0, rework: 0, recvSew: 0 };
    for (const s of sizeSet) {
      const ordered = +(line.sizes || {})[s] || 0;
      const recv = stages.map(st => g('recv', st, line.id, s));
      const send = stages.map((st, i) => (i ? g('send', st, line.id, s) : 0));
      const rw = stages.map(st => g('rework', st, line.id, s));
      const del = g('deliver', '_', line.id, s) - g('creturn', '_', line.id, s);
      const atWs = stages.map((st, i) => (i ? send[i] : ordered) + rw[i] - recv[i]);
      const atUs = stages.map((st, i) => (i < n - 1 ? recv[i] - rw[i] - send[i + 1] : 0));
      const ready = recv[n - 1] - rw[n - 1] - del;
      const fin = {};
      stages.forEach((st, i) => { if (i) fin[st] = (fin[st] || 0) + Math.max(0, atWs[i]); });
      per[s] = { ordered, recv, send, rw, del, atWs, atUs, ready, fin, stages };
      L.ordered += ordered; L.atSew += Math.max(0, atWs[0]); L.atUs += atUs.reduce((a, b) => a + Math.max(0, b), 0);
      for (const [k, v] of Object.entries(fin)) L.atFin[k] = (L.atFin[k] || 0) + v;
      L.ready += Math.max(0, ready); L.delivered += del; L.rework += rw.reduce((a, b) => a + b, 0); L.recvSew += recv[0];
    }
    for (const [s, p] of Object.entries(per)) stages.forEach((sid, i) => { const x = (ST[sid] ||= { need: 0, recv: 0 }); x.need += p.ordered; x.recv += p.recv[i]; });
    for (const k of ['ordered', 'atSew', 'atUs', 'ready', 'delivered', 'rework', 'recvSew']) T[k] += L[k];
    for (const [k, v] of Object.entries(L.atFin)) T.atFin[k] = (T.atFin[k] || 0) + v;
    return { line, stages, per, tot: L };
  });
  const r = { lines, tot: T, stages: ST, moves, hasMat: moves.some(m => m.kind === 'mat_out'), hasAny: moves.length > 0 };
  if (!excludeId) calcCache.set(order.id, { v: S.ver, o: order, r });
  return r;
}
// المتاح لكل مقاس حسب نوع الحركة والمرحلة
export function availFor(calcLine, kind, stageId) {
  const out = {};
  for (const [s, p] of Object.entries(calcLine.per)) {
    const i = p.stages.indexOf(stageId);
    let v = 0;
    if (kind === 'deliver') v = p.ready;
    else if (kind === 'creturn') v = p.del;
    else if (kind === 'send') v = i > 0 ? p.atUs[i - 1] : 0;
    else if (kind === 'recv') v = i >= 0 ? p.atWs[i] : 0;
    else if (kind === 'rework') v = i < 0 ? 0 : i === p.stages.length - 1 ? p.ready : p.atUs[i];
    out[s] = Math.max(0, round(v));
  }
  return out;
}
// هل إلغاء هاي الحركة بيخرب حركات بعدها؟ (مثلاً إلغاء استلام وانبعتت القطع للتطريز)
export function cancelBreaks(order, moveId) {
  const c = orderCalc(order, moveId);
  for (const L of c.lines) for (const p of Object.values(L.per)) {
    if (p.ready < 0 || p.del < 0 || p.atUs.some(v => v < 0) || p.atWs.some((v, i) => i > 0 && v < 0)) return true;
  }
  return false;
}
// حالة الطلبية حسب مكانها: [النص، اللون، المفتاح]
export function orderStatus(order) {
  if (order.status === 'cancelled') return ['ملغاة', 'bad', 'done'];
  if (order.status === 'closed') return ['اتسلّمت', 'ok', 'done'];
  const { tot: t, hasMat } = orderCalc(order);
  if (t.ordered > 0 && t.delivered >= t.ordered) return ['اتسلّمت', 'ok', 'done'];
  const atWs = (hasMat || t.recvSew ? t.atSew : 0) + Object.values(t.atFin || {}).reduce((a, b) => a + b, 0);
  if (atWs > 0) return ['عند المشاغل', 'warn', 'ws'];
  if (!hasMat && !t.recvSew && !t.delivered) return ['جديدة', '', 'new'];
  return ['عندنا', 'info', 'us'];
}
export const isDone = o => orderStatus(o)[2] === 'done';
export const isLate = o => !!o.due && o.due < today() && !isDone(o);
export function orderTitle(o) { return `${partyName(o.customer_id)}`; }
export const orderNo = o => (o.kind === 'pro' ? 'هـ-' : 'م-') + o.no;

// المواد المرسلة والمرتجعة لطلبية
export function orderMaterials(order) {
  const map = {};
  for (const m of orderMoves(order.id)) {
    if (m.cancelled || !['mat_out', 'mat_back'].includes(m.kind)) continue;
    for (const l of m.lines || []) {
      const k = l.item_id;
      const r = (map[k] ||= { item_id: k, stock: 0, external: 0, back: 0 });
      const q = +l.qty || 0;
      if (m.kind === 'mat_back') r.back += q; else if (l.source === 'external') r.external += q; else r.stock += q;
    }
  }
  return Object.values(map).map(r => ({ ...r, used: round(r.stock + r.external - r.back) }));
}

// ---------- المشاغل ----------
export function workshopCalc(wsId) {
  const sew = sewId();
  const pieces = []; // {order, line, stage, sizes, since}
  const mats = {};
  let recvTotal = 0, sentTotal = 0, reworkTotal = 0;
  const stale = +settings().stale_days || 10;
  for (const o of all('orders')) {
    if (o.status === 'cancelled') continue;
    const ms = orderMoves(o.id).filter(m => !m.cancelled && m.workshop_id === wsId);
    if (!ms.length) continue;
    const acc = {}; // key line|stage -> {sizes, first}
    for (const m of ms) {
      if (m.kind === 'mat_out' || m.kind === 'mat_back') {
        for (const l of m.lines || []) { const r = (mats[l.item_id] ||= { out: 0, back: 0 }); if (m.kind === 'mat_out') r.out += +l.qty || 0; else r.back += +l.qty || 0; }
        continue;
      }
      const st = m.stage_id || sew;
      for (const l of m.lines || []) {
        const n = sumObj(l.sizes);
        if (m.kind === 'recv') recvTotal += n;
        if (m.kind === 'send') sentTotal += n;
        if (m.kind === 'rework') reworkTotal += n;
        const key = l.line_id + '|' + st;
        const a = (acc[key] ||= { line_id: l.line_id, stage: st, sizes: {}, first: null });
        const sign = m.kind === 'recv' ? -1 : (m.kind === 'send' || m.kind === 'rework') ? 1 : 0;
        if (!sign) continue;
        for (const [s, q] of Object.entries(l.sizes || {})) a.sizes[s] = (a.sizes[s] || 0) + sign * (+q || 0);
        if (sign > 0 && (!a.first || m.date < a.first)) a.first = m.date;
      }
    }
    for (const a of Object.values(acc)) {
      const sizes = {}; for (const [s, q] of Object.entries(a.sizes)) if (q > 0) sizes[s] = q;
      const n = sumObj(sizes);
      if (n > 0) { const line = (o.lines || []).find(x => x.id === a.line_id); pieces.push({ order: o, line, stage: a.stage, sizes, n, since: a.first, days: daysSince(a.first), stale: daysSince(a.first) > stale }); }
    }
  }
  // عند الخياطة: المتبقي على مستوى الطلبيات اللي أرسلنا لها مواد من هذا المشغل
  const sewOrders = [];
  for (const o of all('orders')) {
    if (o.status === 'cancelled' || isDone(o)) continue;
    const ms = orderMoves(o.id).filter(m => !m.cancelled && m.workshop_id === wsId && m.kind === 'mat_out');
    if (!ms.length) continue;
    const c = orderCalc(o);
    if (c.tot.atSew > 0) sewOrders.push({ order: o, remaining: c.tot.atSew, since: ms[ms.length - 1].date });
  }
  const outNow = pieces.reduce((a, p) => a + p.n, 0);
  return { pieces, mats, recvTotal, sentTotal, reworkTotal, sewOrders, outNow };
}

// إجمالي القطع عند كل نوع مشغل
export function piecesByStage() {
  const sew = sewId(); const res = { [sew]: 0 }; let ready = 0;
  for (const o of all('orders')) {
    if (isDone(o)) continue;
    const c = orderCalc(o);
    if (c.hasMat || c.tot.recvSew > 0) res[sew] += c.tot.atSew;
    for (const [k, v] of Object.entries(c.tot.atFin)) res[k] = (res[k] || 0) + v;
    ready += c.tot.ready;
  }
  return { res, ready };
}
export const quoteTotal = q => (q.lines || []).reduce((a, l) => a + (+l.qty || 0) * (+l.price || 0), 0);
export function quoteStatus(q) {
  if (['draft', 'sent'].includes(q.status) && q.date && q.valid_days && daysSince(q.date) > +q.valid_days) return QUOTE_STATUS.expired;
  return QUOTE_STATUS[q.status] || QUOTE_STATUS.draft;
}
export { fdate };
