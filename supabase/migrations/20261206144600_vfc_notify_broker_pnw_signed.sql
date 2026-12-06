create function public.vfc_notify_broker_pnw_signed() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into public.notifications(recipient_id,application_id,event_type,title,body)
 values(new.broker_id,new.application_id,'client_signed','Client signed Personal Net Worth Statement',
 'The signed Personal Net Worth Statement is available in Documents — Signed Applications.');
 return new;
end $$;
revoke all on function public.vfc_notify_broker_pnw_signed() from public,anon,authenticated;
create trigger vfc_notify_broker_pnw_signed after update of signed_at on public.vfc_pnw_requests
for each row when (old.signed_at is null and new.signed_at is not null)
execute function public.vfc_notify_broker_pnw_signed();