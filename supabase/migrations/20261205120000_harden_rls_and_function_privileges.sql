-- Harden RLS policies and privileged function execution for woodmaster-production.
-- This migration records the security changes already applied to the production database.
-- No application data or storage objects are modified.

begin;

-- Remove redundant public-read policies that bypassed the active-only catalogue rules.
drop policy if exists categories_public_read on public.categories;
drop policy if exists products_public_read on public.products;
drop policy if exists settings_public_read on public.site_settings;

-- Keep the admin predicate outside the exposed public schema.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role = 'admin'
  );
$function$;

revoke all on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to authenticated;

-- Point all table admin policies at the private predicate.
alter policy categories_admin_write on public.categories
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

alter policy custom_requests_admin_manage on public.custom_requests
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

alter policy enquiries_admin_manage on public.enquiries
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

alter policy orders_admin_manage on public.orders
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

alter policy products_admin_write on public.products
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

alter policy profiles_admin_update on public.profiles
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

alter policy profiles_select_own_or_admin on public.profiles
  using (((select auth.uid()) = id) or (select private.is_admin()));

alter policy projects_admin_write on public.projects
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

alter policy settings_admin_write on public.site_settings
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

alter policy staff_access_admin_only on public.staff_access
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- Update storage administrator policies without changing customer upload access.
alter policy admin_delete_catalogue_images on storage.objects
  using ((select private.is_admin()));

alter policy admin_delete_request_files on storage.objects
  using ((select private.is_admin()));

alter policy admin_read_request_files on storage.objects
  using ((select private.is_admin()));

alter policy admin_update_catalogue_images on storage.objects
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

alter policy admin_upload_catalogue_images on storage.objects
  with check ((select private.is_admin()));

-- Remove the old exposed admin helper after all policy references have been replaced.
drop function if exists public.is_admin();

-- Trigger functions remain callable by their triggers, not directly by API roles.
revoke all on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := now();
  return new;
end;
$function$;

revoke all on function public.set_updated_at() from public, anon, authenticated;

-- Support user-scoped order lookups.
create index if not exists orders_user_id_idx on public.orders (user_id);

commit;
