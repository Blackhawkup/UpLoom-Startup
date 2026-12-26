-- =============================================================================
-- UpLoom Employee Management System (/employee) — Hardened Supabase Schema
-- Enforces strict Row-Level Security (RLS), private.is_admin(), column triggers,
-- DB contact constraint, and 90-day retention helper (service_role only).
-- =============================================================================

create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated, service_role;

-- 1. Profiles table (linked 1:1 with auth.users managed by Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null check (role in ('admin', 'employee')) default 'employee',
  department text not null check (department in ('Sales')) default 'Sales',
  full_name text not null default '',
  phone text not null default '',
  needs_onboarding boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  purge_at timestamptz
);

create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_deleted_purge on public.profiles(deleted_at, purge_at);

-- 2. Leads table
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles(id) on delete cascade,
  client_name text not null default '',
  company_name text not null default '',
  email text not null default '',
  phone text not null default '',
  requirements text not null default '',
  estimated_value text not null default '',
  status text not null check (status in ('draft', 'pending', 'approved', 'rejected')) default 'draft',
  payout_amount integer check (payout_amount is null or payout_amount >= 0),
  payout_note text not null default '',
  payment_received boolean not null default false,
  payout_paid boolean not null default false,
  rejection_reason text not null default '',
  submitted_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint leads_contact_required_when_submitted check (
    status = 'draft'
    or nullif(trim(email), '') is not null
    or nullif(trim(phone), '') is not null
  )
);

create index if not exists idx_leads_employee_id on public.leads(employee_id);
create index if not exists idx_leads_status on public.leads(status);
create index if not exists idx_leads_updated_at on public.leads(updated_at desc);

-- 3. Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_leads_updated_at on public.leads;
create trigger trg_leads_updated_at
  before update on public.leads
  for each row execute function public.set_updated_at();

-- 4. Private admin check helper (not exposed on /rest/v1/rpc/*)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
      and deleted_at is null
  );
$$;

-- Prevent employees from escalating role/department or altering delete timestamps
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if not private.is_admin() and (select auth.role()) <> 'service_role' then
    if new.role <> old.role
       or new.department <> old.department
       or new.deleted_at is distinct from old.deleted_at
       or new.purge_at is distinct from old.purge_at then
      raise exception 'Forbidden: only admins can modify role, department, or archival status';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_columns on public.profiles;
create trigger trg_protect_profile_columns
  before update on public.profiles
  for each row execute function public.protect_profile_columns();

-- 5. Enable Row-Level Security (RLS) — single authenticated-only policy per action
alter table public.profiles enable row level security;
alter table public.leads enable row level security;

drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (
    private.is_admin()
    or (id = (select auth.uid()) and deleted_at is null)
  );

drop policy if exists "profiles_insert_admin" on public.profiles;
create policy "profiles_insert_admin"
  on public.profiles for insert
  to authenticated
  with check (private.is_admin());

drop policy if exists "profiles_update_authenticated" on public.profiles;
create policy "profiles_update_authenticated"
  on public.profiles for update
  to authenticated
  using (
    private.is_admin()
    or (id = (select auth.uid()) and deleted_at is null)
  )
  with check (
    private.is_admin()
    or (
      id = (select auth.uid())
      and role = 'employee'
      and deleted_at is null
      and purge_at is null
    )
  );

drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin"
  on public.profiles for delete
  to authenticated
  using (private.is_admin());

drop policy if exists "leads_select_authenticated" on public.leads;
create policy "leads_select_authenticated"
  on public.leads for select
  to authenticated
  using (
    private.is_admin()
    or (
      employee_id = (select auth.uid())
      and exists (
        select 1 from public.profiles p
        where p.id = (select auth.uid()) and p.deleted_at is null
      )
    )
  );

drop policy if exists "leads_insert_authenticated" on public.leads;
create policy "leads_insert_authenticated"
  on public.leads for insert
  to authenticated
  with check (
    private.is_admin()
    or (
      employee_id = (select auth.uid())
      and status in ('draft', 'pending')
      and payout_amount is null
      and payment_received = false
      and payout_paid = false
      and exists (
        select 1 from public.profiles p
        where p.id = (select auth.uid()) and p.deleted_at is null
      )
    )
  );

drop policy if exists "leads_update_authenticated" on public.leads;
create policy "leads_update_authenticated"
  on public.leads for update
  to authenticated
  using (
    private.is_admin()
    or (
      employee_id = (select auth.uid())
      and status <> 'approved'
      and exists (
        select 1 from public.profiles p
        where p.id = (select auth.uid()) and p.deleted_at is null
      )
    )
  )
  with check (
    private.is_admin()
    or (
      employee_id = (select auth.uid())
      and status in ('draft', 'pending')
      and payout_amount is null
      and payment_received = false
      and payout_paid = false
    )
  );

drop policy if exists "leads_delete_authenticated" on public.leads;
create policy "leads_delete_authenticated"
  on public.leads for delete
  to authenticated
  using (
    private.is_admin()
    or (
      employee_id = (select auth.uid())
      and status <> 'approved'
      and exists (
        select 1 from public.profiles p
        where p.id = (select auth.uid()) and p.deleted_at is null
      )
    )
  );

-- Prevent accidental deletion of admin profile rows at the database layer
create or replace function public.prevent_admin_profile_delete()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.role = 'admin' then
    raise exception 'Forbidden: admin profile rows cannot be deleted directly';
  end if;
  return old;
end;
$$;

drop trigger if exists trg_prevent_admin_profile_delete on public.profiles;
create trigger trg_prevent_admin_profile_delete
  before delete on public.profiles
  for each row execute function public.prevent_admin_profile_delete();

-- 6. Automatic 90-day permanent purge function (called by Edge Function / service_role only)
create or replace function public.get_expired_employee_ids()
returns table (employee_id uuid)
language sql
security definer
set search_path = public
as $$
  select id
  from public.profiles
  where role = 'employee'
    and deleted_at is not null
    and purge_at is not null
    and purge_at <= now()
    and purge_at >= deleted_at + interval '89 days';
$$;

revoke execute on function public.get_expired_employee_ids() from public, anon, authenticated;
grant execute on function public.get_expired_employee_ids() to service_role;


-- =============================================================================
-- 7. Interview Time Slots (/timeslot & Admin Interview Slots manager)
-- Admin manages 30-minute availability slots; candidates view only unbooked
-- future slots and book atomically via SECURITY DEFINER RPC functions.
-- =============================================================================

create table if not exists public.interview_slots (
  id uuid primary key default gen_random_uuid(),
  slot_date date not null,
  start_time time not null,
  starts_at timestamptz not null unique,
  ends_at timestamptz not null,
  status text not null default 'available' check (status in ('available', 'booked')),
  candidate_name text,
  topic text,
  candidate_email text,
  candidate_phone text,
  booked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint interview_slots_unique_date_time unique (slot_date, start_time),
  constraint interview_slots_duration_30m check (ends_at = starts_at + interval '30 minutes'),
  constraint interview_slots_aligned_half_hour check (
    extract(minute from start_time) in (0, 30)
    and extract(second from start_time) = 0
  ),
  constraint interview_slots_booking_fields check (
    status = 'available'
    or (
      nullif(trim(coalesce(candidate_name, '')), '') is not null
      and nullif(trim(coalesce(topic, '')), '') is not null
      and nullif(trim(coalesce(candidate_email, '')), '') is not null
      and nullif(trim(coalesce(candidate_phone, '')), '') is not null
      and booked_at is not null
    )
  ),
  constraint interview_slots_unbooked_clean check (
    status = 'booked'
    or (
      candidate_name is null
      and topic is null
      and candidate_email is null
      and candidate_phone is null
      and booked_at is null
    )
  )
);

create index if not exists idx_interview_slots_starts_at
  on public.interview_slots (starts_at asc);

create index if not exists idx_interview_slots_status_starts_at
  on public.interview_slots (status, starts_at asc);

drop trigger if exists trg_interview_slots_updated_at on public.interview_slots;
create trigger trg_interview_slots_updated_at
  before update on public.interview_slots
  for each row execute function public.set_updated_at();

alter table public.interview_slots enable row level security;

revoke all on table public.interview_slots from public, anon;
grant select, insert, update, delete on table public.interview_slots to authenticated;

drop policy if exists "interview_slots_select_admin" on public.interview_slots;
create policy "interview_slots_select_admin"
  on public.interview_slots for select
  to authenticated
  using (private.is_admin());

drop policy if exists "interview_slots_insert_admin" on public.interview_slots;
create policy "interview_slots_insert_admin"
  on public.interview_slots for insert
  to authenticated
  with check (private.is_admin());

drop policy if exists "interview_slots_update_admin" on public.interview_slots;
create policy "interview_slots_update_admin"
  on public.interview_slots for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "interview_slots_delete_admin" on public.interview_slots;
create policy "interview_slots_delete_admin"
  on public.interview_slots for delete
  to authenticated
  using (private.is_admin());

create or replace function public.get_available_interview_slots()
returns table (
  id uuid,
  slot_date date,
  start_time time,
  starts_at timestamptz,
  ends_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select s.id, s.slot_date, s.start_time, s.starts_at, s.ends_at
  from public.interview_slots s
  where s.status = 'available'
    and s.starts_at > now()
  order by s.starts_at asc;
$$;

revoke all on function public.get_available_interview_slots() from public;
grant execute on function public.get_available_interview_slots() to anon, authenticated;

create or replace function public.book_interview_slot(
  p_slot_id uuid,
  p_name text,
  p_topic text,
  p_email text,
  p_phone text
)
returns table (
  id uuid,
  slot_date date,
  start_time time,
  starts_at timestamptz,
  ends_at timestamptz,
  booked_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text := trim(coalesce(p_name, ''));
  v_topic text := trim(coalesce(p_topic, ''));
  v_email text := lower(trim(coalesce(p_email, '')));
  v_phone text := trim(coalesce(p_phone, ''));
  v_digits text;
begin
  if p_slot_id is null then
    raise exception 'Please select a time slot.' using errcode = '22023';
  end if;

  if char_length(v_name) < 2 or char_length(v_name) > 100 then
    raise exception 'Please enter your full name (2-100 characters).' using errcode = '22023';
  end if;

  if char_length(v_topic) < 2 or char_length(v_topic) > 160 then
    raise exception 'Please enter the meeting topic (2-160 characters).' using errcode = '22023';
  end if;

  if char_length(v_email) < 5
     or char_length(v_email) > 254
     or v_email like '%..%'
     or v_email !~* '^[A-Za-z0-9.!#$%&''*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$' then
    raise exception 'Please enter a valid email address.' using errcode = '22023';
  end if;

  if v_phone = '' or v_phone !~ '^\+?[\d\s()-]+$' then
    raise exception 'Please enter a valid phone number.' using errcode = '22023';
  end if;

  v_digits := regexp_replace(v_phone, '\D', '', 'g');

  if v_digits ~ '^(\d)\1+$' then
    raise exception 'Please enter a real phone number.' using errcode = '22023';
  end if;

  if v_phone like '+91%' or (char_length(v_digits) = 12 and v_digits like '91%') then
    if substring(v_digits from 3) !~ '^[6-9]\d{9}$' then
      raise exception 'Please enter a valid 10-digit Indian mobile number.' using errcode = '22023';
    end if;
  elsif char_length(v_digits) = 10 and v_phone not like '+%' then
    if v_digits !~ '^[6-9]\d{9}$' then
      raise exception 'Please enter a valid 10-digit mobile number.' using errcode = '22023';
    end if;
  elsif v_phone like '+%' then
    if char_length(v_digits) < 8 or char_length(v_digits) > 15 then
      raise exception 'Please enter a valid phone number with country code.' using errcode = '22023';
    end if;
  else
    raise exception 'Please enter a valid 10-digit mobile number or international number with country code.' using errcode = '22023';
  end if;

  return query
  update public.interview_slots as s
  set status = 'booked',
      candidate_name = v_name,
      topic = v_topic,
      candidate_email = v_email,
      candidate_phone = v_phone,
      booked_at = now()
  where s.id = p_slot_id
    and s.status = 'available'
    and s.starts_at > now()
  returning s.id, s.slot_date, s.start_time, s.starts_at, s.ends_at, s.booked_at;

  if not found then
    raise exception 'This time slot is no longer available. Please choose another slot.' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.book_interview_slot(uuid, text, text, text, text) from public;
grant execute on function public.book_interview_slot(uuid, text, text, text, text) to anon, authenticated;
