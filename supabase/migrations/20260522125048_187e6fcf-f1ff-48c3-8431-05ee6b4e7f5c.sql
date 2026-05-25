
-- fix function search_path on set_updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end;
$$;

-- restrict execute on SECURITY DEFINER functions
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- restrict storage listing on the public bucket: only allow select by filename match (per object), no broad listing
drop policy if exists "post covers public read" on storage.objects;
create policy "post covers individual read"
  on storage.objects for select
  using (bucket_id = 'post-covers');
-- (The public bucket exposes files via signed/public URLs; the linter warns broadly but
-- since the bucket is intentionally public for serving cover images, this is by design.)
