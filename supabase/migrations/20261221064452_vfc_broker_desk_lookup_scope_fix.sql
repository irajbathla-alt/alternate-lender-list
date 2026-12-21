create or replace function vfc_voice_desk.dispatch(p_action text,p_data jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 r vfc_voice_desk.requests%rowtype;
 target uuid;
 caller text;
 v_sid text := p_data->>'sid';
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
  if not enabled or v_sid !~ '^CA[0-9a-fA-F]{32}$' then return null; end if;
  select c.phone into caller from public.vfc_voice_calls c where c.sid=v_sid and c.inbound and c.phase='welcome' and c.created_at>now()-interval '5 minutes';
  if caller is null or exists(select 1 from public.vfc_voice_blocks b where b.phone=caller) then return null; end if;
  select d.broker_id into target from vfc_voice_desk.directory() d where d.phone=caller;
  if target is null then return null; end if;
  perform pg_advisory_xact_lock(761789);
  if exists(select 1 from vfc_voice_desk.requests x where x.inbound_sid=v_sid or (x.broker_id=target and x.created_at>now()-interval '4 minutes'))
    or (select count(*) from vfc_voice_desk.requests x where x.broker_id=target and x.created_at>now()-interval '24 hours')>=5
    or (select count(*) from vfc_voice_desk.requests x where x.created_at>now()-interval '24 hours')>=25 then return null; end if;
  insert into vfc_voice_desk.requests(inbound_sid,broker_id,phone) values(v_sid,target,caller) returning id into request_id;
  return jsonb_build_object('id',request_id,'to',caller);
 end if;
 if p_action in ('offer','confirm','cancel') then
  if coalesce(p_data->>'id','') !~ '^[a-fA-F0-9]{8}(-[a-fA-F0-9]{4}){3}-[a-fA-F0-9]{12}$' then return 'false'::jsonb; end if;
  request_id=(p_data->>'id')::uuid;
  select * into r from vfc_voice_desk.requests x where x.id=request_id for update;
  if not found then return 'false'::jsonb; end if;
  if p_action='cancel' then
   if r.state='issued' and r.inbound_sid=v_sid then update vfc_voice_desk.requests set state='failed' where id=r.id; end if;
   return 'true'::jsonb;
  end if;
  if not enabled or r.expires_at<=now() or v_sid !~ '^CA[0-9a-fA-F]{32}$' or r.phone is distinct from p_data->>'to'
    or not exists(select 1 from vfc_voice_desk.directory() d where d.broker_id=r.broker_id and d.phone=r.phone)
    or exists(select 1 from public.vfc_voice_blocks b where b.phone=r.phone) then return 'false'::jsonb; end if;
  if p_action='offer' then
   if r.state='offered' and r.callback_sid=v_sid then return 'true'::jsonb; end if;
   if r.state<>'issued' then return 'false'::jsonb; end if;
   update vfc_voice_desk.requests set callback_sid=v_sid,state='offered' where id=r.id;
   return 'true'::jsonb;
  end if;
  if r.state<>'offered' or r.callback_sid is distinct from v_sid then return 'false'::jsonb; end if;
  update vfc_voice_desk.requests set state='verified',expires_at=now()+interval '3 minutes' where id=r.id;
  return 'true'::jsonb;
 end if;
 if v_sid is null then return 'false'::jsonb; end if;
 select * into r from vfc_voice_desk.requests x where x.callback_sid=v_sid for update;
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
 select * into a from public.applications where id=deal_id and broker_id=r.broker_id and source='broker' and archived_at is null and not coalesce(qa_test,false) and submitted_at is not null for share;
 if not found then return jsonb_build_object('result','not_found'); end if;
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
