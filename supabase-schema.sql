create table if not exists public.plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  start_date date not null,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.plans enable row level security;

drop policy if exists "plans_select_own" on public.plans;
create policy "plans_select_own"
on public.plans for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "plans_insert_own" on public.plans;
create policy "plans_insert_own"
on public.plans for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "plans_update_own" on public.plans;
create policy "plans_update_own"
on public.plans for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "plans_delete_own" on public.plans;
create policy "plans_delete_own"
on public.plans for delete
to authenticated
using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'diet-photos',
  'diet-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "diet_photos_select_own" on storage.objects;
create policy "diet_photos_select_own"
on storage.objects for select
to authenticated
using (
  bucket_id = 'diet-photos'
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

drop policy if exists "diet_photos_insert_own" on storage.objects;
create policy "diet_photos_insert_own"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'diet-photos'
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

drop policy if exists "diet_photos_update_own" on storage.objects;
create policy "diet_photos_update_own"
on storage.objects for update
to authenticated
using (
  bucket_id = 'diet-photos'
  and (select auth.uid())::text = (storage.foldername(name))[1]
)
with check (
  bucket_id = 'diet-photos'
  and (select auth.uid())::text = (storage.foldername(name))[1]
);

drop policy if exists "diet_photos_delete_own" on storage.objects;
create policy "diet_photos_delete_own"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'diet-photos'
  and (select auth.uid())::text = (storage.foldername(name))[1]
);
