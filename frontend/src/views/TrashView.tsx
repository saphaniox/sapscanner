import { LibraryStatus } from "@/views/LibraryStatus";
import { toast } from "sonner";
import { RotateCcw, Trash2 } from "lucide-react";
import { ConfirmDeleteButton } from "@/components/ConfirmDeleteButton";
import { Button } from "@/components/ui/button";
import { MobileShell } from "@/views/MobileShell";
import { useLibrary } from "@/controllers/library";

export function TrashView() {
  const lib = useLibrary();

  return (
    <MobileShell title="Recycle bin" subtitle="Restore documents or remove them for good">
      {lib.error ? (
        <LibraryStatus error={lib.error} retry={lib.refresh} />
      ) : lib.loading ? (
        <p role="status">Loading documents...</p>
      ) : lib.trash.length === 0 ? (
        <p className="mt-8 text-center text-sm text-muted-foreground">The recycle bin is empty.</p>
      ) : (
        <>
          <ConfirmDeleteButton
            variant="secondary"
            className="w-full"
            title="Empty recycle bin?"
            description="Every document in the recycle bin will be deleted permanently. This cannot be undone."
            confirmLabel="Delete permanently"
            onConfirm={async () => {
              const count = await lib.actions.emptyBin();
              toast.success(`${count} document${count === 1 ? "" : "s"} deleted permanently`);
            }}
          >
            <Trash2 className="size-4" /> Empty recycle bin
          </ConfirmDeleteButton>
          <ul className="mt-4 space-y-3">
            {lib.trash.map((doc) => (
              <li key={doc.id} className="panel flex items-center gap-3 p-3">
                <img src={doc.pages[0]?.image} alt="" className="size-14 rounded object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{doc.title}</p>
                  <p className="text-xs text-muted-foreground">
                    Deleted {new Date(doc.deletedAt ?? Date.now()).toLocaleDateString()}
                  </p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Restore"
                  onClick={async () => {
                    await lib.actions.restore(doc.id);
                    toast.success("Document restored");
                  }}
                >
                  <RotateCcw className="size-4" />
                </Button>
                <ConfirmDeleteButton
                  size="icon"
                  aria-label="Delete for good"
                  title="Delete permanently?"
                  description={`"${doc.title}" will be permanently deleted from this device.`}
                  confirmLabel="Delete permanently"
                  onConfirm={async () => {
                    await lib.actions.purge(doc.id);
                    toast.success("Document deleted permanently");
                  }}
                >
                  <Trash2 className="size-4" />
                </ConfirmDeleteButton>
              </li>
            ))}
          </ul>
        </>
      )}
    </MobileShell>
  );
}
