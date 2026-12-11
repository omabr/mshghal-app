// نماذج البيانات الأساسية + حقول البحث الذكي الجاهزة (مع إضافة سريعة)
import { h, icon, sheet, field, input, numInput, select, combo, toast, imageToDataURL, chip } from './core.js';
import { S, all, active, get, insert, update } from './db.js';
import { KIND_LABEL, itemLabel, itemOptions, colorName, sewId } from './logic.js';
import { guard } from './ui.js';

// نموذج عام داخل نافذة: يرجع Promise بالـ id بعد الحفظ
function formSheet(title, body, onSave, { wide, saveLabel = 'حفظ' } = {}) {
  return new Promise(res => {
    let done = false;
    const saveBtn = h('button', { class: 'btn primary', onclick: guard(async () => {
      saveBtn.disabled = true;
      try { const id = await onSave(); if (id) { done = true; s.close(); res(id); } } finally { saveBtn.disabled = false; }
    }) }, icon('check'), saveLabel);
    const s = sheet({ title, body, wide, actions: [h('button', { class: 'btn ghost', onclick: () => s.close() }, 'إلغاء'), saveBtn], onClose() { if (!done) res(null); } });
  });
}
const need = (v, msg) => { if (!String(v ?? '').trim()) throw new Error(msg); };

// ---------- اللون ----------
export function colorForm(preset = {}) {
  const name = input({ value: preset.name || '' }), hex = h('input', { type: 'color', class: 'inp', value: preset.hex || '#4F6BED', style: { height: '44px', padding: '4px' } });
  return formSheet(preset.id ? 'تعديل لون' : 'لون جديد', h('div', { class: 'form' }, field('اسم اللون', name, { req: true }), field('درجة اللون', hex)), async () => {
    need(name.value, 'اكتب اسم اللون');
    if (preset.id) { await update('colors', preset.id, { name: name.value.trim(), hex: hex.value }); return preset.id; }
    return (await insert('colors', { name: name.value.trim(), hex: hex.value })).id;
  });
}
export function colorCombo(value, onChange, opts = {}) {
  return combo({
    value, onChange, placeholder: 'اختر اللون…', createLabel: 'لون جديد',
    options: () => active('colors').map(c => ({ id: c.id, label: c.name })),
    onCreate: q => colorForm({ name: q }), ...opts,
  });
}

// ---------- الأطراف (مدارس/جهات/تجار/موردين) ----------
export function partyForm(kind, p = {}) {
  const f = { name: input({ value: p.name || '' }), phone: input({ value: p.phone || '', type: 'tel', inputmode: 'tel' }), contact: input({ value: p.contact || '' }), address: input({ value: p.address || '' }), notes: h('textarea', { class: 'inp', value: p.notes || '' }) };
  let logo = p.logo || null;
  const prev = h('div', { class: 'av', style: { width: '56px', height: '56px' } });
  const drawLogo = () => { prev.innerHTML = ''; prev.append(logo ? h('img', { src: logo, alt: '' }) : icon('building')); };
  drawLogo();
  const file = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: guard(async e => { const fl = e.target.files[0]; if (fl) { logo = await imageToDataURL(fl, 300); drawLogo(); } }) });
  const withLogo = kind === 'school' || kind === 'org';
  const body = h('div', { class: 'form' },
    field('الاسم', f.name, { req: true }),
    h('div', { class: 'two' }, field('الهاتف', f.phone), field('الشخص المسؤول', f.contact)),
    field('العنوان', f.address),
    withLogo ? field('الشعار (يظهر في سندات التطريز والطباعة)', h('div', { class: 'row-g' }, prev, h('button', { class: 'btn ghost sm', type: 'button', onclick: () => file.click() }, icon('upload'), 'رفع صورة'), logo ? h('button', { class: 'btn ghost sm', type: 'button', onclick() { logo = null; drawLogo(); } }, 'إزالة') : null, file)) : null,
    field('ملاحظات', f.notes));
  return formSheet((p.id ? 'تعديل ' : 'إضافة ') + KIND_LABEL[kind], body, async () => {
    need(f.name.value, 'اكتب الاسم');
    const row = { kind, name: f.name.value.trim(), phone: f.phone.value.trim(), contact: f.contact.value.trim(), address: f.address.value.trim(), notes: f.notes.value.trim(), logo };
    if (p.id) { await update('parties', p.id, row); return p.id; }
    return (await insert('parties', row)).id;
  });
}
export function partyCombo(kind, value, onChange, opts = {}) {
  return combo({
    value, onChange, placeholder: 'ابحث عن ' + KIND_LABEL[kind] + '…', createLabel: 'إضافة ' + KIND_LABEL[kind],
    options: () => active('parties').filter(p => p.kind === kind).map(p => ({ id: p.id, label: p.name, sub: [p.contact, p.phone].filter(Boolean).join(' · ') })),
    onCreate: q => partyForm(kind, { name: q }), ...opts,
  });
}

// ---------- أصناف المخزون ----------
export function itemForm(it = {}, preset = {}) {
  const cat = it.cat || preset.cat || 'fabric';
  const st = { cat, color_id: it.color_id || null };
  const name = input({ value: it.name || preset.name || '', placeholder: 'مثال: فليس، سحاب، حبل…' });
  const variant = input({ value: it.variant || '', placeholder: 'مثال: 20 سم، 3 سم، ذهبي' });
  const min = numInput({ value: it.min_qty ?? '' });
  const notes = h('textarea', { class: 'inp', value: it.notes || '' });
  const unitBox = h('div');
  let unit = it.unit || (cat === 'fabric' ? 'كيلو' : 'حبة');
  const drawUnit = () => {
    unitBox.innerHTML = '';
    if (st.cat === 'fabric') {
      if (!['كيلو', 'يرد'].includes(unit)) unit = 'كيلو';
      unitBox.append(field('وحدة القياس للثوب', select([{ v: 'كيلو', l: 'بالوزن (كيلو)' }, { v: 'يرد', l: 'بالطول (يرد)' }], unit, v => (unit = v)), { hint: 'كل ثوب بنسجل وزنه أو طوله، والبيع بنفس الوحدة' }));
    } else {
      unitBox.append(field('الوحدة', select(active('units').map(u => ({ v: u.name, l: u.name })), unit, v => (unit = v))));
    }
  };
  drawUnit();
  const catSeg = h('div', { class: 'pick' });
  const drawCat = () => { catSeg.innerHTML = ''; [['fabric', 'قماش'], ['acc', 'كلف']].forEach(([v, l]) => catSeg.append(h('button', { type: 'button', class: st.cat === v ? 'on' : '', onclick() { st.cat = v; unit = v === 'fabric' ? 'كيلو' : 'حبة'; drawCat(); drawUnit(); } }, l))); };
  drawCat();
  const body = h('div', { class: 'form' },
    it.id ? null : field('الفئة', catSeg),
    field('الاسم', name, { req: true }),
    h('div', { class: 'two' }, field('اللون', colorCombo(st.color_id, v => (st.color_id = v))), field('المقاس / الوصف', variant)),
    unitBox,
    field('الحد الأدنى للتنبيه', min, { hint: 'لما توصل الكمية لهالرقم أو أقل، بنبهك' }),
    field('ملاحظات', notes));
  return formSheet(it.id ? 'تعديل صنف' : 'صنف جديد', body, async () => {
    need(name.value, 'اكتب اسم الصنف');
    const row = { cat: st.cat, name: name.value.trim(), color_id: st.color_id, unit, variant: variant.value.trim(), min_qty: +min.value || 0, notes: notes.value.trim() };
    const dup = active('items').find(x => x.id !== it.id && itemLabel(x) === itemLabel(row));
    if (dup) throw new Error('هذا الصنف موجود من قبل: ' + itemLabel(dup));
    if (it.id) { await update('items', it.id, row); return it.id; }
    return (await insert('items', row)).id;
  });
}
export function itemCombo(value, onChange, { cat, ...opts } = {}) {
  return combo({
    value, onChange, placeholder: cat === 'fabric' ? 'ابحث عن قماش…' : cat === 'acc' ? 'ابحث عن صنف كلف…' : 'ابحث عن صنف (قماش أو كلف)…', createLabel: 'صنف جديد',
    options: () => itemOptions(cat), onCreate: q => itemForm({}, { name: q, cat }), ...opts,
  });
}

// ---------- أنواع القطع ----------
export function pieceTypeForm(pt = {}, preset = {}) {
  const st = { scope: pt.scope || preset.scope || 'both', size_group_id: pt.size_group_id ?? (preset.scope === 'pro' ? 'sg-adult' : 'sg-kids'), configs: [...(pt.configs || [])] };
  if (!get('size_groups', st.size_group_id)) st.size_group_id = active('size_groups')[0]?.id || null;
  const name = input({ value: pt.name || preset.name || '' });
  const scopeBox = h('div', { class: 'pick' });
  const drawScope = () => { scopeBox.innerHTML = ''; [['school', 'مدرسي'], ['pro', 'مهني'], ['both', 'الاثنين']].forEach(([v, l]) => scopeBox.append(h('button', { type: 'button', class: st.scope === v ? 'on' : '', onclick() { st.scope = v; drawScope(); } }, l))); };
  drawScope();
  const cfgBox = h('div', { class: 'stack', style: { gap: '8px' } });
  const newCfg = input({ placeholder: 'مثال: قطعتين، 3 قطع - سنجل' });
  const drawCfg = () => {
    cfgBox.innerHTML = '';
    if (st.configs.length) cfgBox.append(h('div', { class: 'pick' }, st.configs.map((c, i) => h('button', { type: 'button', class: 'on', title: 'حذف', onclick() { st.configs.splice(i, 1); drawCfg(); } }, c, ' ✕'))));
    cfgBox.append(h('div', { class: 'row-g' }, h('div', { class: 'sp' }, newCfg), h('button', { class: 'btn soft', type: 'button', onclick() { const v = newCfg.value.trim(); if (v && !st.configs.includes(v)) { st.configs.push(v); newCfg.value = ''; drawCfg(); } } }, icon('plus'), 'إضافة')));
  };
  drawCfg();
  const price = numInput({ value: pt.price ?? '', placeholder: 'اختياري' });
  const sgOpts = [{ v: '', l: 'بدون مقاسات (عدد إجمالي)' }, ...active('size_groups').map(g => ({ v: g.id, l: `${g.name} (${(g.sizes || []).join('، ')})` }))];
  const body = h('div', { class: 'form' },
    field('اسم القطعة', name, { req: true }),
    field('القسم', scopeBox),
    field('المقاسات', select(sgOpts, st.size_group_id || '', v => (st.size_group_id = v || null))),
    field('التشكيلات (اختياري)', cfgBox, { hint: 'مثل البدلات: قطعتين / 3 قطع - بلوزة رز / 3 قطع - سنجل' }),
    field('سعر البيع الافتراضي للقطعة', price, { hint: 'بيتعبّى لحاله بعروض الأسعار، وبتقدر تغيّره' }));
  return formSheet(pt.id ? 'تعديل نوع قطعة' : 'نوع قطعة جديد', body, async () => {
    need(name.value, 'اكتب اسم القطعة');
    const row = { name: name.value.trim(), scope: st.scope, size_group_id: st.size_group_id, configs: st.configs, price: price.value === '' ? null : +price.value };
    if (pt.id) { await update('piece_types', pt.id, row); return pt.id; }
    return (await insert('piece_types', row)).id;
  });
}
export function ptCombo(scope, value, onChange) {
  return combo({
    value, onChange, placeholder: 'ابحث عن نوع القطعة…', createLabel: 'نوع قطعة جديد',
    options: () => active('piece_types').filter(p => !scope || p.scope === 'both' || p.scope === scope).map(p => ({ id: p.id, label: p.name, sub: (p.configs || []).join(' · ') })),
    onCreate: q => pieceTypeForm({}, { name: q, scope }),
  });
}

// ---------- المشاغل ----------
export function workshopForm(w = {}, preset = {}) {
  const st = { types: [...(w.types || preset.types || [])] };
  const f = { name: input({ value: w.name || preset.name || '' }), phone: input({ value: w.phone || '', type: 'tel', inputmode: 'tel' }), contact: input({ value: w.contact || '' }), notes: h('textarea', { class: 'inp', value: w.notes || '' }) };
  const tBox = h('div', { class: 'pick' });
  const drawT = () => { tBox.innerHTML = ''; active('workshop_types').forEach(t => tBox.append(h('button', { type: 'button', class: st.types.includes(t.id) ? 'on' : '', onclick() { st.types = st.types.includes(t.id) ? st.types.filter(x => x !== t.id) : [...st.types, t.id]; drawT(); } }, t.name))); };
  drawT();
  const body = h('div', { class: 'form' }, field('اسم المشغل', f.name, { req: true }), field('نوع الشغل (اختار واحد أو أكثر)', tBox, { req: true }),
    h('div', { class: 'two' }, field('الهاتف', f.phone), field('المسؤول', f.contact)), field('ملاحظات', f.notes));
  return formSheet(w.id ? 'تعديل مشغل' : 'مشغل جديد', body, async () => {
    need(f.name.value, 'اكتب اسم المشغل');
    if (!st.types.length) throw new Error('اختار نوع شغل المشغل');
    const row = { name: f.name.value.trim(), phone: f.phone.value.trim(), contact: f.contact.value.trim(), notes: f.notes.value.trim(), types: st.types };
    if (w.id) { await update('workshops', w.id, row); return w.id; }
    return (await insert('workshops', row)).id;
  });
}
export function wsCombo(typeId, value, onChange) {
  return combo({
    value, onChange, placeholder: 'اختر المشغل…', createLabel: 'مشغل جديد',
    options: () => active('workshops').filter(w => !typeId || (w.types || []).includes(typeId)).map(w => ({ id: w.id, label: w.name, sub: (w.types || []).map(t => get('workshop_types', t)?.name).filter(Boolean).join(' · ') })),
    onCreate: q => workshopForm({}, { name: q, types: typeId ? [typeId] : [sewId()] }),
  });
}

// ---------- مجموعات المقاسات ----------
export function sizeGroupForm(g = {}) {
  const name = input({ value: g.name || '' });
  const sizes = input({ value: (g.sizes || []).join('، '), placeholder: 'مثال: 6، 8، 10، 12 أو S، M، L' });
  return formSheet(g.id ? 'تعديل مجموعة مقاسات' : 'مجموعة مقاسات جديدة', h('div', { class: 'form' }, field('اسم المجموعة', name, { req: true }), field('المقاسات بالترتيب', sizes, { req: true, hint: 'افصل بينها بفاصلة' })), async () => {
    need(name.value, 'اكتب اسم المجموعة');
    const list = sizes.value.split(/[,،\s]+/).map(s => s.trim()).filter(Boolean);
    if (!list.length) throw new Error('اكتب المقاسات');
    const row = { name: name.value.trim(), sizes: [...new Set(list)] };
    if (g.id) { await update('size_groups', g.id, row); return g.id; }
    return (await insert('size_groups', row)).id;
  });
}
export function simpleNameForm(table, title, r = {}) {
  const name = input({ value: r.name || '' });
  return formSheet(title, h('div', { class: 'form' }, field('الاسم', name, { req: true })), async () => {
    need(name.value, 'اكتب الاسم');
    if (r.id) { await update(table, r.id, { name: name.value.trim() }); return r.id; }
    return (await insert(table, { name: name.value.trim() })).id;
  });
}
export { formSheet, need };
export const colorDot = id => { const c = get('colors', id); return c ? h('span', { class: 'sw', style: { background: c.hex || '#ccc' }, title: c.name }) : null; };
export { chip, colorName };
