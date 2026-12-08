-- Replies to comments in Homeroom.
-- A reply is a normal community_comments row with parent_id set to the top comment of its thread
-- (replies stay one level deep; replying to a reply still points at the top comment, and
-- reply_to_author_id / reply_to_name record who was answered so the app can show "@Name").
-- Deleting a comment deletes its replies.
-- Run once in the Supabase SQL editor. Safe to run again. Staging and the live site share this database.

alter table community_comments add column if not exists parent_id uuid references community_comments(id) on delete cascade;
alter table community_comments add column if not exists reply_to_author_id uuid;
alter table community_comments add column if not exists reply_to_name text;

create index if not exists community_comments_parent_idx on community_comments (parent_id);

-- A reply must sit on the same post as its parent, and the parent must be a top comment.
create or replace function community_comments_check_parent()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  par record;
begin
  if new.parent_id is null then
    return new;
  end if;
  select post_id, parent_id into par from community_comments where id = new.parent_id;
  if not found then
    raise exception 'The comment you replied to no longer exists.';
  end if;
  if par.post_id <> new.post_id then
    raise exception 'A reply must be on the same post as its comment.';
  end if;
  if par.parent_id is not null then
    raise exception 'Replies can only go one level deep.';
  end if;
  return new;
end;
$$;

drop trigger if exists community_comments_check_parent on community_comments;
create trigger community_comments_check_parent
  before insert or update of parent_id, post_id on community_comments
  for each row execute function community_comments_check_parent();
