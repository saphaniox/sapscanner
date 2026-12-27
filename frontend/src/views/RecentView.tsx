import { LibraryStatus } from "@/views/LibraryStatus";
import { Link } from "@tanstack/react-router";
import { Camera, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MobileShell } from "@/views/MobileShell";
import { DocCard } from "@/views/DocCard";
import { useLibrary } from "@/controllers/library";

export function RecentView() {
  const lib = useLibrary();

  return (
    <MobileShell title="Recent" subtitle="Everything you opened or scanned lately">
      {lib.error ? (
        <LibraryStatus error={lib.error} retry={lib.refresh} />
      ) : lib.loading ? (
        <ul className="space-y-3">
          {[0, 1, 2].map((i) => (
            <li key={i} className="panel h-20 animate-pulse bg-secondary/40" />
          ))}
        </ul>
      ) : lib.recent.length ? (
        <ul className="space-y-3">
          {lib.recent.map((doc) => (
            <DocCard
              key={doc.id}
              doc={doc}
              onFavorite={() => lib.actions.favorite(doc.id, !doc.favorite)}
              onTrash={async () => {
                await lib.actions.trash(doc.id);
                toast.success("Moved to recycle bin");
              }}
            />
          ))}
        </ul>
      ) : (
        <div className="panel mt-6 p-8 text-center">
          <Clock className="mx-auto size-6 text-muted-foreground" />
          <p className="mt-3 text-sm font-medium">No recent documents yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Scans and files you open will show up here so you can pick up where you left off.
          </p>
          <Button asChild className="mt-4" size="sm">
            <Link to="/scan">
              <Camera className="size-4" /> Scan a document
            </Link>
          </Button>
        </div>
      )}
    </MobileShell>
  );
}
