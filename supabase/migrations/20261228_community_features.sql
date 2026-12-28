-- Community posts: profile on sign-up, pictures, comments/likes counters, pins.
-- Already applied to the live project (migration "community_posts_images_comments_likes_pins").
-- Run it once on any other Supabase project that was set up from an older supabase/schema.sql.

-- 1) Every signed-up user gets a profile row. Posts, likes, comments and favorites all point at profiles.id.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, 'player_' || substr(md5(new.id::text), 1, 8))
  on conflict do nothing;
  return new;
exception when others then
  -- never block a sign-up because of the profile row
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, username)
select u.id, 'player_' || substr(md5(u.id::text), 1, 8)
from auth.users u
on conflict do nothing;

-- 2) Pins: an author can pin one of their posts to the top of their profile.
alter table public.posts add column if not exists pinned_at timestamptz;
create unique index if not exists posts_one_pin_per_author on public.posts (author_id) where pinned_at is not null;

-- 3) Sanity limits.
alter table public.posts
  add constraint posts_content_length check (char_length(content) between 1 and 2000),
  add constraint posts_image_url_is_ours check (
    image_url is null
    or image_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/post-images/'
  );
alter table public.post_comments
  add constraint post_comments_content_length check (char_length(content) between 1 and 1000);

-- 4) Counters are maintained by the database, not by the browser.
--    Clients may only write the real content columns of a post.
revoke insert, update on public.posts from anon, authenticated;
grant insert (author_id, content, image_url, seed, edition, version, coordinates, tags) on public.posts to authenticated;
grant update (content, image_url, seed, edition, version, coordinates, tags, pinned_at) on public.posts to authenticated;

create or replace function public.bump_post_counters()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'post_likes' then
    if tg_op = 'INSERT' then
      update public.posts set likes_count = coalesce(likes_count, 0) + 1 where id = new.post_id;
    else
      update public.posts set likes_count = greatest(coalesce(likes_count, 0) - 1, 0) where id = old.post_id;
    end if;
  elsif tg_table_name = 'post_comments' then
    if tg_op = 'INSERT' then
      update public.posts set comments_count = coalesce(comments_count, 0) + 1 where id = new.post_id;
    else
      update public.posts set comments_count = greatest(coalesce(comments_count, 0) - 1, 0) where id = old.post_id;
    end if;
  end if;
  return null;
end;
$$;

revoke execute on function public.bump_post_counters() from public, anon, authenticated;

drop trigger if exists post_likes_count on public.post_likes;
create trigger post_likes_count
  after insert or delete on public.post_likes
  for each row execute function public.bump_post_counters();

drop trigger if exists post_comments_count on public.post_comments;
create trigger post_comments_count
  after insert or delete on public.post_comments
  for each row execute function public.bump_post_counters();

update public.posts p set
  likes_count = (select count(*) from public.post_likes l where l.post_id = p.id),
  comments_count = (select count(*) from public.post_comments c where c.post_id = p.id);

-- 5) Replies stay one level deep and must belong to the same post.
create or replace function public.check_comment_parent()
returns trigger
language plpgsql
set search_path = public
as $$
declare parent record;
begin
  if new.parent_id is not null then
    select post_id, parent_id into parent from public.post_comments where id = new.parent_id;
    if not found or parent.post_id <> new.post_id or parent.parent_id is not null then
      raise exception 'A reply must answer a top-level comment on the same post';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.check_comment_parent() from public, anon, authenticated;

drop trigger if exists post_comments_check_parent on public.post_comments;
create trigger post_comments_check_parent
  before insert on public.post_comments
  for each row execute function public.check_comment_parent();

-- 6) Pin / unpin in one step (a user has at most one pinned post).
create or replace function public.toggle_pin_post(p_post_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare was_pinned boolean;
begin
  select pinned_at is not null into was_pinned
  from public.posts where id = p_post_id and author_id = auth.uid();
  if not found then
    raise exception 'You can only pin your own posts';
  end if;
  if was_pinned then
    update public.posts set pinned_at = null where id = p_post_id;
    return false;
  end if;
  update public.posts set pinned_at = null where author_id = auth.uid() and pinned_at is not null;
  update public.posts set pinned_at = now() where id = p_post_id;
  return true;
end;
$$;

revoke execute on function public.toggle_pin_post(uuid) from public, anon;
grant execute on function public.toggle_pin_post(uuid) to authenticated;

-- 7) Indexes for the feed, profiles, comments.
create index if not exists posts_created_at_idx on public.posts (created_at desc);
create index if not exists posts_author_created_idx on public.posts (author_id, created_at desc);
create index if not exists post_comments_post_created_idx on public.post_comments (post_id, created_at);
create index if not exists post_comments_parent_idx on public.post_comments (parent_id);
create index if not exists post_comments_author_idx on public.post_comments (author_id);
create index if not exists post_likes_user_idx on public.post_likes (user_id);

-- 8) Image storage: public read through the public URL, uploads only into your own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 3145728, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "post images: upload to own folder" on storage.objects;
create policy "post images: upload to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "post images: delete own" on storage.objects;
create policy "post images: delete own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
