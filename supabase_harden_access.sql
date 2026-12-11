-- Apply after the feature schemas. Safe to rerun on an existing installation.
begin;

-- Older bio installations predate these optional features.
alter table public.bio_pages
  add column if not exists sensitive_content boolean default false,
  add column if not exists is_verified boolean default false;

alter table public.bio_links
  add column if not exists start_date timestamptz,
  add column if not exists end_date timestamptz,
  add column if not exists sensitive_content boolean default false,
  add column if not exists password_hash text,
  add column if not exists type text default 'link';

grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on
  public.cards, public.rotators, public.rotator_urls, public.expiring_links,
  public.custom_aliases, public.password_protected_links, public.campaigns,
  public.quick_links, public.bio_pages, public.bio_links
  to authenticated, service_role;
grant select on public.cards, public.rotators, public.rotator_urls to anon;
grant insert on public.analytics, public.rotator_clicks to anon, authenticated;
grant select on public.analytics, public.rotator_clicks, public.expiring_link_analytics,
  public.custom_alias_analytics, public.password_link_analytics, public.quick_link_analytics,
  public.bio_link_analytics, public.bio_page_views to authenticated, service_role;
grant insert on public.analytics, public.rotator_clicks, public.expiring_link_analytics,
  public.custom_alias_analytics, public.password_link_analytics, public.quick_link_analytics,
  public.bio_link_analytics, public.bio_page_views to service_role;
grant execute on function public.increment_views(uuid) to anon, authenticated, service_role;
grant execute on function public.increment_bio_page_views(uuid), public.increment_bio_link_clicks(uuid)
  to service_role;

drop policy if exists "Public can view password_protected_links" on public.password_protected_links;
drop policy if exists "Owners can view protected links" on public.password_protected_links;
create policy "Owners can view protected links" on public.password_protected_links
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Protected link reads require ownership" on public.password_protected_links;
create policy "Protected link reads require ownership" on public.password_protected_links
  as restrictive for select to anon, authenticated using ((select auth.uid()) = user_id);
revoke select on public.password_protected_links from public, anon, authenticated;
grant select (id, created_at, user_id, slug, title, original_url, is_active, campaign_id)
  on public.password_protected_links to authenticated;

drop policy if exists "Public can view bio links" on public.bio_links;
drop policy if exists "Owners can view bio links" on public.bio_links;
create policy "Owners can view bio links" on public.bio_links
  for select to authenticated using (exists (
    select 1 from public.bio_pages where id = bio_page_id and user_id = (select auth.uid())
  ));
drop policy if exists "Bio link reads require ownership" on public.bio_links;
create policy "Bio link reads require ownership" on public.bio_links
  as restrictive for select to anon, authenticated using (exists (
    select 1 from public.bio_pages where id = bio_page_id and user_id = (select auth.uid())
  ));
revoke select on public.bio_links from public, anon;

drop policy if exists "Owners can view unpublished bio pages" on public.bio_pages;
create policy "Owners can view unpublished bio pages" on public.bio_pages
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Public can view quick_links" on public.quick_links;
drop policy if exists "Owners can view quick links" on public.quick_links;
create policy "Owners can view quick links" on public.quick_links
  for select to authenticated using ((select auth.uid()) = user_id);
revoke select on public.quick_links from public, anon;

drop policy if exists "Public can view password_link_analytics" on public.password_link_analytics;
drop policy if exists "Public can insert password_link_analytics" on public.password_link_analytics;
drop policy if exists "Owners can view protected link analytics" on public.password_link_analytics;
create policy "Owners can view protected link analytics" on public.password_link_analytics
  for select to authenticated using (exists (
    select 1 from public.password_protected_links where id = link_id and user_id = (select auth.uid())
  ));
revoke select, insert on public.password_link_analytics from public, anon;
revoke insert on public.password_link_analytics from authenticated;

drop policy if exists "Anyone can create rotators" on public.rotators;
drop policy if exists "Anyone can create rotator urls" on public.rotator_urls;
drop policy if exists "Owners can insert rotator URLs" on public.rotator_urls;
create policy "Owners can insert rotator URLs" on public.rotator_urls
  for insert to authenticated with check (exists (
    select 1 from public.rotators where id = rotator_id and user_id = (select auth.uid())
  ));
drop policy if exists "Owners can delete rotator URLs" on public.rotator_urls;
create policy "Owners can delete rotator URLs" on public.rotator_urls
  for delete to authenticated using (exists (
    select 1 from public.rotators where id = rotator_id and user_id = (select auth.uid())
  ));

create or replace function public.save_rotator(
  p_id uuid, p_slug text, p_title text, p_campaign_id uuid, p_urls text[]
)
returns setof public.rotators language plpgsql security invoker set search_path = '' as $$
declare
  saved public.rotators;
begin
  if (select auth.uid()) is null or coalesce(cardinality(p_urls), 0) = 0 then
    raise exception 'A signed-in user and at least one URL are required' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.rotators (slug, title, user_id, campaign_id)
    values (p_slug, p_title, (select auth.uid()), p_campaign_id)
    returning * into saved;
  else
    update public.rotators set title = p_title, campaign_id = p_campaign_id
    where id = p_id and user_id = (select auth.uid()) returning * into saved;
    if not found then
      return;
    end if;
    delete from public.rotator_urls where rotator_id = saved.id;
  end if;

  insert into public.rotator_urls (rotator_id, url)
  select saved.id, url from unnest(p_urls) as link(url);
  return next saved;
end;
$$;
revoke execute on function public.save_rotator(uuid, text, text, uuid, text[]) from public, anon;
grant execute on function public.save_rotator(uuid, text, text, uuid, text[]) to authenticated;

create or replace function public.check_campaign_owner()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if new.campaign_id is not null and not exists (
    select 1 from public.campaigns where id = new.campaign_id and user_id = new.user_id
  ) then
    raise exception 'Campaign must belong to the link owner' using errcode = '23514';
  end if;
  return new;
end;
$$;

do $$
declare
  link_table text;
begin
  foreach link_table in array array['cards', 'rotators', 'expiring_links', 'password_protected_links', 'custom_aliases', 'quick_links']
  loop
    execute format('drop trigger if exists check_campaign_owner on public.%I', link_table);
    execute format(
      'create trigger check_campaign_owner before insert or update of campaign_id, user_id on public.%I
       for each row execute function public.check_campaign_owner()', link_table);
  end loop;
end;
$$;

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  subject text not null check (char_length(subject) between 1 and 100),
  message text not null check (char_length(message) between 1 and 5000)
);
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from public, anon, authenticated;
grant select, insert on public.contact_messages to service_role;

notify pgrst, 'reload schema';
commit;
