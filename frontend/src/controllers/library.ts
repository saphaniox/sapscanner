import { useCallback, useEffect, useMemo, useState } from "react";
import {
  createFolder,
  deleteDoc,
  deleteFolder,
  duplicateDoc,
  emptyTrash,
  listDocs,
  listFolders,
  listTrash,
  mergeDocs,
  moveToFolder,
  purgeDoc,
  renameDoc,
  restoreDoc,
  setFavorite,
} from "@/models/document";
import { DEFAULT_FOLDER, type ScanDoc } from "@/models/types";

export type SortId = "recent" | "oldest" | "title" | "pages";

/** Controller for the library screens: owns state and exposes intent-style actions. */
export function useLibrary() {
  const [docs, setDocs] = useState<ScanDoc[]>([]);
  const [trash, setTrash] = useState<ScanDoc[]>([]);
  const [folders, setFolders] = useState<string[]>([DEFAULT_FOLDER]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [folder, setFolder] = useState("all");
  const [sort, setSort] = useState<SortId>("recent");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [d, t, f] = await Promise.all([listDocs(), listTrash(), listFolders()]);
      setDocs(d);
      setTrash(t);
      setFolders(f);
    } catch {
      setError("Could not load your documents. Check device storage permissions and try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = docs;
    if (folder !== "all") list = list.filter((d) => (d.folder || DEFAULT_FOLDER) === folder);
    if (q) {
      list = list.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          (d.tags ?? []).some((t) => t.toLowerCase().includes(q)) ||
          d.pages.some((p) => p.ocrText?.toLowerCase().includes(q)),
      );
    }
    const sorted = [...list];
    if (sort === "recent") sorted.sort((a, b) => b.updatedAt - a.updatedAt);
    if (sort === "oldest") sorted.sort((a, b) => a.createdAt - b.createdAt);
    if (sort === "title") sorted.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === "pages") sorted.sort((a, b) => b.pages.length - a.pages.length);
    return sorted;
  }, [docs, query, folder, sort]);

  const favorites = useMemo(() => docs.filter((d) => d.favorite), [docs]);
  const recent = useMemo(
    () =>
      [...docs]
        .sort((a, b) => (b.openedAt ?? b.updatedAt) - (a.openedAt ?? a.updatedAt))
        .slice(0, 12),
    [docs],
  );

  const actions = useMemo(
    () => ({
      async trash(id: string) {
        await deleteDoc(id);
        await refresh();
      },
      async restore(id: string) {
        await restoreDoc(id);
        await refresh();
      },
      async purge(id: string) {
        await purgeDoc(id);
        await refresh();
      },
      async emptyBin() {
        const count = await emptyTrash();
        await refresh();
        return count;
      },
      async favorite(id: string, value: boolean) {
        await setFavorite(id, value);
        await refresh();
      },
      async duplicate(doc: ScanDoc) {
        await duplicateDoc(doc);
        await refresh();
      },
      async rename(id: string, title: string) {
        await renameDoc(id, title);
        await refresh();
      },
      async move(id: string, target: string) {
        await moveToFolder(id, target);
        await refresh();
      },
      async merge(chosen: ScanDoc[]) {
        const merged = await mergeDocs(chosen);
        await refresh();
        return merged;
      },
      async addFolder(name: string) {
        const created = await createFolder(name);
        await refresh();
        return created;
      },
      async removeFolder(name: string) {
        await deleteFolder(name);
        await refresh();
      },
    }),
    [refresh],
  );

  return {
    docs,
    trash,
    folders,
    loading,
    error,
    query,
    setQuery,
    folder,
    setFolder,
    sort,
    setSort,
    visible,
    favorites,
    recent,
    refresh,
    actions,
  };
}
