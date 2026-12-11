CREATE OR REPLACE FUNCTION public.vfc_broker_create_signing_link(p_application uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_uid uuid:=auth.uid();v_app public.applications%rowtype;v_client public.clients%rowtype;
v_details public.application_details%rowtype;v_token text;v_count int;
begin
 select * into v_app from public.applications a where a.id=p_application and a.broker_id=v_uid
 and a.source='broker' and a.archived_at is null
 and a.status in ('draft','submitted','under_review','additional_documents_required','conditional_approval','approved')
 and exists(select 1 from public.profiles p where p.id=v_uid and p.role='broker' and p.active) for update;
 if not found then raise exception 'Application is not eligible for signing';end if;
 select * into v_client from public.clients where id=v_app.client_id;
 select * into v_details from public.application_details where application_id=p_application;
 if v_client.email like '%@example.invalid' or v_client.email !~* '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
 then raise exception 'A real client email address is required';end if;
 if exists(select 1 from public.vfc_signing_links where application_id=p_application and status='signed' and (application_snapshot->>'version')::int=v_app.version)
 then raise exception 'This application is already signed';end if;
 select count(*) into v_count from public.vfc_signing_links where broker_id=v_uid and created_at>now()-interval '1 hour';
 if v_count>=10 then raise exception 'Signing request limit reached';end if;
 update public.vfc_signing_links set status='revoked' where application_id=p_application and status='pending';
 v_token:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-','');
 insert into public.vfc_signing_links(application_id,broker_id,token_hash,signer_name,signer_email,application_snapshot,consent_text,consent_version)
 values(p_application,v_uid,encode(sha256(convert_to(v_token,'UTF8')),'hex'),
 v_client.full_name,lower(v_client.email),
 jsonb_build_object('application_id',v_app.id,'application_number',v_app.application_number,
 'version',v_app.version,'business_name',v_app.business_name,'product',v_app.financing_product,
 'requested_amount',v_app.requested_amount,'deal_summary',v_app.deal_summary,
 'owner_name',v_client.full_name,'owner_email',v_client.email,'phone',v_client.phone,
 'business_details',to_jsonb(v_details)),
 $consent$Each person signing below declares that all information provided in this Business Financing Application is true, accurate, and complete.
I/We authorize Vancouver Finance Company Inc., its affiliated companies, partner lenders, funding providers, Authorized Agents, and designated representatives — including, but not limited to, Merchant Growth, Sheaves Capital, KM Capital, Canacap Funding, Journey Capital, iCapital, Vancity, and Xuper Funding — to obtain, verify, exchange, and disclose personal, business, financial, banking, and credit information as reasonably required to assess, arrange, obtain, or service financing or other financial products on my/our behalf.
I/We authorize Vancouver Finance Company Inc. and its designated representatives to obtain credit bureau reports and, where reasonably required in connection with my/our financing request, additional credit reports or credit-monitoring information for up to 12 months from the date of this consent. I/We also consent to being contacted by Vancouver Finance Company Inc. by email, telephone, text message, or other electronic means regarding my/our application, financing opportunities, products, services, renewals, updates, and related financial information. Marketing consent may be withdrawn at any time, subject to communications otherwise permitted or required by law. I/We agree that an electronic or photocopied version of this consent shall have the same validity as the original.
I/We acknowledge and authorize Vancouver Finance Company Inc. to use the information and documents provided for AI-assisted financial assessment and the development, testing, and improvement of its artificial intelligence models using appropriately anonymized information, subject to applicable privacy laws and data protection safeguards.
I/We consent to the collection, use, and disclosure of my/our personal and business information in accordance with Vancouver Finance Company Inc.’s Privacy & Consent Policy, available at https://vancouverfinancecompany.com/privacy-and-consent$consent$,'vfc-credit-anonymized-ai-consent-2026-12-04');
 insert into public.audit_logs(application_id,actor_id,action,entity_type,entity_id,metadata)
 values(p_application,v_uid,'signing_link_created','application',p_application,jsonb_build_object('application_version',v_app.version));
 return v_token;
end $function$
;
