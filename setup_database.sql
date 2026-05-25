-- 1. profiles table
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  display_name text,
  avatar_url text,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create policy "profiles are viewable by everyone"
  on public.profiles for select using (true);
create policy "users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "users can update own profile"
  on public.profiles for update using (auth.uid() = id);

-- 2. auto-create profile on signup trigger
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base_username text;
  final_username text;
  n int := 0;
begin
  base_username := coalesce(
    new.raw_user_meta_data->>'username',
    split_part(new.email, '@', 1)
  );
  base_username := regexp_replace(lower(base_username), '[^a-z0-9_]', '', 'g');
  if base_username = '' then base_username := 'user'; end if;
  final_username := base_username;
  while exists (select 1 from public.profiles where username = final_username) loop
    n := n + 1;
    final_username := base_username || n::text;
  end loop;
  insert into public.profiles (id, username, display_name, avatar_url)
  values (
    new.id,
    final_username,
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'full_name', final_username),
    new.raw_user_meta_data->>'avatar_url'
  );
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. updated_at helper
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- 4. posts table
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  slug text unique not null,
  title text not null,
  excerpt text,
  body text not null,
  cover_url text,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.posts enable row level security;
create index posts_author_idx on public.posts(author_id);
create index posts_created_idx on public.posts(created_at desc);

create policy "published posts viewable by everyone"
  on public.posts for select using (published = true or auth.uid() = author_id);
create policy "users can insert own posts"
  on public.posts for insert with check (auth.uid() = author_id);
create policy "users can update own posts"
  on public.posts for update using (auth.uid() = author_id);
create policy "users can delete own posts"
  on public.posts for delete using (auth.uid() = author_id);

create trigger posts_updated_at before update on public.posts
  for each row execute function public.set_updated_at();

-- 5. comments table
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
alter table public.comments enable row level security;
create index comments_post_idx on public.comments(post_id, created_at);

create policy "comments viewable by everyone"
  on public.comments for select using (true);
create policy "users can insert own comments"
  on public.comments for insert with check (auth.uid() = author_id);
create policy "users can update own comments"
  on public.comments for update using (auth.uid() = author_id);
create policy "users can delete own comments"
  on public.comments for delete using (auth.uid() = author_id);

-- 6. storage bucket for cover images
insert into storage.buckets (id, name, public) values ('post-covers', 'post-covers', true)
  on conflict (id) do nothing;

create policy "post covers individual read"
  on storage.objects for select
  using (bucket_id = 'post-covers');

create policy "authenticated can upload covers"
  on storage.objects for insert with check (
    bucket_id = 'post-covers' and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "users can update own covers"
  on storage.objects for update using (
    bucket_id = 'post-covers' and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "users can delete own covers"
  on storage.objects for delete using (
    bucket_id = 'post-covers' and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 7. restrict execute on handle_new_user
revoke execute on function public.handle_new_user() from public, anon, authenticated;
