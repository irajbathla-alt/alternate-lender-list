CREATE OR REPLACE FUNCTION private.vfc_deal_decision_history(p_application uuid)
 RETURNS TABLE(id bigint, status text, amount numeric, product text, conditions text, note text, published_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select l.id,l.metadata->>'status',(l.metadata->>'amount')::numeric,l.metadata->>'product',l.metadata->>'conditions',l.metadata->>'note',l.created_at
 from public.audit_logs l join public.applications a on a.id=l.application_id
 where l.application_id=p_application and (l.action='broker_decision_published' or (a.qa_test and private.current_role()='admin' and l.action='qa_decision_saved')) and (a.source='broker' or (a.qa_test and private.current_role()='admin')) and private.current_role() in ('admin','broker') and private.can_read_application(a.id)
 order by l.created_at desc,l.id desc limit (case when private.current_role()='admin' then 50 else 1 end)
$function$
;
CREATE OR REPLACE FUNCTION private.vfc_publish_deal_decision(p_application uuid, p_expected text, p_status text, p_amount numeric, p_product text, p_conditions text, p_note text)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a public.applications%rowtype; uid uuid:=auth.uid(); event_id bigint; decision_id uuid; note text:=nullif(btrim(coalesce(p_note,'')),''); cond text:=nullif(btrim(coalesce(p_conditions,'')),''); prod text:=nullif(btrim(coalesce(p_product,'')),''); title text;
begin
 if uid is null or private.current_role() is distinct from 'admin'::public.user_role then raise exception 'Admin account required';end if;
 select * into a from public.applications where id=p_application and archived_at is null and submitted_at is not null and (source='broker' or (qa_test and source='direct' and broker_id is null)) for update;
 if not found then raise exception 'Only formally submitted broker deals can receive an official decision';end if;
 if a.status::text is distinct from p_expected then raise exception 'Deal status changed. Refresh and try again';end if;
 if p_status is null or p_status not in ('under_review','additional_documents_required','conditional_approval','approved','declined','funded','closed') then raise exception 'Invalid decision status';end if;
 if a.status::text in ('funded','closed','withdrawn') then raise exception 'This deal is finalized';end if;
 if p_status='funded' and a.status::text<>'approved' then raise exception 'A deal must be approved before recording funding';end if;
 if length(coalesce(note,''))>4000 or length(coalesce(cond,''))>4000 or length(coalesce(prod,''))>150 then raise exception 'Decision text is too long';end if;
 if p_status in ('conditional_approval','approved') then
   if p_amount is null or p_amount::text in ('NaN','Infinity','-Infinity') or p_amount<=0 or p_amount>1000000000 or prod is null then raise exception 'Enter a valid approved amount and product';end if;
   if p_status='conditional_approval' and cond is null then raise exception 'Enter the outstanding approval conditions';end if;
 elsif p_amount is not null or prod is not null or cond is not null then raise exception 'Approval terms apply only to approval decisions';end if;
 if p_status in ('declined','additional_documents_required','funded','closed') and note is null then raise exception 'Enter a broker-facing explanation or confirmation';end if;
 if p_status in ('conditional_approval','approved','declined') then
   insert into public.financing_decisions(application_id,created_by,decision,approved_amount,product,conditions,published_at)
   values(a.id,uid,p_status,p_amount,prod,cond,now()) returning id into decision_id;
 end if;
 update public.applications set status=p_status::public.application_status,updated_at=now() where id=a.id;
 insert into public.audit_logs(application_id,actor_id,action,entity_type,entity_id,metadata)
 values(a.id,uid,case when a.qa_test then 'qa_decision_saved' else 'broker_decision_published' end,'application',a.id,jsonb_build_object('previous',a.status::text,'status',p_status,'amount',p_amount,'product',prod,'conditions',cond,'note',note,'decision_id',decision_id)) returning id into event_id;
 title:=case p_status when 'under_review' then 'Application under review' when 'additional_documents_required' then 'Additional documents required' when 'conditional_approval' then 'Conditional approval' when 'approved' then 'Application approved' when 'declined' then 'Application declined' when 'funded' then 'Funding confirmed' else 'Application closed' end;
 update public.notifications set archived_at=now()
 where recipient_id=a.broker_id and application_id=a.id and event_type='decision_published' and archived_at is null and not a.qa_test;
 insert into public.notifications(recipient_id,application_id,event_type,title,body) select a.broker_id,a.id,'decision_published',title,concat_ws(' · ',case when p_amount is not null then 'CAD '||p_amount::text end,coalesce(note,'View the decision for details')) where a.broker_id is not null and not a.qa_test;
 return event_id;
end $function$
;

create function private.vfc_broker_current_financing_decision(p_application uuid,p_decision uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select private.current_role()='broker' and private.can_read_application(p_application) and p_decision::text=coalesce(
  (select coalesce(l.metadata->>'decision_id','') from public.audit_logs l
   where l.application_id=p_application and l.action='broker_decision_published'
   order by l.created_at desc,l.id desc limit 1),
  (select d.id::text from public.financing_decisions d where d.application_id=p_application and d.published_at is not null
   order by d.published_at desc,d.id desc limit 1)
 );
$$;
revoke all on function private.vfc_broker_current_financing_decision(uuid,uuid) from public,anon,authenticated;
grant execute on function private.vfc_broker_current_financing_decision(uuid,uuid) to authenticated;
create policy vfc_broker_only_current_financing_decision on public.financing_decisions
 as restrictive for select to authenticated
 using (private.current_role() is distinct from 'broker'::public.user_role
  or private.vfc_broker_current_financing_decision(application_id,id));

with ranked as (
 select n.id,row_number() over(partition by n.recipient_id,n.application_id order by n.created_at desc,n.id desc) as position
 from public.notifications n join public.profiles p on p.id=n.recipient_id
 where p.role='broker' and n.event_type='decision_published' and n.application_id is not null and n.archived_at is null
)
update public.notifications n set archived_at=now()
from ranked r where n.id=r.id and r.position>1 and n.archived_at is null;
