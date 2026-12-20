alter table public.vfc_growth_searches
  drop constraint vfc_growth_searches_matches_check,
  add constraint vfc_growth_searches_matches_check check (
    jsonb_typeof(matches)='array' and jsonb_array_length(matches)<=50 and octet_length(matches::text)<256000
  );
