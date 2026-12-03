-- Blue Dictionary community: accounts, submissions, review and publication.
--
-- The built-in word list in public/data/data.js stays the canonical, always-public
-- collection and is not stored here. Community entries are additive: they only
-- become visible to other people after an administrator approves them.

create schema if not exists private;

create type public.entry_status as enum (
  'pending_review',
  'published',
  'rejected',
  'withdrawn'
);

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (
    display_name is null or char_length(btrim(display_name)) between 1 and 40
  ),
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Entries
-- ---------------------------------------------------------------------------

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  term text not null check (char_length(btrim(term)) between 1 and 40),
  term_en text not null default '' check (char_length(term_en) <= 80),
  definition text not null check (char_length(btrim(definition)) between 1 and 200),
  definition_en text not null default '' check (char_length(definition_en) <= 300),
  attribution text not null check (char_length(btrim(attribution)) between 1 and 40),
  status public.entry_status not null default 'pending_review',
  rejection_reason text check (
    rejection_reason is null or char_length(rejection_reason) <= 500
  ),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null,
  submitted_at timestamptz not null default now(),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint entries_publish_state check (
    (status = 'published') = (published_at is not null)
  ),
  constraint entries_rejection_state check (
    status <> 'rejected' or rejection_reason is not null
  )
);

create index entries_owner_updated_idx on public.entries (owner_id, updated_at desc);
create index entries_published_idx on public.entries (published_at desc)
  where status = 'published';
create index entries_pending_idx on public.entries (submitted_at asc)
  where status = 'pending_review';

-- One open submission per person per word: a repeated submit is refused instead
-- of filling the review queue with copies.
create unique index entries_one_pending_term_per_owner
  on public.entries (owner_id, lower(btrim(term)))
  where status = 'pending_review';

-- The same interpretation of the same word is published at most once.
create unique index entries_unique_published_interpretation
  on public.entries (lower(btrim(term)), btrim(definition))
  where status = 'published';

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create function private.is_admin(user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select profile.is_admin from public.profiles as profile where profile.id = user_id),
    false
  );
$$;

create function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_admin(auth.uid());
$$;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create function public.guard_entry()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  content_changed boolean;
  open_submissions integer;
begin
  if tg_op = 'UPDATE' and new.owner_id is distinct from old.owner_id then
    raise exception 'An entry cannot change owner.';
  end if;

  content_changed := tg_op = 'INSERT' or (
    new.term is distinct from old.term
    or new.term_en is distinct from old.term_en
    or new.definition is distinct from old.definition
    or new.definition_en is distinct from old.definition_en
    or new.attribution is distinct from old.attribution
  );

  new.term := btrim(new.term);
  new.term_en := btrim(new.term_en);
  new.definition := btrim(new.definition);
  new.definition_en := btrim(new.definition_en);
  new.attribution := btrim(new.attribution);
  new.updated_at := now();

  -- A new or edited submission starts a fresh review.
  if new.status = 'pending_review'
    and (tg_op = 'INSERT' or old.status <> 'pending_review' or content_changed)
  then
    new.submitted_at := now();
    new.reviewed_at := null;
    new.reviewed_by := null;
    new.rejection_reason := null;

    select count(*) into open_submissions
    from public.entries as entry
    where entry.owner_id = new.owner_id
      and entry.status = 'pending_review'
      and entry.id <> new.id;

    if open_submissions >= 20 then
      raise exception 'You already have 20 entries awaiting review.';
    end if;
  end if;

  if new.status = 'published' then
    if tg_op = 'INSERT' or old.status <> 'published' then
      new.published_at := now();
    end if;
  else
    new.published_at := null;
  end if;

  if new.status = 'withdrawn' then
    new.rejection_reason := null;
  end if;

  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger entries_guard
before insert or update on public.entries
for each row execute function public.guard_entry();

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 40), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Accounts that existed before this migration also get a profile.
insert into public.profiles (id)
select auth_user.id from auth.users as auth_user
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Review
-- ---------------------------------------------------------------------------

create function public.review_entry(
  entry_id uuid,
  decision text,
  reason text default null
)
returns public.entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  reviewed public.entries;
begin
  if not private.is_admin(auth.uid()) then
    raise exception 'Only administrators can review entries.';
  end if;

  if decision not in ('approve', 'reject') then
    raise exception 'Decision must be approve or reject.';
  end if;

  if decision = 'reject' and nullif(btrim(reason), '') is null then
    raise exception 'A reason is required to return an entry.';
  end if;

  if decision = 'approve' then
    update public.entries
    set status = 'published',
        reviewed_at = now(),
        reviewed_by = auth.uid(),
        rejection_reason = null
    where id = entry_id and status = 'pending_review'
    returning * into reviewed;
  else
    -- Pending entries can be returned; published ones can be taken down.
    update public.entries
    set status = 'rejected',
        reviewed_at = now(),
        reviewed_by = auth.uid(),
        rejection_reason = left(btrim(reason), 500)
    where id = entry_id and status in ('pending_review', 'published')
    returning * into reviewed;
  end if;

  if not found then
    raise exception 'This entry is no longer awaiting review.';
  end if;

  return reviewed;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.entries enable row level security;

create policy "Profiles are visible"
on public.profiles for select
to anon, authenticated
using (true);

create policy "Users create their own profile"
on public.profiles for insert
to authenticated
with check (id = (select auth.uid()) and is_admin = false);

create policy "Users update their own profile"
on public.profiles for update
to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "Published, owned and review-queue entries are readable"
on public.entries for select
to anon, authenticated
using (
  status = 'published'
  or owner_id = (select auth.uid())
  or private.is_admin((select auth.uid()))
);

create policy "Users submit entries as themselves"
on public.entries for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and status = 'pending_review'
);

create policy "Users edit, resubmit or withdraw their own entries"
on public.entries for update
to authenticated
using (owner_id = (select auth.uid()))
with check (
  owner_id = (select auth.uid())
  and status in ('pending_review', 'withdrawn')
);

create policy "Users delete their own entries"
on public.entries for delete
to authenticated
using (owner_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Privileges
--
-- Supabase grants every privilege on new public tables to anon and
-- authenticated by default. Revoke them first so the column lists below are
-- the only writable columns; review fields and is_admin stay server-controlled.
-- ---------------------------------------------------------------------------

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.entries from anon, authenticated;

grant select (id, display_name, created_at) on table public.profiles to anon, authenticated;
grant insert (id, display_name) on table public.profiles to authenticated;
grant update (display_name) on table public.profiles to authenticated;

grant select on table public.entries to anon, authenticated;
grant insert (owner_id, term, term_en, definition, definition_en, attribution)
  on table public.entries to authenticated;
grant update (term, term_en, definition, definition_en, attribution, status)
  on table public.entries to authenticated;
grant delete on table public.entries to authenticated;

revoke all on function private.is_admin(uuid) from public;
revoke all on function public.is_current_user_admin() from public;
revoke all on function public.review_entry(uuid, text, text) from public;
revoke all on function public.guard_entry() from public;
revoke all on function public.handle_new_user() from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin(uuid) to anon, authenticated;
grant execute on function public.is_current_user_admin() to anon, authenticated;
grant execute on function public.review_entry(uuid, text, text) to authenticated;
