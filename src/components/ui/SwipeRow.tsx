"use client";

import { useRef, useState, type PointerEvent, type ReactNode } from "react";

export type SwipeAction = {
  label: string;
  icon: ReactNode;
  color: string;
  onClick: () => void;
};

/** Which way the row has been slid, if at all. */
export type SwipeSide = "left" | "right" | null;

const ACTION_WIDTH = 76;

/** How far past zero a slide must go before the row stays open. */
const COMMIT = 36;

/** A row that slides, by finger or mouse, to show actions on either side. */
export function SwipeRow({
  side,
  onSideChange,
  leftActions,
  rightActions = [],
  children,
}: {
  side: SwipeSide;
  onSideChange: (side: SwipeSide) => void;
  /** Shown by swiping left. */
  leftActions: SwipeAction[];
  /** Shown by swiping right. */
  rightActions?: SwipeAction[];
  children: ReactNode;
}) {
  const min = -ACTION_WIDTH * leftActions.length;
  const max = ACTION_WIDTH * rightActions.length;
  const rest = side === "left" ? min : side === "right" ? max : 0;
  const start = useRef<{ x: number; y: number; sliding: boolean } | null>(null);
  const slid = useRef(false);
  const [drag, setDrag] = useState<number | null>(null);
  const offset = drag ?? rest;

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
    // An open row slides shut first; it never jumps to the other side.
    const low = side === "right" ? 0 : min - 24;
    const high = side === "left" ? 0 : max ? max + 24 : 0;
    setDrag(Math.max(low, Math.min(high, rest + dx)));
  }

  function handleEnd() {
    if (start.current?.sliding && drag !== null) {
      if (side === "left") onSideChange(drag < min + COMMIT ? "left" : null);
      else if (side === "right") {
        onSideChange(drag > max - COMMIT ? "right" : null);
      } else {
        onSideChange(drag < -COMMIT ? "left" : drag > COMMIT ? "right" : null);
      }
    }
    start.current = null;
    setDrag(null);
  }

  function renderActions(actions: SwipeAction[], shown: boolean, edge: string) {
    return (
      <div
        className={`absolute inset-y-0 flex ${edge}`}
        // Reachable only while shown; the details panel has the same actions.
        style={{ visibility: shown ? "visible" : "hidden" }}
      >
        {actions.map((action) => (
          <button
            key={action.label}
            type="button"
            onClick={() => {
              onSideChange(null);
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
    );
  }

  return (
    <div className="relative overflow-hidden">
      {renderActions(rightActions, offset > 0, "left-0")}
      {renderActions(leftActions, offset < 0, "right-0")}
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
          if (slid.current || side) {
            e.preventDefault();
            e.stopPropagation();
            if (!slid.current) onSideChange(null);
            slid.current = false;
          }
        }}
      >
        {children}
      </div>
    </div>
  );
}
