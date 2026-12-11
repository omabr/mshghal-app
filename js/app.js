// تشغيل التطبيق: الدخول، الهيكل، التنقل
import { h, icon, toast, field, input, $ } from './core.js';
import { S, connect, loadAll, loadProfile, signIn, signUp, signOut, settings, get, subscribe, loginName } from './db.js';
import { SECTIONS, can, framed, menuSheet, brandEl, FIN_URL } from './ui.js';
import { renderInventory, renderItem, renderSales, renderSale } from './pages-inv.js';
import { renderOrders, renderOrder, renderQuotes, renderQuote } from './pages-orders.js';
import { renderHome, renderWorkshops, renderWorkshop, renderReports, renderSetup, globalSearch, renderParty, quickAdd, computeAlerts, alertsSheet } from './pages-misc.js';

const ROUTES = {
  home: { sec: 'home', perm: null, r: renderHome },
  inventory: { sec: 'inv', perm: 'inventory', r: renderInventory },
  item: { sec: 'inv', perm: 'inventory', r: renderItem, up: ['inventory', 'المخزون'] },
  sales: { sec: 'sal', perm: 'sales', r: renderSales },
  sale: { sec: 'sal', perm: 'sales', r: renderSale, up: ['sales', 'التجار'] },
  school: { sec: 'sch', perm: 'school', r: root => renderOrders(root, 'school') },
  pro: { sec: 'pro', perm: 'pro', r: root => renderOrders(root, 'pro') },
  order: { sec: 'sch', perm: null, r: renderOrder },
  quotes: { sec: 'quo', perm: 'quotes', r: renderQuotes },
  quote: { sec: 'quo', perm: 'quotes', r: renderQuote, up: ['quotes', 'عروض الأسعار'] },
  workshops: { sec: 'wsh', perm: 'workshops', r: renderWorkshops },
  workshop: { sec: 'wsh', perm: 'workshops', r: renderWorkshop, up: ['workshops', 'المشاغل'] },
  reports: { sec: 'rep', perm: 'reports', r: renderReports },
  setup: { sec: 'set', perm: 'setup', r: renderSetup },
  party: { sec: 'set', perm: null, r: renderParty },
};
function parse() {
  const raw = decodeURIComponent(location.hash.slice(1)) || 'home';
  const i = raw.indexOf('-');
  const name = i > 0 ? raw.slice(0, i) : raw, id = i > 0 ? raw.slice(i + 1) : null;
  return ROUTES[name] ? { name, id } : { name: 'home', id: null };
}
function upOf(name, id) {
  if (name === 'home') return null;
  if (name === 'order') { const o = get('orders', id); return o?.kind === 'pro' ? ['pro', 'الزي المهني'] : ['school', 'الزي المدرسي']; }
  if ((name === 'reports' || name === 'setup') && id) return [name, name === 'reports' ? 'التقارير' : 'الإعدادات'];
  if (name === 'inventory' && id) return ['inventory', 'المخزون'];
  if (name === 'item') { const it = get('items', id); return it ? ['inventory-' + (it.cat === 'acc' ? 'acc' : 'fabric'), it.cat === 'acc' ? 'الكلف' : 'القماش'] : ['inventory', 'المخزون']; }
  if (name === 'party') { const k = get('parties', id)?.kind; return { school: ['school', 'الزي المدرسي'], org: ['pro', 'الزي المهني'], trader: ['sales', 'التجار'], supplier: ['inventory', 'المخزون'] }[k] || ['home', 'الرئيسية']; }
  return ROUTES[name].up || ['home', 'الرئيسية'];
}

let shell, view, topL, bell, side, tabbar, lastKey = '';
const PARTY_SEC = { school: 'sch', org: 'pro', trader: 'sal', supplier: 'inv' };
function buildShell() {
  document.getElementById('boot')?.remove();
  const app = document.getElementById('app');
  app.innerHTML = '';
  view = h('main', { class: 'view', id: 'view' });
  topL = h('div', { class: 'top-l' });
  bell = h('button', { class: 'icon-btn round', 'aria-label': 'التنبيهات', title: 'التنبيهات', onclick: alertsSheet }, icon('bell'));
  // يمين: زر القائمة (التقارير والإعدادات والحساب) — يسار: بحث وتنبيهات
  const top = h('header', { class: 'top' }, h('div', { class: 'top-in' },
    h('button', { class: 'icon-btn round menu-btn', 'aria-label': 'القائمة', title: 'القائمة', onclick: openDrawer }, icon('menu')),
    topL,
    h('button', { class: 'icon-btn round', 'aria-label': 'بحث', title: 'بحث', onclick: globalSearch }, icon('search')), bell));
  const navA = s => h('a', { class: 'nav-a', href: '#' + s.k, 'data-k': s.k, 'data-sec': s.sec }, h('span', { class: 'ni' }, icon(s.icon)), s.label);
  side = h('aside', { class: 'side' }, brandEl(true),
    h('button', { class: 'btn primary block new', onclick: quickAdd }, icon('plus'), 'إضافة سريعة'),
    SECTIONS.filter(s => !s.extra && (s.k === 'home' || can(s.k))).map(navA),
    h('div', { class: 'foot' },
      SECTIONS.filter(s => s.extra && can(s.k)).map(s => h('a', { class: 'nav-a sm', href: '#' + s.k, 'data-k': s.k, 'data-sec': s.sec }, icon(s.icon), s.label)),
      can('finance') ? h('a', { class: 'nav-a sm', href: FIN_URL }, icon('cash'), 'الحسابات والمصاري') : null,
      h('button', { class: 'nav-a sm', onclick: userMenu }, icon('user'), h('span', { class: 'el' }, S.profile?.full_name || loginName(S.profile) || 'الحساب'))));
  const tb = [['home', 'الرئيسية', 'home'], ['school', 'المدرسي', 'school'], ['+', '', 'plus'], ['pro', 'المهني', 'brief'], ['inventory', 'المخزون', 'box']];
  tabbar = h('nav', { class: 'tabbar' }, tb.map(([k, l, ic]) => k === '+'
    ? h('a', { class: 'plus', href: 'javascript:void 0', 'aria-label': 'إضافة سريعة', onclick(e) { e.preventDefault(); quickAdd(); } }, h('span', { class: 'pb' }, icon('plus')))
    : (k === 'home' || can(k)) ? h('a', { href: '#' + k, 'data-k': k }, icon(ic), l) : h('span')));
  shell = h('div', { class: 'shell' }, side,
    h('div', { class: 'main' }, S.mode === 'demo' ? h('div', { class: 'demo-bar' }, 'نسخة تجريبية — البيانات على هذا الجهاز بس') : null, top, view),
    tabbar);
  app.append(shell);
}
// القائمة الجانبية (من اليمين)
function openDrawer() {
  if (document.querySelector('.drawer-back')) return;
  const close = () => { back.classList.remove('open'); setTimeout(() => back.remove(), 220); document.body.style.overflow = ''; };
  const it = (l, ic, fn, cls) => h('button', { class: 'dr-i ' + (cls || ''), onclick() { close(); setTimeout(fn, 160); } }, h('span', { class: 'mi' }, icon(ic)), h('span', { class: 'sp' }, l));
  const p = S.profile;
  const panel = h('nav', { class: 'drawer', 'aria-label': 'القائمة' },
    h('div', { class: 'dr-h' }, brandEl(true), h('button', { class: 'icon-btn sm', 'aria-label': 'إغلاق', onclick: close }, icon('x'))),
    h('div', { class: 'dr-user' }, h('span', { class: 'av' }, icon('user')), h('div', null, h('b', null, p?.full_name || loginName(p) || 'الحساب'), h('span', null, p?.role === 'admin' ? 'مدير' : 'موظف'))),
    h('div', { class: 'dr-list' },
      can('finance') ? it('الحسابات والمصاري', 'cash', () => (location.href = FIN_URL)) : null,
      can('reports') ? it('التقارير', 'chart', () => (location.hash = 'reports')) : null,
      can('setup') ? it('الإعدادات', 'sliders', () => (location.hash = 'setup')) : null),
    h('div', { class: 'dr-list foot' },
      S.mode === 'cloud' ? it('تحديث البيانات', 'refresh', refresh) : null,
      S.mode === 'cloud' ? it('تسجيل خروج', 'logout', signOut, 'danger') : null));
  const back = h('div', { class: 'drawer-back' }, panel);
  back.addEventListener('mousedown', e => { if (e.target === back) close(); });
  document.body.append(back);
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => back.classList.add('open'));
}
function userMenu() {
  const items = [
    S.mode === 'cloud' ? ['تحديث البيانات', 'refresh', refresh] : null,
    S.mode === 'cloud' ? ['تسجيل خروج', 'logout', signOut, 'danger'] : null,
  ].filter(Boolean);
  if (!items.length) { toast('هذي نسخة تجريبية'); return; }
  menuSheet((S.profile?.full_name || loginName(S.profile) || 'الحساب') + ' · ' + (S.profile?.role === 'admin' ? 'مدير' : 'موظف'), items);
}
function drawTop(name, id) {
  topL.innerHTML = '';
  const up = upOf(name, id);
  if (!up) topL.append(h('a', { href: '#home', class: 'top-brand' }, brandEl(false)));
  else topL.append(h('a', { class: 'back-btn', href: '#' + up[0] }, icon('chevR'), h('span', null, up[1])));
  const n = computeAlerts().length;
  bell.querySelector('.badge')?.remove();
  if (n) bell.append(h('span', { class: 'badge num' }, n > 99 ? '99+' : String(n)));
}

function render(force) {
  if (!view) return;
  const { name, id } = parse();
  const R = ROUTES[name];
  const key = name + ':' + (id || '');
  const sameRoute = key === lastKey;
  const y = window.scrollY;
  let sec = R.sec;
  if (name === 'order') sec = get('orders', id)?.kind === 'pro' ? 'pro' : 'sch';
  if (name === 'party') sec = PARTY_SEC[get('parties', id)?.kind] || 'set';
  shell.dataset.sec = sec;
  const navK = name === 'order' ? (get('orders', id)?.kind || 'school') : ({ item: 'inventory', sale: 'sales', quote: 'quotes', workshop: 'workshops', party: { school: 'school', org: 'pro', trader: 'sales', supplier: 'inventory' }[get('parties', id)?.kind] }[name] || name);
  shell.querySelectorAll('[data-k]').forEach(a => a.classList.toggle('on', a.dataset.k === navK));
  drawTop(name, id);
  view.innerHTML = '';
  const perm = name === 'order' ? (get('orders', id)?.kind === 'pro' ? 'pro' : 'school') : R.perm;
  if (perm && !can(perm)) view.append(h('div', { class: 'card' }, h('div', { class: 'empty' }, h('b', null, 'ما عندك صلاحية لهذا القسم'), 'اطلب من المدير يفعّلها لك.')));
  else {
    try { R.r(view, id); } catch (e) { console.error(e); view.append(h('div', { class: 'alert bad' }, icon('alert'), 'صار خطأ بعرض الصفحة: ' + e.message)); }
  }
  lastKey = key;
  if (sameRoute && !force) window.scrollTo(0, y); else window.scrollTo(0, 0);
  const t = SECTIONS.find(s => s.k === name)?.label;
  document.title = (t && name !== 'home' ? t + ' · ' : '') + 'غُرزة';
}
let pending = false;
function scheduleRender() { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; render(); }); }
async function refresh() {
  try { await loadAll(); scheduleRender(); toast('تم تحديث البيانات'); } catch (e) { toast(e.message, 'bad'); }
}

// ---------- شاشة الدخول ----------
function authScreen(msg) {
  document.getElementById('boot')?.remove();
  const app = document.getElementById('app'); app.innerHTML = '';
  let mode = 'in';
  const card = h('div', { class: 'auth-card' });
  const draw = (note) => {
    card.innerHTML = '';
    const name = input({ autocomplete: 'name' }), email = input({ autocomplete: 'username', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', dir: 'auto', placeholder: mode === 'in' ? '' : 'اسم قصير بدون فراغات' }), pass = input({ type: 'password', autocomplete: mode === 'in' ? 'current-password' : 'new-password', dir: 'ltr' });
    const err = h('div', { class: 'alert bad', hidden: true });
    const go = h('button', { class: 'btn primary block', type: 'submit' }, mode === 'in' ? 'دخول' : 'إنشاء حساب');
    const form = h('form', { class: 'form', onsubmit: async e => {
      e.preventDefault(); err.hidden = true; go.disabled = true;
      try {
        if (mode === 'in') { await signIn(email.value.trim(), pass.value); await afterLogin(); }
        else {
          if (!name.value.trim()) throw new Error('اكتب اسمك');
          const ok = await signUp(email.value.trim(), pass.value, name.value.trim());
          if (ok) await afterLogin(); else { mode = 'in'; draw('تم إنشاء الحساب، سجّل دخول.'); }
        }
      } catch (ex) { err.textContent = ex.message; err.hidden = false; } finally { go.disabled = false; }
    } },
      mode === 'up' ? field('اسمك', name) : null, field('اسم المستخدم', email), field('كلمة السر', pass, { hint: mode === 'up' ? '6 خانات على الأقل' : null }), err, go);
    card.append(h('img', { class: 'logo', src: 'icon.svg', alt: '' }), h('h1', null, 'غُرزة'),
      h('p', null, mode === 'in' ? 'أهلاً فيك، سجّل دخول لتكمل شغلك' : 'حساب جديد — بيحتاج تفعيل من المدير'),
      note || msg ? h('div', { class: 'alert info', style: { marginBottom: '14px' } }, icon('info'), note || msg) : null, form,
      h('div', { style: { textAlign: 'center', marginTop: '14px' } }, h('button', { class: 'btn ghost sm', type: 'button', onclick() { mode = mode === 'in' ? 'up' : 'in'; draw(); } }, mode === 'in' ? 'ما عندك حساب؟ سجّل' : 'عندك حساب؟ ادخل')));
  };
  draw();
  app.append(h('div', { class: 'auth' }, card));
}
function waitingScreen() {
  document.getElementById('boot')?.remove();
  const app = document.getElementById('app'); app.innerHTML = '';
  app.append(h('div', { class: 'auth' }, h('div', { class: 'auth-card', style: { textAlign: 'center' } },
    h('div', { class: 'boot-logo' }, icon('clock')), h('h1', null, 'حسابك بانتظار التفعيل'),
    h('p', null, 'اطلب من المدير يفعّل حسابك من الإعدادات ← المستخدمين، وبعدين اضغط تحديث.'),
    h('div', { class: 'row-g', style: { justifyContent: 'center' } }, h('button', { class: 'btn primary', onclick: () => location.reload() }, icon('refresh'), 'تحديث'), h('button', { class: 'btn ghost', onclick: signOut }, 'خروج')))));
}
async function afterLogin() {
  const p = await loadProfile();
  if (!p) throw new Error('ما لقينا ملف المستخدم. تأكد إنك شغّلت ملف schema.sql كامل.');
  if (!p.active) { waitingScreen(); return; }
  await start();
}
async function start() {
  await loadAll();
  subscribe();
  S.onData = scheduleRender;
  buildShell();
  render(true);
}

window.addEventListener('hashchange', () => render(true));
// لما يرجع المستخدم للتطبيق بعد غياب طويل، بنحدّث كل البيانات (التحديث اللحظي بيغطي الباقي)
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
  if (S.mode === 'cloud' && view && hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) loadAll().then(scheduleRender).catch(() => {});
});

(async function boot() {
  try {
    await connect();
    if (S.mode === 'demo') { await start(); }
    else if (!S.user) authScreen();
    else await afterLogin();
    if (S.mode === 'cloud') S.sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT') location.reload(); });
  } catch (e) {
    console.error(e);
    document.getElementById('boot')?.remove();
    $('#app').innerHTML = '';
    $('#app').append(h('div', { class: 'auth' }, h('div', { class: 'auth-card' }, h('h1', null, 'ما قدرنا نشغّل التطبيق'), h('div', { class: 'alert bad' }, icon('alert'), e.message),
      h('p', { style: { marginTop: '12px' } }, 'تأكد من الإنترنت، ومن قيم config.js، وإنك شغّلت schema.sql في Supabase.'), h('button', { class: 'btn primary', onclick: () => location.reload() }, 'حاول مرة ثانية'))));
  }
  if ('serviceWorker' in navigator && !framed && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
