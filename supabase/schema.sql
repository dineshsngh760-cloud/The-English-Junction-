-- The English Junction - Supabase PostgreSQL Schema
-- Run this SQL in your Supabase SQL Editor when connecting a live Supabase project.
-- IMPORTANT SECURITY NOTE:
-- A footer-only unrestricted editor is NOT private or owner-protected in production.
-- Before deploying publicly, enable Supabase Auth and restrict INSERT/UPDATE/DELETE
-- policies to authenticated owner/admin roles only.

create table if not exists site_settings (
  id text primary key default 'default',
  brand_name text not null,
  tagline text,
  logo_url text,
  favicon_url text,
  primary_color text not null default '#101B36',
  secondary_color text not null default '#315EF6',
  accent_color text not null default '#FFB454',
  background_color text not null default '#F6F8FC',
  heading_font text not null default 'Outfit',
  body_font text not null default 'Plus Jakarta Sans',
  button_style text not null default 'rounded',
  border_radius integer not null default 16,
  updated_at timestamptz not null default now()
);

create table if not exists navigation_items (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  href text not null,
  display_order integer not null default 0,
  is_visible boolean not null default true
);

create table if not exists homepage_content (
  section_key text primary key,
  content jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists courses (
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

create table if not exists schedules (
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

create table if not exists features (
  id uuid primary key default gen_random_uuid(),
  group_name text not null default 'why_choose_us',
  icon text not null default 'Sparkles',
  title text not null,
  description text not null,
  display_order integer not null default 0
);

create table if not exists gallery_images (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  alt_text text not null,
  caption text,
  category text not null default 'Institute',
  focal_point text not null default 'center',
  display_order integer not null default 0,
  is_published boolean not null default true
);

create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  student_name text not null,
  review_text text not null,
  photo_url text,
  course_name text,
  rating integer check (rating >= 1 and rating <= 5),
  display_order integer not null default 0,
  is_published boolean not null default true
);

create table if not exists faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  display_order integer not null default 0,
  is_published boolean not null default true
);

create table if not exists contact_settings (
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

create table if not exists seo_settings (
  id text primary key default 'default',
  page_title text not null,
  meta_description text not null,
  keywords text,
  og_title text,
  og_description text,
  og_image_url text
);

-- Unified snapshot document table for simple atomic CMS sync
create table if not exists site_snapshot (
  id text primary key default 'main',
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Storage bucket for website images
insert into storage.buckets (id, name, public)
values ('academy-media', 'academy-media', true)
on conflict (id) do nothing;
