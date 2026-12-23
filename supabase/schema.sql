-- Lista de la compra: run once, whole file, in the Supabase SQL Editor.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null
);
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  invite_code text not null unique default replace(gen_random_uuid()::text, '-', ''),
  created_at timestamptz not null default now()
);
create table public.members (
  group_id uuid not null references public.groups on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  primary key (group_id, user_id)
);
create table public.lists (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  closed_by uuid references public.profiles on delete set null,
  next_list_id uuid references public.lists on delete set null
);
create table public.items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups on delete cascade,
  list_id uuid not null references public.lists on delete cascade,
  name text not null check (length(trim(name)) > 0),
  quantity int not null default 1 check (quantity between 1 and 999),
  note text,
  photo_path text,
  checked boolean not null default false,
  added_by uuid references public.profiles on delete set null,
  checked_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index on public.members (user_id);
create index on public.lists (group_id);
create index on public.items (list_id);

-- security definer: policies on members cannot query members directly (recursion).
create function public.is_member(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where group_id = g and user_id = auth.uid())
$$;

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), 'Sin nombre'));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create function public.item_before_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare l public.lists;
begin
  -- "for share" makes this wait if someone is finishing the list right now.
  select * into l from public.lists where id = new.list_id for share;
  if l.id is null or l.closed_at is not null then
    raise exception 'list_closed';
  end if;
  new.group_id := l.group_id;
  new.added_by := auth.uid();
  return new;
end $$;
create trigger item_before_insert before insert on public.items
for each row execute function public.item_before_insert();

create function public.item_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.checked is distinct from old.checked then
    new.checked_by := case when new.checked then auth.uid() end;
  end if;
  return new;
end $$;
create trigger item_before_update before update of checked on public.items
for each row execute function public.item_before_update();

create function public.create_group(group_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into public.groups (name) values (trim(group_name)) returning id into g;
  insert into public.members values (g, auth.uid());
  insert into public.lists (group_id, name) values (g, 'Compra');
  return g;
end $$;

create function public.join_group(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select id into g from public.groups where invite_code = code;
  if g is null then raise exception 'invalid_code'; end if;
  insert into public.members values (g, auth.uid()) on conflict do nothing;
  return g;
end $$;

-- Closes a list and moves what was not bought to a new list with the same name.
create function public.finish_list(target uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare l public.lists; n uuid;
begin
  select * into l from public.lists where id = target for update;
  if l.id is null or not public.is_member(l.group_id) then raise exception 'not_found'; end if;
  if l.closed_at is not null then raise exception 'list_closed'; end if;
  insert into public.lists (group_id, name) values (l.group_id, l.name) returning id into n;
  update public.items set list_id = n where list_id = l.id and not checked;
  update public.lists set closed_at = now(), closed_by = auth.uid(), next_list_id = n where id = l.id;
  return n;
end $$;

-- Reopens a finished list. Everything in the follow-up list goes back to it.
create function public.undo_finish(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare l public.lists; n public.lists;
begin
  select * into l from public.lists where id = target for update;
  if l.id is null or not public.is_member(l.group_id) then raise exception 'not_found'; end if;
  select * into n from public.lists where id = l.next_list_id for update;
  if l.closed_at is null or n.id is null or n.closed_at is not null then
    raise exception 'cannot_undo';
  end if;
  update public.items set list_id = l.id where list_id = n.id;
  update public.lists set closed_at = null, closed_by = null, next_list_id = null where id = l.id;
  delete from public.lists where id = n.id;
end $$;

-- Called once a day by an external cron so the free project is not paused.
create function public.ping() returns int
language sql stable set search_path = '' as $$ select 1 $$;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.members enable row level security;
alter table public.lists enable row level security;
alter table public.items enable row level security;

-- Supabase grants everything by default; keep only what the app needs.
revoke all on public.profiles, public.groups, public.members, public.lists, public.items from anon, authenticated;
grant select on public.profiles, public.groups, public.members, public.lists, public.items to authenticated;
grant insert (group_id, name) on public.lists to authenticated;
grant insert (list_id, name, quantity, note, photo_path) on public.items to authenticated;
grant update (name, quantity, note, photo_path, checked) on public.items to authenticated;
grant delete on public.items to authenticated;

create policy "see self and group mates" on public.profiles for select to authenticated
using (id = auth.uid() or exists (
  select 1 from public.members m where m.user_id = profiles.id and public.is_member(m.group_id)));
create policy "members read" on public.groups for select to authenticated using (public.is_member(id));
create policy "members read" on public.members for select to authenticated using (public.is_member(group_id));
create policy "members read" on public.lists for select to authenticated using (public.is_member(group_id));
create policy "members create" on public.lists for insert to authenticated with check (public.is_member(group_id));
create policy "members read" on public.items for select to authenticated using (public.is_member(group_id));
create policy "members add" on public.items for insert to authenticated with check (public.is_member(group_id));
-- Closed lists are history: no edits, no deletes.
create policy "members edit open" on public.items for update to authenticated
using (public.is_member(group_id) and exists (select 1 from public.lists l where l.id = list_id and l.closed_at is null));
create policy "members delete open" on public.items for delete to authenticated
using (public.is_member(group_id) and exists (select 1 from public.lists l where l.id = list_id and l.closed_at is null));

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_member(uuid), public.create_group(text), public.join_group(text),
  public.finish_list(uuid), public.undo_finish(uuid) to authenticated;
grant execute on function public.ping() to anon, authenticated;

-- Photos: private bucket, one folder per group.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg']);
create policy "members read photos" on storage.objects for select to authenticated
using (bucket_id = 'photos' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "members upload photos" on storage.objects for insert to authenticated
with check (bucket_id = 'photos' and public.is_member(((storage.foldername(name))[1])::uuid));

alter publication supabase_realtime add table public.members, public.lists, public.items;
