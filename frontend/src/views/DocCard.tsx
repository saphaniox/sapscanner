import { Link } from "@tanstack/react-router";
import { Copy, FileText, Star, Trash2 } from "lucide-react";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { Button } from "@/components/ui/button";
import { exportPdf } from "@/controllers/pdf";
import { DEFAULT_FOLDER, type ScanDoc } from "@/models/types";

export function DocCard({
  doc,
  onFavorite,
  onDuplicate,
  onTrash,
}: {
  doc: ScanDoc;
  onFavorite?: () => void;
  onDuplicate?: () => void;
  onTrash?: () => void;
}) {
  return (
    <li className="panel flex items-center gap-3 p-3">
      <Link to="/doc/$docId" params={{ docId: doc.id }} className="shrink-0">
        <img
          src={doc.pages[0]?.image}
          alt={`First page of ${doc.title}`}
          className="size-16 rounded-md bg-secondary object-cover"
          loading="lazy"
        />
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          to="/doc/$docId"
          params={{ docId: doc.id }}
          className="block truncate text-sm font-medium hover:underline"
        >
          {doc.title}
        </Link>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {doc.pages.length} page{doc.pages.length === 1 ? "" : "s"} · {doc.folder || DEFAULT_FOLDER} ·{" "}
          {new Date(doc.updatedAt).toLocaleDateString()}
        </p>
      </div>
      <div className="flex shrink-0 items-center">
        {onFavorite ? (
          <Button size="icon" variant="ghost" aria-label="Toggle favourite" onClick={onFavorite}>
            <Star className={doc.favorite ? "size-4 fill-primary text-primary" : "size-4"} />
          </Button>
        ) : null}
        <Button size="icon" variant="ghost" aria-label="Export PDF" onClick={() => exportPdf(doc)}>
          <FileText className="size-4" />
        </Button>
        {onDuplicate ? (
          <Button size="icon" variant="ghost" aria-label="Duplicate document" onClick={onDuplicate}>
            <Copy className="size-4" />
          </Button>
        ) : null}
        {onTrash ? (
          <ConfirmDeleteButton
            size="icon"
            aria-label="Delete document"
            title="Move document to recycle bin?"
            description={`"${doc.title}" will move to the recycle bin. You can restore it later from Trash.`}
            confirmLabel="Move to bin"
            onConfirm={onTrash}
          >
            <Trash2 className="size-4" />
          </ConfirmDeleteButton>
        ) : null}
      </div>
    </li>
  );
}
