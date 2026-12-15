-- Companion upgrade script for Frankie One (`dictionary` schema).
-- Run Step 1 first (outside a multi-statement transaction with Step 2 so
-- PostgreSQL commits the new enum value before referencing it), then Step 2.

-- ===========================================================================
-- STEP 1: Add 'draft' enum value
-- ===========================================================================
alter type dictionary.entry_status add value if not exists 'draft' before 'pending_review';

-- ===========================================================================
-- STEP 2: Run after Step 1 commits
-- ===========================================================================
alter table dictionary.entries
  add column if not exists source text not null default 'manual'
  check (source in ('manual', 'ai'));

alter table dictionary.entries
  drop constraint if exists entries_rejection_state;

create or replace function dictionary.guard_entry()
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

  if new.status = 'pending_review'
    and (tg_op = 'INSERT' or old.status <> 'pending_review' or content_changed)
  then
    new.submitted_at := now();
    new.reviewed_at := null;
    new.reviewed_by := null;
    new.rejection_reason := null;

    perform pg_advisory_xact_lock(hashtextextended('dictionary.entries:' || new.owner_id::text, 0));

    select count(*) into open_submissions
    from dictionary.entries as entry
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

  if new.status in ('draft', 'withdrawn') then
    new.rejection_reason := null;
  end if;

  return new;
end;
$$;

create or replace function dictionary.review_entry(
  entry_id uuid,
  decision text,
  reason text default null
)
returns dictionary.entries
language plpgsql
security definer
set search_path = ''
as $$
declare
  reviewed dictionary.entries;
begin
  if not private.has_app_role(auth.uid(), 'dictionary', 'admin') then
    raise exception 'Only administrators can review entries.';
  end if;

  if decision is null or decision not in ('approve', 'reject') then
    raise exception 'Decision must be approve or reject.';
  end if;

  if decision = 'approve' then
    update dictionary.entries
    set status = 'published',
        reviewed_at = now(),
        reviewed_by = auth.uid(),
        rejection_reason = null
    where id = entry_id and status = 'pending_review'
    returning * into reviewed;
  else
    update dictionary.entries
    set status = 'rejected',
        reviewed_at = now(),
        reviewed_by = auth.uid(),
        rejection_reason = nullif(left(btrim(coalesce(reason, '')), 500), '')
    where id = entry_id and status in ('pending_review', 'published')
    returning * into reviewed;
  end if;

  if not found then
    raise exception 'This entry is no longer awaiting review.';
  end if;

  return reviewed;
end;
$$;

drop policy if exists "Users submit entries as themselves" on dictionary.entries;
create policy "Users submit entries as themselves"
on dictionary.entries for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and status in ('draft', 'pending_review')
);

drop policy if exists "Users edit, resubmit or withdraw their own entries" on dictionary.entries;
create policy "Users edit, resubmit or withdraw their own entries"
on dictionary.entries for update
to authenticated
using (owner_id = (select auth.uid()))
with check (
  owner_id = (select auth.uid())
  and status in ('draft', 'pending_review', 'withdrawn')
);

grant insert (owner_id, term, term_en, definition, definition_en, attribution, status, source)
  on table dictionary.entries to authenticated;
grant update (term, term_en, definition, definition_en, attribution, status, source)
  on table dictionary.entries to authenticated;

create table if not exists dictionary.user_likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  word_key text not null check (char_length(btrim(word_key)) between 1 and 120),
  entry_id uuid references dictionary.entries (id) on delete cascade,
  is_community boolean not null default false,
  term text not null check (char_length(btrim(term)) between 1 and 40),
  term_en text not null default '' check (char_length(term_en) <= 80),
  definition text not null default '' check (char_length(definition) <= 200),
  definition_en text not null default '' check (char_length(definition_en) <= 300),
  attribution text not null default '' check (char_length(attribution) <= 40),
  created_at timestamptz not null default now(),
  constraint user_likes_unique_word unique (user_id, word_key)
);

create index if not exists user_likes_user_created_idx
  on dictionary.user_likes (user_id, created_at desc);

alter table dictionary.user_likes enable row level security;

drop policy if exists "Users read their own likes" on dictionary.user_likes;
create policy "Users read their own likes"
on dictionary.user_likes for select
to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Users save their own likes" on dictionary.user_likes;
create policy "Users save their own likes"
on dictionary.user_likes for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users remove their own likes" on dictionary.user_likes;
create policy "Users remove their own likes"
on dictionary.user_likes for delete
to authenticated
using (user_id = (select auth.uid()));

revoke all on table dictionary.user_likes from public, anon, authenticated;
grant select on table dictionary.user_likes to authenticated;
grant insert (user_id, word_key, entry_id, is_community, term, term_en, definition, definition_en, attribution)
  on table dictionary.user_likes to authenticated;
grant delete on table dictionary.user_likes to authenticated;
grant all on table dictionary.user_likes to service_role;
