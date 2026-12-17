// On-phone storage for Candy. Everything is kept in the phone's IndexedDB so Candy
// opens instantly and works offline; the cloud (Supabase) is synced when online.
const DB_NAME = "candy-ai", VERSION = 1;
let dbPromise;
function db() {
  if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      for (const s of ["conversations", "messages", "memories", "outbox", "meta"]) if (!d.objectStoreNames.contains(s)) d.createObjectStore(s);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(store, mode); const s = t.objectStore(store);
    const r = fn(s); t.oncomplete = () => resolve(r?.result); t.onerror = () => reject(t.error);
  });
}
const get = (store, key) => tx(store, "readonly", s => s.get(key));
const put = (store, key, val) => tx(store, "readwrite", s => s.put(val, key));
const del = (store, key) => tx(store, "readwrite", s => s.delete(key));
const keyFor = (userId, k) => `${userId}:${k}`;

export const local = {
  async conversations(userId) { return (await get("conversations", userId)) || []; },
  saveConversations(userId, rows) { return put("conversations", userId, rows); },
  async messages(userId, convId) { return (await get("messages", keyFor(userId, convId))) || []; },
  saveMessages(userId, convId, rows) { return put("messages", keyFor(userId, convId), rows); },
  deleteMessages(userId, convId) { return del("messages", keyFor(userId, convId)); },
  async memories(userId) { return (await get("memories", userId)) || []; },
  saveMemories(userId, rows) { return put("memories", userId, rows); },
  async outbox(userId) { return (await get("outbox", userId)) || []; },
  saveOutbox(userId, rows) { return put("outbox", userId, rows); },
  async meta(key) { return get("meta", key); },
  setMeta(key, val) { return put("meta", key, val); },

  // Full backup file the user can keep on the phone (Downloads) and restore later.
  async exportBackup(userId) {
    const conversations = await this.conversations(userId);
    const messages = {};
    for (const c of conversations) messages[c.id] = await this.messages(userId, c.id);
    const data = { app: "Candy AI", version: 3, exportedAt: new Date().toISOString(), conversations, messages, memories: await this.memories(userId), persona: await this.meta(keyFor(userId, "persona")) };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `candy-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  async importBackup(userId, file) {
    const data = JSON.parse(await file.text());
    if (data.app !== "Candy AI") throw new Error("That file isn't a Candy backup.");
    await this.saveConversations(userId, data.conversations || []);
    for (const [id, rows] of Object.entries(data.messages || {})) await this.saveMessages(userId, id, rows);
    await this.saveMemories(userId, data.memories || []);
    if (data.persona) await this.setMeta(keyFor(userId, "persona"), data.persona);
    return data;
  },
  personaKey: userId => keyFor(userId, "persona")
};
