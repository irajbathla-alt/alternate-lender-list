create table public.vfc_broker_financing_notes (
  application_id uuid primary key references public.applications(id) on delete cascade,
  product text not null check (product in ('Business Financing','Equipment')),
  requested_amount numeric(12,2) check (requested_amount > 0 and requested_amount <= 100000000),
  notes text not null default '' check (char_length(notes) <= 4000)
);
alter table public.vfc_broker_financing_notes enable row level security;
revoke all on public.vfc_broker_financing_notes from public, anon, authenticated;
grant select, insert, update on public.vfc_broker_financing_notes to authenticated;

create policy broker_owns_financing_notes
on public.vfc_broker_financing_notes for all to authenticated
using (exists (
  select 1 from public.applications a join public.profiles p on p.id=a.broker_id
  where a.id=vfc_broker_financing_notes.application_id and a.broker_id=(select auth.uid())
    and p.role='broker' and p.active
))
with check (exists (
  select 1 from public.applications a join public.profiles p on p.id=a.broker_id
  where a.id=vfc_broker_financing_notes.application_id and a.broker_id=(select auth.uid())
    and p.role='broker' and p.active
));

CREATE OR REPLACE FUNCTION public.vfc_broker_edit_application(p_application uuid, p_payload jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid:=auth.uid();v_app public.applications%rowtype;
v_name text:=trim(coalesce(p_payload->>'name',''));v_email text:=lower(trim(coalesce(p_payload->>'email','')));
v_business text:=trim(coalesce(p_payload->>'business',''));v_amount numeric;
begin
 select * into v_app from public.applications a
 where a.id=p_application and a.broker_id=v_uid and a.source='broker'
 and a.status in ('draft','submitted','under_review','additional_documents_required','conditional_approval','approved')
 and exists(select 1 from public.profiles p where p.id=v_uid and p.active and p.role='broker') for update;
 if not found then raise exception 'Application is not editable in its current status';end if;
 if exists(select 1 from public.signature_requests s where s.application_id=p_application and s.status='pending')
 then raise exception 'Cannot edit an application with a signing request. Contact administrator';end if;
 if length(p_payload::text)>20000 or length(v_name) not between 2 and 150
 or length(v_business) not between 2 and 180
 or v_email !~* '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
 then raise exception 'Invalid name, business or email';end if;
 v_amount:=case when p_payload ? 'amount' then nullif(p_payload->>'amount','')::numeric else v_app.requested_amount end;
 if p_payload ? 'amount' and (v_amount is null or v_amount<=0 or v_amount>100000000) then raise exception 'Invalid requested amount';end if;
 if nullif(p_payload->>'employees','') is not null
 and ((p_payload->>'employees')::int<0 or (p_payload->>'employees')::int>100000) then raise exception 'Invalid employee count';end if;
 if nullif(p_payload->>'revenue','') is not null
 and ((p_payload->>'revenue')::numeric<0 or (p_payload->>'revenue')::numeric>10000000000) then raise exception 'Invalid annual revenue';end if;
 update public.vfc_signing_links set status='revoked' where application_id=p_application and status='pending';
 update public.clients c set full_name=v_name,email=v_email,
 phone=nullif(left(trim(coalesce(p_payload->>'phone','')),100),''),
 updated_at=now() where c.id=v_app.client_id and c.broker_id=v_uid;
 update public.applications set business_name=v_business,
 financing_product=case when p_payload ? 'product' then left(trim(coalesce(p_payload->>'product','Term Loan')),100) else v_app.financing_product end,
 requested_amount=v_amount,deal_summary=case when p_payload ? 'summary' then left(coalesce(p_payload->>'summary',''),2000) else v_app.deal_summary end,
 status=case when v_app.status in ('approved','conditional_approval') then 'under_review'::public.application_status else v_app.status end,version=version+1,updated_at=now()
 where id=p_application;
 update public.application_details set
 legal_business_name=v_business,
 nature_of_business=nullif(left(trim(coalesce(p_payload->>'nature','')),300),''),
 employee_count=nullif(p_payload->>'employees','')::int,
 annual_revenue=nullif(p_payload->>'revenue','')::numeric,
 business_address=nullif(left(trim(coalesce(p_payload->>'businessAddress','')),500),''),
 registration_year=nullif(p_payload->>'registrationYear','')::int,
 business_bank=nullif(left(trim(coalesce(p_payload->>'bank','')),100),''),
 owner_full_name=v_name,
 owner_date_of_birth=nullif(p_payload->>'dob','')::date,
 owner_phone=nullif(left(trim(coalesce(p_payload->>'phone','')),100),''),
 owner_email=v_email,
 owner_address=nullif(left(trim(coalesce(p_payload->>'ownerAddress','')),500),''),
 updated_at=now()
 where application_id=p_application;
 insert into public.audit_logs(application_id,actor_id,action,entity_type,entity_id,metadata)
 values(p_application,v_uid,'broker_application_edited','application',p_application,jsonb_build_object('version',v_app.version+1,'previous_status',v_app.status::text,'review_required',v_app.status in ('approved','conditional_approval')));
 if v_app.submitted_at is not null then
 insert into public.notifications(recipient_id,application_id,event_type,title,body)
 select p.id,p_application,'message_received','Application revised','Broker updated application information. Review the latest version.' from public.profiles p where p.active and p.role='admin';
 end if;
 return true;
end $function$;

CREATE OR REPLACE FUNCTION public.broker_create_full_application(p_payload jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid:=auth.uid(); v_client uuid;v_app uuid;
v_name text:=trim(coalesce(p_payload->>'name',''));
v_email text:=lower(trim(coalesce(p_payload->>'email','')));
v_business text:=trim(coalesce(p_payload->>'business',''));
v_product text:=trim(coalesce(p_payload->>'product',''));
v_amount numeric;
begin
 if not exists(select 1 from public.profiles p where p.id=v_uid and p.active and p.role='broker') then raise exception 'Broker account required'; end if;
 if length(v_name) not between 2 and 150
 or v_email !~* '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
 or length(v_business) not between 2 and 180 or length(v_product) not between 2 and 100
 then raise exception 'Invalid application details';end if;
 if length(p_payload::text)>20000 then raise exception 'Application too large';end if;
 v_amount:=nullif(p_payload->>'amount','')::numeric;
 if v_amount is null or v_amount<=0 or v_amount>100000000 then raise exception 'Invalid requested amount';end if;
 if nullif(p_payload->>'employees','') is not null
 and ((p_payload->>'employees')::int<0 or (p_payload->>'employees')::int>100000) then raise exception 'Invalid employee count';end if;
 if nullif(p_payload->>'revenue','') is not null
 and ((p_payload->>'revenue')::numeric<0 or (p_payload->>'revenue')::numeric>10000000000) then raise exception 'Invalid annual revenue';end if;
 if nullif(p_payload->>'registrationYear','') is not null
 and ((p_payload->>'registrationYear')::int<1800 or (p_payload->>'registrationYear')::int>extract(year from now())::int) then raise exception 'Invalid registration year';end if;
 select c.id into v_client from public.clients c where c.broker_id=v_uid and lower(c.email)=v_email order by created_at limit 1 for update;
 if v_client is null then
 insert into public.clients(broker_id,full_name,email,phone,created_by)
 values(v_uid,v_name,v_email,nullif(left(trim(coalesce(p_payload->>'phone','')),100),''),v_uid) returning id into v_client;
 end if;
 insert into public.applications(client_id,broker_id,source,status,business_name,financing_product,requested_amount,deal_summary,created_by)
 values(v_client,v_uid,'broker','draft',v_business,v_product,v_amount,left(coalesce(p_payload->>'summary',''),2000),v_uid) returning id into v_app;
 insert into public.application_details(application_id,legal_business_name,nature_of_business,employee_count,annual_revenue,business_address,registration_year,business_bank,owner_full_name,owner_date_of_birth,owner_phone,owner_email,owner_address)
 values(v_app,v_business,nullif(left(trim(coalesce(p_payload->>'nature','')),300),''),
 nullif(p_payload->>'employees','')::int,nullif(p_payload->>'revenue','')::numeric,
 nullif(left(trim(coalesce(p_payload->>'businessAddress','')),500),''),
 nullif(p_payload->>'registrationYear','')::int,nullif(left(trim(coalesce(p_payload->>'bank','')),100),''),
 v_name,nullif(p_payload->>'dob','')::date,nullif(left(trim(coalesce(p_payload->>'phone','')),100),''),v_email,
 nullif(left(trim(coalesce(p_payload->>'ownerAddress','')),500),''));
 insert into public.audit_logs(application_id,actor_id,action,entity_type,entity_id,metadata)
 values(v_app,v_uid,'broker_application_created','application',v_app,jsonb_build_object('form_version','broker_portal_v2'));
 if p_payload ? 'brokerNotes' then
  insert into public.vfc_broker_financing_notes(application_id,product,requested_amount,notes)
  values(v_app,v_product,v_amount,trim(coalesce(p_payload->>'brokerNotes','')));
 end if;
 return v_app;
end $function$;
