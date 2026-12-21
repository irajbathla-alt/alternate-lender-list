create table vfc_voice_desk.verified_numbers(broker_id uuid primary key references public.profiles(id),phone text not null unique check(phone ~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$'),verified_by uuid not null,verified_at timestamptz not null default now());
alter table vfc_voice_desk.verified_numbers enable row level security;
revoke all on vfc_voice_desk.verified_numbers from public,anon,authenticated,service_role;
create function vfc_voice_desk.candidates() returns table(broker_id uuid,phone text) language sql stable security definer set search_path='' as $$
 with candidates as (
 select p.id as broker_id,regexp_replace(coalesce(
  v.phone,case when r.status='approved' then nullif(r.phone,'') end,
  case when u.phone_confirmed_at is not null then nullif(u.phone,'') end,
  case when g.broker_id=p.id and lower(g.verified_email)=lower(u.email) then ts.recipient end
 ),'[^0-9]','','g') as digits
 from public.profiles p join auth.users u on u.id=p.id
 left join vfc_broker_onboarding.requests r on r.user_id=p.id
 left join private.vfc_growth_account g on g.broker_id=p.id
 left join public.vfc_voice_test_settings ts on ts.singleton
 left join vfc_voice_desk.verified_numbers v on v.broker_id=p.id
 where p.role='broker' and p.active and p.archived_at is null and u.deleted_at is null and u.email_confirmed_at is not null
 ), normalized as (
 select broker_id as bid,case when length(digits)=10 then '+1'||digits when length(digits)=11 and left(digits,1)='1' then '+'||digits end as num from candidates
 )
 select n.bid,n.num from normalized n where n.num ~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$'
$$;
revoke all on function vfc_voice_desk.candidates() from public,anon,authenticated,service_role;
create or replace function vfc_voice_desk.directory() returns table(broker_id uuid,phone text) language sql stable security definer set search_path='' as $$
 select d.broker_id,d.phone from vfc_voice_desk.candidates() d where (select count(*) from vfc_voice_desk.candidates() x where x.phone=d.phone)=1
$$;
create function vfc_voice_desk.admin_numbers(p_broker uuid,p_number text) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not exists(select 1 from public.profiles where id=actor and role='admin' and active and archived_at is null) then raise exception 'Admin access required' using errcode='42501'; end if;
 if p_broker is not null then
  if p_number is null or p_number !~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$' or not exists(select 1 from public.profiles where id=p_broker and role='broker' and active and archived_at is null) then raise exception 'Enter a valid registered broker number'; end if;
  perform pg_advisory_xact_lock(761789);
  if exists(select 1 from vfc_voice_desk.candidates() where broker_id<>p_broker and phone=p_number) then raise exception 'This number is already registered to another broker'; end if;
  insert into vfc_voice_desk.verified_numbers(broker_id,phone,verified_by) values(p_broker,p_number,actor)
  on conflict(broker_id) do update set phone=excluded.phone,verified_by=excluded.verified_by,verified_at=now();
 end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id',p.id,'name',p.full_name,'last4',right(c.phone,4),'eligible',d.broker_id is not null) order by p.full_name)
 from public.profiles p left join vfc_voice_desk.candidates() c on c.broker_id=p.id left join vfc_voice_desk.directory() d on d.broker_id=p.id
 where p.role='broker' and p.active and p.archived_at is null),'[]'::jsonb);
end $$;
revoke all on function vfc_voice_desk.admin_numbers(uuid,text) from public,anon,authenticated,service_role;
grant execute on function vfc_voice_desk.admin_numbers(uuid,text) to authenticated;
create function public.vfc_admin_voice_desk_numbers(p_broker uuid default null,p_number text default null) returns jsonb language sql security invoker set search_path='' as $$ select vfc_voice_desk.admin_numbers(p_broker,p_number) $$;
revoke all on function public.vfc_admin_voice_desk_numbers(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.vfc_admin_voice_desk_numbers(uuid,text) to authenticated;