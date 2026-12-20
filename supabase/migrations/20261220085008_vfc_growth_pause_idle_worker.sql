-- Keep even the polling job inactive until the private broker opts in.
create function private.vfc_growth_schedule_state() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform cron.alter_job(j.jobid,active:=new.enabled) from cron.job j
 where j.jobname='vfc-owner-daily-prospects' and j.username=current_user;
 if not found then raise exception 'Daily worker unavailable'; end if;
 return new;
end;
$$;
revoke all on function private.vfc_growth_schedule_state() from public,anon,authenticated,service_role;
create trigger vfc_growth_schedule_switch after insert or update of enabled on public.vfc_growth_daily
for each row execute function private.vfc_growth_schedule_state();
select cron.alter_job(jobid,active:=exists(select 1 from public.vfc_growth_daily where enabled))
 from cron.job where jobname='vfc-owner-daily-prospects' and username=current_user;
