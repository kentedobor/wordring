// Words live only on this device, in IndexedDB. The API mirrors a tiny document store
// (collection → doc → set/update/delete) so the views do not care where data is kept.

const DB_NAME = "wordring";
let idb = null;
const listeners = new Set();

function open() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("words", { keyPath: "id" });
    r.onsuccess = () => { idb = r.result; resolve(); };
    r.onerror = () => reject(r.error);
  });
}
function tx(mode, fn) {
  return new Promise((resolve, reject) => {
    const t = idb.transaction("words", mode), req = fn(t.objectStore("words"));
    t.oncomplete = () => resolve(req && req.result);
    t.onerror = t.onabort = () => reject(t.error);
  });
}
/** Sends every word to every subscriber. Called after each write, which is cheap at wordbook sizes. */
async function publish() {
  const all = await tx("readonly", (s) => s.getAll());
  listeners.forEach((fn) => fn(all));
}
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export const store = {
  open,
  publish,
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  collection: () => ({
    doc: (id = newId()) => ({
      id,
      set: async (data) => { await tx("readwrite", (s) => s.put({ ...data, id })); await publish(); },
      update: async (patch) => {
        const cur = await tx("readonly", (s) => s.get(id));
        if (!cur) return;
        await tx("readwrite", (s) => s.put({ ...cur, ...patch, id }));
        await publish();
      },
      delete: async () => { await tx("readwrite", (s) => s.delete(id)); await publish(); },
    }),
  }),
  /** Writes many words in one transaction (imports and the sample set). */
  async putMany(list) {
    await tx("readwrite", (s) => { list.forEach((w) => s.put({ ...w, id: w.id || newId() })); });
    await publish();
  },
  async deleteWhere(pred) {
    const all = await tx("readonly", (s) => s.getAll());
    await tx("readwrite", (s) => { all.filter(pred).forEach((w) => s.delete(w.id)); });
    await publish();
  },
};
