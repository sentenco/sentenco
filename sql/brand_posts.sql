-- Homeroom: the owner can post "as Sentenco" (official posts).
-- The post is still saved under the owner's account (author_id), so likes, comments and
-- notifications go to the owner. Only the display changes: Sentenco logo, name and an Official tag.
-- Safe to re-run.

alter table public.community_posts add column if not exists as_brand boolean not null default false;
-- Pinned to the top of Homeroom for everyone (owner only).
alter table public.community_posts add column if not exists feed_pinned boolean not null default false;

-- Only the owner may mark a post as a Sentenco post or pin it to the top of Homeroom.
create or replace function public._community_brand_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(lower((select email from auth.users where id = auth.uid())), '') <> 'caldrin1999@gmail.com' then
    if new.as_brand and (tg_op = 'INSERT' or not old.as_brand) then new.as_brand := false; end if;
    if new.feed_pinned and (tg_op = 'INSERT' or not old.feed_pinned) then new.feed_pinned := false; end if;
  end if;
  return new;
end;
$$;

drop trigger if exists community_brand_guard on public.community_posts;
create trigger community_brand_guard
  before insert or update of as_brand, feed_pinned on public.community_posts
  for each row execute function public._community_brand_guard();
