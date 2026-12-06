create function private.vfc_admin_lender_signed_versions(p_application uuid)
returns table (id uuid, signed_version text, signed_at timestamptz)
language sql stable security definer set search_path='' as $$
  select s.id, s.application_snapshot->>'version', s.signed_at
  from public.vfc_signing_links s
  join public.applications a on a.id=s.application_id
  where a.id=p_application and a.submitted_at is not null
    and private.current_role()='admin'
    and s.status='signed' and s.signed_pdf_sha256 ~ '^[a-f0-9]{64}$'
    and s.application_snapshot->>'version' ~ '^[0-9]+$'
    and exists(select 1 from storage.objects o
      where o.bucket_id='application-documents' and o.name=s.signed_pdf_path)
  order by s.signed_at desc, s.id;
$$;
revoke all on function private.vfc_admin_lender_signed_versions(uuid) from public, anon, authenticated;
grant execute on function private.vfc_admin_lender_signed_versions(uuid) to authenticated;

create function public.vfc_admin_lender_signed_versions(p_application uuid)
returns table (id uuid, signed_version text, signed_at timestamptz)
language sql stable security invoker set search_path='' as $$
  select * from private.vfc_admin_lender_signed_versions(p_application);
$$;
revoke all on function public.vfc_admin_lender_signed_versions(uuid) from public, anon, authenticated;
grant execute on function public.vfc_admin_lender_signed_versions(uuid) to authenticated;
