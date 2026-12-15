-- Run in Supabase SQL editor. Every private table is scoped to auth.uid() by RLS.
create table profiles(id uuid primary key references auth.users on delete cascade, full_name text, university text, major text, year text, city text, notifications boolean default true, created_at timestamptz default now());
create table courses(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, name text not null, code text, doctor text, grade numeric, created_at timestamptz default now());
create table lectures(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, course_id uuid not null references courses on delete cascade, title text not null, studied boolean default false, created_at timestamptz default now());
create table tasks(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, course_id uuid references courses on delete set null, title text not null, priority text default 'medium', due date, done boolean default false, created_at timestamptz default now());
create table events(id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, course_id uuid references courses on delete set null, title text not null, type text default 'lecture', date date not null, time text default '09:00', created_at timestamptz default now());
create table groups(id uuid primary key default gen_random_uuid(), name text not null, code text unique not null, created_by uuid not null default auth.uid() references auth.users, created_at timestamptz default now());
create table group_members(group_id uuid references groups on delete cascade, user_id uuid references auth.users on delete cascade, primary key(group_id,user_id));
create table messages(id uuid primary key default gen_random_uuid(), group_id uuid references groups on delete cascade, recipient_id uuid references auth.users, user_id uuid not null references profiles(id) on delete cascade, body text not null, file_url text, created_at timestamptz default now());

do $$ declare t text; begin foreach t in array array['courses','lectures','tasks','events'] loop
  execute format('alter table %I enable row level security', t);
  execute format('create policy "own rows" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
end loop; end $$;

create function is_member(gid uuid) returns boolean language sql security definer set search_path=public stable as $$ select exists(select 1 from group_members where group_id=gid and user_id=auth.uid()) $$;
create function shares_group(uid uuid) returns boolean language sql security definer set search_path=public stable as $$ select exists(select 1 from group_members a join group_members b on a.group_id=b.group_id where a.user_id=auth.uid() and b.user_id=uid) $$;
create function join_group(invite text) returns void language plpgsql security definer set search_path=public as $$ declare g uuid; begin select id into g from groups where code=invite; if g is null then raise exception 'Invalid invite code'; end if; insert into group_members values(g,auth.uid()) on conflict do nothing; end $$;
create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$ begin insert into profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name','Student')); return new; end $$;
create trigger on_signup after insert on auth.users for each row execute function handle_new_user();

alter table profiles enable row level security; alter table groups enable row level security; alter table group_members enable row level security; alter table messages enable row level security;
create policy "profile read" on profiles for select using (id=auth.uid() or shares_group(id));
create policy "profile write" on profiles for insert with check (id=auth.uid());
create policy "profile update" on profiles for update using (id=auth.uid());
create policy "group read" on groups for select using (is_member(id) or created_by=auth.uid());
create policy "group create" on groups for insert with check (created_by=auth.uid());
create policy "members read" on group_members for select using (user_id=auth.uid() or is_member(group_id));
create policy "creator adds self" on group_members for insert with check (user_id=auth.uid() and exists(select 1 from groups where id=group_id and created_by=auth.uid()));
create policy "msg read" on messages for select using (is_member(group_id) or recipient_id=auth.uid() or user_id=auth.uid());
create policy "msg send" on messages for insert with check (user_id=auth.uid() and (is_member(group_id) or group_id is null));
alter publication supabase_realtime add table messages;
