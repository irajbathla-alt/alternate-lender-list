CREATE OR REPLACE FUNCTION public.broker_submit_application(p_application uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid:=auth.uid();v_signed integer;v_pending integer;v_submitted_at timestamptz;
begin
 select a.submitted_at into v_submitted_at from public.applications a
 where a.id=p_application and a.broker_id=v_uid and a.source='broker'
 and exists(select 1 from public.profiles p where p.id=v_uid and p.role='broker' and p.active)
 for update;
 if not found then raise exception 'Application unavailable';end if;
 if v_submitted_at is not null then return true;end if;
 select count(*) into v_signed from public.signature_requests where application_id=p_application and status='signed'
 and application_version=(select version from public.applications where id=p_application);
 if v_signed=0 then
 select count(*) into v_signed from public.vfc_signing_links l
 where l.application_id=p_application and l.status='signed'
 and l.signed_pdf_path is not null and l.signed_pdf_sha256 is not null
 and (l.application_snapshot->>'version')::int=(select version from public.applications where id=p_application);
 end if;
 if v_signed=0 then raise exception 'Client electronic signature is required before Admin submission';end if;
 select count(*) into v_pending from public.checklist_items where application_id=p_application and required and status<>'accepted';
 if v_pending>0 then raise exception 'Required checklist documents are still outstanding';end if;
 update public.applications set status='submitted',submitted_at=now(),updated_at=now() where id=p_application;
 insert into public.audit_logs(application_id,actor_id,action,entity_type,entity_id)
 values(p_application,v_uid,'application_submitted','application',p_application);
 insert into public.notifications(recipient_id,application_id,event_type,title,body)
 select p.id,p_application,'application_submitted','New financing application','Broker has submitted a signed client application'
 from public.profiles p where p.role='admin' and p.active;
 return true;
end $function$
;