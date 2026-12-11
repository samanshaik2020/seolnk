-- Apply before the scripts that add authentication, analytics and campaigns.
create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  slug text not null unique,
  title text not null,
  description text,
  image_url text not null,
  image_width integer,
  image_height integer,
  original_url text
);

alter table public.cards enable row level security;
