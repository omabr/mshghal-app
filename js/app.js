// تشغيل التطبيق: الدخول، الهيكل، التنقل
import { h, icon, toast, field, input, $ } from './core.js';
import { S, connect, loadAll, loadProfile, signIn, signUp, signOut, settings, get } from './db.js';
import { SECTIONS, can, framed, menuSheet } from './ui.js';
import { renderInventory, renderItem, renderSales, renderSale } from './pages-inv.js';
import { renderOrders, renderOrder, renderQuotes, renderQuote } from './pages-orders.js';
import { renderHome, renderWorkshops, renderWorkshop, renderReports, renderSetup, globalSearch } from './pages-misc.js';

const ROUTES = {
  home: { sec: 'home', perm: null, r: renderHome },
  inventory: { sec: 'inv', perm: 'inventory', r: renderInventory },
  item: { sec: 'inv', perm: 'inventory', r: renderItem, up: ['inventory', 'المخزون'] },
  sales: { sec: 'sal', perm: 'sales', r: renderSales },
  sale: { sec: 'sal', perm: 'sales', r: renderSale, up: ['sales', 'المبيعات'] },
  school: { sec: 'sch', perm: 'school', r: root => renderOrders(root, 'school') },
  pro: { sec: 'pro', perm: 'pro', r: root => renderOrders(root, 'pro') },
  order: { sec: 'sch', perm: null, r: renderOrder },
  quotes: { sec: 'quo', perm: 'quotes', r: renderQuotes },
  quote: { sec: 'quo', perm: 'quotes', r: renderQuote, up: ['quotes', 'عروض الأسعار'] },
  workshops: { sec: 'wsh', perm: 'workshops', r: renderWorkshops },
  workshop: { sec: 'wsh', perm: 'workshops', r: renderWorkshop, up: ['workshops', 'المشاغل'] },
  reports: { sec: 'rep', perm: 'reports', r: renderReports },
  setup: { sec: 'set', perm: 'setup', r: renderSetup },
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
  return ROUTES[name].up || ['home', 'الرئيسية'];
}

let shell, view, topL, lastKey = '';
function brandLogo() { const st = settings(); return h('div', { class: 'logo-sq' }, st.logo ? h('img', { src: st.logo, alt: '' }) : icon('scissors')); }
function buildShell() {
  document.getElementById('boot')?.remove();
  const app = document.getElementById('app');
  app.innerHTML = '';
  view = h('main', { class: 'view', id: 'view' });
  topL = h('div', { class: 'top-l' });
  const top = h('header', { class: 'top' }, topL,
    h('button', { class: 'icon-btn round', 'aria-label': 'بحث', title: 'بحث', onclick: globalSearch }, icon('search')),
    h('button', { class: 'icon-btn round', 'aria-label': 'الحساب', title: 'الحساب', onclick: userMenu }, icon('user')));
  shell = h('div', { class: 'shell' },
    S.mode === 'demo' ? h('div', { class: 'demo-bar' }, 'نسخة تجريبية — البيانات على هذا الجهاز بس') : null,
    top, view);
  app.append(shell);
}
function userMenu() {
  const items = [
    S.mode === 'cloud' ? ['تحديث البيانات', 'refresh', refresh] : null,
    can('setup') ? ['الإعدادات', 'sliders', () => (location.hash = 'setup')] : null,
    S.mode === 'cloud' ? ['تسجيل خروج', 'logout', signOut, 'danger'] : null,
  ].filter(Boolean);
  menuSheet((S.profile?.full_name || S.user?.email || 'الحساب') + ' · ' + (S.profile?.role === 'admin' ? 'مدير' : 'موظف'), items);
}
function drawTop(name, id) {
  topL.innerHTML = '';
  const up = upOf(name, id);
  if (!up) topL.append(h('a', { class: 'brand-m', href: '#home' }, brandLogo(), h('span', { class: 't' }, settings().name || 'إدارة المشغل')));
  else topL.append(h('a', { class: 'back-btn', href: '#' + up[0] }, icon('chevR'), h('span', null, up[1])));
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
  shell.dataset.sec = sec;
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
  document.title = (t ? t + ' · ' : '') + (settings().name || 'إدارة المشغل');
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
    const name = input({ autocomplete: 'name' }), email = input({ type: 'email', autocomplete: 'email', inputmode: 'email', dir: 'ltr' }), pass = input({ type: 'password', autocomplete: mode === 'in' ? 'current-password' : 'new-password', dir: 'ltr' });
    const err = h('div', { class: 'alert bad', hidden: true });
    const go = h('button', { class: 'btn primary block', type: 'submit' }, mode === 'in' ? 'دخول' : 'إنشاء حساب');
    const form = h('form', { class: 'form', onsubmit: async e => {
      e.preventDefault(); err.hidden = true; go.disabled = true;
      try {
        if (mode === 'in') { await signIn(email.value.trim(), pass.value); await afterLogin(); }
        else {
          if (!name.value.trim()) throw new Error('اكتب اسمك');
          const ok = await signUp(email.value.trim(), pass.value, name.value.trim());
          if (ok) await afterLogin(); else { mode = 'in'; draw('تم إنشاء الحساب. إذا وصلك إيميل تأكيد، أكّده وبعدين سجّل دخول.'); }
        }
      } catch (ex) { err.textContent = ex.message; err.hidden = false; } finally { go.disabled = false; }
    } },
      mode === 'up' ? field('الاسم', name) : null, field('الإيميل', email), field('كلمة السر', pass), err, go);
    card.append(h('div', { class: 'boot-logo' }, icon('scissors')), h('h1', null, settings().name && settings().name !== 'اسم المنشأة' ? settings().name : 'إدارة المشغل'),
      h('p', null, mode === 'in' ? 'سجّل دخول لتكمل شغلك' : 'حساب جديد — بيحتاج تفعيل من المدير'),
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
  S.onData = scheduleRender;
  buildShell();
  render(true);
}

window.addEventListener('hashchange', () => render(true));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.mode === 'cloud' && view) loadAll().then(scheduleRender).catch(() => {}); });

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
