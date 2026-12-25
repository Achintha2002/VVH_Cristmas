-- Run once in the Supabase SQL Editor. Safe to re-run without clearing data.
begin;
create schema if not exists vvh_private;
revoke all on schema vvh_private from public;

create table if not exists vvh_private.community (
  scope text primary key,
  state jsonb not null check (jsonb_typeof(state) = 'object' and state ? 'availability'),
  updated_at timestamptz not null default now()
);
create table if not exists vvh_private.history (
  id bigint generated always as identity primary key,
  scope text not null,
  is_vote boolean not null,
  state jsonb not null,
  created_at timestamptz not null default now()
);
revoke all on vvh_private.community, vvh_private.history from public;

-- Only the current production state is available to the optional Mac backup.
create or replace view vvh_private.production_backup as
  select state from vvh_private.community where scope = 'christmas-2026-production';
revoke all on vvh_private.production_backup from public;

-- Snapshot creation and pruning run in the same transaction as each update.
create or replace function vvh_private.record_change()
returns trigger language plpgsql set search_path = '' as $$
declare
  action text := current_setting('vvh.action', true);
begin
  if action = 'attempt' then return new; end if;
  insert into vvh_private.history(scope, is_vote, state)
    values (new.scope, coalesce(action = 'partyDates', false), new.state);
  delete from vvh_private.history where id in (
    select id from (
      select id, is_vote, row_number() over (order by id desc) as recent,
        row_number() over (partition by is_vote order by id desc) as kind_recent
      from vvh_private.history where scope = new.scope
    ) ranked where recent > 30 and (not is_vote or kind_recent > 30)
  );
  return new;
end;
$$;
create or replace trigger vvh_history after insert or update on vvh_private.community
  for each row execute function vvh_private.record_change();
commit;
