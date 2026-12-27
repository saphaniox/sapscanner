import { useRef, useState } from "react";
import { X } from "lucide-react";
import type { Annotation } from "@/models/types";

/**
 * Interactive overlay for dragging text and signature annotations around a page.
 * Positions are stored normalised (0..1) so they survive re-rendering at any size.
 */
export function AnnotationLayer({
  image,
  alt,
  annotations,
  onChange,
  onCommit,
}: {
  image: string;
  alt: string;
  annotations: Annotation[];
  onChange: (next: Annotation[]) => void;
  onCommit: () => void;
}) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [boxHeight, setBoxHeight] = useState(0);

  function startDrag(e: React.PointerEvent, id: string) {
    e.preventDefault();
    const box = boxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();

    const move = (ev: PointerEvent) => {
      const x = Math.min(0.98, Math.max(0, (ev.clientX - rect.left) / rect.width));
      const y = Math.min(0.98, Math.max(0, (ev.clientY - rect.top) / rect.height));
      onChange(annotations.map((a) => (a.id === id ? { ...a, x, y } : a)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      onCommit();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  return (
    <div ref={boxRef} className="relative mx-auto w-fit select-none">
      <img
        src={image}
        alt={alt}
        className="block max-h-[70vh] w-auto"
        draggable={false}
        onLoad={(e) => setBoxHeight(e.currentTarget.clientHeight)}
      />
      {annotations.map((a) => (
        <div
          key={a.id}
          onPointerDown={(e) => startDrag(e, a.id)}
          className="group absolute cursor-move rounded border border-dashed border-accent/70 bg-accent/5"
          style={{
            left: `${a.x * 100}%`,
            top: `${a.y * 100}%`,
            width: a.type === "image" ? `${a.w * 100}%` : undefined,
          }}
        >
          {a.type === "image" ? (
            <img src={a.value} alt="Annotation" className="block w-full" draggable={false} />
          ) : (
            <span
              className="block whitespace-pre px-1 font-semibold leading-tight"
              style={{ color: a.color, fontSize: `${Math.max(10, a.size * boxHeight)}px` }}
            >
              {a.value}
            </span>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onChange(annotations.filter((x) => x.id !== a.id));
              onCommit();
            }}
            aria-label="Remove annotation"
            className="absolute -right-2 -top-2 hidden size-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground group-hover:flex"
          >
            <X className="size-3" />
          </button>
        </div>
      ))}
    </div>
  );
}
