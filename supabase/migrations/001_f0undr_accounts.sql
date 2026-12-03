create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Users can view their own profile" on public.profiles;
create policy "Users can view their own profile"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
  on public.profiles for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if current_user not in ('postgres', 'service_role', 'supabase_admin') then
      raise exception 'Forbidden: role cannot be changed by user';
    end if;
  end if;
  new.display_name := left(trim(coalesce(new.display_name, '')), 80);
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_update on public.profiles;
create trigger trg_guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  initial_name text;
  initial_avatar text;
begin
  initial_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'f0undr-user'), '@', 1)
  );
  initial_avatar := nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '');

  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, left(initial_name, 80), initial_avatar)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references auth.users(id) on delete set null,
  category text not null check (category in ('bug', 'abuse', 'security', 'account_issue', 'other')),
  subject text not null check (char_length(subject) between 3 and 140),
  description text not null check (char_length(description) between 10 and 2000),
  status text not null default 'open' check (status in ('open', 'investigating', 'resolved', 'dismissed')),
  admin_notes text,
  resolved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reports enable row level security;

drop policy if exists "Users can submit reports" on public.reports;
create policy "Users can submit reports"
  on public.reports for insert
  to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists "Users can view their own submitted reports" on public.reports;
create policy "Users can view their own submitted reports"
  on public.reports for select
  to authenticated
  using (auth.uid() = reporter_id);

drop policy if exists "Admins can view all reports" on public.reports;
create policy "Admins can view all reports"
  on public.reports for select
  to authenticated
  using (public.is_admin());

drop policy if exists "Admins can update reports" on public.reports;
create policy "Admins can update reports"
  on public.reports for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create or replace function public.touch_reports_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_touch_reports_updated_at on public.reports;
create trigger trg_touch_reports_updated_at
  before update on public.reports
  for each row execute function public.touch_reports_updated_at();

create table if not exists public.login_attempts (
  id uuid primary key default gen_random_uuid(),
  identifier_hash text not null unique,
  failed_count integer not null default 0,
  first_failed_at timestamptz not null default now(),
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.login_attempts enable row level security;

create or replace function public.check_login_rate_limit(
  p_identifier_hash text,
  p_max_attempts integer default 5
)
returns table(allowed boolean, retry_after_seconds integer, remaining_attempts integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  rec public.login_attempts%rowtype;
  window_interval constant interval := interval '15 minutes';
begin
  select * into rec
  from public.login_attempts
  where identifier_hash = p_identifier_hash;

  if not found then
    return query select true, 0, p_max_attempts;
    return;
  end if;

  if rec.locked_until is not null and rec.locked_until > now() then
    return query select
      false,
      greatest(1, ceil(extract(epoch from (rec.locked_until - now())))::integer),
      0;
    return;
  end if;

  if rec.first_failed_at < (now() - window_interval) then
    delete from public.login_attempts where id = rec.id;
    return query select true, 0, p_max_attempts;
    return;
  end if;

  return query select
    true,
    0,
    greatest(0, p_max_attempts - rec.failed_count);
end;
$$;

create or replace function public.record_login_attempt(
  p_identifier_hash text,
  p_success boolean,
  p_max_attempts integer default 5
)
returns table(locked boolean, retry_after_seconds integer, remaining_attempts integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  rec public.login_attempts%rowtype;
  window_interval constant interval := interval '15 minutes';
  lockout_duration constant interval := interval '15 minutes';
  new_count integer;
  new_lock timestamptz;
begin
  if p_success then
    delete from public.login_attempts where identifier_hash = p_identifier_hash;
    return query select false, 0, p_max_attempts;
    return;
  end if;

  select * into rec
  from public.login_attempts
  where identifier_hash = p_identifier_hash;

  if not found or rec.first_failed_at < (now() - window_interval) then
    insert into public.login_attempts (identifier_hash, failed_count, first_failed_at, locked_until, updated_at)
    values (p_identifier_hash, 1, now(), null, now())
    on conflict (identifier_hash) do update
      set failed_count = 1,
          first_failed_at = now(),
          locked_until = null,
          updated_at = now();

    return query select false, 0, greatest(0, p_max_attempts - 1);
    return;
  end if;

  new_count := rec.failed_count + 1;
  if new_count >= p_max_attempts then
    new_lock := now() + lockout_duration;
    update public.login_attempts
      set failed_count = new_count,
          locked_until = new_lock,
          updated_at = now()
      where id = rec.id;

    return query select true, extract(epoch from lockout_duration)::integer, 0;
    return;
  end if;

  update public.login_attempts
    set failed_count = new_count,
        updated_at = now()
    where id = rec.id;

  return query select false, 0, greatest(0, p_max_attempts - new_count);
end;
$$;

revoke all on function public.check_login_rate_limit(text, integer) from public;
revoke all on function public.record_login_attempt(text, boolean, integer) from public;
grant execute on function public.check_login_rate_limit(text, integer) to service_role;
grant execute on function public.record_login_attempt(text, boolean, integer) to service_role;

create or replace function public.get_my_sessions()
returns table(
  id uuid,
  created_at timestamptz,
  updated_at timestamptz,
  user_agent text,
  ip text,
  aal text
)
language sql
security definer
set search_path = public, auth
as $$
  select
    s.id,
    s.created_at,
    s.updated_at,
    coalesce(s.user_agent, 'Unknown device') as user_agent,
    coalesce(host(s.ip), 'Unknown IP') as ip,
    coalesce(s.aal::text, 'aal1') as aal
  from auth.sessions s
  where s.user_id = auth.uid()
  order by s.updated_at desc nulls last, s.created_at desc;
$$;

create or replace function public.revoke_my_session(p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  deleted_count integer;
begin
  delete from auth.sessions
  where id = p_session_id
    and user_id = auth.uid();

  get diagnostics deleted_count = row_count;
  return deleted_count > 0;
end;
$$;

revoke all on function public.get_my_sessions() from public;
revoke all on function public.revoke_my_session(uuid) from public;
grant execute on function public.get_my_sessions() to authenticated;
grant execute on function public.revoke_my_session(uuid) to authenticated;

create or replace function public.get_admin_dashboard_stats()
returns table(
  total_users bigint,
  verified_users bigint,
  mfa_enabled_users bigint,
  active_sessions bigint,
  open_reports bigint,
  total_reports bigint
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_admin() and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'Forbidden: admin access required';
  end if;

  return query
  select
    (select count(*) from auth.users) as total_users,
    (select count(*) from auth.users where email_confirmed_at is not null) as verified_users,
    (select count(distinct user_id) from auth.mfa_factors where status = 'verified') as mfa_enabled_users,
    (select count(*) from auth.sessions) as active_sessions,
    (select count(*) from public.reports where status in ('open', 'investigating')) as open_reports,
    (select count(*) from public.reports) as total_reports;
end;
$$;

revoke all on function public.get_admin_dashboard_stats() from public;
grant execute on function public.get_admin_dashboard_stats() to authenticated, service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Anyone can view avatar images" on storage.objects;
create policy "Anyone can view avatar images"
  on storage.objects for select
  to public
  using (bucket_id = 'avatars');

drop policy if exists "Users can upload their own avatar" on storage.objects;
create policy "Users can upload their own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update their own avatar" on storage.objects;
create policy "Users can update their own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own avatar" on storage.objects;
create policy "Users can delete their own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

insert into public.profiles (id, display_name, avatar_url)
select
  u.id,
  left(
    coalesce(
      nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
      nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
      split_part(coalesce(u.email, 'f0undr-user'), '@', 1)
    ),
    80
  ),
  nullif(trim(u.raw_user_meta_data ->> 'avatar_url'), '')
from auth.users u
on conflict (id) do nothing;
