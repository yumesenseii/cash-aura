"use client";

import { RingProgress } from "@/components/ui/RingProgress";
import { SwipeRow } from "@/components/ui/SwipeRow";
import type { Goal } from "@/lib/types";
import { formatPeso, goalPercent, savingsPace } from "@/lib/utils";

const iconProps = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function ArchiveIcon() {
  return (
    <svg {...iconProps}>
      <path d="M4 5h16v4H4zM6 9v10h12V9M10 13h4" />
    </svg>
  );
}

function RestoreIcon() {
  return (
    <svg {...iconProps}>
      <path d="M5 5v5h5M5.5 10a7.5 7.5 0 1 1-1 5" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg {...iconProps}>
      <path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5" />
    </svg>
  );
}

/** One short line about timing for a goal. */
export function goalStatus(goal: Goal): string {
  if (goal.currentSaved >= goal.targetAmount) return "Completed";
  const { perDay, daysLeft, remaining } = savingsPace(goal);
  if (perDay !== null) {
    return daysLeft === 1
      ? `${formatPeso(perDay)} to go by tomorrow`
      : `${formatPeso(perDay)} a day, ${daysLeft} days left`;
  }
  if (goal.targetDate) return "Target date has passed";
  return `${formatPeso(remaining)} to go`;
}

export function GoalRow({
  goal,
  swiped,
  onSwipe,
  onOpen,
  onAdd,
  onArchive,
  onDelete,
}: {
  goal: Goal;
  swiped: boolean;
  onSwipe: (open: boolean) => void;
  onOpen: () => void;
  onAdd: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const percent = goalPercent(goal);
  const canAdd = !goal.archivedAt && percent < 100;

  return (
    <SwipeRow
      open={swiped}
      onOpenChange={onSwipe}
      actions={[
        {
          label: goal.archivedAt ? "Restore" : "Archive",
          icon: goal.archivedAt ? <RestoreIcon /> : <ArchiveIcon />,
          color: "var(--color-brown)",
          onClick: onArchive,
        },
        {
          label: "Delete",
          icon: <TrashIcon />,
          color: "#b3261e",
          onClick: onDelete,
        },
      ]}
    >
      <div className="flex items-center gap-1 pr-3">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`Open ${goal.name}`}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-3 pl-5 text-left"
        >
          <RingProgress
            percent={percent}
            size={46}
            stroke={5}
            label={`${percent}%`}
            small
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{goal.name}</span>
            <span className="block truncate text-sm tabular-nums">
              {formatPeso(goal.currentSaved)} of {formatPeso(goal.targetAmount)}
            </span>
            <span className="block truncate text-[13px] text-[var(--color-deep)]/75">
              {goalStatus(goal)}
            </span>
          </span>
        </button>
        {canAdd && (
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Add savings to ${goal.name}`}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--color-mist)] text-2xl leading-none text-[#21669f]"
          >
            <svg {...iconProps} strokeWidth={2.2}>
              <path d="M12 6v12M6 12h12" />
            </svg>
          </button>
        )}
      </div>
    </SwipeRow>
  );
}
