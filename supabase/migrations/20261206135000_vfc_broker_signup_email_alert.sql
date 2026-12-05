create extension if not exists pg_net with schema extensions;

create table vfc_broker_onboarding.email_alerts (
  broker_id uuid primary key references vfc_broker_onboarding.requests(user_id) on delete cascade,
  delivery_id uuid not null unique default gen_random_uuid(),
  status text not null default 'queued' check (status in ('queued','sending','sent','failed')),
  updated_at timestamptz not null default now()
);
alter table vfc_broker_onboarding.email_alerts enable row level security;
revoke all on vfc_broker_onboarding.email_alerts from public, anon, authenticated;

create function vfc_broker_onboarding.transition_email_alert(p_delivery_id uuid, p_transition text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  update vfc_broker_onboarding.email_alerts
  set status=case when p_transition='claim' then 'sending' else p_transition end, updated_at=now()
  where delivery_id=p_delivery_id and (
    (p_transition='claim' and status='queued')
    or (p_transition in ('sent','failed') and status='sending')
  );
  return found;
end;
$$;
revoke all on function vfc_broker_onboarding.transition_email_alert(uuid,text) from public, anon, authenticated;
grant execute on function vfc_broker_onboarding.transition_email_alert(uuid,text) to service_role;

create function public.vfc_broker_alert_delivery(p_delivery_id uuid, p_transition text)
returns boolean language sql security invoker set search_path='' as $$
  select vfc_broker_onboarding.transition_email_alert(p_delivery_id,p_transition);
$$;
revoke all on function public.vfc_broker_alert_delivery(uuid,text) from public, anon, authenticated;
grant execute on function public.vfc_broker_alert_delivery(uuid,text) to service_role;

create function vfc_broker_onboarding.notify_admin_by_email(p_broker_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare delivery uuid;
begin
  insert into vfc_broker_onboarding.email_alerts(broker_id)
    values(p_broker_id) on conflict(broker_id) do nothing returning delivery_id into delivery;
  if delivery is null then return; end if;
  begin
    perform net.http_post(
      url := 'https://wyejyzxecvvspdruryzh.supabase.co/functions/v1/vfc-broker-alert',
      body := jsonb_build_object('delivery_id',delivery),
      timeout_milliseconds := 20000
    );
  exception when others then
    update vfc_broker_onboarding.email_alerts set status='failed',updated_at=now() where delivery_id=delivery;
  end;
end;
$$;
revoke all on function vfc_broker_onboarding.notify_admin_by_email(uuid) from public, anon, authenticated;

create function vfc_broker_onboarding.queue_email_alert()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  perform vfc_broker_onboarding.notify_admin_by_email(new.user_id);
  return new;
end;
$$;
revoke all on function vfc_broker_onboarding.queue_email_alert() from public, anon, authenticated;
create trigger vfc_broker_request_admin_email
  after insert on vfc_broker_onboarding.requests
  for each row execute function vfc_broker_onboarding.queue_email_alert();
