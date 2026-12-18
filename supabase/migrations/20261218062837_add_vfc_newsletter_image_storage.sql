insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('vfc-newsletter-images','vfc-newsletter-images',true,4500000,array['image/jpeg'])
on conflict (id) do nothing;
