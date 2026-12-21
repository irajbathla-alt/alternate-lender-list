begin;
do $$
declare d record; own_ref text; other_ref text; req jsonb; id uuid; res jsonb; now_phone text; inbound_sid text:='CA' || repeat('e',32); callback_sid text:='CA'||repeat('f',32);
begin
 select x.broker_id,x.phone into d from vfc_voice_desk.directory() x where not exists(select 1 from public.vfc_voice_blocks b where b.phone=x.phone) and exists(select 1 from public.applications a where a.broker_id=x.broker_id and a.source='broker' and a.submitted_at is not null and a.archived_at is null and not coalesce(a.qa_test,false)) order by x.broker_id limit 1;
 if not found then raise exception 'No eligible test broker'; end if;
 update vfc_voice_desk.settings set enabled=true where singleton;
 insert into public.vfc_voice_calls(sid,phone,inbound,status) values(inbound_sid,d.phone,true,'Received');
 req=public.vfc_voice_broker_desk('reserve',jsonb_build_object('sid',inbound_sid));
 if req is null or req->>'to'<>d.phone then raise exception 'Verification reservation failed'; end if;
 id=(req->>'id')::uuid;
 if public.vfc_voice_broker_desk('reserve',jsonb_build_object('sid',inbound_sid)) is not null then raise exception 'Duplicate request allowed'; end if;
 if public.vfc_voice_broker_desk('offer',jsonb_build_object('id',id,'sid',callback_sid,'to','+16045550199'))<>'false'::jsonb then raise exception 'Wrong recipient accepted'; end if;
 if public.vfc_voice_broker_desk('offer',jsonb_build_object('id',id,'sid',callback_sid,'to',d.phone))<>'true'::jsonb then raise exception 'Offer failed'; end if;
 if public.vfc_voice_broker_desk('active',jsonb_build_object('sid',callback_sid))<>'false'::jsonb then raise exception 'Unconfirmed session accepted'; end if;
 if public.vfc_voice_broker_desk('confirm',jsonb_build_object('id',id,'sid',callback_sid,'to',d.phone))<>'true'::jsonb then raise exception 'Confirmation failed'; end if;
 insert into public.vfc_voice_streams(sid,kind,phase,expires_at) values(callback_sid,'live','used',now()+interval '3 minutes');
 select 'VFC-'||application_number::text into own_ref from public.applications where broker_id=d.broker_id and source='broker' and submitted_at is not null and archived_at is null and not coalesce(qa_test,false) limit 1;
 if own_ref is null then raise exception 'Missing own-file test fixture'; end if;
 if own_ref is not null then
  res=public.vfc_voice_broker_desk('lookup',jsonb_build_object('sid',callback_sid,'query',own_ref));
  if res->>'result'<>'found' or res ? 'commission' or res ? 'lender' or res ? 'note' then raise exception 'Own file lookup not safely scoped'; end if;
 end if;
 select 'VFC-'||application_number::text into other_ref from public.applications where broker_id is distinct from d.broker_id and source='broker' and submitted_at is not null and archived_at is null and not coalesce(qa_test,false) limit 1;
 if other_ref is null then raise exception 'Missing cross-broker test fixture'; end if;
 if other_ref is not null and public.vfc_voice_broker_desk('lookup',jsonb_build_object('sid',callback_sid,'query',other_ref))->>'result'<>'not_found' then raise exception 'Cross-broker lookup not rejected'; end if;
 perform public.vfc_voice_broker_desk('close',jsonb_build_object('sid',callback_sid));
 if public.vfc_voice_broker_desk('active',jsonb_build_object('sid',callback_sid))<>'false'::jsonb then raise exception 'Closed session accepted'; end if;
end $$;
rollback;