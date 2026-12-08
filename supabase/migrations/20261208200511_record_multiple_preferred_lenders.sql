alter table public.vfc_submission_lender_preferences add column lender_names text[];

create function private.vfc_submit_with_lenders(p_application uuid, p_lender_keys text[], p_documents uuid[])
returns text[]
language plpgsql security definer set search_path = ''
as $$
declare
 submitted timestamptz;
 lender_names_selected text[];
 catalog jsonb;
begin
 if private.current_role() is distinct from 'broker'::public.user_role
   or not private.can_read_application(p_application) then
  raise exception 'Application unavailable';
 end if;
 select a.submitted_at into submitted
 from public.applications a
 where a.id=p_application and a.broker_id=(select auth.uid()) and a.source='broker' and a.archived_at is null
 for update;
 if not found then raise exception 'Application unavailable'; end if;

 if submitted is not null then
  select coalesce(p.lender_names,array[p.lender_name]) into lender_names_selected
  from public.vfc_submission_lender_preferences p where p.application_id=p_application;
  return coalesce(lender_names_selected,array[]::text[]);
 end if;

 if coalesce(cardinality(p_lender_keys),0)>0 then
  if array_ndims(p_lender_keys)<>1 then raise exception 'Choose available lenders and try again'; end if;
  catalog:=public.vfc_broker_lender_directory()->'lenders';
  select array_agg(entry->>'name' order by chosen.position) into lender_names_selected
  from unnest(p_lender_keys) with ordinality as chosen(key,position)
  join jsonb_array_elements(catalog) entry on entry->>'key'=chosen.key;
  if coalesce(cardinality(lender_names_selected),0)<>cardinality(p_lender_keys)
    or (select count(distinct key) from unnest(p_lender_keys) as keys(key))<>cardinality(p_lender_keys) then
   raise exception 'Choose available lenders and try again';
  end if;
 end if;

 perform private.vfc_submit_with_lender(p_application,p_lender_keys[array_lower(p_lender_keys,1)],p_documents);
 if lender_names_selected is not null then
  update public.vfc_submission_lender_preferences
  set lender_names=lender_names_selected where application_id=p_application;
 end if;
 return coalesce(lender_names_selected,array[]::text[]);
end;
$$;

revoke all on function private.vfc_submit_with_lenders(uuid,text[],uuid[]) from public, anon, authenticated;
grant execute on function private.vfc_submit_with_lenders(uuid,text[],uuid[]) to authenticated;

create function public.vfc_submit_with_lenders(p_application uuid, p_lender_keys text[], p_documents uuid[])
returns text[]
language sql security invoker set search_path = ''
as $$
 select private.vfc_submit_with_lenders(p_application,p_lender_keys,p_documents);
$$;

revoke all on function public.vfc_submit_with_lenders(uuid,text[],uuid[]) from public, anon, authenticated;
grant execute on function public.vfc_submit_with_lenders(uuid,text[],uuid[]) to authenticated;
