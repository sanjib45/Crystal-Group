-- Crystal People (Lite) - Database Schema
-- Run this in the Supabase SQL Editor before running seed.sql.

-- Enable pgcrypto if needed for gen_random_uuid()
create extension if not exists pgcrypto;

-- 1. Users table (1 manager + 20 employees, matching server-only lib/users.ts)
create table if not exists public.users (
  id text primary key,
  name text not null,
  username text not null unique,
  role text not null check (role in ('manager', 'employee')),
  department text not null,
  created_at timestamptz not null default now()
);

-- 2. Monthly performance reviews (one row per employee per month)
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  employee_id text not null references public.users(id) on delete cascade,
  reviewer_id text not null references public.users(id) on delete restrict,
  review_month date not null check (extract(day from review_month) = 1),
  output_quality smallint not null check (output_quality between 1 and 5),
  attendance smallint not null check (attendance between 1 and 5),
  teamwork smallint not null check (teamwork between 1 and 5),
  comment text not null check (char_length(trim(comment)) >= 10),
  created_at timestamptz not null default now(),
  constraint uq_reviews_employee_month unique (employee_id, review_month)
);

-- Index for fast employee timeline queries sorted newest-first
create index if not exists idx_reviews_employee_month_desc
  on public.reviews (employee_id, review_month desc);

-- 3. AI trend summary cache (invalidated when sorted review IDs + timestamps hash changes)
create table if not exists public.ai_summaries (
  employee_id text primary key references public.users(id) on delete cascade,
  reviews_hash text not null,
  summary_json jsonb not null,
  created_at timestamptz not null default now()
);

-- 4. Row Level Security (Deny-all for anon/public; server uses service_role key)
alter table public.users enable row level security;
alter table public.reviews enable row level security;
alter table public.ai_summaries enable row level security;
