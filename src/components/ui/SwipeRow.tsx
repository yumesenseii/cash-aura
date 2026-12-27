"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";

export type SwipeAction = {
  label: string;
  icon: ReactNode;
  color: string;
  onClick: () => void;
};

const ACTION_WIDTH = 76;

/** A row that slides left, by finger or mouse, to show its actions. */
export function SwipeRow({
  open,
  onOpenChange,
  actions,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: SwipeAction[];
  children: ReactNode;
}) {
  const width = ACTION_WIDTH * actions.length;
  const start = useRef<{ x: number; y: number; sliding: boolean } | null>(null);
  const slid = useRef(false);
  const [drag, setDrag] = useState<number | null>(null);
  const offset = drag ?? (open ? -width : 0);

  function handleDown(e: PointerEvent) {
    slid.current = false;
    if (e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, sliding: false };
  }

  function handleMove(e: PointerEvent<HTMLDivElement>) {
    const from = start.current;
    if (!from) return;
    const dx = e.clientX - from.x;
    const dy = e.clientY - from.y;
    if (!from.sliding) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        start.current = null; // scrolling the page, not sliding the row
        return;
      }
      if (Math.abs(dx) < 8) return;
      from.sliding = true;
      slid.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const next = (open ? -width : 0) + dx;
    setDrag(Math.max(-width - 24, Math.min(0, next)));
  }

  function handleEnd() {
    if (start.current?.sliding && drag !== null) {
      onOpenChange(open ? drag < -width + 36 : drag < -36);
    }
    start.current = null;
    setDrag(null);
  }

  return (
    <div className="relative overflow-hidden">
      <div
        className="absolute inset-y-0 right-0 flex"
        // Reachable only while shown; the details panel has the same actions.
        style={{ visibility: offset < 0 ? "visible" : "hidden" }}
      >
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={() => {
              onOpenChange(false);
              action.onClick();
            }}
            className="flex cursor-pointer flex-col items-center justify-center gap-1 text-[13px] font-semibold text-white"
            style={{ width: ACTION_WIDTH, background: action.color }}
          >
            {action.icon}
            {action.label}
          </button>
        ))}
      </div>
      <div
        className="swipe-face relative bg-white"
        style={{
          transform: offset ? `translateX(${offset}px)` : undefined,
          transition: drag === null ? undefined : "none",
        }}
        onPointerDown={handleDown}
        onPointerMove={handleMove}
        onPointerUp={handleEnd}
        onPointerCancel={handleEnd}
        onClickCapture={(e) => {
          // The end of a slide is not a tap, and a tap on an open row closes it.
          if (slid.current || open) {
            e.preventDefault();
            e.stopPropagation();
            if (!slid.current) onOpenChange(false);
            slid.current = false;
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
