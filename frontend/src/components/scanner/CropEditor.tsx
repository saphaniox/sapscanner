import { useRef, useState } from "react";

type Point = { x: number; y: number };

export function CropEditor({
  src,
  corners,
  onChange,
}: {
  src: string;
  corners: Point[];
  onChange: (corners: Point[]) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<number | null>(null);

  function pointFromEvent(e: React.PointerEvent) {
    const rect = boxRef.current!.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  }

  function move(e: React.PointerEvent) {
    if (dragging === null) return;
    const next = corners.map((c, i) => (i === dragging ? pointFromEvent(e) : c));
    onChange(next);
  }

  const polygon = corners.map((c) => `${c.x * 100},${c.y * 100}`).join(" ");

  return (
    <div
      ref={boxRef}
      className="relative mx-auto w-full touch-none select-none overflow-hidden rounded-lg bg-surface-dark"
      onPointerMove={move}
      onPointerUp={() => setDragging(null)}
      onPointerLeave={() => setDragging(null)}
    >
      <img src={src} alt="Page being cropped" className="block w-full" />
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <polygon
          points={polygon}
          fill="rgba(255,255,255,0.12)"
          stroke="white"
          strokeWidth="0.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {corners.map((c, i) => (
        <button
          key={i}
          aria-label={`Adjust corner ${i + 1}`}
          onPointerDown={(e) => {
            e.preventDefault();
            setDragging(i);
          }}
          className="absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-accent/80 shadow-[var(--shadow-float)]"
          style={{ left: `${c.x * 100}%`, top: `${c.y * 100}%` }}
        />
      ))}
    </div>
  );
}
