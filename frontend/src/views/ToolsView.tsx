import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { MobileShell } from "@/views/MobileShell";
import { ToolTile } from "@/views/tools/ToolTile";
import { ToolSheet } from "@/views/tools/ToolSheet";
import { AdBanner } from "@/views/AdBanner";
import { TOOL_GROUPS, searchTools, type Tool } from "@/models/tools";

export function ToolsView() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Tool | null>(null);
  const found = searchTools(query);

  return (
    <MobileShell
      title="Tools"
      subtitle="Everything you need to scan, convert, edit and secure documents"
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tools"
          className="pl-9"
        />
      </div>

      <AdBanner placement="tools-feed" />

      {TOOL_GROUPS.map((group) => {
        const tools = found.filter((t) => t.group === group);
        if (!tools.length) return null;
        return (
          <section key={group} className="mt-7">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {group}
            </h2>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {tools.map((tool) => (
                <ToolTile
                  key={tool.id}
                  tool={tool}
                  onSelect={() =>
                    tool.to
                      ? navigate({ to: tool.to, search: (tool.search ?? {}) as never })
                      : setActive(tool)
                  }
                />
              ))}
            </div>
          </section>
        );
      })}

      {found.length === 0 ? (
        <p className="mt-10 text-center text-sm text-muted-foreground">
          No tools match that search.
        </p>
      ) : null}

      <ToolSheet tool={active} onClose={() => setActive(null)} />
    </MobileShell>
  );
}
