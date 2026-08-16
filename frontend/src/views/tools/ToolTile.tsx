import type { Tool } from "@/models/tools";

const TONE: Record<Tool["tone"], string> = {
  blue: "bg-tool-blue/15 text-tool-blue",
  green: "bg-tool-green/15 text-tool-green",
  orange: "bg-tool-orange/15 text-tool-orange",
  purple: "bg-tool-purple/15 text-tool-purple",
  red: "bg-tool-red/15 text-tool-red",
  amber: "bg-tool-amber/15 text-tool-amber",
  teal: "bg-tool-teal/15 text-tool-teal",
};

export function ToolTile({ tool, onSelect }: { tool: Tool; onSelect: () => void }) {
  return (
    <button
      onClick={onSelect}
      className="group flex flex-col items-center gap-2 rounded-xl p-2 text-center transition-colors hover:bg-secondary/60"
    >
      <span className="relative">
        <span
          className={`flex size-14 items-center justify-center rounded-full ${TONE[tool.tone]}`}
        >
          <tool.icon className="size-6" />
        </span>
        {tool.badge ? (
          <span className="absolute -right-2 -top-1 rounded-full bg-destructive px-1.5 py-0.5 text-[9px] font-semibold text-destructive-foreground">
            {tool.badge}
          </span>
        ) : null}
      </span>
      <span className="text-xs font-medium leading-tight text-foreground">{tool.label}</span>
    </button>
  );
}
