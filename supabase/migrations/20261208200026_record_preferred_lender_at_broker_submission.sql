create table public.vfc_submission_lender_preferences (
 application_id uuid primary key references public.applications(id) on delete cascade,
 lender_name text not null
);

alter table public.vfc_submission_lender_preferences enable row level security;
revoke all on public.vfc_submission_lender_preferences from public, anon, authenticated;
grant select on public.vfc_submission_lender_preferences to authenticated;

create policy "Admin can read lender preferences"
 on public.vfc_submission_lender_preferences for select to authenticated
 using (private.current_role() = 'admin' and private.can_read_application(application_id));

create function private.vfc_submit_with_lender(p_application uuid, p_lender_key text, p_documents uuid[])
returns text
language plpgsql security definer set search_path = ''
as $$
declare
 submitted timestamptz;
 lender text;
begin
 if private.current_role() is distinct from 'broker'::public.user_role
   or not private.can_read_application(p_application) then
  raise exception 'Application unavailable';
 end if;
 select a.submitted_at into submitted from public.applications a
 where a.id=p_application and a.broker_id=(select auth.uid()) and a.source='broker' and a.archived_at is null
 for update;
 if not found then raise exception 'Application unavailable'; end if;
 if submitted is not null then
  select lender_name into lender from public.vfc_submission_lender_preferences where application_id=p_application;
  return lender;
 end if;

 if p_lender_key is not null then
  select entry->>'name' into lender
  from jsonb_array_elements(public.vfc_broker_lender_directory()->'lenders') as entry
  where entry->>'key'=p_lender_key;
  if lender is null then raise exception 'Choose an available lender and try again'; end if;
 end if;

 if coalesce(cardinality(p_documents),0)>0 then
  perform public.vfc_share_documents(p_application,p_documents);
 else
  perform public.broker_submit_application(p_application);
 end if;

 if lender is not null then
  insert into public.vfc_submission_lender_preferences(application_id,lender_name) values (p_application,lender);
 end if;
 return lender;
end;
$$;

revoke all on function private.vfc_submit_with_lender(uuid,text,uuid[]) from public, anon, authenticated;
grant execute on function private.vfc_submit_with_lender(uuid,text,uuid[]) to authenticated;

create function public.vfc_submit_with_lender(p_application uuid, p_lender_key text, p_documents uuid[])
returns text
language sql security invoker set search_path = ''
as $$
 select private.vfc_submit_with_lender(p_application,p_lender_key,p_documents);
$$;

revoke all on function public.vfc_submit_with_lender(uuid,text,uuid[]) from public, anon, authenticated;
grant execute on function public.vfc_submit_with_lender(uuid,text,uuid[]) to authenticated;
