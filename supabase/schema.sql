-- ============================================================================
-- The English Junction — Complete Supabase PostgreSQL Schema & Security Rules
-- Project ID: wxdhenbjileynvfjuyvx
--
-- How to run:
--   1. Open your Supabase Dashboard -> SQL Editor -> New Query
--   2. Paste this entire file and click Run
--   3. Safe to re-run anytime (all statements are idempotent)
-- ============================================================================

-- Extensions
create extension if not exists pgcrypto;

-- Automatic updated_at trigger function
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. UNIFIED CMS SNAPSHOT (Primary source for website editor & live sync)
-- ============================================================================
create table if not exists public.site_snapshot (
  id text primary key default 'main',
  data jsonb not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_snapshot_updated_at on public.site_snapshot;
create trigger trg_site_snapshot_updated_at
  before update on public.site_snapshot
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 2. STUDENT ENQUIRIES (Lead capture from website enquiry form)
-- ============================================================================
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) >= 2 and char_length(full_name) <= 120),
  mobile text not null check (char_length(trim(mobile)) >= 7 and char_length(mobile) <= 24),
  course text not null check (char_length(trim(course)) >= 2 and char_length(course) <= 120),
  preferred_batch text not null default '' check (char_length(preferred_batch) <= 160),
  contact_preference text not null default 'WhatsApp' check (contact_preference in ('WhatsApp', 'Phone Call', 'Visit Institute')),
  message text not null default '' check (char_length(message) <= 1500),
  status text not null default 'new' check (status in ('new', 'contacted', 'enrolled')),
  source text not null default 'website',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);
create index if not exists enquiries_status_idx on public.enquiries (status);

drop trigger if exists trg_enquiries_updated_at on public.enquiries;
create trigger trg_enquiries_updated_at
  before update on public.enquiries
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 3. NORMALIZED ACADEMY TABLES (Optional structured SQL views / queries)
-- ============================================================================
create table if not exists public.site_settings (
  id text primary key default 'default',
  brand_name text not null,
  tagline text,
  logo_url text,
  favicon_url text,
  primary_color text not null default '#0B1222',
  secondary_color text not null default '#4B7BFF',
  accent_color text not null default '#F5B951',
  background_color text not null default '#070B14',
  heading_font text not null default 'Outfit',
  body_font text not null default 'Plus Jakarta Sans',
  button_style text not null default 'rounded',
  border_radius integer not null default 16,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_settings_updated_at on public.site_settings;
create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.handle_updated_at();

create table if not exists public.navigation_items (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  href text not null,
  display_order integer not null default 0,
  is_visible boolean not null default true
);

create table if not exists public.homepage_content (
  section_key text primary key,
  content jsonb not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_homepage_content_updated_at on public.homepage_content;
create trigger trg_homepage_content_updated_at
  before update on public.homepage_content
  for each row execute function public.handle_updated_at();

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  image_url text,
  short_description text not null,
  full_description text not null,
  objectives text[] not null default '{}',
  duration text not null default 'To be confirmed',
  level text not null default 'All Levels',
  batch_availability text not null default 'Enquire for availability',
  fees text default '',
  highlights text[] not null default '{}',
  cta_text text not null default 'Enquire About Course',
  display_order integer not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists courses_display_order_idx on public.courses (display_order asc);

create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  day text not null,
  course_title text not null,
  batch_name text not null,
  start_time text not null,
  end_time text not null,
  level text not null default 'All Levels',
  availability text not null default 'Upcoming',
  display_order integer not null default 0,
  is_published boolean not null default true
);

create index if not exists schedules_display_order_idx on public.schedules (display_order asc);

create table if not exists public.features (
  id uuid primary key default gen_random_uuid(),
  group_name text not null default 'why_choose_us',
  icon text not null default 'Sparkles',
  title text not null,
  description text not null,
  display_order integer not null default 0
);

create table if not exists public.gallery_images (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  alt_text text not null,
  caption text,
  category text not null default 'Institute',
  focal_point text not null default 'center',
  display_order integer not null default 0,
  is_published boolean not null default true
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  student_name text not null,
  review_text text not null,
  photo_url text,
  course_name text,
  rating integer check (rating >= 1 and rating <= 5),
  display_order integer not null default 0,
  is_published boolean not null default true
);

create index if not exists testimonials_display_order_idx on public.testimonials (display_order asc);

create table if not exists public.faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  display_order integer not null default 0,
  is_published boolean not null default true
);

create index if not exists faqs_display_order_idx on public.faqs (display_order asc);

create table if not exists public.contact_settings (
  id text primary key default 'default',
  institute_name text not null,
  address text not null,
  phone text not null,
  whatsapp text not null,
  instagram_url text,
  instagram_handle text,
  google_maps_url text,
  google_business_url text,
  business_hours text,
  email text,
  lat double precision not null default 23.2332,
  lng double precision not null default 77.4343
);

create table if not exists public.seo_settings (
  id text primary key default 'default',
  page_title text not null,
  meta_description text not null,
  keywords text,
  og_title text,
  og_description text,
  og_image_url text
);

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) — STRICT LEAST-PRIVILEGE POLICIES
--    * Visitors using the publishable key can READ public site content
--      and INSERT their own enquiry (never read/edit other people's data).
--    * Admin writes/reads of enquiries require SUPABASE_SERVICE_ROLE_KEY
--      on your backend server (or Supabase Auth admin policies).
-- ============================================================================
alter table public.site_snapshot enable row level security;
alter table public.enquiries enable row level security;
alter table public.site_settings enable row level security;
alter table public.navigation_items enable row level security;
alter table public.homepage_content enable row level security;
alter table public.courses enable row level security;
alter table public.schedules enable row level security;
alter table public.features enable row level security;
alter table public.gallery_images enable row level security;
alter table public.testimonials enable row level security;
alter table public.faqs enable row level security;
alter table public.contact_settings enable row level security;
alter table public.seo_settings enable row level security;

-- Public read policies (website content)
drop policy if exists "Public read site_snapshot" on public.site_snapshot;
create policy "Public read site_snapshot" on public.site_snapshot
  for select to anon, authenticated using (true);

drop policy if exists "Public read site_settings" on public.site_settings;
create policy "Public read site_settings" on public.site_settings
  for select to anon, authenticated using (true);

drop policy if exists "Public read navigation_items" on public.navigation_items;
create policy "Public read navigation_items" on public.navigation_items
  for select to anon, authenticated using (is_visible = true);

drop policy if exists "Public read homepage_content" on public.homepage_content;
create policy "Public read homepage_content" on public.homepage_content
  for select to anon, authenticated using (true);

drop policy if exists "Public read published courses" on public.courses;
create policy "Public read published courses" on public.courses
  for select to anon, authenticated using (is_published = true);

drop policy if exists "Public read published schedules" on public.schedules;
create policy "Public read published schedules" on public.schedules
  for select to anon, authenticated using (is_published = true);

drop policy if exists "Public read features" on public.features;
create policy "Public read features" on public.features
  for select to anon, authenticated using (true);

drop policy if exists "Public read published gallery" on public.gallery_images;
create policy "Public read published gallery" on public.gallery_images
  for select to anon, authenticated using (is_published = true);

drop policy if exists "Public read published testimonials" on public.testimonials;
create policy "Public read published testimonials" on public.testimonials
  for select to anon, authenticated using (is_published = true);

drop policy if exists "Public read published faqs" on public.faqs;
create policy "Public read published faqs" on public.faqs
  for select to anon, authenticated using (is_published = true);

drop policy if exists "Public read contact_settings" on public.contact_settings;
create policy "Public read contact_settings" on public.contact_settings
  for select to anon, authenticated using (true);

drop policy if exists "Public read seo_settings" on public.seo_settings;
create policy "Public read seo_settings" on public.seo_settings
  for select to anon, authenticated using (true);

-- Public INSERT-only policy for student enquiry form
-- (No SELECT/UPDATE/DELETE policy for anon keeps phone numbers private.)
drop policy if exists "Public submit enquiry" on public.enquiries;
create policy "Public submit enquiry" on public.enquiries
  for insert to anon, authenticated
  with check (
    status = 'new'
    and char_length(trim(full_name)) >= 2
    and char_length(trim(mobile)) >= 7
    and char_length(trim(course)) >= 2
  );

-- ============================================================================
-- 5. STORAGE BUCKET FOR WEBSITE IMAGES
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('academy-media', 'academy-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read academy-media" on storage.objects;
create policy "Public read academy-media" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'academy-media');
