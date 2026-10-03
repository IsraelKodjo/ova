insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('production','production',false,52428800,array['image/jpeg','image/png','image/webp','video/mp4']);

create policy production_media_read on storage.objects for select to authenticated using (
  bucket_id='production' and exists (
    select 1 from public.assets a join public.projects p on p.id=a.project_id
    where a.path=name and a.status='ready' and p.owner_id=(select auth.uid())
  )
);
-- Uploads use short-lived signed upload tokens to exact immutable object paths.
-- No direct client INSERT/UPDATE/DELETE policy is granted.
