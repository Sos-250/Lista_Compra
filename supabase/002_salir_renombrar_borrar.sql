-- Run once in the Supabase SQL Editor, after schema.sql.
begin;

-- Only whoever created a group can delete it for everyone.
alter table public.groups add column created_by uuid references public.profiles on delete set null;
update public.groups g set created_by = (select user_id from public.members m where m.group_id = g.id limit 1);

create or replace function public.create_group(group_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare g uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into public.groups (name, created_by) values (trim(group_name), auth.uid()) returning id into g;
  insert into public.members values (g, auth.uid());
  insert into public.lists (group_id, name) values (g, 'Compra');
  return g;
end $$;

-- The last one out deletes the group; if the creator leaves, someone else inherits it.
create function public.leave_group(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  -- Lock so two people leaving at once cannot leave an empty group behind.
  perform 1 from public.groups where id = target for update;
  delete from public.members where group_id = target and user_id = auth.uid();
  if not found then raise exception 'not_found'; end if;
  if not exists (select 1 from public.members where group_id = target) then
    delete from public.groups where id = target;
  else
    update public.groups set created_by = (select user_id from public.members where group_id = target limit 1)
    where id = target and created_by = auth.uid();
  end if;
end $$;
revoke execute on function public.leave_group(uuid) from public, anon;
grant execute on function public.leave_group(uuid) to authenticated;

grant update (name) on public.groups, public.lists to authenticated;
grant delete on public.groups, public.lists to authenticated;
create policy "members rename" on public.groups for update to authenticated using (public.is_member(id));
create policy "creator deletes" on public.groups for delete to authenticated
using (created_by = auth.uid() and public.is_member(id));
-- Finished lists are history: only open ones can change.
create policy "members rename open" on public.lists for update to authenticated
using (public.is_member(group_id) and closed_at is null);
create policy "members delete open" on public.lists for delete to authenticated
using (public.is_member(group_id) and closed_at is null);

alter publication supabase_realtime add table public.groups;
commit;
