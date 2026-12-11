-- =====================================================================
--  قاعدة بيانات نظام إدارة القماش والكلف والزي المدرسي والمهني
--  انسخ هذا الملف كاملاً والصقه في Supabase → SQL Editor ثم اضغط Run
--  (تشغيله مرة واحدة فقط على مشروع جديد)
-- =====================================================================

-- ---------- الجداول ----------
create table if not exists public.settings (
  id text primary key default 'main',
  name text, phone text, address text, logo text,
  quote_terms text, quote_valid_days int default 15, stale_days int default 10,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, full_name text,
  role text default 'staff',          -- admin | staff
  active boolean default false,
  perms jsonb default '{}'::jsonb,
  created_at timestamptz default now(), created_by uuid, archived boolean default false
);

create table if not exists public.parties (            -- مدارس، جهات مهنية، تجار، موردين
  id text primary key default gen_random_uuid()::text,
  kind text not null,                                   -- school | org | trader | supplier
  name text not null, phone text, contact text, address text, notes text, logo text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.workshop_types (
  id text primary key default gen_random_uuid()::text,
  name text not null, is_sewing boolean default false,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.workshops (
  id text primary key default gen_random_uuid()::text,
  name text not null, phone text, contact text, notes text,
  types jsonb default '[]'::jsonb,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.colors (
  id text primary key default gen_random_uuid()::text,
  name text not null, hex text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.size_groups (
  id text primary key default gen_random_uuid()::text,
  name text not null, sizes jsonb default '[]'::jsonb,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.units (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.items (               -- أصناف المخزون
  id text primary key default gen_random_uuid()::text,
  cat text not null,                                    -- fabric | acc
  name text not null, color_id text, unit text, variant text,
  min_qty numeric default 0, notes text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.rolls (               -- الأثواب، كل ثوب لحاله
  id text primary key default gen_random_uuid()::text,
  code int, item_id text not null, qty numeric default 0,
  supplier_id text, date date, notes text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.stock_moves (         -- كل حركة مخزون (+ وارد / - صادر)
  id text primary key default gen_random_uuid()::text,
  date date, item_id text not null, roll_id text,
  qty numeric not null, kind text, ref_table text, ref_id text, note text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.piece_types (
  id text primary key default gen_random_uuid()::text,
  name text not null, scope text default 'both',        -- school | pro | both
  size_group_id text, configs jsonb default '[]'::jsonb,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.sales (
  id text primary key default gen_random_uuid()::text,
  no int, trader_id text, date date, status text default 'draft', notes text,
  lines jsonb default '[]'::jsonb,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.orders (              -- طلبيات الزي المدرسي والمهني
  id text primary key default gen_random_uuid()::text,
  no int, kind text not null,                           -- school | pro
  customer_id text, season text, date date, due date,
  status text default 'open', notes text, quote_id text,
  lines jsonb default '[]'::jsonb,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.order_moves (         -- سندات الإرسال والاستلام والتسليم
  id text primary key default gen_random_uuid()::text,
  no int, order_id text not null, kind text not null,
  stage_id text, workshop_id text, date date, person text, notes text,
  cancelled boolean default false,
  lines jsonb default '[]'::jsonb,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.quotes (
  id text primary key default gen_random_uuid()::text,
  no int, kind text, customer_id text, date date, valid_days int,
  status text default 'draft', terms text, notes text, order_id text,
  lines jsonb default '[]'::jsonb,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);

create table if not exists public.audit_log (
  id bigserial primary key,
  at timestamptz default now(), uid uuid, tbl text, op text, row_id text, data jsonb
);

create index if not exists stock_moves_item_idx on public.stock_moves(item_id);
create index if not exists stock_moves_roll_idx on public.stock_moves(roll_id);
create index if not exists order_moves_order_idx on public.order_moves(order_id);
create index if not exists audit_at_idx on public.audit_log(at desc);

-- ---------- دوال الصلاحيات ----------
create or replace function public.is_active() returns boolean
language sql security definer stable set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and active)
$$;

create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and active and role = 'admin')
$$;

-- أول حساب يسجّل يصير مدير مفعّل، والباقي موظفين بانتظار التفعيل
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare first boolean;
begin
  select not exists(select 1 from public.profiles) into first;
  insert into public.profiles(id, email, full_name, role, active)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''),
          case when first then 'admin' else 'staff' end, first);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- سجل العمليات (مين عمل شو ومتى)
create or replace function public.audit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if TG_OP = 'DELETE' then
    insert into public.audit_log(uid, tbl, op, row_id, data) values (auth.uid(), TG_TABLE_NAME, TG_OP, old.id::text, to_jsonb(old));
  else
    insert into public.audit_log(uid, tbl, op, row_id, data) values (auth.uid(), TG_TABLE_NAME, TG_OP, new.id::text, to_jsonb(new));
  end if;
  return null;
end $$;

-- ---------- سياسات الأمان (RLS) ----------
do $$
declare t text;
begin
  foreach t in array array['parties','workshop_types','workshops','colors','size_groups','units','items','rolls',
                           'stock_moves','piece_types','sales','orders','order_moves','quotes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists sel_%1$s on public.%1$I', t);
    execute format('drop policy if exists ins_%1$s on public.%1$I', t);
    execute format('drop policy if exists upd_%1$s on public.%1$I', t);
    execute format('drop policy if exists del_%1$s on public.%1$I', t);
    execute format('create policy sel_%1$s on public.%1$I for select using (public.is_active())', t);
    execute format('create policy ins_%1$s on public.%1$I for insert with check (public.is_active())', t);
    execute format('create policy upd_%1$s on public.%1$I for update using (public.is_active())', t);
    execute format('create policy del_%1$s on public.%1$I for delete using (public.is_admin())', t);
    execute format('drop trigger if exists audit_%1$s on public.%1$I', t);
    execute format('create trigger audit_%1$s after insert or update or delete on public.%1$I for each row execute function public.audit()', t);
  end loop;
end $$;

alter table public.settings enable row level security;
drop policy if exists settings_sel on public.settings;
drop policy if exists settings_ins on public.settings;
drop policy if exists settings_upd on public.settings;
create policy settings_sel on public.settings for select using (public.is_active());
create policy settings_ins on public.settings for insert with check (public.is_admin());
create policy settings_upd on public.settings for update using (public.is_admin());

alter table public.profiles enable row level security;
drop policy if exists profiles_sel on public.profiles;
drop policy if exists profiles_upd on public.profiles;
create policy profiles_sel on public.profiles for select using (id = auth.uid() or public.is_active());
create policy profiles_upd on public.profiles for update using (public.is_admin());

alter table public.audit_log enable row level security;
drop policy if exists audit_sel on public.audit_log;
create policy audit_sel on public.audit_log for select using (public.is_admin());

-- ---------- صلاحيات الوصول عبر الـ API (الأمان الفعلي من سياسات RLS فوق) ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- ---------- بيانات أولية (تقدر تعدلها من الإعدادات) ----------
insert into public.settings(id, name, quote_terms, quote_valid_days, stale_days) values
 ('main', 'اسم المنشأة', 'الأسعار لا تشمل الضريبة. مدة التسليم تُحدد بعد اعتماد العينة. يُدفع 50% عند التأكيد والباقي عند التسليم.', 15, 10)
on conflict (id) do nothing;

insert into public.workshop_types(id, name, is_sewing) values
 ('wt-sew', 'خياطة', true), ('wt-emb', 'تطريز', false), ('wt-prt', 'طباعة', false)
on conflict (id) do nothing;

insert into public.units(id, name) values
 ('u1','ثوب'),('u2','كيلو'),('u3','يرد'),('u4','متر'),('u5','حبة'),('u6','دزينة'),('u7','لفة'),('u8','باكيت')
on conflict (id) do nothing;

insert into public.colors(id, name, hex) values
 ('c1','كحلي','#1F2A55'),('c2','رمادي','#8A8F98'),('c3','أبيض','#F4F4F4'),('c4','أسود','#1A1A1A'),
 ('c5','نبيذي','#7B1E3A'),('c6','سماوي','#7CC4E8'),('c7','زيتي','#6B7B3A'),('c8','بيج','#D9C7A7')
on conflict (id) do nothing;

insert into public.size_groups(id, name, sizes) values
 ('sg-kids','مقاسات مدرسية (أرقام)','["4","6","8","10","12","14","16","18"]'::jsonb),
 ('sg-adult','مقاسات كبار','["S","M","L","XL","XXL","3XL"]'::jsonb)
on conflict (id) do nothing;

insert into public.piece_types(id, name, scope, size_group_id, configs) values
 ('pt1','بنطلون','school','sg-kids','[]'),
 ('pt2','هودي','school','sg-kids','[]'),
 ('pt3','بدلة رياضة فليس','school','sg-kids','["قطعتين","3 قطع - بلوزة رز","3 قطع - سنجل"]'),
 ('pt4','بدلة رياضة فرنس','school','sg-kids','["قطعتين","3 قطع - بلوزة رز","3 قطع - سنجل"]'),
 ('pt5','بدلة رياضة سكوبه','school','sg-kids','["قطعتين","3 قطع - بلوزة رز","3 قطع - سنجل"]'),
 ('pt6','بولو','school','sg-kids','[]'),
 ('pt7','بولو كم طويل','school','sg-kids','[]'),
 ('pt8','مريول','school','sg-kids','[]'),
 ('pt9','مريول شرعي','school','sg-kids','[]'),
 ('pt10','قميص','school','sg-kids','[]'),
 ('pt11','تنورة','school','sg-kids','[]')
on conflict (id) do nothing;

-- ---------- تحصين الدوال + تأكيد الحسابات تلقائياً (تطبيق داخلي؛ التفعيل من المدير) ----------
revoke execute on function public.audit() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_active() from public, anon;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_active() to authenticated;
grant execute on function public.is_admin() to authenticated;
create or replace function public.auto_confirm_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is null then new.email_confirmed_at := now(); end if;
  return new;
end $$;
revoke execute on function public.auto_confirm_user() from public, anon, authenticated;
drop trigger if exists auto_confirm_user on auth.users;
create trigger auto_confirm_user before insert on auth.users
for each row execute function public.auto_confirm_user();

-- ---------- سعر افتراضي لنوع القطعة (لعروض الأسعار) ----------
alter table public.piece_types add column if not exists price numeric;

-- ---------- ترقيم من السيرفر (ما في تكرار أرقام بين الموظفين) ----------
create sequence if not exists public.seq_sales;
create sequence if not exists public.seq_orders_school;
create sequence if not exists public.seq_orders_pro;
create sequence if not exists public.seq_order_moves;
create sequence if not exists public.seq_quotes;
create sequence if not exists public.seq_rolls;
create or replace function public.assign_no() returns trigger
language plpgsql security definer set search_path = public as $$
declare seq text; cur bigint;
begin
  if TG_TABLE_NAME = 'rolls' then
    if new.code is null then new.code := nextval('public.seq_rolls');
    else select last_value into cur from public.seq_rolls; if new.code > cur then perform setval('public.seq_rolls', new.code); end if; end if;
    return new;
  end if;
  if TG_TABLE_NAME = 'orders' then
    if new.kind = 'pro' then seq := 'public.seq_orders_pro'; else seq := 'public.seq_orders_school'; end if;
  else
    seq := 'public.seq_' || TG_TABLE_NAME;
  end if;
  if new.no is null then new.no := nextval(seq);
  else execute format('select last_value from %s', seq) into cur; if new.no > cur then perform setval(seq, new.no); end if; end if;
  return new;
end $$;
revoke execute on function public.assign_no() from public, anon, authenticated;
grant usage, select on all sequences in schema public to authenticated;
drop trigger if exists assign_no on public.sales;
create trigger assign_no before insert on public.sales for each row execute function public.assign_no();
drop trigger if exists assign_no on public.orders;
create trigger assign_no before insert on public.orders for each row execute function public.assign_no();
drop trigger if exists assign_no on public.order_moves;
create trigger assign_no before insert on public.order_moves for each row execute function public.assign_no();
drop trigger if exists assign_no on public.quotes;
create trigger assign_no before insert on public.quotes for each row execute function public.assign_no();
drop trigger if exists assign_no on public.rolls;
create trigger assign_no before insert on public.rolls for each row execute function public.assign_no();

-- ---------- تحديث لحظي بين الموظفين ----------
do $$
declare t text;
begin
  foreach t in array array['settings','profiles','parties','workshop_types','workshops','colors','size_groups','units','items','rolls',
                           'stock_moves','piece_types','sales','orders','order_moves','quotes'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- ====================================================================
-- الدخول باسم المستخدم: الاسم بيتحوّل لإيميل داخلي u<hex>@ghurza.invalid
-- ====================================================================
alter table public.profiles add column if not exists username text;
create unique index if not exists profiles_username_key on public.profiles (lower(username)) where username is not null;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare first boolean;
begin
  select not exists(select 1 from public.profiles) into first;
  insert into public.profiles(id, email, full_name, username, role, active)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), nullif(new.raw_user_meta_data->>'username', ''),
          case when first then 'admin' else 'staff' end, first);
  return new;
end $function$;

-- ====================================================================
-- الحسابات والمصاري (تطبيق erp/ على نفس الموقع ونفس قاعدة البيانات)
-- غرزة = حركة البضاعة، الحسابات = حركة المصاري
-- ====================================================================
alter table public.items add column if not exists sale_price numeric;
alter table public.items add column if not exists cost numeric;
alter table public.stock_moves add column if not exists supplier_id text;
alter table public.stock_moves add column if not exists batch_id text;
create index if not exists stock_moves_batch_idx on public.stock_moves(batch_id);

create table if not exists public.fin_settings (
  id text primary key default 'main',
  currency text default 'د.أ', tax numeric default 0, tax_no text, open_cash numeric default 0,
  footer text, invoice_terms text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);
create table if not exists public.fin_invoices (
  id text primary key default gen_random_uuid()::text,
  kind text not null check (kind in ('sale','purchase','wbill','quote')),
  no int, date date, party text, order_id text,
  lines jsonb default '[]'::jsonb,
  discount numeric default 0, tax numeric default 0, paid numeric default 0,
  ref text, note text, valid date, status text,
  src jsonb default '[]'::jsonb,
  created_at timestamptz default now(), created_by uuid default auth.uid(), updated_at timestamptz default now(), archived boolean default false
);
create table if not exists public.fin_payments (
  id text primary key default gen_random_uuid()::text,
  kind text not null check (kind in ('in','out')),
  no int, date date, party text, amount numeric not null default 0, method text, note text,
  order_id text, inv_id text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);
create table if not exists public.fin_cheques (
  id text primary key default gen_random_uuid()::text,
  dir text not null default 'in' check (dir in ('in','out')),
  no text, bank text, amount numeric not null default 0, due date, got date,
  party text, to_party text, drawer text, endorser text, payee text,
  status text not null default 'pending' check (status in ('pending','cleared','returned','endorsed')),
  done date, reason text, note text, order_id text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);
create table if not exists public.fin_expenses (
  id text primary key default gen_random_uuid()::text,
  date date, cat text, amount numeric not null default 0, note text, order_id text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);
create table if not exists public.fin_orders (
  id text primary key,
  prices jsonb default '{}'::jsonb,
  mode text default 'delivery' check (mode in ('delivery','order')),
  note text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), updated_at timestamptz default now(), archived boolean default false
);
create table if not exists public.fin_marks (
  id text primary key, note text,
  created_at timestamptz default now(), created_by uuid default auth.uid(), archived boolean default false
);
create index if not exists fin_invoices_party_idx on public.fin_invoices(party);
create index if not exists fin_invoices_order_idx on public.fin_invoices(order_id);
create index if not exists fin_payments_party_idx on public.fin_payments(party);
create index if not exists fin_cheques_party_idx on public.fin_cheques(party);
create index if not exists fin_cheques_due_idx on public.fin_cheques(due);

-- صلاحية الحسابات: المدير، أو موظف إله perms.finance = view/edit
create or replace function public.can_finance(lvl text default 'view') returns boolean
language sql security definer stable set search_path = public as $$
  select exists(
    select 1 from public.profiles p
    where p.id = auth.uid() and p.active
      and (p.role = 'admin'
           or coalesce(p.perms->>'finance', 'none') = 'edit'
           or (lvl = 'view' and coalesce(p.perms->>'finance', 'none') = 'view'))
  )
$$;
revoke execute on function public.can_finance(text) from public, anon;
grant execute on function public.can_finance(text) to authenticated;

do $$
declare t text;
begin
  foreach t in array array['fin_settings','fin_invoices','fin_payments','fin_cheques','fin_expenses','fin_orders','fin_marks'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists sel_%1$s on public.%1$I', t);
    execute format('drop policy if exists ins_%1$s on public.%1$I', t);
    execute format('drop policy if exists upd_%1$s on public.%1$I', t);
    execute format('drop policy if exists del_%1$s on public.%1$I', t);
    execute format('create policy sel_%1$s on public.%1$I for select to authenticated using (public.can_finance(''view''))', t);
    execute format('create policy ins_%1$s on public.%1$I for insert to authenticated with check (public.can_finance(''edit''))', t);
    execute format('create policy upd_%1$s on public.%1$I for update to authenticated using (public.can_finance(''edit'')) with check (public.can_finance(''edit''))', t);
    execute format('create policy del_%1$s on public.%1$I for delete to authenticated using (public.can_finance(''edit''))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop trigger if exists audit_%1$s on public.%1$I', t);
    execute format('create trigger audit_%1$s after insert or update or delete on public.%1$I for each row execute function public.audit()', t);
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

create sequence if not exists public.seq_fin_sale;
create sequence if not exists public.seq_fin_purchase;
create sequence if not exists public.seq_fin_wbill;
create sequence if not exists public.seq_fin_quote;
create sequence if not exists public.seq_fin_pay_in;
create sequence if not exists public.seq_fin_pay_out;
create or replace function public.fin_assign_no() returns trigger
language plpgsql security definer set search_path = public as $$
declare seq text; cur bigint;
begin
  if TG_TABLE_NAME = 'fin_invoices' then seq := 'public.seq_fin_' || new.kind;
  else seq := 'public.seq_fin_pay_' || new.kind; end if;
  if new.no is null then
    new.no := nextval(seq);
  else
    execute format('select case when is_called then last_value else last_value - 1 end from %s', seq) into cur;
    if new.no > cur then perform setval(seq, new.no, true); end if;
  end if;
  return new;
end $$;
revoke execute on function public.fin_assign_no() from public, anon, authenticated;
drop trigger if exists fin_assign_no on public.fin_invoices;
create trigger fin_assign_no before insert on public.fin_invoices for each row execute function public.fin_assign_no();
drop trigger if exists fin_assign_no on public.fin_payments;
create trigger fin_assign_no before insert on public.fin_payments for each row execute function public.fin_assign_no();

create or replace function public.fin_touch() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end $$;
revoke execute on function public.fin_touch() from public, anon, authenticated;
drop trigger if exists fin_touch on public.fin_invoices;
create trigger fin_touch before update on public.fin_invoices for each row execute function public.fin_touch();
drop trigger if exists fin_touch on public.fin_orders;
create trigger fin_touch before update on public.fin_orders for each row execute function public.fin_touch();

insert into public.fin_settings(id, currency, tax, open_cash, footer)
values ('main', 'د.أ', 0, 0, 'البضاعة المباعة لا ترد ولا تستبدل إلا بعد 3 أيام وبحالتها الأصلية')
on conflict (id) do nothing;
