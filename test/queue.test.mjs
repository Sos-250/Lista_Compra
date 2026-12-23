import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createQueue } from '../src/lib/queue.ts';

const memory = () => {
  const data = new Map();
  return { getItem: async (k) => data.get(k) ?? null, setItem: async (k, v) => void data.set(k, v) };
};

test('keeps marks offline, survives restart, sends when back', async () => {
  const storage = memory();
  const offline = createQueue(storage, async () => 'retry');
  await offline.set('a', true);
  await offline.set('b', true);
  await offline.set('a', false);
  await offline.flush();

  const sent = [];
  const back = createQueue(storage, async (id, checked) => (sent.push([id, checked]), 'sent'));
  await back.flush();
  assert.deepEqual(sent, [['a', false], ['b', true]]);
  assert.deepEqual(back.pending(), {});
});

test('a change made while sending is not lost', async () => {
  const sent = [];
  let queue;
  queue = createQueue(memory(), async (id, checked) => {
    sent.push(checked);
    if (sent.length === 1) await queue.set(id, false);
    return 'sent';
  });
  await queue.set('a', true);
  await queue.flush();
  assert.deepEqual(sent, [true, false]);
  assert.deepEqual(queue.pending(), {});
});
