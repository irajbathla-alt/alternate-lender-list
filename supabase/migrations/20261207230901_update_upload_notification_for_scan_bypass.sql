CREATE OR REPLACE FUNCTION public.register_document(p_application uuid, p_storage_path text, p_filename text, p_mime text, p_size bigint, p_sha256 text, p_category text, p_visibility document_visibility)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); doc_id uuid; recipient uuid; role_name public.user_role;
begin
 if not private.can_read_application(p_application) or not private.can_upload_storage(p_storage_path)
 then raise exception 'Access denied';end if;
 if not exists(select 1 from public.applications a where a.id=p_application and (split_part(p_storage_path,'/',1)=a.id::text or (split_part(p_storage_path,'/',1)='VFC-'||lpad(a.application_number::text,greatest(4,length(a.application_number::text)),'0') and split_part(p_storage_path,'/',2)=p_category) or (split_part(p_storage_path,'/',2)='VFC-'||lpad(a.application_number::text,greatest(4,length(a.application_number::text)),'0') and split_part(p_storage_path,'/',3)=p_category and exists(select 1 from public.profiles p where p.id=a.broker_id and split_part(p_storage_path,'/',1)=(coalesce(nullif(left(trim(both '-' from regexp_replace(lower(coalesce(p.full_name,'broker')),'[^a-z0-9]+','-','g')),40),''),'broker')||'-'||p.id::text))))) then raise exception 'Document path does not match application or category';end if;
 role_name:=private.current_role();
 if (role_name='client' and p_visibility<>'broker_client')
 or (role_name='broker' and p_visibility='admin_only')
 then raise exception 'Invalid document visibility';end if;
 if p_size<=0 or p_size>20971520 or p_mime not in ('application/pdf','image/jpeg','image/png')
 or length(p_filename)<1 or length(p_filename)>220
 or p_sha256 !~ '^[a-f0-9]{64}$'
 or p_category not in ('application','signed_application','signature_audit','bank_statements','identification','financial_statements','business_registration','tax_documents','property_documents','proposal','approval','agreement','other')
 then raise exception 'Invalid document';end if;
 if not exists(
  select 1 from storage.objects o where o.bucket_id='application-documents'
  and o.name=p_storage_path and o.owner_id=u::text
  and coalesce((o.metadata->>'size')::bigint,0)=p_size
 ) then raise exception 'Uploaded object not found or size does not match';end if;
 insert into public.documents(
 application_id,uploaded_by,category,visibility,original_filename,storage_path,mime_type,file_size,sha256
 ) values (
 p_application,u,p_category,p_visibility,p_filename,p_storage_path,p_mime,p_size,p_sha256
 ) returning id into doc_id;
 if role_name='client' then select broker_id into recipient from public.applications where id=p_application;
 elsif role_name='broker' then
 select c.user_id into recipient from public.applications a join public.clients c on c.id=a.client_id where a.id=p_application;
 end if;
 if recipient is not null then
 insert into public.notifications(recipient_id,application_id,event_type,title,body)
 values(recipient,p_application,'document_uploaded','Document uploaded','A file has been received and is available in Documents.');
 end if;
 insert into public.audit_logs(application_id,actor_id,action,entity_type,entity_id,metadata)
 values(p_application,u,'document_uploaded','document',doc_id,jsonb_build_object('category',p_category,'size',p_size));
 return doc_id;
end $function$
;