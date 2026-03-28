-- ============================================
-- Calorie & Wellness Tracker - Supabase Schema
-- Run this in Supabase SQL Editor
-- ============================================

-- 1. Profiles table
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  height_cm numeric,
  weight_kg numeric,
  age integer default 25,
  gender text default 'male',
  bmr numeric,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Food logs table
create table if not exists public.food_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  log_date date not null,
  raw_input text,
  parsed_items jsonb,
  total_calories numeric,
  created_at timestamptz default now()
);

-- 3. Water logs table
create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  log_date date not null,
  bottles_consumed numeric default 0,
  created_at timestamptz default now(),
  constraint water_logs_user_date_unique unique (user_id, log_date)
);

-- 4. Exercise logs table
create table if not exists public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade not null,
  log_date date not null,
  raw_input text,
  workout_type text,
  strength_minutes numeric default 0,
  treadmill_minutes numeric default 0,
  calories_burnt numeric default 0,
  created_at timestamptz default now()
);

-- ============================================
-- Row Level Security (RLS)
-- ============================================

alter table public.profiles enable row level security;
alter table public.food_logs enable row level security;
alter table public.water_logs enable row level security;
alter table public.exercise_logs enable row level security;

-- Profiles: users can only access their own profile
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Food logs: users can only access their own logs
create policy "Users can view own food logs" on public.food_logs
  for select using (auth.uid() = user_id);
create policy "Users can insert own food logs" on public.food_logs
  for insert with check (auth.uid() = user_id);
create policy "Users can delete own food logs" on public.food_logs
  for delete using (auth.uid() = user_id);

-- Water logs: users can only access their own logs
create policy "Users can view own water logs" on public.water_logs
  for select using (auth.uid() = user_id);
create policy "Users can insert own water logs" on public.water_logs
  for insert with check (auth.uid() = user_id);
create policy "Users can update own water logs" on public.water_logs
  for update using (auth.uid() = user_id);

-- Exercise logs: users can only access their own logs
create policy "Users can view own exercise logs" on public.exercise_logs
  for select using (auth.uid() = user_id);
create policy "Users can insert own exercise logs" on public.exercise_logs
  for insert with check (auth.uid() = user_id);
create policy "Users can delete own exercise logs" on public.exercise_logs
  for delete using (auth.uid() = user_id);

-- ============================================
-- Indexes for performance
-- ============================================
create index if not exists idx_food_logs_user_date on public.food_logs (user_id, log_date);
create index if not exists idx_water_logs_user_date on public.water_logs (user_id, log_date);
create index if not exists idx_exercise_logs_user_date on public.exercise_logs (user_id, log_date);

-- ============================================
-- Migration: Protein Tracking
-- ============================================
alter table public.food_logs add column if not exists total_protein numeric default 0;

-- ============================================
-- Push Notifications
-- ============================================
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade,
  subscription jsonb not null,
  created_at timestamptz default now()
);

alter table public.push_subscriptions enable row level security;

create policy "Users can view own push subscriptions" on public.push_subscriptions
  for select using (auth.uid() = user_id);
create policy "Users can insert own push subscriptions" on public.push_subscriptions
  for insert with check (auth.uid() = user_id);
create policy "Users can delete own push subscriptions" on public.push_subscriptions
  for delete using (auth.uid() = user_id);
