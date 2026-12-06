create or replace function public.vfc_broker_edit_guard()
returns trigger
language plpgsql
security definer
set search_path to ''
as $function$
declare
  current_version integer;
begin
  select a.version into current_version
  from public.applications a
  where a.id = new.application_id
  for update;

  -- The broker revision RPC revokes pending links and advances the version
  -- before saving details. Older signed snapshots remain available in history.
  if exists (
    select 1
    from public.vfc_signing_links l
    where l.application_id = new.application_id
      and (
        l.status = 'pending'
        or (l.status = 'signed' and l.application_snapshot->>'version' = current_version::text)
      )
  ) then
    raise exception 'Use the broker revision workflow to update an application with an active signing link or current signature';
  end if;

  return new;
end
$function$;
