-- MATRIX Batch 1 (security): stop public listing of the `matrix-files`
-- storage bucket while keeping existing library/exam downloads working.
--
-- How it works: the bucket stays public, so direct object URLs already
-- stored in materials.file_url / exams.html_url keep downloading exactly
-- as today (public-bucket reads bypass RLS). What is removed is the
-- ability to ENUMERATE the bucket through the Storage API: every SELECT
-- policy on storage.objects that grants anon/authenticated/public read
-- access scoped to this bucket is dropped. The app never lists this
-- bucket (uploads/removes only), so no user flow depends on listing.
-- INSERT/UPDATE/DELETE policies (admin upload/cleanup) are untouched.
--
-- NOT applied automatically by the website deploy. Apply via Supabase
-- (SQL editor or `supabase db push`) after a backup, then verify:
--   1) an existing material file still downloads from its public URL;
--   2) listing the bucket with the anon key returns no objects;
--   3) admin upload + delete of a test file still works.
-- Rollback: recreate a read policy, e.g.
--   create policy "matrix_files_public_read" on storage.objects
--     for select to anon, authenticated
--     using (bucket_id = 'matrix-files');

begin;

-- Keep the bucket public on purpose: existing public URLs are the
-- library download mechanism. Listing is closed below instead.
update storage.buckets set public = true where id = 'matrix-files';

do $$
declare
  pol record;
begin
  for pol in
    select policyname
    from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and cmd = 'SELECT'
      and roles && array['anon', 'authenticated', 'public']::name[]
      and coalesce(qual, '') ilike '%matrix-files%'
  loop
    execute format('drop policy if exists %I on storage.objects', pol.policyname);
  end loop;
end $$;

commit;
