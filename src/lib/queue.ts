// Offline queue for check marks. No React Native imports so it can be tested in Node.

export type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

/** 'sent' also covers marks the server rejected for good; 'retry' keeps them queued. */
export type Send = (itemId: string, checked: boolean) => Promise<'sent' | 'retry'>;

export function createQueue(storage: Storage, send: Send, key = 'queue') {
  let pending: Record<string, boolean> = {};
  let running: Promise<void> | null = null;
  const listeners = new Set<(sent?: { id: string; checked: boolean }) => void>();

  const loaded = storage.getItem(key).then((raw) => {
    if (raw) pending = { ...JSON.parse(raw), ...pending };
    listeners.forEach((l) => l());
  });
  const save = () => storage.setItem(key, JSON.stringify(pending));
  const notify = (sent?: { id: string; checked: boolean }) => listeners.forEach((l) => l(sent));

  async function run() {
    await loaded;
    let id: string | undefined;
    while ((id = Object.keys(pending)[0])) {
      const checked = pending[id];
      if ((await send(id, checked)) === 'retry') return;
      // If the user toggled it again while sending, keep the newer value.
      if (pending[id] === checked) {
        delete pending[id];
        await save();
        notify({ id, checked });
      }
    }
  }

  function flush() {
    running ??= run().finally(() => (running = null));
    return running;
  }

  return {
    flush,
    pending: () => pending,
    async set(itemId: string, checked: boolean) {
      await loaded;
      pending = { ...pending, [itemId]: checked };
      notify();
      await save();
      void flush();
    },
    async clear() {
      await loaded;
      pending = {};
      await save();
      notify();
    },
    subscribe(listener: (sent?: { id: string; checked: boolean }) => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
