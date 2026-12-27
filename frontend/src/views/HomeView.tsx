import { LibraryStatus } from "@/views/LibraryStatus";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, Camera, Clock, FolderPlus, Images, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MobileShell } from "@/views/MobileShell";
import { AdBanner } from "@/views/AdBanner";
import { DocCard } from "@/views/DocCard";
import { ToolSheet } from "@/views/tools/ToolSheet";
import { useLibrary } from "@/controllers/library";
import { findTool, type Tool } from "@/models/tools";

const QUICK = [
  { id: "import-files", label: "Import files", icon: Upload },
  { id: "import-images", label: "Import images", icon: Images },
  { id: "create-folder", label: "Create folder", icon: FolderPlus },
];

export function HomeView() {
  const lib = useLibrary();
  const [active, setActive] = useState<Tool | null>(null);

  return (
    <MobileShell
      title="SapScanner"
      subtitle="Scan and organise documents on your device"
      action={
        <Button asChild size="sm">
          <Link to="/scan">
            <Camera className="size-4" /> Scan
          </Link>
        </Button>
      }
    >
      <section className="panel steel-gradient p-6 text-surface-dark-foreground">
        <h2 className="text-2xl font-semibold">Scan anything. Stay organised.</h2>
        <p className="mt-2 text-sm opacity-85">
          Scanning, OCR and PDF editing run on your device. Optional AI tools send the text and
          photos you submit to an AI provider.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button asChild variant="secondary" size="sm">
            <Link to="/scan">Start scanning</Link>
          </Button>
          <Button asChild variant="secondary" size="sm">
            <Link to="/open">
              <BookOpen className="size-4" /> Open a file
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="text-surface-dark-foreground">
            <Link to="/tools">Browse all tools</Link>
          </Button>
        </div>
      </section>

      <div className="mt-5 grid grid-cols-3 gap-3">
        {QUICK.map((item) => (
          <button
            key={item.id}
            onClick={() => setActive(findTool(item.id))}
            className="panel flex flex-col items-center gap-2 p-4 text-xs font-medium hover:bg-secondary/50"
          >
            <item.icon className="size-5 text-primary" />
            {item.label}
          </button>
        ))}
      </div>

      <AdBanner placement="home-feed" />

      <h2 className="mt-8 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
        <Clock className="size-4" /> Recent
      </h2>
      {lib.error ? (
        <LibraryStatus error={lib.error} retry={lib.refresh} />
      ) : lib.loading ? (
        <p role="status">Loading documents...</p>
      ) : lib.recent.length ? (
        <ul className="mt-3 space-y-3">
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
        <p className="mt-3 text-sm text-muted-foreground">
          Nothing scanned yet — tap Scan to capture your first page.
        </p>
      )}

      <ToolSheet tool={active} onClose={() => setActive(null)} />
    </MobileShell>
  );
}
