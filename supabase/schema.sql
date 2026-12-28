-- SeedFinder AI — Supabase schema
-- Apply this to your Supabase project (SQL Editor) before enabling auth features.
-- Tables: profiles, favorites, posts, post_likes, post_comments, seed_library, search_histories
-- Row Level Security is enabled on all tables; policies restrict writes to owners.

create table if not exists public.profiles (
  id uuid references auth.users not null primary key,
  username text unique,
  avatar_url text,
  bio text,
  created_at timestamptz default now()
);

create table if not exists public.favorites (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) not null,
  seed jsonb not null,
  created_at timestamptz default now()
);

create table if not exists public.posts (
  id uuid default gen_random_uuid() primary key,
  author_id uuid references public.profiles(id) not null,
  content text not null,
  image_url text,
  seed text,
  edition text,
  version text,
  coordinates text,
  tags text[] default '{}',
  likes_count int default 0,
  comments_count int default 0,
  pinned_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.post_likes (
  id uuid default gen_random_uuid() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) not null,
  created_at timestamptz default now(),
  unique (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid default gen_random_uuid() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  author_id uuid references public.profiles(id) not null,
  content text not null,
  parent_id uuid references public.post_comments(id) on delete cascade,
  created_at timestamptz default now()
);

create table if not exists public.seed_library (
  id uuid default gen_random_uuid() primary key,
  submitted_by uuid references public.profiles(id) not null,
  title text not null,
  seed text not null,
  edition text not null,
  version text not null,
  tags text[] default '{}',
  source_url text,
  description text,
  created_at timestamptz default now()
);

create table if not exists public.search_histories (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) not null,
  query text not null,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
alter table public.favorites enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.seed_library enable row level security;
alter table public.search_histories enable row level security;

create policy "profiles_public_select" on public.profiles for select using (true);
create policy "profiles_own_insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_own_update" on public.profiles for update using (auth.uid() = id);

create policy "favorites_own_select" on public.favorites for select using (auth.uid() = user_id);
create policy "favorites_own_insert" on public.favorites for insert with check (auth.uid() = user_id);
create policy "favorites_own_delete" on public.favorites for delete using (auth.uid() = user_id);

create policy "posts_public_select" on public.posts for select using (true);
create policy "posts_own_insert" on public.posts for insert with check (auth.uid() = author_id);
create policy "posts_own_update" on public.posts for update using (auth.uid() = author_id);
create policy "posts_own_delete" on public.posts for delete using (auth.uid() = author_id);

create policy "post_likes_public_select" on public.post_likes for select using (true);
create policy "post_likes_own_insert" on public.post_likes for insert with check (auth.uid() = user_id);
create policy "post_likes_own_delete" on public.post_likes for delete using (auth.uid() = user_id);

create policy "post_comments_public_select" on public.post_comments for select using (true);
create policy "post_comments_own_insert" on public.post_comments for insert with check (auth.uid() = author_id);
create policy "post_comments_own_delete" on public.post_comments for delete using (auth.uid() = author_id);

create policy "seed_library_public_select" on public.seed_library for select using (true);
create policy "seed_library_insert" on public.seed_library for insert with check (auth.uid() = submitted_by);

create policy "search_histories_own" on public.search_histories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Community features (profile created on sign-up, post pictures, like/comment counters, pins):
-- run supabase/migrations/20261228_community_features.sql after this file.
