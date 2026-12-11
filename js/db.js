// طبقة البيانات: تشتغل على Supabase إذا انضبط config.js، وإلا وضع تجريبي محفوظ على الجهاز
import { ymd, loadScript } from './core.js';

export const TABLES = ['settings', 'profiles', 'parties', 'workshop_types', 'workshops', 'colors', 'size_groups', 'units',
  'items', 'rolls', 'stock_moves', 'piece_types', 'sales', 'orders', 'order_moves', 'quotes'];

export const S = { mode: 'demo', sb: null, user: null, profile: null, data: {}, ver: 0, onData: null };
const LS = 'jw_demo_v1';

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
export function configured() { const c = window.APP_CONFIG || {}; return !!(c.SUPABASE_URL && c.SUPABASE_ANON_KEY); }

// ---------- قراءة ----------
export const all = t => S.data[t] || [];
export const active = t => all(t).filter(r => !r.archived);
const idx = {};
export function get(t, id) {
  if (!id) return null;
  if (!idx[t] || idx[t].v !== S.ver) { const m = new Map(); for (const r of all(t)) m.set(r.id, r); idx[t] = { v: S.ver, m }; }
  return idx[t].m.get(id) || null;
}
export const settings = () => get('settings', 'main') || { id: 'main', name: 'اسم المنشأة' };
export function nextNo(t, filter) {
  let m = 0; for (const r of all(t)) if (!filter || filter(r)) m = Math.max(m, +r.no || 0); return m + 1;
}

function changed() { S.ver++; persist(); S.onData && S.onData(); }
function persist() {
  if (S.mode !== 'demo') return;
  try { localStorage.setItem(LS, JSON.stringify(S.data)); } catch { /* التخزين غير متاح: نكمل بالذاكرة */ }
}
function cleanRow(r) {
  const o = {};
  for (const [k, v] of Object.entries(r)) o[k] = v === '' ? null : v;
  return o;
}

// ---------- كتابة ----------
export async function insert(t, row) { const [r] = await insertMany(t, [row]); return r; }
export async function insertMany(t, rows) {
  if (!rows.length) return [];
  const NUM = { sales: 'no', orders: 'no', order_moves: 'no', quotes: 'no', rolls: 'code' }[t];
  // بالسحابة الرقم بيتعطى من السيرفر عشان ما يتكرر بين الموظفين
  const prepared = rows.map(r => cleanRow({ id: r.id || uid(), archived: false, ...r, ...(S.mode === 'cloud' && NUM ? { [NUM]: null } : {}) }));
  let out;
  if (S.mode === 'demo') {
    out = prepared.map(r => ({ created_at: new Date().toISOString(), created_by: S.user?.id, ...r }));
  } else {
    const { data, error } = await S.sb.from(t).insert(prepared).select();
    if (error) throw new Error(error.message);
    out = data;
  }
  const list = (S.data[t] ||= []);
  for (const r of out) { const i = list.findIndex(x => x.id === r.id); if (i >= 0) list[i] = r; else list.push(r); }
  changed();
  return out;
}
export async function update(t, id, patch) {
  const p = cleanRow(patch);
  let row;
  if (S.mode === 'demo') {
    row = { ...get(t, id), ...p };
  } else {
    const { data, error } = await S.sb.from(t).update(p).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    row = data;
  }
  const list = S.data[t] || (S.data[t] = []);
  const i = list.findIndex(r => r.id === id);
  if (i >= 0) list[i] = row; else list.push(row);
  changed();
  return row;
}
export async function upsertSettings(patch) {
  const cur = get('settings', 'main');
  if (cur) return update('settings', 'main', patch);
  return insert('settings', { id: 'main', ...patch });
}
export async function remove(t, id) {
  if (S.mode !== 'demo') {
    const { error } = await S.sb.from(t).delete().eq('id', id);
    if (error) throw new Error(error.message);
  }
  S.data[t] = all(t).filter(r => r.id !== id);
  changed();
}

// ---------- تحميل ----------
async function fetchAll(t) {
  let out = [], from = 0; const size = 1000;
  for (;;) {
    const { data, error } = await S.sb.from(t).select('*').range(from, from + size - 1);
    if (error) throw new Error(t + ': ' + error.message);
    out = out.concat(data);
    if (data.length < size) break;
    from += size;
  }
  return out;
}
export async function loadAll() {
  if (S.mode === 'demo') {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(LS) || 'null'); } catch { d = null; }
    S.data = d && d.settings ? d : seed();
    TABLES.forEach(t => (S.data[t] ||= []));
    const me = S.data.profiles.find(p => p.id === 'demo-user');
    if (me) S.profile = { ...S.profile, ...me, role: 'admin', active: true };
    persist();
  } else {
    const res = await Promise.all(TABLES.map(fetchAll));
    TABLES.forEach((t, i) => (S.data[t] = res[i]));
  }
  S.ver++;
}
// تحديث لحظي: أي تغيير من موظف ثاني بيوصل مباشرة
let live = null;
export function subscribe() {
  if (S.mode !== 'cloud' || live) return;
  try { live = S.sb.channel('ghurza-db').on('postgres_changes', { event: '*', schema: 'public' }, p => {
    const t = p.table; if (!TABLES.includes(t)) return;
    const list = (S.data[t] ||= []);
    if (p.eventType === 'DELETE') { const id = p.old?.id; S.data[t] = list.filter(r => r.id !== id); }
    else if (p.new?.id) { const i = list.findIndex(r => r.id === p.new.id); if (i >= 0) list[i] = p.new; else list.push(p.new); }
    S.ver++; S.onData && S.onData();
  }).subscribe(); } catch (e) { console.warn('realtime off', e); }
}
export function resetDemo() { try { localStorage.removeItem(LS); } catch { /* */ } S.data = seed(); S.ver++; persist(); S.onData && S.onData(); }

export async function fetchAudit(limit = 200) {
  if (S.mode === 'demo') return [];
  const { data, error } = await S.sb.from('audit_log').select('*').order('at', { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  return data;
}

// استيراد نسخة احتياطية كاملة
export async function importAll(obj) {
  if (S.mode === 'demo') { S.data = obj; TABLES.forEach(t => (S.data[t] ||= [])); changed(); return; }
  for (const t of TABLES) {
    if (t === 'profiles' || !Array.isArray(obj[t])) continue;
    for (let i = 0; i < obj[t].length; i += 500) {
      const { error } = await S.sb.from(t).upsert(obj[t].slice(i, i + 500).map(cleanRow));
      if (error) throw new Error(t + ': ' + error.message);
    }
  }
  await loadAll(); S.onData && S.onData();
}

// ---------- الاتصال والدخول ----------
export async function connect() {
  if (!configured()) { S.mode = 'demo'; S.user = { id: 'demo-user', email: 'demo@local' }; S.profile = { id: 'demo-user', full_name: 'مستخدم تجريبي', role: 'admin', active: true, perms: {} }; return; }
  S.mode = 'cloud';
  await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js');
  const c = window.APP_CONFIG;
  S.sb = window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  const { data } = await S.sb.auth.getSession();
  S.user = data.session?.user || null;
}
export async function loadProfile() {
  if (S.mode === 'demo' || !S.user) return S.profile;
  const { data, error } = await S.sb.from('profiles').select('*').eq('id', S.user.id).maybeSingle();
  if (error) throw new Error(error.message);
  S.profile = data;
  return data;
}
// الدخول باسم المستخدم: بنحوّل الاسم لإيميل داخلي ثابت (ما بينبعتله إشي)
export const LOGIN_DOMAIN = '@ghurza.invalid';
const hex = str => [...new TextEncoder().encode(str)].map(b => b.toString(16).padStart(2, '0')).join('');
export const cleanUsername = u => String(u || '').trim().toLowerCase();
export function loginEmail(id) {
  const v = String(id || '').trim();
  return v.includes('@') ? v.toLowerCase() : 'u' + hex(cleanUsername(v)) + LOGIN_DOMAIN;
}
// اسم الدخول للعرض (اسم المستخدم أو الإيميل الحقيقي)
export function loginName(p) {
  if (!p) return '';
  if (p.username) return p.username;
  const e = p.email || '';
  if (e.endsWith(LOGIN_DOMAIN)) { try { return new TextDecoder().decode(new Uint8Array(e.slice(1, -LOGIN_DOMAIN.length).match(/../g).map(x => parseInt(x, 16)))); } catch { /* */ } }
  return e;
}
export async function signIn(id, password) {
  if (!String(id || '').trim()) throw new Error('اكتب اسم المستخدم');
  const { data, error } = await S.sb.auth.signInWithPassword({ email: loginEmail(id), password });
  if (error) throw new Error(trAuth(error.message));
  S.user = data.user;
}
export async function signUp(id, password, full_name) {
  const v = String(id || '').trim();
  const isMail = v.includes('@');
  if (!isMail && !/^\S{2,15}$/.test(v)) throw new Error('اسم المستخدم لازم يكون من 2 لـ 15 حرف، وبدون فراغات');
  const { data, error } = await S.sb.auth.signUp({ email: loginEmail(v), password, options: { data: { full_name, username: isMail ? null : cleanUsername(v) } } });
  if (error) throw new Error(trAuth(error.message));
  S.user = data.session ? data.user : null;
  return !!data.session;
}
export async function signOut() { if (S.sb) await S.sb.auth.signOut(); location.reload(); }
function trAuth(m) {
  if (/Invalid login/i.test(m)) return 'اسم المستخدم أو كلمة السر غلط';
  if (/Email not confirmed/i.test(m)) return 'لازم تأكد الإيميل أولاً من الرسالة اللي وصلتك';
  if (/already registered|already been registered|duplicate/i.test(m)) return 'اسم المستخدم هذا مأخوذ، اختار اسم ثاني';
  if (/at least 6/i.test(m)) return 'كلمة السر لازم تكون 6 خانات على الأقل';
  return m;
}

// =====================================================================
// بيانات تجريبية واقعية للوضع التجريبي
// =====================================================================
function seed() {
  const d = {}; TABLES.forEach(t => (d[t] = []));
  const now = new Date();
  const day = n => { const x = new Date(now); x.setDate(x.getDate() + n); return ymd(x); };
  const ts = new Date().toISOString();
  const add = (t, o) => { const r = { id: o.id || uid(), created_at: ts, created_by: 'demo-user', archived: false, ...o }; d[t].push(r); return r; };

  d.settings.push({ id: 'main', name: 'اسم منشأتك', phone: '0790000000', address: 'عمّان - الأردن', logo: null,
    quote_terms: 'الأسعار لا تشمل الضريبة. مدة التسليم تُحدد بعد اعتماد العينة. يُدفع 50% عند التأكيد والباقي عند التسليم.',
    quote_valid_days: 15, stale_days: 10, created_at: ts, archived: false });
  d.profiles.push({ id: 'demo-user', email: 'demo@local', full_name: 'مستخدم تجريبي', role: 'admin', active: true, perms: {} });

  [['wt-sew', 'خياطة', true], ['wt-emb', 'تطريز', false], ['wt-prt', 'طباعة', false]].forEach(([id, name, is_sewing]) => add('workshop_types', { id, name, is_sewing }));
  ['ثوب', 'كيلو', 'يرد', 'متر', 'حبة', 'دزينة', 'لفة', 'باكيت'].forEach((name, i) => add('units', { id: 'u' + (i + 1), name }));
  [['c1', 'كحلي', '#1F2A55'], ['c2', 'رمادي', '#8A8F98'], ['c3', 'أبيض', '#F4F4F4'], ['c4', 'أسود', '#1A1A1A'], ['c5', 'نبيذي', '#7B1E3A'], ['c6', 'سماوي', '#7CC4E8'], ['c7', 'زيتي', '#6B7B3A'], ['c8', 'بيج', '#D9C7A7']]
    .forEach(([id, name, hex]) => add('colors', { id, name, hex }));
  add('size_groups', { id: 'sg-kids', name: 'مقاسات مدرسية (أرقام)', sizes: ['4', '6', '8', '10', '12', '14', '16', '18'] });
  add('size_groups', { id: 'sg-adult', name: 'مقاسات كبار', sizes: ['S', 'M', 'L', 'XL', 'XXL', '3XL'] });

  const P = (id, kind, name, phone, contact, address) => add('parties', { id, kind, name, phone, contact, address });
  P('p-s1', 'school', 'مدرسة النور النموذجية', '0791111111', 'أ. سناء', 'عمّان - طبربور');
  P('p-s2', 'school', 'أكاديمية الريادة الدولية', '0792222222', 'أ. خالد', 'عمّان - خلدا');
  P('p-s3', 'school', 'مدارس الأفق الثانوية', '0793333333', 'أ. ريم', 'الزرقاء');
  P('p-o1', 'org', 'مستشفى الرحمة التخصصي', '065555555', 'قسم المشتريات', 'عمّان');
  P('p-o2', 'org', 'مصنع الشرق للأغذية', '064444444', 'م. فادي', 'سحاب');
  P('p-t1', 'trader', 'محلات أبو أحمد للأقمشة', '0786666666', 'أبو أحمد', 'وسط البلد');
  P('p-t2', 'trader', 'معرض السامر للخياطة', '0777777777', 'سامر', 'إربد');
  P('p-v1', 'supplier', 'شركة النسيج الحديث', '0798888888', 'مكتب المبيعات', 'سحاب');
  P('p-v2', 'supplier', 'مستودع الكلف المركزي', '0799999999', 'أبو محمد', 'عمّان');

  add('workshops', { id: 'w1', name: 'مشغل الأمل للخياطة', phone: '0781212121', contact: 'أم محمد', types: ['wt-sew'] });
  add('workshops', { id: 'w2', name: 'مشغل النجمة للخياطة', phone: '0781313131', contact: 'أبو علي', types: ['wt-sew'] });
  add('workshops', { id: 'w3', name: 'مشغل الإبداع للتطريز', phone: '0781414141', contact: 'رامي', types: ['wt-emb'] });
  add('workshops', { id: 'w4', name: 'مطبعة اللمسة', phone: '0781515151', contact: 'هاني', types: ['wt-prt', 'wt-emb'] });

  const I = (id, cat, name, color_id, unit, variant, min_qty) => add('items', { id, cat, name, color_id, unit, variant, min_qty, notes: null });
  I('f1', 'fabric', 'فليس', 'c1', 'كيلو', null, 40);
  I('f2', 'fabric', 'فرنس', 'c2', 'كيلو', null, 30);
  I('f3', 'fabric', 'سكوبه', 'c1', 'كيلو', null, 30);
  I('f4', 'fabric', 'قطن بيكيه', 'c3', 'كيلو', null, 40);
  I('f5', 'fabric', 'جبردين', 'c1', 'يرد', null, 80);
  I('f6', 'fabric', 'جبردين', 'c5', 'يرد', null, 60);
  I('a1', 'acc', 'سحاب', 'c4', 'حبة', '20 سم', 150);
  I('a2', 'acc', 'سحاب', 'c1', 'حبة', '60 سم', 100);
  I('a3', 'acc', 'حبل هودي', 'c3', 'متر', null, 50);
  I('a4', 'acc', 'دروب معدن', null, 'حبة', null, 200);
  I('a5', 'acc', 'أزرار قميص', 'c3', 'دزينة', null, 30);
  I('a6', 'acc', 'مطاط', null, 'متر', '3 سم', 100);
  I('a7', 'acc', 'خيطان تطريز', null, 'لفة', 'ذهبي', 10);

  let code = 0;
  const purchase = (item, qtys, supplier, dt) => {
    const out = [];
    qtys.forEach(q => {
      const r = add('rolls', { code: ++code, item_id: item, qty: q, supplier_id: supplier, date: dt, notes: null });
      add('stock_moves', { date: dt, item_id: item, roll_id: r.id, qty: q, kind: 'purchase', ref_table: 'rolls', ref_id: r.id, note: null });
      out.push(r);
    });
    return out;
  };
  const accIn = (item, q, dt) => add('stock_moves', { date: dt, item_id: item, roll_id: null, qty: q, kind: 'purchase', ref_table: null, ref_id: null, note: 'مشتريات' });
  const r1 = purchase('f1', [24.5, 23.8, 25.2, 24.1, 22.9, 24.7], 'p-v1', day(-40));
  const r2 = purchase('f2', [21.4, 22.6, 20.9, 23.3], 'p-v1', day(-38));
  purchase('f3', [19.8, 20.4, 21.1], 'p-v1', day(-35));
  const r4 = purchase('f4', [18.6, 19.2, 18.9, 19.5], 'p-v1', day(-33));
  purchase('f5', [55, 58, 60, 57], 'p-v1', day(-30));
  purchase('f6', [52], 'p-v1', day(-30));
  accIn('a1', 600, day(-36)); accIn('a2', 140, day(-36)); accIn('a3', 300, day(-36)); accIn('a4', 1000, day(-36));
  accIn('a5', 22, day(-36)); accIn('a6', 400, day(-36)); accIn('a7', 25, day(-36));

  const pt = (id, name, scope, sg, configs = []) => add('piece_types', { id, name, scope, size_group_id: sg, configs });
  pt('pt1', 'بنطلون', 'school', 'sg-kids'); pt('pt2', 'هودي', 'school', 'sg-kids');
  const C3 = ['قطعتين', '3 قطع - بلوزة رز', '3 قطع - سنجل'];
  pt('pt3', 'بدلة رياضة فليس', 'school', 'sg-kids', C3); pt('pt4', 'بدلة رياضة فرنس', 'school', 'sg-kids', C3); pt('pt5', 'بدلة رياضة سكوبه', 'school', 'sg-kids', C3);
  pt('pt6', 'بولو', 'school', 'sg-kids'); pt('pt7', 'بولو كم طويل', 'school', 'sg-kids'); pt('pt8', 'مريول', 'school', 'sg-kids');
  pt('pt9', 'مريول شرعي', 'school', 'sg-kids'); pt('pt10', 'قميص', 'both', 'sg-kids'); pt('pt11', 'تنورة', 'school', 'sg-kids');
  pt('pt12', 'روب طبي', 'pro', 'sg-adult'); pt('pt13', 'بدلة عمل', 'pro', 'sg-adult', ['قطعتين', 'أفرهول']);
  const PR = { pt1: 6, pt2: 9, pt3: 14, pt4: 13, pt5: 12, pt6: 4.5, pt7: 5.5, pt8: 7, pt9: 9, pt10: 5, pt11: 6, pt12: 11, pt13: 18 };
  d.piece_types.forEach(p => (p.price = PR[p.id] ?? null));

  // ---- طلبية مدرسية جارية ----
  const o1 = add('orders', { no: 1, kind: 'school', customer_id: 'p-s1', season: '2026/2027', date: day(-25), due: day(8), status: 'open', notes: 'التسليم على دفعتين', quote_id: null, lines: [
    { id: 'L1', piece_type_id: 'pt3', config: '3 قطع - سنجل', color_id: 'c1', sizes: { 6: 20, 8: 30, 10: 30, 12: 20 }, stages: ['wt-emb'], design: 'شعار المدرسة على الصدر يسار 8 سم - خيط ذهبي' },
    { id: 'L2', piece_type_id: 'pt6', config: null, color_id: 'c3', sizes: { 6: 25, 8: 25, 10: 25, 12: 25 }, stages: ['wt-prt'], design: 'طباعة الشعار على الظهر' },
    { id: 'L3', piece_type_id: 'pt1', config: null, color_id: 'c1', sizes: { 6: 20, 8: 20, 10: 20, 12: 20 }, stages: [], design: null },
  ] });
  let mvNo = 0;
  const mv = (o, kind, stage_id, workshop_id, dt, lines, person) => add('order_moves', { no: ++mvNo, order_id: o.id, kind, stage_id, workshop_id, date: dt, person: person || null, notes: null, cancelled: false, lines });
  const m1 = mv(o1, 'mat_out', 'wt-sew', 'w1', day(-22), [
    { item_id: 'f1', source: 'stock', qty: 48.3, rolls: [{ roll_id: r1[0].id, qty: 24.5 }, { roll_id: r1[1].id, qty: 23.8 }] },
    { item_id: 'f4', source: 'stock', qty: 37.8, rolls: [{ roll_id: r4[0].id, qty: 18.6 }, { roll_id: r4[1].id, qty: 19.2 }] },
    { item_id: 'f5', source: 'external', supplier: 'محل الجبردين - وسط البلد', qty: 110, rolls: [] },
    { item_id: 'a1', source: 'stock', qty: 100, rolls: [] },
  ]);
  [['f1', r1[0].id, -24.5], ['f1', r1[1].id, -23.8], ['f4', r4[0].id, -18.6], ['f4', r4[1].id, -19.2], ['a1', null, -100]].forEach(([it, rl, q]) =>
    add('stock_moves', { date: day(-22), item_id: it, roll_id: rl, qty: q, kind: 'to_workshop', ref_table: 'order_moves', ref_id: m1.id, note: null }));
  mv(o1, 'recv', 'wt-sew', 'w1', day(-12), [{ line_id: 'L1', sizes: { 6: 20, 8: 30, 10: 12 } }, { line_id: 'L2', sizes: { 6: 25, 8: 25, 10: 25, 12: 25 } }, { line_id: 'L3', sizes: { 6: 20, 8: 20, 10: 8 } }], 'أم محمد');
  mv(o1, 'send', 'wt-emb', 'w3', day(-10), [{ line_id: 'L1', sizes: { 6: 20, 8: 30 } }]);
  mv(o1, 'send', 'wt-prt', 'w4', day(-10), [{ line_id: 'L2', sizes: { 6: 25, 8: 25, 10: 25, 12: 25 } }]);
  mv(o1, 'recv', 'wt-emb', 'w3', day(-5), [{ line_id: 'L1', sizes: { 6: 20, 8: 14 } }], 'رامي');
  mv(o1, 'recv', 'wt-prt', 'w4', day(-4), [{ line_id: 'L2', sizes: { 6: 25, 8: 25, 10: 20 } }], 'هاني');
  mv(o1, 'rework', 'wt-prt', 'w4', day(-3), [{ line_id: 'L2', sizes: { 10: 2 } }]);
  mv(o1, 'deliver', null, null, day(-2), [{ line_id: 'L2', sizes: { 6: 25, 8: 25 } }, { line_id: 'L3', sizes: { 6: 20, 8: 15 } }, { line_id: 'L1', sizes: { 6: 20 } }], 'أ. سناء');

  // ---- طلبية مهنية متأخرة ----
  const o2 = add('orders', { no: 2, kind: 'pro', customer_id: 'p-o1', season: '2026', date: day(-30), due: day(-3), status: 'open', notes: null, quote_id: null, lines: [
    { id: 'L4', piece_type_id: 'pt12', config: null, color_id: 'c6', sizes: { S: 15, M: 30, L: 30, XL: 15 }, stages: ['wt-emb'], design: 'اسم المستشفى على الجيب' },
  ] });
  const m2 = mv(o2, 'mat_out', 'wt-sew', 'w2', day(-26), [{ item_id: 'f2', source: 'stock', qty: 44, rolls: [{ roll_id: r2[0].id, qty: 21.4 }, { roll_id: r2[1].id, qty: 22.6 }] }]);
  [[r2[0].id, -21.4], [r2[1].id, -22.6]].forEach(([rl, q]) => add('stock_moves', { date: day(-26), item_id: 'f2', roll_id: rl, qty: q, kind: 'to_workshop', ref_table: 'order_moves', ref_id: m2.id, note: null }));
  mv(o2, 'recv', 'wt-sew', 'w2', day(-9), [{ line_id: 'L4', sizes: { S: 15, M: 30, L: 12 } }], 'أبو علي');
  mv(o2, 'send', 'wt-emb', 'w4', day(-8), [{ line_id: 'L4', sizes: { S: 15, M: 30 } }]);

  // ---- طلبية جديدة ----
  add('orders', { no: 3, kind: 'school', customer_id: 'p-s2', season: '2026/2027', date: day(-1), due: day(30), status: 'open', notes: null, quote_id: null, lines: [
    { id: 'L5', piece_type_id: 'pt8', config: null, color_id: 'c7', sizes: { 6: 30, 8: 30, 10: 30, 12: 30, 14: 20 }, stages: ['wt-emb'], design: null },
    { id: 'L6', piece_type_id: 'pt10', config: null, color_id: 'c3', sizes: { 6: 30, 8: 30, 10: 30, 12: 30, 14: 20 }, stages: [], design: null },
  ] });

  // ---- مبيعات ----
  const s1 = add('sales', { no: 1, trader_id: 'p-t1', date: day(-6), status: 'delivered', notes: null, lines: [
    { item_id: 'f1', qty: 12.5, rolls: [{ roll_id: r1[2].id, qty: 12.5 }] }, { item_id: 'a1', qty: 50, rolls: [] }] });
  add('stock_moves', { date: day(-6), item_id: 'f1', roll_id: r1[2].id, qty: -12.5, kind: 'sale', ref_table: 'sales', ref_id: s1.id, note: null });
  add('stock_moves', { date: day(-6), item_id: 'a1', roll_id: null, qty: -50, kind: 'sale', ref_table: 'sales', ref_id: s1.id, note: null });
  add('sales', { no: 2, trader_id: 'p-t2', date: day(0), status: 'draft', notes: 'بانتظار تأكيد الكمية', lines: [{ item_id: 'f2', qty: 20, rolls: [] }] });

  // ---- عروض أسعار ----
  add('quotes', { no: 1, kind: 'school', customer_id: 'p-s3', date: day(-4), valid_days: 15, status: 'sent', terms: d.settings[0].quote_terms, notes: null, order_id: null, lines: [
    { piece_type_id: 'pt3', config: 'قطعتين', color_id: 'c1', sizes_text: '6 - 16', qty: 250, price: 14 },
    { piece_type_id: 'pt6', config: null, color_id: 'c3', sizes_text: '6 - 16', qty: 250, price: 4.5 }] });
  add('quotes', { no: 2, kind: 'pro', customer_id: 'p-o2', date: day(-1), valid_days: 15, status: 'draft', terms: d.settings[0].quote_terms, notes: null, order_id: null, lines: [
    { piece_type_id: 'pt13', config: 'قطعتين', color_id: 'c2', sizes_text: 'M - 3XL', qty: 120, price: 18 }] });
  return d;
}
