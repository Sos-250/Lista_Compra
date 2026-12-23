// Runs supabase/schema.sql on an in-process Postgres with a minimal stand-in for Supabase.
import { PGlite } from '@electric-sql/pglite';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const stubs = `
create role anon; create role authenticated;
create schema auth; create schema storage;
create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
create table storage.objects (bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name, '/') $$;
create publication supabase_realtime;
grant usage on schema public, auth, storage to anon, authenticated;
grant select, insert on storage.objects to authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
`;

const ana = '00000000-0000-0000-0000-00000000000a';
const bea = '00000000-0000-0000-0000-00000000000b';
const eve = '00000000-0000-0000-0000-00000000000e';

test('schema, permissions and purchase flow', async () => {
  const db = new PGlite();
  await db.exec(stubs);
  for (const file of ['schema.sql', '002_salir_renombrar_borrar.sql', '003_solo_con_invitacion.sql']) {
    await db.exec(readFileSync(new URL(`../supabase/${file}`, import.meta.url), 'utf8'));
  }
  for (const [id, name] of [[ana, 'Ana'], [bea, 'Bea'], [eve, 'Eve']]) {
    await db.query('insert into auth.users values ($1, $2, $3)', [id, `${name}@x.es`, { full_name: name }]);
  }

  const as = async (uid, sql, params) => {
    await db.exec(`reset role; set test.uid = '${uid ?? ''}'; set role ${uid ? 'authenticated' : 'anon'}`);
    return db.query(sql, params);
  };
  const one = async (...args) => Object.values((await as(...args)).rows[0])[0];

  // Signing in is not enough: an invitation is needed. Ana stands for the owner.
  await assert.rejects(as(ana, "select create_group('Casa')"), /not_invited/);
  await db.exec('reset role');
  await db.query('update profiles set invited = true where id = $1', [ana]);
  const group = await one(ana, "select create_group('Casa')");
  const code = await one(ana, 'select invite_code from groups');
  const list = await one(ana, 'select id from lists');

  // Outsiders see and change nothing.
  assert.equal((await as(eve, 'select * from groups')).rows.length, 0);
  assert.equal((await as(eve, 'select * from lists')).rows.length, 0);
  await assert.rejects(as(eve, "insert into items (list_id, name) values ($1, 'x')", [list]));
  await assert.rejects(as(eve, 'select finish_list($1)', [list]));
  await assert.rejects(as(eve, "insert into members values ($1, $2)", [group, eve]), /permission denied/);
  await assert.rejects(as(eve, "insert into storage.objects values ('photos', $1)", [`${group}/a.jpg`]));
  await assert.rejects(as(eve, "select join_group('nope')"), /invalid_code/);
  await assert.rejects(as(null, 'select * from groups'), /permission denied/);
  await assert.rejects(as(null, "select create_group('x')"), /permission denied/);
  assert.equal(await one(null, 'select ping()'), 1);

  await assert.rejects(as(eve, 'update profiles set invited = true'), /permission denied/);
  await assert.rejects(as(eve, "select create_group('x')"), /not_invited/);
  await as(bea, 'select join_group($1)', [code]);
  assert.equal(await one(bea, 'select invited from profiles where id = $1', [bea]), true);
  await as(bea, "insert into storage.objects values ('photos', $1)", [`${group}/a.jpg`]);
  assert.equal((await as(bea, 'select * from profiles')).rows.length, 2);

  await as(ana, "insert into items (list_id, name, quantity) values ($1, 'leche', 6), ($1, 'galletas', 1)", [list]);
  await as(bea, "update items set checked = true where name = 'leche'");
  assert.equal(await one(ana, "select checked_by from items where name = 'leche'"), bea);
  await assert.rejects(as(bea, 'update items set added_by = $1', [bea]), /permission denied/);
  await assert.rejects(as(bea, 'update lists set closed_at = now()'), /permission denied/);

  const next = await one(bea, 'select finish_list($1)', [list]);
  await assert.rejects(as(ana, 'select finish_list($1)', [list]), /list_closed/);
  assert.equal(await one(ana, 'select list_id from items where name = $1', ['galletas']), next);
  assert.equal(await one(ana, 'select list_id from items where name = $1', ['leche']), list);
  // History is read only.
  assert.equal((await as(ana, "delete from items where name = 'leche'")).affectedRows, 0);
  assert.equal((await as(ana, "update items set checked = false where name = 'leche'")).affectedRows, 0);
  await assert.rejects(as(ana, "insert into items (list_id, name) values ($1, 'pan')", [list]), /list_closed/);

  // Undo brings everything back, including what was added afterwards.
  await as(ana, "insert into items (list_id, name) values ($1, 'pan')", [next]);
  await as(ana, 'select undo_finish($1)', [list]);
  assert.equal((await as(ana, 'select * from items where list_id = $1', [list])).rows.length, 3);
  assert.equal((await as(ana, 'select * from lists')).rows.length, 1);

  // Undo is refused once the follow-up list was also finished.
  const second = await one(ana, 'select finish_list($1)', [list]);
  await as(ana, 'select finish_list($1)', [second]);
  await assert.rejects(as(ana, 'select undo_finish($1)', [list]), /cannot_undo/);

  // Rename and delete: members only, history untouched, group deletion only by its creator.
  const open = await one(ana, 'select id from lists where closed_at is null');
  assert.equal((await as(eve, "update lists set name = 'x'")).affectedRows, 0);
  assert.equal((await as(eve, 'delete from groups')).affectedRows, 0);
  assert.equal((await as(bea, "update lists set name = 'Super' where id = $1", [open])).affectedRows, 1);
  assert.equal((await as(bea, "update lists set name = 'x' where id = $1", [list])).affectedRows, 0);
  assert.equal((await as(bea, 'delete from lists where id = $1', [list])).affectedRows, 0);
  assert.equal((await as(bea, 'delete from lists where id = $1', [open])).affectedRows, 1);
  assert.equal((await as(ana, 'select * from lists')).rows.length, 2);
  assert.equal((await as(bea, "update groups set name = 'Piso'")).affectedRows, 1);
  assert.equal((await as(bea, 'delete from groups')).affectedRows, 0);

  // Creator leaves: the other member inherits. Last one out removes the group.
  await assert.rejects(as(eve, 'select leave_group($1)', [group]), /not_found/);
  await as(ana, 'select leave_group($1)', [group]);
  assert.equal((await as(ana, 'select * from groups')).rows.length, 0);
  assert.equal(await one(bea, 'select created_by from groups'), bea);
  await as(bea, 'select leave_group($1)', [group]);
  await db.exec('reset role');
  assert.equal((await db.query('select * from groups')).rows.length, 0);
  assert.equal((await db.query('select * from items')).rows.length, 0);

  const other = await one(ana, "select create_group('Otro')");
  assert.equal((await as(ana, 'delete from groups where id = $1', [other])).affectedRows, 1);
});
