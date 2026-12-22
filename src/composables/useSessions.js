import { reactive, readonly } from 'vue';
import * as db from '../lib/db.js';
import { normalizeSession } from '../utils/sessions.js';

const sessions = reactive([]);
let loaded = false;

async function load() {
  const rows = await db.getAll('sessions');
  sessions.splice(
    0,
    sessions.length,
    ...rows.sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)))
  );
  loaded = true;
  return sessions;
}

export function useSessions() {
  async function ensure() {
    if (!loaded) await load();
    return sessions;
  }

  async function upsert(input) {
    const session = normalizeSession({ ...input, updatedAt: new Date().toISOString() });
    await db.put('sessions', session);
    const index = sessions.findIndex((item) => item.id === session.id);
    if (index >= 0) sessions.splice(index, 1, session);
    else sessions.push(session);
    sessions.sort((a, b) => String(b.startedAt).localeCompare(String(a.startedAt)));
    return session;
  }

  async function remove(id) {
    await db.remove('sessions', id);
    const index = sessions.findIndex((item) => item.id === id);
    if (index >= 0) sessions.splice(index, 1);
  }

  async function clear() {
    await db.clearStore('sessions');
    sessions.splice(0, sessions.length);
  }

  function byId(id) {
    return sessions.find((item) => item.id === id) || null;
  }

  function latest() {
    return sessions[0] || null;
  }

  return {
    sessions: readonly(sessions),
    ensure,
    upsert,
    remove,
    clear,
    byId,
    latest,
    reload: load
  };
}
