create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
create policy "Admins can view their own approval"
  on public.admin_users for select to authenticated
  using (user_id = auth.uid());

create or replace function public.is_approved_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_approved_admin() from public;
grant execute on function public.is_approved_admin() to authenticated;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  is_visible boolean not null default true,
  cover_image_url text,
  cover_image_alt text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete set null,
  name text not null,
  slug text not null unique,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published')),
  images jsonb not null default '[]'::jsonb check (jsonb_typeof(images) = 'array'),
  featured_image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  secure_url text not null,
  format text not null,
  width integer not null check (width > 0),
  height integer not null check (height > 0),
  bytes bigint not null check (bytes > 0),
  original_filename text not null,
  title text not null default '',
  alt_text text not null default '',
  caption text not null default '',
  category_id uuid references public.categories (id) on delete set null,
  product_id uuid references public.products (id) on delete set null,
  banner_id uuid,
  created_at timestamptz not null default now()
);

create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null default '',
  subtitle text not null default '',
  image_url text not null,
  image_alt text not null default '',
  image_public_id text not null,
  cta_text text not null default '',
  destination_url text not null default '',
  is_enabled boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.media
  drop constraint if exists media_banner_id_fkey;
alter table public.media
  add constraint media_banner_id_fkey
  foreign key (banner_id) references public.banners (id) on delete set null;

create table if not exists public.page_seo (
  path text primary key,
  meta_title text not null default '',
  meta_description text not null default '',
  focus_keyword text not null default '',
  canonical_url text not null default '',
  og_title text not null default '',
  og_description text not null default '',
  og_image_url text not null default '',
  indexable boolean not null default true,
  follow_links boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.product_seo (
  product_id uuid primary key references public.products (id) on delete cascade,
  meta_title text not null default '',
  meta_description text not null default '',
  slug text not null default '',
  focus_keyword text not null default '',
  secondary_keywords text[] not null default '{}',
  image_alt_text text not null default '',
  canonical_url text not null default '',
  og_title text not null default '',
  og_description text not null default '',
  og_image_url text not null default '',
  indexable boolean not null default true,
  follow_links boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.category_seo (
  category_id uuid primary key references public.categories (id) on delete cascade,
  meta_title text not null default '',
  meta_description text not null default '',
  slug text not null default '',
  focus_keyword text not null default '',
  image_alt_text text not null default '',
  canonical_url text not null default '',
  indexable boolean not null default true,
  follow_links boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.seo_settings (
  id integer primary key default 1 check (id = 1),
  site_title text not null default '',
  meta_description text not null default '',
  canonical_domain text not null default '',
  default_keywords text[] not null default '{}',
  default_og_image_url text not null default '',
  favicon_url text not null default '',
  robots_directives text not null default 'index,follow',
  organization jsonb not null default '{}'::jsonb,
  social_urls jsonb not null default '{}'::jsonb,
  google_analytics_id text not null default '',
  google_tag_manager_id text not null default '',
  search_console_verification text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.seo_settings (id, site_title, meta_description)
values (
  1,
  'Krishna Enterprises | Carpets & Flooring',
  'Thoughtfully selected carpets and flooring with professional installation by Krishna Enterprises, New Delhi.'
)
on conflict (id) do nothing;

create table if not exists public.redirects (
  from_path text primary key,
  to_path text not null,
  status_code integer not null check (status_code in (301, 302)),
  enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.keyword_targets (
  id uuid primary key default gen_random_uuid(),
  primary_keyword text not null,
  secondary_keywords text[] not null default '{}',
  location_keywords text[] not null default '{}',
  target_path text not null,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_status_idx on public.products (category_id, status);
create index if not exists media_created_at_idx on public.media (created_at desc);
create index if not exists banners_order_idx on public.banners (is_enabled, display_order);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'categories', 'products', 'banners', 'page_seo',
    'product_seo', 'category_seo', 'seo_settings', 'redirects', 'keyword_targets'
  ] loop
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',
      table_name
    );
  end loop;
end $$;

do $$
declare table_name text;
begin
  foreach table_name in array array[
    'categories', 'products', 'media', 'banners', 'page_seo',
    'product_seo', 'category_seo', 'seo_settings', 'redirects', 'keyword_targets'
  ] loop
    execute format('alter table public.%I enable row level security', table_name);
    execute format(
      'create policy "Approved admins manage %1$I" on public.%1$I for all to authenticated using (public.is_approved_admin()) with check (public.is_approved_admin())',
      table_name
    );
  end loop;
end $$;

create policy "Visitors can view visible categories"
  on public.categories for select to anon, authenticated
  using (is_visible = true);
create policy "Visitors can view published products"
  on public.products for select to anon, authenticated
  using (status = 'published');
create policy "Visitors can view enabled banners"
  on public.banners for select to anon, authenticated
  using (is_enabled = true);
create policy "Visitors can view public page SEO"
  on public.page_seo for select to anon, authenticated
  using (true);
create policy "Visitors can view site SEO settings"
  on public.seo_settings for select to anon, authenticated
  using (true);
create policy "Visitors can view published product SEO"
  on public.product_seo for select to anon, authenticated
  using (exists (
    select 1 from public.products
    where products.id = product_seo.product_id and products.status = 'published'
  ));
create policy "Visitors can view visible category SEO"
  on public.category_seo for select to anon, authenticated
  using (exists (
    select 1 from public.categories
    where categories.id = category_seo.category_id and categories.is_visible = true
  ));
create policy "Visitors can view redirects"
  on public.redirects for select to anon, authenticated
  using (enabled = true);
create policy "Visitors can view media used by published content"
  on public.media for select to anon, authenticated
  using (
    exists (select 1 from public.products where products.id = media.product_id and products.status = 'published')
    or exists (select 1 from public.categories where categories.id = media.category_id and categories.is_visible = true)
    or exists (select 1 from public.banners where banners.id = media.banner_id and banners.is_enabled = true)
  );

insert into public.categories (name, slug, description) values
  ('Carpets', 'carpets', 'Carpet collections for residential and commercial spaces.'),
  ('Rugs', 'rugs', ''),
  ('Flooring', 'flooring', 'Flooring materials for home and commercial interiors.'),
  ('Artificial Grass', 'artificial-grass', ''),
  ('Wallpaper', 'wallpaper', ''),
  ('Blinds & Curtains', 'blinds-curtains', ''),
  ('Other', 'other', '')
on conflict (slug) do nothing;
