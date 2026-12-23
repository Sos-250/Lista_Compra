-- Run once in the Supabase SQL Editor, after 002.
-- Anyone can sign in with Google, but without an invitation they cannot do anything.
begin;

alter table public.profiles add column invited boolean not null default false;
-- Whoever already has an account keeps full access. In a new project, sign in
-- first and then run this line again for yourself.
update public.profiles set invited = true;

create or replace function public.create_group(group_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and invited) then
    raise exception 'not_invited';
  end if;
  insert into public.groups (name, created_by) values (trim(group_name), auth.uid()) returning id into g;
  insert into public.members values (g, auth.uid());
  insert into public.lists (group_id, name) values (g, 'Compra');
  return g;
end $$;

create or replace function public.join_group(code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  select id into g from public.groups where invite_code = code;
  if g is null then raise exception 'invalid_code'; end if;
  insert into public.members values (g, auth.uid()) on conflict do nothing;
  update public.profiles set invited = true where id = auth.uid();
  return g;
end $$;

commit;
