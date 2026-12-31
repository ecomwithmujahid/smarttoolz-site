-- SmartToolz AI — unique 6-digit user UID.
-- Run this ONCE in the Supabase SQL Editor (Dashboard -> SQL Editor -> New query -> paste -> Run).
-- Safe to run more than once: every step is idempotent, and users who already
-- have a UID keep it.
--
-- What it does:
--   1. Adds profiles.uid (text) if it does not exist yet.
--   2. Makes uid UNIQUE, so no two users can ever share the same UID
--      (NULLs are allowed, so a profile without a UID yet is fine).
--   3. Adds a format check: a UID is always exactly 6 digits (100000-999999).
--   4. Assigns a random unique 6-digit UID to every existing user who has none.
--   5. Updates the signup trigger so every NEW user gets a unique 6-digit UID
--      automatically (with a collision-retry loop).

-- 1) Column
alter table public.profiles add column if not exists uid text;

-- 2) Unique index (this is what guarantees no two users match)
create unique index if not exists profiles_uid_key on public.profiles (uid);

-- 3) Format check: exactly 6 digits when present
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'profiles_uid_format'
      and conrelid = 'public.profiles'::regclass
  ) then
    alter table public.profiles
      add constraint profiles_uid_format
      check (uid is null or uid ~ '^[0-9]{6}$');
  end if;
end $$;

-- 4) Backfill: give every existing user without a UID a random unique one.
--    The inner loop keeps generating candidates until one is unused, and the
--    unique index above is the final guard against duplicates.
do $$
declare
  r record;
  candidate text;
begin
  for r in select id from public.profiles where uid is null loop
    loop
      candidate := (100000 + floor(random() * 900000))::int::text;
      exit when not exists (select 1 from public.profiles where uid = candidate);
    end loop;
    update public.profiles set uid = candidate where id = r.id and uid is null;
  end loop;
end $$;

-- 5) Signup trigger: new users get a unique 6-digit UID automatically.
--    Retries on the (very rare) collision; if it somehow cannot assign one,
--    the profile is still created without a UID and the app assigns one later
--    via /api/my-uid — signup is never blocked.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  candidate text;
  attempt int := 0;
begin
  loop
    attempt := attempt + 1;
    candidate := (100000 + floor(random() * 900000))::int::text;
    begin
      insert into public.profiles (id, email, uid)
      values (new.id, new.email, candidate)
      on conflict (id) do nothing;
      return new;
    exception when unique_violation then
      -- UID collision with another user: try a new candidate.
      if attempt >= 50 then
        insert into public.profiles (id, email)
        values (new.id, new.email)
        on conflict (id) do nothing;
        return new;
      end if;
    end;
  end loop;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Optional check after running (should show every user with a 6-digit UID):
-- select email, uid from public.profiles order by created_at desc;
