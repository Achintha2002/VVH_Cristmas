-- Optional. Copy the returned password immediately into the private Mac config.
-- Re-running rotates only this backup account's password.
begin;
do $$
begin
  if not exists (select from pg_roles where rolname = 'vvh_christmas_backup') then
    create role vvh_christmas_backup login noinherit;
  end if;
end;
$$;
grant usage on schema vvh_private to vvh_christmas_backup;
grant select on vvh_private.production_backup to vvh_christmas_backup;
create temporary table backup_login on commit drop as
  select replace(gen_random_uuid()::text, '-', '') as password;
do $$
begin
  execute format('alter role vvh_christmas_backup password %L', (select password from backup_login));
end;
$$;
select password from backup_login;
commit;
