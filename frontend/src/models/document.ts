import { get, set, del, keys } from "idb-keyval";
import { DEFAULT_FOLDER, newId, type ScanDoc, type ScanPage } from "./types";

const PREFIX = "sapscanner:doc:";
const FOLDERS_KEY = "sapscanner:folders";

/** Every stored document, including ones sitting in the recycle bin. */
export async function listAllDocs(): Promise<ScanDoc[]> {
  const allKeys = (await keys()) as string[];
  const docKeys = allKeys.filter((k) => typeof k === "string" && k.startsWith(PREFIX));
  const docs = await Promise.all(docKeys.map((k) => get<ScanDoc>(k)));
  return docs.filter((d): d is ScanDoc => Boolean(d)).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function listDocs(): Promise<ScanDoc[]> {
  return (await listAllDocs()).filter((d) => !d.deletedAt);
}

export async function listTrash(): Promise<ScanDoc[]> {
  return (await listAllDocs())
    .filter((d) => Boolean(d.deletedAt))
    .sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
}

export async function getDoc(id: string) {
  return (await get<ScanDoc>(PREFIX + id)) ?? null;
}

export async function saveDoc(doc: ScanDoc) {
  const next = { ...doc, updatedAt: Date.now() };
  await set(PREFIX + doc.id, next);
  return next;
}

/** Soft delete: the document moves to the recycle bin and can be restored. */
export async function deleteDoc(id: string) {
  const doc = await getDoc(id);
  if (!doc) return;
  await set(PREFIX + id, { ...doc, deletedAt: Date.now() });
}

export async function restoreDoc(id: string) {
  const doc = await getDoc(id);
  if (!doc) return;
  await set(PREFIX + id, { ...doc, deletedAt: null, updatedAt: Date.now() });
}

/** Permanent delete. */
export async function purgeDoc(id: string) {
  await del(PREFIX + id);
}

export async function emptyTrash() {
  const trashed = await listTrash();
  for (const doc of trashed) await purgeDoc(doc.id);
  return trashed.length;
}

export async function setFavorite(id: string, favorite: boolean) {
  const doc = await getDoc(id);
  if (!doc) return null;
  return saveDoc({ ...doc, favorite });
}

export async function markOpened(id: string) {
  const doc = await getDoc(id);
  if (!doc) return null;
  await set(PREFIX + id, { ...doc, openedAt: Date.now() });
  return doc;
}

export async function moveToFolder(id: string, folder: string) {
  const doc = await getDoc(id);
  if (!doc) return null;
  return saveDoc({ ...doc, folder });
}

export async function renameDoc(id: string, title: string) {
  const doc = await getDoc(id);
  if (!doc) return null;
  return saveDoc({ ...doc, title });
}

/** Duplicate a document, including all of its pages. */
export async function duplicateDoc(doc: ScanDoc) {
  const now = Date.now();
  const copy: ScanDoc = {
    ...doc,
    id: newId(),
    title: `${doc.title} (copy)`,
    createdAt: now,
    updatedAt: now,
    pages: doc.pages.map((p) => ({ ...p, id: newId() })),
  };
  return saveDoc(copy);
}

/** Merge several documents into a single new document, in the order supplied. */
export async function mergeDocs(docs: ScanDoc[], title?: string) {
  const pages = docs.flatMap((d) => d.pages.map((p) => ({ ...p, id: newId() })));
  const merged = createDoc(
    pages,
    title ?? `${docs[0]?.title ?? "Merged"} + ${docs.length - 1} more`,
  );
  return saveDoc(merged);
}

/** Split a document at a page index into two documents. */
export async function splitDoc(doc: ScanDoc, index: number) {
  const head = doc.pages.slice(0, index);
  const tail = doc.pages.slice(index);
  if (!head.length || !tail.length) return null;
  const second = createDoc(
    tail.map((p) => ({ ...p, id: newId() })),
    `${doc.title} (part 2)`,
  );
  second.folder = doc.folder;
  await saveDoc({ ...doc, title: `${doc.title} (part 1)`, pages: head });
  return saveDoc(second);
}

/** Folders the user created explicitly, even while still empty. */
export async function listFolders() {
  const docs = await listDocs();
  const stored = (await get<string[]>(FOLDERS_KEY)) ?? [];
  const folders = new Set<string>([DEFAULT_FOLDER, ...stored]);
  docs.forEach((d) => folders.add(d.folder || DEFAULT_FOLDER));
  return [...folders];
}

export async function createFolder(name: string) {
  const clean = name.trim();
  if (!clean) throw new Error("Folder name is required");
  const stored = (await get<string[]>(FOLDERS_KEY)) ?? [];
  if (!stored.includes(clean)) await set(FOLDERS_KEY, [...stored, clean]);
  return clean;
}

export async function deleteFolder(name: string) {
  const stored = (await get<string[]>(FOLDERS_KEY)) ?? [];
  await set(
    FOLDERS_KEY,
    stored.filter((f) => f !== name),
  );
  const docs = await listDocs();
  for (const doc of docs.filter((d) => d.folder === name)) {
    await saveDoc({ ...doc, folder: DEFAULT_FOLDER });
  }
}

/** Whole-library backup, so scans can move between devices. */
export async function exportBackup() {
  return { app: "sapscanner", version: 1, exportedAt: Date.now(), docs: await listDocs() };
}

export async function importBackup(payload: unknown) {
  const data = payload as { docs?: ScanDoc[] };
  if (!Array.isArray(data?.docs)) throw new Error("Not a SapScanner backup");
  for (const doc of data.docs) {
    await saveDoc({ ...doc, id: newId(), pages: doc.pages.map((p) => ({ ...p, id: newId() })) });
  }
  return data.docs.length;
}

export function createDoc(pages: ScanPage[], title?: string): ScanDoc {
  const now = Date.now();
  return {
    id: newId(),
    title: title ?? `Scan ${new Date(now).toLocaleDateString()}`,
    folder: DEFAULT_FOLDER,
    createdAt: now,
    updatedAt: now,
    pages,
  };
}
