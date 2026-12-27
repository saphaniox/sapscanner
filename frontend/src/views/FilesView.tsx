import { LibraryStatus } from "@/views/LibraryStatus";
import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Camera, FolderOpen, Layers, Loader2, Search, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MobileShell } from "@/views/MobileShell";
import { DocCard } from "@/views/DocCard";
import { useLibrary, type SortId } from "@/controllers/library";
import { DEFAULT_FOLDER } from "@/models/types";

export function FilesView() {
  const navigate = useNavigate();
  const lib = useLibrary();
  const [tab, setTab] = useState("all");
  const list = tab === "favorites" ? lib.visible.filter((d) => d.favorite) : lib.visible;

  return (
    <MobileShell
      title="Files"
      subtitle={`${lib.docs.length} document${lib.docs.length === 1 ? "" : "s"} stored on this device`}
      action={
        <Button asChild size="sm">
          <Link to="/scan">
            <Camera className="size-4" /> Scan
          </Link>
        </Button>
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={lib.query}
            onChange={(e) => lib.setQuery(e.target.value)}
            placeholder="Search titles, tags, scanned text"
            className="pl-9"
          />
        </div>
        <Select value={lib.folder} onValueChange={lib.setFolder}>
          <SelectTrigger className="w-40" aria-label="Folder">
            <FolderOpen className="size-4" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All folders</SelectItem>
            {lib.folders.map((f) => (
              <SelectItem key={f} value={f}>
                {f}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {lib.folder !== "all" && lib.folder !== DEFAULT_FOLDER ? (
          <ConfirmDeleteButton
            size="icon"
            variant="secondary"
            aria-label="Delete folder"
            title="Delete this folder?"
            description={`"${lib.folder}" will be removed. Documents inside it will move back to ${DEFAULT_FOLDER}.`}
            confirmLabel="Delete folder"
            onConfirm={async () => {
              const removed = lib.folder;
              await lib.actions.removeFolder(removed);
              lib.setFolder("all");
              toast.success(`Deleted folder "${removed}"`);
            }}
          >
            <Trash2 className="size-4" />
          </ConfirmDeleteButton>
        ) : null}
        <Select value={lib.sort} onValueChange={(v) => lib.setSort(v as SortId)}>
          <SelectTrigger className="w-36" aria-label="Sort by">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Newest first</SelectItem>
            <SelectItem value="oldest">Oldest first</SelectItem>
            <SelectItem value="title">Title A–Z</SelectItem>
            <SelectItem value="pages">Most pages</SelectItem>
          </SelectContent>
        </Select>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Recycle bin"
          onClick={() => navigate({ to: "/trash" })}
        >
          <Trash2 className="size-4" />
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-4">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="favorites">
            <Star className="size-3.5" /> Favourites
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {lib.error ? (
        <LibraryStatus error={lib.error} retry={lib.refresh} />
      ) : lib.loading ? (
        <div className="flex justify-center py-16 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" />
        </div>
      ) : list.length === 0 ? (
        <div className="panel mt-6 p-10 text-center">
          <p className="text-sm text-muted-foreground">Nothing here yet.</p>
          <Button asChild className="mt-4">
            <Link to="/scan">Scan a document</Link>
          </Button>
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {list.map((doc) => (
            <DocCard
              key={doc.id}
              doc={doc}
              onFavorite={() => lib.actions.favorite(doc.id, !doc.favorite)}
              onDuplicate={async () => {
                await lib.actions.duplicate(doc);
                toast.success("Document duplicated");
              }}
              onTrash={async () => {
                await lib.actions.trash(doc.id);
                toast.success("Moved to recycle bin");
              }}
            />
          ))}
        </ul>
      )}

      {lib.docs.length > 1 ? (
        <Button
          variant="secondary"
          className="mt-5 w-full"
          onClick={async () => {
            const merged = await lib.actions.merge(lib.visible);
            toast.success("Documents merged");
            navigate({ to: "/doc/$docId", params: { docId: merged.id } });
          }}
        >
          <Layers className="size-4" /> Merge these {lib.visible.length} documents
        </Button>
      ) : null}
    </MobileShell>
  );
}
