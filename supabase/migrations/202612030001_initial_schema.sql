-- Woodmaster initial Supabase schema
-- Run in Supabase Dashboard > SQL Editor. Review before applying to production.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'user' check (role in ('admin','user')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'))
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'admin');
$$;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(), name text not null, slug text unique,
  blurb text, image_url text, sort_order numeric not null default 0,
  active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(), name text not null, slug text unique,
  category text, description text, materials text, dimensions text,
  finishes text[] not null default '{}', price_ugx numeric not null default 0 check (price_ugx >= 0),
  compare_at_price_ugx numeric, images text[] not null default '{}',
  availability text not null default 'made_to_order' check (availability in ('in_stock','made_to_order','out_of_stock')),
  lead_time text, sku text, custom_options text, featured boolean not null default false,
  active boolean not null default true, sort_order numeric not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(), order_ref text not null unique,
  customer_name text not null, email text, phone text not null, city text, delivery_address text, notes text,
  items jsonb not null default '[]'::jsonb,
  subtotal_ugx numeric not null default 0, delivery_fee_ugx numeric not null default 0, total_ugx numeric not null default 0,
  payment_method text, payment_status text not null default 'awaiting_payment' check (payment_status in ('awaiting_payment','paid','refunded','cancelled')),
  status text not null default 'pending' check (status in ('pending','confirmed','in_production','ready','delivered','cancelled')),
  staff_notes text, user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(), name text not null, email text, phone text,
  subject text, message text not null, order_ref text,
  status text not null default 'new' check (status in ('new','replied','closed')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.custom_requests (
  id uuid primary key default gen_random_uuid(), request_ref text,
  name text not null, email text, phone text not null, project_type text, room text,
  dimensions text, materials text, finishes text, budget_ugx numeric, timeline text,
  description text not null, file_uris text[] not null default '{}', delivery_city text,
  status text not null default 'new' check (status in ('new','reviewing','quoted','accepted','declined','closed')),
  quoted_amount_ugx numeric, quote_notes text, admin_notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(), title text not null, category text, location text,
  year text, description text, image_url text, gallery text[] not null default '{}',
  featured boolean not null default false, is_sample boolean not null default false,
  sort_order numeric not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(), business_name text not null, tagline text,
  phone text, whatsapp text, email text, address text, hours text, instagram text, facebook text, tiktok text,
  delivery_fee_ugx numeric default 0, free_delivery_threshold_ugx numeric,
  delivery_note text, momo_number text, momo_name text, airtel_number text, airtel_name text,
  bank_details text, payment_note text, policy_privacy text, policy_terms text, policy_delivery text,
  policy_returns text, policy_refunds text, policy_warranty text, faqs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.staff_access (
  id uuid primary key default gen_random_uuid(), passcode_hash text, rotated_date timestamptz,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- Keep updated_at current on edits.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
do $$ declare t text; begin
  foreach t in array array['profiles','categories','products','orders','enquiries','custom_requests','projects','site_settings','staff_access'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.enquiries enable row level security;
alter table public.custom_requests enable row level security;
alter table public.projects enable row level security;
alter table public.site_settings enable row level security;
alter table public.staff_access enable row level security;

-- Profiles: users see their own profile; admins can manage all profiles.
create policy "profiles_select_own_or_admin" on public.profiles for select to authenticated using (id = (select auth.uid()) or public.is_admin());
create policy "profiles_admin_update" on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- Public catalogue reads; writes restricted to administrators.
create policy "categories_public_read" on public.categories for select to anon, authenticated using (true);
create policy "categories_admin_write" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "products_public_read" on public.products for select to anon, authenticated using (true);
create policy "products_admin_write" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "projects_public_read" on public.projects for select to anon, authenticated using (true);
create policy "projects_admin_write" on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "settings_public_read" on public.site_settings for select to anon, authenticated using (true);
create policy "settings_admin_write" on public.site_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Public submissions: customers can create but cannot read or alter private records.
create policy "orders_public_create_pending" on public.orders for insert to anon, authenticated
  with check (status = 'pending' and payment_status = 'awaiting_payment' and staff_notes is null);
create policy "orders_admin_manage" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "enquiries_public_create_new" on public.enquiries for insert to anon, authenticated with check (status = 'new');
create policy "enquiries_admin_manage" on public.enquiries for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "custom_requests_public_create_new" on public.custom_requests for insert to anon, authenticated
  with check (status = 'new' and admin_notes is null and quoted_amount_ugx is null);
create policy "custom_requests_admin_manage" on public.custom_requests for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "staff_access_admin_only" on public.staff_access for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Storage buckets: public catalogue imagery, private customer reference uploads.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images','product-images',true,10485760,array['image/jpeg','image/png','image/webp']),
  ('project-images','project-images',true,10485760,array['image/jpeg','image/png','image/webp']),
  ('request-files','request-files',false,15728640,array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "public_read_catalogue_images" on storage.objects for select to anon, authenticated
  using (bucket_id in ('product-images','project-images'));
create policy "admin_upload_catalogue_images" on storage.objects for insert to authenticated
  with check (bucket_id in ('product-images','project-images') and public.is_admin());
create policy "admin_update_catalogue_images" on storage.objects for update to authenticated
  using (bucket_id in ('product-images','project-images') and public.is_admin())
  with check (bucket_id in ('product-images','project-images') and public.is_admin());
create policy "admin_delete_catalogue_images" on storage.objects for delete to authenticated
  using (bucket_id in ('product-images','project-images') and public.is_admin());
-- Customer reference files may be uploaded, but only admins can read them.
create policy "public_upload_request_files" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'request-files');
create policy "admin_read_request_files" on storage.objects for select to authenticated
  using (bucket_id = 'request-files' and public.is_admin());
create policy "admin_delete_request_files" on storage.objects for delete to authenticated
  using (bucket_id = 'request-files' and public.is_admin());
