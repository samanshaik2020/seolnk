-- Create password_protected_links table
create table password_protected_links (
  id uuid default gen_random_uuid() primary key,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  user_id uuid references auth.users(id),
  slug text unique not null,
  title text,
  original_url text not null,
  password_hash text not null,
  is_active boolean default true
);

-- Enable RLS
alter table password_protected_links enable row level security;

-- Owners can manage their own links. Public redirects use the server verifier.
create policy "Owners can view protected links"
  on password_protected_links for select
  to authenticated
  using ( auth.uid() = user_id );

revoke select on public.password_protected_links from public, anon, authenticated;
grant select (id, created_at, user_id, slug, title, original_url, is_active)
  on public.password_protected_links to authenticated;

-- Allow authenticated users to insert their own links
create policy "Users can insert their own password_protected_links"
  on password_protected_links for insert
  to authenticated
  with check ( auth.uid() = user_id );

-- Allow users to update their own links
create policy "Users can update their own password_protected_links"
  on password_protected_links for update
  to authenticated
  using ( auth.uid() = user_id );

-- Allow users to delete their own links
create policy "Users can delete their own password_protected_links"
  on password_protected_links for delete
  to authenticated
  using ( auth.uid() = user_id );

-- Create analytics table for password protected links
create table password_link_analytics (
  id uuid default gen_random_uuid() primary key,
  link_id uuid references password_protected_links(id) on delete cascade,
  clicked_at timestamp with time zone default timezone('utc'::text, now()) not null,
  referrer text,
  user_agent text,
  country text,
  city text
);

-- Enable RLS for analytics
alter table password_link_analytics enable row level security;

create policy "Owners can view protected link analytics"
  on password_link_analytics for select
  to authenticated
  using (exists (
    select 1 from public.password_protected_links
    where id = link_id and user_id = auth.uid()
  ));
