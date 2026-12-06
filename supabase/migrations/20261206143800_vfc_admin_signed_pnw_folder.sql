create function public.vfc_admin_signed_pnw(p_application uuid,p_include_document boolean default false)
returns jsonb
language sql stable security definer set search_path='' as $$
 select case when p_include_document is true then
   public.vfc_pnw_receipt_for(r)||jsonb_build_object('values',r.signed_values,'consent',r.consent_text)
 else jsonb_build_object('id',r.id,'signed_at',r.signed_at) end
 from public.vfc_pnw_requests r
 join public.applications a on a.id=r.application_id
 where r.application_id=p_application and a.submitted_at is not null
 and private.current_role()='admin' and r.signed_at is not null
 order by r.signed_at desc,r.id desc limit 1
$$;
revoke all on function public.vfc_admin_signed_pnw(uuid,boolean) from public,anon;
grant execute on function public.vfc_admin_signed_pnw(uuid,boolean) to authenticated;