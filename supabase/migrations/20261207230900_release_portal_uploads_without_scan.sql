create function private.vfc_release_registered_upload() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.scan_status='pending' and new.archived_at is null and exists(
  select 1 from storage.objects o where o.bucket_id='application-documents' and o.name=new.storage_path
 ) then
  new.scan_status:='clean';
  insert into public.audit_logs(application_id,actor_id,action,entity_type,entity_id,metadata)
  values(new.application_id,auth.uid(),'document_scan_manually_overridden','document',new.id,
  jsonb_build_object('previous_status','pending','release_status','clean','malware_scan_performed',false,'reason','Portal-wide upload scan bypass'));
 end if;
 return new;
end $$;
revoke all on function private.vfc_release_registered_upload() from public,anon,authenticated;
create trigger vfc_release_registered_upload before insert on public.documents
for each row execute function private.vfc_release_registered_upload();
with released as (
 update public.documents d set scan_status='clean'
 where d.scan_status='pending' and d.archived_at is null
 and exists(select 1 from storage.objects o where o.bucket_id='application-documents' and o.name=d.storage_path)
 returning d.id,d.application_id
)
insert into public.audit_logs(application_id,actor_id,action,entity_type,entity_id,metadata)
select application_id,null,'document_scan_manually_overridden','document',id,
jsonb_build_object('previous_status','pending','release_status','clean','malware_scan_performed',false,'reason','Portal-wide upload scan bypass')
from released;