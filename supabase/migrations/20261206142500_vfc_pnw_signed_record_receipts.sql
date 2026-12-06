create function public.vfc_pnw_receipt_for(p_row public.vfc_pnw_requests) returns jsonb
language sql stable set search_path='' as $$
 select jsonb_build_object(
   'id',p_row.id,
   'signed_at',p_row.signed_at,
   'signature',p_row.signature_name,
   'record_sha256',encode(sha256(convert_to(jsonb_build_object(
      'id',p_row.id,'signed_at_utc',to_char(p_row.signed_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US'),
      'signature',p_row.signature_name,'statement',p_row.signed_values,'consent',p_row.consent_text
   )::text,'UTF8')),'hex')
 );
$$;
revoke all on function public.vfc_pnw_receipt_for(public.vfc_pnw_requests) from public,anon,authenticated;
create function public.vfc_pnw_submit_with_receipt(p_token text,p_values jsonb,p_signature text,p_accept boolean,p_consent_version text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare signed_request public.vfc_pnw_requests;
begin
 perform public.vfc_pnw_submit_with_consent(p_token,p_values,p_signature,p_accept,p_consent_version);
 select r.* into strict signed_request from public.vfc_pnw_requests r
 where r.token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') and r.signed_at is not null;
 return public.vfc_pnw_receipt_for(signed_request);
end $$;
revoke all on function public.vfc_pnw_submit_with_receipt(text,jsonb,text,boolean,text) from public;
grant execute on function public.vfc_pnw_submit_with_receipt(text,jsonb,text,boolean,text) to anon,authenticated;
create or replace function public.vfc_pnw_latest_signed(p_application uuid) returns jsonb
language sql security definer set search_path='' as $$
 select public.vfc_pnw_receipt_for(r)||jsonb_build_object('values',r.signed_values,'consent',r.consent_text)
 from public.vfc_pnw_requests r join public.applications a on a.id=r.application_id
 where r.application_id=p_application and a.broker_id=auth.uid() and r.signed_at is not null
 and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='broker' and p.active)
 order by r.signed_at desc limit 1
$$;