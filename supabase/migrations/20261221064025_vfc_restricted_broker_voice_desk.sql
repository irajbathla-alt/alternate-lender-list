create schema vfc_voice_desk;
revoke all on schema vfc_voice_desk from public,anon,authenticated,service_role;
grant usage on schema vfc_voice_desk to service_role,authenticated;
create table vfc_voice_desk.settings(singleton boolean primary key default true check(singleton),enabled boolean not null default false,updated_at timestamptz not null default now());
insert into vfc_voice_desk.settings(singleton) values(true);
create table vfc_voice_desk.requests(
 id uuid primary key default gen_random_uuid(),
 inbound_sid text not null unique,
 callback_sid text unique,
 broker_id uuid not null references public.profiles(id),
 phone text not null check(phone ~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$'),
 state text not null default 'issued' check(state in ('issued','offered','verified','closed','failed')),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '4 minutes',
 lookup_count int not null default 0 check(lookup_count between 0 and 5)
);
create index vfc_voice_desk_recent on vfc_voice_desk.requests(created_at desc);
create index vfc_voice_desk_broker_recent on vfc_voice_desk.requests(broker_id,created_at desc);
alter table vfc_voice_desk.settings enable row level security;
alter table vfc_voice_desk.requests enable row level security;
revoke all on all tables in schema vfc_voice_desk from public,anon,authenticated,service_role;
create function vfc_voice_desk.directory() returns table(broker_id uuid,phone text) language sql stable security definer set search_path='' as $$
 with candidates as (
 select p.id as broker_id,regexp_replace(coalesce(
  case when r.status='approved' then nullif(r.phone,'') end,
  case when u.phone_confirmed_at is not null then nullif(u.phone,'') end,
  case when g.broker_id=p.id and lower(g.verified_email)=lower(u.email) then ts.recipient end
 ),'[^0-9]','','g') as digits
 from public.profiles p join auth.users u on u.id=p.id
 left join vfc_broker_onboarding.requests r on r.user_id=p.id
 left join private.vfc_growth_account g on g.broker_id=p.id
 left join public.vfc_voice_test_settings ts on ts.singleton
 where p.role='broker' and p.active and p.archived_at is null and u.deleted_at is null and u.email_confirmed_at is not null
 ), normalized as (
 select broker_id as bid,case when length(digits)=10 then '+1'||digits when length(digits)=11 and left(digits,1)='1' then '+'||digits end as num from candidates
 )
 select n.bid,n.num from normalized n where n.num ~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$' and (select count(*) from normalized x where x.num=n.num)=1
$$;
revoke all on function vfc_voice_desk.directory() from public,anon,authenticated,service_role;
create function vfc_voice_desk.normalize(p_text text) returns text language sql immutable set search_path='' as $$
 select regexp_replace(regexp_replace(lower(coalesce(p_text,'')),'[^[:alnum:]]','','g'),'(incorporated|corporation|limited|inc|corp|ltd|llc)$','','g')
$$;
revoke all on function vfc_voice_desk.normalize(text) from public,anon,authenticated,service_role;
create function vfc_voice_desk.dispatch(p_action text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r vfc_voice_desk.requests%rowtype;
 target uuid;
 caller text;
 sid text := p_data->>'sid';
 request_id uuid;
 q text;
 matches bigint;
 deal_id uuid;
 a public.applications%rowtype;
 amt numeric;
 cats jsonb;
 enabled boolean;
begin
 select s.enabled into enabled from vfc_voice_desk.settings s where singleton;
 if p_action='enabled' then return to_jsonb(enabled); end if;
 if p_action='reserve' then
  if not enabled or sid !~ '^CA[0-9a-fA-F]{32}$' then return null; end if;
  select c.phone into caller from public.vfc_voice_calls c where c.sid=dispatch.sid and c.inbound and c.phase='welcome' and c.created_at>now()-interval '5 minutes';
  if caller is null or exists(select 1 from public.vfc_voice_blocks b where b.phone=caller) then return null; end if;
  select d.broker_id into target from vfc_voice_desk.directory() d where d.phone=caller;
  if target is null then return null; end if;
  perform pg_advisory_xact_lock(761789);
  if exists(select 1 from vfc_voice_desk.requests x where x.inbound_sid=dispatch.sid or (x.broker_id=target and x.created_at>now()-interval '4 minutes'))
    or (select count(*) from vfc_voice_desk.requests x where x.broker_id=target and x.created_at>now()-interval '24 hours')>=5
    or (select count(*) from vfc_voice_desk.requests x where x.created_at>now()-interval '24 hours')>=25 then return null; end if;
  insert into vfc_voice_desk.requests(inbound_sid,broker_id,phone) values(sid,target,caller) returning id into request_id;
  return jsonb_build_object('id',request_id,'to',caller);
 end if;
 if p_action in ('offer','confirm','cancel') then
  if coalesce(p_data->>'id','') !~ '^[a-fA-F0-9]{8}(-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}$' then return 'false'::jsonb; end if;
  request_id=(p_data->>'id')::uuid;
  select * into r from vfc_voice_desk.requests x where x.id=request_id for update;
  if not found then return 'false'::jsonb; end if;
  if p_action='cancel' then
   if r.state='issued' and r.inbound_sid=sid then update vfc_voice_desk.requests set state='failed' where id=r.id; end if;
   return 'true'::jsonb;
  end if;
  if not enabled or r.expires_at<=now() or sid !~ '^CA[0-9a-fA-F]{32}$' or r.phone is distinct from p_data->>'to'
    or not exists(select 1 from vfc_voice_desk.directory() d where d.broker_id=r.broker_id and d.phone=r.phone)
    or exists(select 1 from public.vfc_voice_blocks b where b.phone=r.phone) then return 'false'::jsonb; end if;
  if p_action='offer' then
   if r.state='offered' and r.callback_sid=sid then return 'true'::jsonb; end if;
   if r.state<>'issued' then return 'false'::jsonb; end if;
   update vfc_voice_desk.requests set callback_sid=sid,state='offered' where id=r.id;
   return 'true'::jsonb;
  end if;
  if r.state<>'offered' or r.callback_sid is distinct from sid then return 'false'::jsonb; end if;
  update vfc_voice_desk.requests set state='verified',expires_at=now()+interval '3 minutes' where id=r.id;
  return 'true'::jsonb;
 end if;
 if sid is null then return 'false'::jsonb; end if;
 select * into r from vfc_voice_desk.requests x where x.callback_sid=dispatch.sid for update;
 if not found then return 'false'::jsonb; end if;
 if p_action='close' then
  if r.state in ('offered','verified') then
   update vfc_voice_desk.requests set state='closed' where id=r.id;
   if p_data->>'optOut'='true' then insert into public.vfc_voice_blocks(phone,source) values(r.phone,'Broker voice opt-out') on conflict(phone) do nothing; end if;
  end if;
  return 'true'::jsonb;
 end if;
 if not enabled or r.state<>'verified' or r.expires_at<=now()
   or not exists(select 1 from vfc_voice_desk.directory() d where d.broker_id=r.broker_id and d.phone=r.phone)
   or exists(select 1 from public.vfc_voice_blocks b where b.phone=r.phone)
 then return 'false'::jsonb; end if;
 if p_action='active' then return 'true'::jsonb; end if;
 if p_action<>'lookup' or r.lookup_count>=5 or not exists(select 1 from public.vfc_voice_streams s where s.sid=r.callback_sid and s.kind='live' and s.phase='used') then return 'false'::jsonb; end if;
 q=trim(coalesce(p_data->>'query',''));
 if length(q) not between 3 and 100 then return jsonb_build_object('result','not_found'); end if;
 update vfc_voice_desk.requests set lookup_count=lookup_count+1 where id=r.id;
 select count(*),(array_agg(x.id))[1] into matches,deal_id
 from public.applications x left join public.clients cl on cl.id=x.client_id and cl.broker_id=x.broker_id and cl.archived_at is null
 where x.broker_id=r.broker_id and x.source='broker' and x.archived_at is null and not coalesce(x.qa_test,false) and x.submitted_at is not null
 and (
 (q ~* '^VFC[- ]?[0-9]{1,10}$' and x.application_number::text=ltrim(regexp_replace(q,'[^0-9]','','g'),'0'))
 or (length(vfc_voice_desk.normalize(q))>=3 and (vfc_voice_desk.normalize(x.business_name)=vfc_voice_desk.normalize(q) or vfc_voice_desk.normalize(cl.full_name)=vfc_voice_desk.normalize(q)))
 );
 if matches<>1 then return jsonb_build_object('result',case when matches>1 then 'ambiguous' else 'not_found' end); end if;
 select * into a from public.applications where id=deal_id;
 if a.status::text in ('conditional_approval','approved','funded') then
  select case when l.metadata->>'status'=a.status::text and l.metadata->>'amount' ~ '^[0-9]{1,12}(\.[0-9]{1,2})?$' then (l.metadata->>'amount')::numeric end
  into amt from public.audit_logs l where l.application_id=a.id and l.action='broker_decision_published' order by l.created_at desc,l.id desc limit 1;
 end if;
 select coalesce(jsonb_agg(distinct category),'[]'::jsonb) into cats from (
 select case lower(trim(coalesce(ci.document_category,'')))
 when 'bank' then 'Bank statements' when 'bank_statements' then 'Bank statements' when 'bank statements' then 'Bank statements'
 when 'identification' then 'Identification' when 'id' then 'Identification'
 when 'registration' then 'Business registration' when 'business_registration' then 'Business registration'
 when 'financials' then 'Financial statements' when 'financial_statements' then 'Financial statements'
 when 'tax' then 'Tax documents' when 'tax_documents' then 'Tax documents'
 when 'property' then 'Property documents' when 'application' then 'Application' when 'applications' then 'Application'
 when 'signed_application' then 'Signed application' when 'signed applications' then 'Signed application' end as category
 from public.checklist_items ci where ci.application_id=a.id and ci.required and lower(ci.status) in ('pending','open','requested','incomplete','not_started','outstanding')
 ) pending where category is not null;
 return jsonb_strip_nulls(jsonb_build_object('result','found','status',a.status::text,'reference','VFC-'||lpad(a.application_number::text,greatest(4,length(a.application_number::text)),'0'),'publishedApprovalAmount',amt,'pendingDocumentCategories',cats));
end $$;
revoke all on function vfc_voice_desk.dispatch(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function vfc_voice_desk.dispatch(text,jsonb) to service_role;
create function public.vfc_voice_broker_desk(p_action text,p_data jsonb default '{}'::jsonb) returns jsonb language sql security invoker set search_path='' as $$ select vfc_voice_desk.dispatch(p_action,p_data) $$;
revoke all on function public.vfc_voice_broker_desk(text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.vfc_voice_broker_desk(text,jsonb) to service_role;
create function vfc_voice_desk.admin(p_enable boolean) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.profiles where id=auth.uid() and role='admin' and active and archived_at is null) then raise exception 'Admin access required' using errcode='42501'; end if;
 if p_enable is not null then update vfc_voice_desk.settings set enabled=p_enable,updated_at=now() where singleton; end if;
 return jsonb_build_object('enabled',(select enabled from vfc_voice_desk.settings where singleton),'eligibleBrokers',(select count(*) from vfc_voice_desk.directory()),'requestsToday',(select count(*) from vfc_voice_desk.requests where created_at>now()-interval '24 hours'));
end $$;
revoke all on function vfc_voice_desk.admin(boolean) from public,anon,authenticated,service_role;
grant execute on function vfc_voice_desk.admin(boolean) to authenticated;
create function public.vfc_admin_voice_desk(p_enable boolean default null) returns jsonb language sql security invoker set search_path='' as $$ select vfc_voice_desk.admin(p_enable) $$;
revoke all on function public.vfc_admin_voice_desk(boolean) from public,anon,authenticated,service_role;
grant execute on function public.vfc_admin_voice_desk(boolean) to authenticated;