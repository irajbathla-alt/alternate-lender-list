CREATE OR REPLACE FUNCTION private.vfc_share_documents(p_application uuid, p_documents uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); n integer; expected integer;
begin
 if private.current_role() is distinct from 'broker'::public.user_role or not private.can_read_application(p_application) then raise exception 'Access denied'; end if;
 if coalesce(cardinality(p_documents),0) not between 1 and 50 or array_position(p_documents,null) is not null then raise exception 'Select 1 to 50 documents'; end if;
 perform 1 from public.applications a where a.id=p_application and a.broker_id=u and a.source='broker' for update;
 if not found then raise exception 'Application unavailable'; end if;
 select count(distinct x) into expected from unnest(p_documents) x;
 if (select count(*) from public.documents d where d.application_id=p_application and d.id=any(p_documents) and d.archived_at is null and d.visibility in ('broker_admin','broker_client','all_participants') and (d.scan_status='clean' or d.uploaded_by=u) and d.scan_status in ('clean','pending')) <> expected then raise exception 'One or more documents are unavailable'; end if;
 insert into public.audit_logs(application_id,actor_id,action,entity_type,entity_id)
 select p_application,u,'document_shared_admin','document',d.id from public.documents d
 where d.application_id=p_application and d.id=any(p_documents) and not exists(select 1 from public.audit_logs l where l.application_id=p_application and l.entity_type='document' and l.entity_id=d.id and l.action='document_shared_admin');
 get diagnostics n=row_count;
 if exists(select 1 from public.applications where id=p_application and submitted_at is null) then
  perform public.broker_submit_application(p_application);
 end if;
 if n>0 then
 insert into public.notifications(recipient_id,application_id,event_type,title,body)
 select p.id,p_application,'documents_shared','Documents shared by broker',n::text||' selected document(s) in the secure Admin inbox.' from public.profiles p where p.active and p.role='admin';
 end if;
 return n;
end $function$
;