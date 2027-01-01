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
  role text not null check (role in ('admin', 'manager', 'employee', 'developer')) default 'employee',
  department text not null check (department in ('Sales', 'Management', 'Development')) default 'Sales',
  full_name text not null default '',
  phone text not null default '',
  needs_onboarding boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  purge_at timestamptz,
  constraint profiles_department_role_match check (
    role = 'admin'
    or (department = 'Sales' and role = 'employee')
    or (department = 'Management' and role = 'manager')
    or (department = 'Development' and role = 'developer')
  )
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
  ),
  constraint leads_client_name_len check (char_length(client_name) <= 150),
  constraint leads_company_name_len check (char_length(company_name) <= 150),
  constraint leads_email_len check (char_length(email) <= 254),
  constraint leads_phone_len check (char_length(phone) <= 40),
  constraint leads_estimated_value_len check (char_length(estimated_value) <= 80),
  constraint leads_requirements_len check (char_length(requirements) <= 4000),
  constraint leads_payout_note_len check (char_length(payout_note) <= 1000),
  constraint leads_rejection_reason_len check (char_length(rejection_reason) <= 1000)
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

-- Enforce per-employee lead storage cap (max 200 stored leads across all statuses)
-- Uses a transaction-scoped advisory lock per employee to block concurrent insert races.
create or replace function public.enforce_lead_storage_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_max_leads constant integer := 200;
  v_count integer;
begin
  if (select auth.uid()) is null
     or (select auth.role()) = 'service_role'
     or private.is_admin() then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended('leads_limit:' || new.employee_id::text, 0));

  select count(*) into v_count
  from public.leads
  where employee_id = new.employee_id;

  if v_count >= v_max_leads then
    raise exception 'Lead storage limit reached (%/%). Please remove unused drafts or rejected leads before adding new ones.',
      v_count, v_max_leads
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke execute on function public.enforce_lead_storage_limit() from public, anon, authenticated;

drop trigger if exists trg_leads_enforce_storage_limit on public.leads;
create trigger trg_leads_enforce_storage_limit
  before insert on public.leads
  for each row execute function public.enforce_lead_storage_limit();

-- 4. Private admin & manager check helpers (not exposed on /rest/v1/rpc/*)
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

create or replace function private.is_admin_or_manager()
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
      and role in ('admin', 'manager')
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
revoke all on table public.profiles from public, anon;
revoke all on table public.leads from public, anon;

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
      and role in ('employee', 'manager', 'developer')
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
        where p.id = (select auth.uid())
          and p.role = 'employee'
          and p.deleted_at is null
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
        where p.id = (select auth.uid())
          and p.role = 'employee'
          and p.deleted_at is null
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
        where p.id = (select auth.uid())
          and p.role = 'employee'
          and p.deleted_at is null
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
        where p.id = (select auth.uid())
          and p.role = 'employee'
          and p.deleted_at is null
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
  where role in ('employee', 'manager', 'developer')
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
  meeting_link text check (
    meeting_link is null
    or (
      char_length(meeting_link) <= 500
      and meeting_link ~* '^https?://[^\s]+$'
    )
  ),
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text,
  created_by_role text check (created_by_role is null or created_by_role in ('admin', 'manager')),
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

create index if not exists idx_interview_slots_created_by
  on public.interview_slots (created_by);

drop trigger if exists trg_interview_slots_updated_at on public.interview_slots;
create trigger trg_interview_slots_updated_at
  before update on public.interview_slots
  for each row execute function public.set_updated_at();

create or replace function public.set_interview_slot_creator()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text;
  v_role text;
begin
  if v_uid is not null then
    select coalesce(nullif(trim(p.full_name), ''), p.email), p.role
      into v_name, v_role
    from public.profiles p
    where p.id = v_uid
      and p.deleted_at is null;

    if v_role is not null and v_role in ('admin', 'manager') then
      new.created_by := v_uid;
      new.created_by_name := v_name;
      new.created_by_role := v_role;
    end if;
  end if;

  if new.meeting_link is not null then
    new.meeting_link := nullif(trim(new.meeting_link), '');
  end if;

  return new;
end;
$$;

revoke execute on function public.set_interview_slot_creator() from public, anon, authenticated;

drop trigger if exists trg_interview_slots_set_creator on public.interview_slots;
create trigger trg_interview_slots_set_creator
  before insert on public.interview_slots
  for each row execute function public.set_interview_slot_creator();

create or replace function public.protect_interview_slot_creator()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Allow trusted server-side SECURITY DEFINER RPCs/triggers (book_interview_slot,
  -- sync_staff_display_names) and service_role. Direct PostgREST calls run with
  -- current_user = 'authenticated' or 'anon', so they are always enforced here.
  if current_user not in ('postgres', 'supabase_admin')
     and (select auth.role()) <> 'service_role' then
    if new.created_by is distinct from old.created_by
       or new.created_by_name is distinct from old.created_by_name
       or new.created_by_role is distinct from old.created_by_role then
      raise exception 'Forbidden: slot creator attribution cannot be modified';
    end if;

    if not private.is_admin() and old.created_by is distinct from (select auth.uid()) then
      if new.slot_date is distinct from old.slot_date
         or new.start_time is distinct from old.start_time
         or new.starts_at is distinct from old.starts_at
         or new.ends_at is distinct from old.ends_at
         or new.status is distinct from old.status
         or new.candidate_name is distinct from old.candidate_name
         or new.topic is distinct from old.topic
         or new.candidate_email is distinct from old.candidate_email
         or new.candidate_phone is distinct from old.candidate_phone
         or new.booked_at is distinct from old.booked_at then
        raise exception 'Forbidden: managers can only add or update the meeting link on slots opened by others';
      end if;
    end if;
  end if;

  if new.meeting_link is not null then
    new.meeting_link := nullif(trim(new.meeting_link), '');
  end if;

  return new;
end;
$$;

drop trigger if exists trg_interview_slots_protect_creator on public.interview_slots;
create trigger trg_interview_slots_protect_creator
  before update on public.interview_slots
  for each row execute function public.protect_interview_slot_creator();

create or replace function public.sync_staff_display_names()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_display text := coalesce(nullif(trim(new.full_name), ''), new.email);
begin
  if new.full_name is distinct from old.full_name or new.email is distinct from old.email then
    update public.interview_slots
    set created_by_name = v_display
    where created_by = new.id
      and created_by_name is distinct from v_display;

    if to_regclass('public.interview_notes') is not null then
      update public.interview_notes
      set sender_name = v_display
      where sender_id = new.id
        and sender_name is distinct from v_display;
    end if;

    if to_regclass('public.project_stages') is not null then
      update public.project_stages
      set created_by_name = v_display
      where created_by = new.id
        and created_by_name is distinct from v_display;

      update public.project_stages
      set completed_by_name = v_display
      where completed_by = new.id
        and completed_by_name is distinct from v_display;
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.sync_staff_display_names() from public, anon, authenticated;

drop trigger if exists trg_profiles_sync_display_names on public.profiles;
create trigger trg_profiles_sync_display_names
  after update of full_name, email on public.profiles
  for each row execute function public.sync_staff_display_names();

alter table public.interview_slots enable row level security;

revoke all on table public.interview_slots from public, anon;
grant select, insert, update, delete on table public.interview_slots to authenticated;

drop policy if exists "interview_slots_select_staff" on public.interview_slots;
create policy "interview_slots_select_staff"
  on public.interview_slots for select
  to authenticated
  using (private.is_admin_or_manager());

drop policy if exists "interview_slots_insert_staff" on public.interview_slots;
create policy "interview_slots_insert_staff"
  on public.interview_slots for insert
  to authenticated
  with check (private.is_admin_or_manager());

drop policy if exists "interview_slots_update_staff" on public.interview_slots;
create policy "interview_slots_update_staff"
  on public.interview_slots for update
  to authenticated
  using (private.is_admin_or_manager())
  with check (private.is_admin_or_manager());

drop policy if exists "interview_slots_delete_staff" on public.interview_slots;
create policy "interview_slots_delete_staff"
  on public.interview_slots for delete
  to authenticated
  using (
    private.is_admin()
    or (private.is_admin_or_manager() and created_by = (select auth.uid()))
  );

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

-- =============================================================================
-- 8. Manager -> Admin Interview Notes (messages regarding interviews/meetings)
-- =============================================================================

create table if not exists public.interview_notes (
  id uuid primary key default gen_random_uuid(),
  slot_id uuid references public.interview_slots(id) on delete set null,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null default '',
  sender_role text not null default 'manager' check (sender_role in ('manager', 'admin')),
  subject text not null default '' check (char_length(subject) <= 160),
  message text not null check (char_length(trim(message)) between 1 and 20000),
  is_read boolean not null default false,
  read_at timestamptz,
  admin_reply text not null default '' check (char_length(admin_reply) <= 2000),
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_interview_notes_slot_id
  on public.interview_notes (slot_id);
create index if not exists idx_interview_notes_sender_id
  on public.interview_notes (sender_id);
create index if not exists idx_interview_notes_is_read
  on public.interview_notes (is_read, created_at desc);
create index if not exists idx_interview_notes_created_at
  on public.interview_notes (created_at desc);

drop trigger if exists trg_interview_notes_updated_at on public.interview_notes;
create trigger trg_interview_notes_updated_at
  before update on public.interview_notes
  for each row execute function public.set_updated_at();

create or replace function public.set_interview_note_sender()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text;
  v_role text;
begin
  if v_uid is not null then
    select coalesce(nullif(trim(p.full_name), ''), p.email), p.role
      into v_name, v_role
    from public.profiles p
    where p.id = v_uid
      and p.deleted_at is null;

    if v_role is null or v_role not in ('admin', 'manager') then
      raise exception 'Forbidden: only managers or admins can send meeting notes';
    end if;

    new.sender_id := v_uid;
    new.sender_name := v_name;
    new.sender_role := v_role;
  end if;

  new.subject := trim(coalesce(new.subject, ''));
  new.message := trim(coalesce(new.message, ''));
  return new;
end;
$$;

revoke execute on function public.set_interview_note_sender() from public, anon, authenticated;

drop trigger if exists trg_interview_notes_set_sender on public.interview_notes;
create trigger trg_interview_notes_set_sender
  before insert on public.interview_notes
  for each row execute function public.set_interview_note_sender();

alter table public.interview_notes enable row level security;

revoke all on table public.interview_notes from public, anon;
grant select, insert, update, delete on table public.interview_notes to authenticated;

drop policy if exists "interview_notes_select_authenticated" on public.interview_notes;
create policy "interview_notes_select_authenticated"
  on public.interview_notes for select
  to authenticated
  using (
    private.is_admin()
    or (sender_id = (select auth.uid()) and private.is_admin_or_manager())
  );

drop policy if exists "interview_notes_insert_authenticated" on public.interview_notes;
create policy "interview_notes_insert_authenticated"
  on public.interview_notes for insert
  to authenticated
  with check (
    private.is_admin_or_manager()
    and sender_id = (select auth.uid())
    and is_read = false
    and read_at is null
    and admin_reply = ''
    and replied_at is null
  );

drop policy if exists "interview_notes_update_admin" on public.interview_notes;
create policy "interview_notes_update_admin"
  on public.interview_notes for update
  to authenticated
  using (private.is_admin())
  with check (private.is_admin());

drop policy if exists "interview_notes_delete_authenticated" on public.interview_notes;
create policy "interview_notes_delete_authenticated"
  on public.interview_notes for delete
  to authenticated
  using (
    private.is_admin()
    or (sender_id = (select auth.uid()) and is_read = false and private.is_admin_or_manager())
  );


-- =============================================================================
-- 9. Approved Project Timelines & Developer Assignments
-- Admin and assigned developers can manage stages & mark them done.
-- Sales owners can view read-only timelines for their approved projects.
-- Developers fetch non-financial project metadata via get_developer_projects().
-- =============================================================================

create or replace function private.is_developer()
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
      and role = 'developer'
      and deleted_at is null
  );
$$;

create or replace function private.is_lead_owner(p_lead_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.leads l
    join public.profiles p on p.id = l.employee_id
    where l.id = p_lead_id
      and l.status = 'approved'
      and l.employee_id = (select auth.uid())
      and p.deleted_at is null
  );
$$;

create table if not exists public.project_assignments (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  developer_id uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid references public.profiles(id) on delete set null,
  assigned_at timestamptz not null default now(),
  constraint project_assignments_unique unique (lead_id, developer_id)
);

create index if not exists idx_project_assignments_lead_id
  on public.project_assignments (lead_id);
create index if not exists idx_project_assignments_developer_id
  on public.project_assignments (developer_id);

create or replace function private.is_assigned_developer(p_lead_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.project_assignments pa
    join public.leads l on l.id = pa.lead_id
    join public.profiles p on p.id = pa.developer_id
    where pa.lead_id = p_lead_id
      and pa.developer_id = (select auth.uid())
      and l.status = 'approved'
      and p.role = 'developer'
      and p.deleted_at is null
  );
$$;

create or replace function public.validate_project_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead_status text;
  v_dev_role text;
  v_dev_deleted timestamptz;
begin
  select status into v_lead_status from public.leads where id = new.lead_id;
  if v_lead_status is null then
    raise exception 'Project lead not found';
  end if;
  if v_lead_status <> 'approved' then
    raise exception 'Developers can only be assigned to approved projects';
  end if;

  select role, deleted_at into v_dev_role, v_dev_deleted from public.profiles where id = new.developer_id;
  if v_dev_role is null or v_dev_role <> 'developer' or v_dev_deleted is not null then
    raise exception 'Assigned user must be an active developer account';
  end if;

  if (select auth.uid()) is not null then
    new.assigned_by := (select auth.uid());
  end if;
  return new;
end;
$$;

revoke execute on function public.validate_project_assignment() from public, anon, authenticated;

drop trigger if exists trg_project_assignments_validate on public.project_assignments;
create trigger trg_project_assignments_validate
  before insert on public.project_assignments
  for each row execute function public.validate_project_assignment();

alter table public.project_assignments enable row level security;
revoke all on table public.project_assignments from public, anon;
grant select, insert, delete on table public.project_assignments to authenticated;

drop policy if exists "project_assignments_select_authenticated" on public.project_assignments;
create policy "project_assignments_select_authenticated"
  on public.project_assignments for select
  to authenticated
  using (
    private.is_admin()
    or (developer_id = (select auth.uid()) and private.is_developer())
  );

drop policy if exists "project_assignments_insert_admin" on public.project_assignments;
create policy "project_assignments_insert_admin"
  on public.project_assignments for insert
  to authenticated
  with check (private.is_admin());

drop policy if exists "project_assignments_delete_admin" on public.project_assignments;
create policy "project_assignments_delete_admin"
  on public.project_assignments for delete
  to authenticated
  using (private.is_admin());

create table if not exists public.project_stages (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 500),
  sort_order integer not null default 0 check (sort_order >= 0),
  is_done boolean not null default false,
  completed_at timestamptz,
  completed_by uuid references public.profiles(id) on delete set null,
  completed_by_name text,
  created_by uuid references public.profiles(id) on delete set null,
  created_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_project_stages_lead_order
  on public.project_stages (lead_id, sort_order asc, created_at asc);

drop trigger if exists trg_project_stages_updated_at on public.project_stages;
create trigger trg_project_stages_updated_at
  before update on public.project_stages
  for each row execute function public.set_updated_at();

create or replace function public.project_stages_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lead_status text;
  v_uid uuid := (select auth.uid());
  v_name text;
begin
  select status into v_lead_status from public.leads where id = new.lead_id;
  if v_lead_status is null then
    raise exception 'Project not found';
  end if;
  if v_lead_status <> 'approved' then
    raise exception 'Timeline stages can only be created for approved projects';
  end if;

  new.title := trim(new.title);
  new.description := trim(coalesce(new.description, ''));

  if v_uid is not null then
    select coalesce(nullif(trim(p.full_name), ''), p.email)
      into v_name
    from public.profiles p
    where p.id = v_uid and p.deleted_at is null;

    new.created_by := v_uid;
    new.created_by_name := v_name;
  end if;

  if new.is_done then
    new.completed_at := now();
    new.completed_by := v_uid;
    new.completed_by_name := v_name;
  else
    new.completed_at := null;
    new.completed_by := null;
    new.completed_by_name := null;
  end if;

  return new;
end;
$$;

revoke execute on function public.project_stages_before_insert() from public, anon, authenticated;

drop trigger if exists trg_project_stages_before_insert on public.project_stages;
create trigger trg_project_stages_before_insert
  before insert on public.project_stages
  for each row execute function public.project_stages_before_insert();

create or replace function public.protect_project_stage_ownership()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user not in ('postgres', 'supabase_admin')
     and (select auth.role()) <> 'service_role' then
    if new.lead_id is distinct from old.lead_id
       or new.created_by is distinct from old.created_by
       or new.created_by_name is distinct from old.created_by_name then
      raise exception 'Forbidden: stage ownership cannot be modified';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.protect_project_stage_ownership() from public, anon, authenticated;

drop trigger if exists trg_project_stages_protect_ownership on public.project_stages;
create trigger trg_project_stages_protect_ownership
  before update on public.project_stages
  for each row execute function public.protect_project_stage_ownership();

create or replace function public.project_stages_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text;
begin
  new.title := trim(new.title);
  new.description := trim(coalesce(new.description, ''));

  if new.is_done and not old.is_done then
    if v_uid is not null then
      select coalesce(nullif(trim(p.full_name), ''), p.email)
        into v_name
      from public.profiles p
      where p.id = v_uid and p.deleted_at is null;
    end if;
    new.completed_at := now();
    new.completed_by := v_uid;
    new.completed_by_name := v_name;
  elsif not new.is_done and old.is_done then
    new.completed_at := null;
    new.completed_by := null;
    new.completed_by_name := null;
  end if;

  return new;
end;
$$;

revoke execute on function public.project_stages_before_update() from public, anon, authenticated;

drop trigger if exists trg_project_stages_before_update on public.project_stages;
create trigger trg_project_stages_before_update
  before update on public.project_stages
  for each row execute function public.project_stages_before_update();

alter table public.project_stages enable row level security;
revoke all on table public.project_stages from public, anon;
grant select, insert, update, delete on table public.project_stages to authenticated;

drop policy if exists "project_stages_select_authenticated" on public.project_stages;
create policy "project_stages_select_authenticated"
  on public.project_stages for select
  to authenticated
  using (
    private.is_admin()
    or private.is_assigned_developer(lead_id)
    or private.is_lead_owner(lead_id)
  );

drop policy if exists "project_stages_insert_authenticated" on public.project_stages;
create policy "project_stages_insert_authenticated"
  on public.project_stages for insert
  to authenticated
  with check (
    private.is_admin()
    or private.is_assigned_developer(lead_id)
  );

drop policy if exists "project_stages_update_authenticated" on public.project_stages;
create policy "project_stages_update_authenticated"
  on public.project_stages for update
  to authenticated
  using (
    private.is_admin()
    or private.is_assigned_developer(lead_id)
  )
  with check (
    private.is_admin()
    or private.is_assigned_developer(lead_id)
  );

drop policy if exists "project_stages_delete_authenticated" on public.project_stages;
create policy "project_stages_delete_authenticated"
  on public.project_stages for delete
  to authenticated
  using (
    private.is_admin()
    or private.is_assigned_developer(lead_id)
  );

create or replace function public.get_developer_projects()
returns table (
  id uuid,
  client_name text,
  company_name text,
  requirements text,
  approved_at timestamptz,
  assigned_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select
    l.id,
    l.client_name,
    l.company_name,
    l.requirements,
    l.reviewed_at as approved_at,
    pa.assigned_at
  from public.project_assignments pa
  join public.leads l on l.id = pa.lead_id
  where pa.developer_id = (select auth.uid())
    and private.is_developer()
    and l.status = 'approved'
  order by pa.assigned_at desc;
$$;

revoke all on function public.get_developer_projects() from public, anon;
grant execute on function public.get_developer_projects() to authenticated;


-- =============================================================================
-- 10. Private Storage Bucket for Internal Sales Handbook (internal-docs)
-- Only active Admins and Sales Employees can read/download; Admin can upload.
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'internal-docs',
  'internal-docs',
  false,
  20971520,
  array['application/pdf']
)
on conflict (id) do update
set public = false,
    file_size_limit = 20971520,
    allowed_mime_types = array['application/pdf'];

drop policy if exists "internal_docs_select_sales_or_admin" on storage.objects;
create policy "internal_docs_select_sales_or_admin"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'internal-docs'
    and (
      private.is_admin()
      or exists (
        select 1
        from public.profiles p
        where p.id = (select auth.uid())
          and p.role = 'employee'
          and p.deleted_at is null
      )
    )
  );

drop policy if exists "internal_docs_insert_admin" on storage.objects;
create policy "internal_docs_insert_admin"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'internal-docs'
    and private.is_admin()
  );

drop policy if exists "internal_docs_update_admin" on storage.objects;
create policy "internal_docs_update_admin"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'internal-docs'
    and private.is_admin()
  )
  with check (
    bucket_id = 'internal-docs'
    and private.is_admin()
  );

drop policy if exists "internal_docs_delete_admin" on storage.objects;
create policy "internal_docs_delete_admin"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'internal-docs'
    and private.is_admin()
  );
