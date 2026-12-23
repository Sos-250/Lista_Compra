import { supabase } from './supabase';

export type Group = { id: string; name: string; invite_code: string; created_by: string | null };
export type List = {
  id: string;
  group_id: string;
  name: string;
  created_at: string;
  closed_at: string | null;
  next_list_id: string | null;
};
export type Item = {
  id: string;
  group_id: string;
  list_id: string;
  name: string;
  quantity: number;
  note: string | null;
  photo_path: string | null;
  checked: boolean;
  added_by: string | null;
  checked_by: string | null;
};
export type ItemInput = Pick<Item, 'name' | 'quantity' | 'note' | 'photo_path'>;

const messages: Record<string, string> = {
  list_closed: 'Esta compra ya la ha terminado alguien.',
  cannot_undo: 'Ya no se puede deshacer.',
  not_invited: 'Necesitas una invitación para usar la app.',
  invalid_code: 'El enlace de invitación no es válido.',
};

async function unwrap<T>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const { data, error } = await query;
  if (error) throw new Error(messages[error.message] ?? error.message);
  return data as T;
}

export const getGroups = () => unwrap<Group[]>(supabase.from('groups').select().order('created_at'));
/** Whether the user ever joined with an invitation; without one they cannot create groups. */
export const getInvited = (userId: string) =>
  unwrap<{ invited: boolean } | null>(supabase.from('profiles').select('invited').eq('id', userId).maybeSingle());
export const createGroup = (group_name: string) => unwrap<string>(supabase.rpc('create_group', { group_name }));
export const joinGroup = (code: string) => unwrap<string>(supabase.rpc('join_group', { code }));

export async function getGroup(id: string) {
  const [group, lists] = await Promise.all([
    // null once it is deleted or the user has left.
    unwrap<Group | null>(supabase.from('groups').select().eq('id', id).maybeSingle()),
    unwrap<List[]>(supabase.from('lists').select().eq('group_id', id).order('created_at')),
  ]);
  return { group, lists };
}

export const createList = (group_id: string, name: string) =>
  unwrap<null>(supabase.from('lists').insert({ group_id, name }));

export const renameGroup = (id: string, name: string) =>
  unwrap<null>(supabase.from('groups').update({ name }).eq('id', id));
export const deleteGroup = (id: string) => unwrap<null>(supabase.from('groups').delete().eq('id', id));
export const leaveGroup = (target: string) => unwrap<null>(supabase.rpc('leave_group', { target }));
export const renameList = (id: string, name: string) =>
  unwrap<null>(supabase.from('lists').update({ name }).eq('id', id));
export const deleteList = (id: string) => unwrap<null>(supabase.from('lists').delete().eq('id', id));

export async function getList(id: string) {
  // null when it was removed by undoing the previous purchase.
  const list = await unwrap<List | null>(supabase.from('lists').select().eq('id', id).maybeSingle());
  const [items, profiles, previous] = await Promise.all([
    unwrap<Item[]>(supabase.from('items').select().eq('list_id', id).order('created_at')),
    unwrap<{ id: string; name: string }[]>(supabase.from('profiles').select()),
    unwrap<List | null>(supabase.from('lists').select().eq('next_list_id', id).maybeSingle()),
  ]);
  const names = Object.fromEntries(profiles.map((p) => [p.id, p.name]));
  return { list, items, names, previous };
}

export const addItem = (list_id: string, item: ItemInput) =>
  unwrap<null>(supabase.from('items').insert({ list_id, ...item }));
export const editItem = (id: string, item: ItemInput) =>
  unwrap<null>(supabase.from('items').update(item).eq('id', id));
export const deleteItem = (id: string) => unwrap<null>(supabase.from('items').delete().eq('id', id));

export const finishList = (target: string) => unwrap<string>(supabase.rpc('finish_list', { target }));
export const undoFinish = (target: string) => unwrap<null>(supabase.rpc('undo_finish', { target }));

export async function getHistory(groupId: string) {
  const [lists, items] = await Promise.all([
    unwrap<List[]>(supabase.from('lists').select().eq('group_id', groupId).order('created_at')),
    unwrap<Item[]>(
      supabase.from('items').select('*, lists!inner(closed_at)').eq('group_id', groupId).not('lists.closed_at', 'is', null),
    ),
  ]);
  return { lists, items };
}

/** The open list that continues a finished one, or any open list of the group. */
export function openSuccessor(lists: List[], from: List) {
  let current: List | undefined = from;
  while (current?.closed_at) {
    const next: string | null = current.next_list_id;
    current = lists.find((l) => l.id === next);
  }
  return current ?? lists.find((l) => !l.closed_at);
}
