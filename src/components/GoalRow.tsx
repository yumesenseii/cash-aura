"use client";

import { RingProgress } from "@/components/ui/RingProgress";
import {
  ArchiveIcon,
  iconProps,
  RestoreIcon,
  TrashIcon,
} from "@/components/ui/ActionIcons";
import { SwipeRow, type SwipeSide } from "@/components/ui/SwipeRow";
import type { Goal } from "@/lib/types";
import { formatPeso, goalPercent, savingsPace } from "@/lib/utils";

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
  side,
  onSwipe,
  onOpen,
  onAdd,
  onArchive,
  onDelete,
}: {
  goal: Goal;
  side: SwipeSide;
  onSwipe: (side: SwipeSide) => void;
  onOpen: () => void;
  onAdd: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const percent = goalPercent(goal);
  const canAdd = !goal.archivedAt && percent < 100;

  return (
    <SwipeRow
      side={side}
      onSideChange={onSwipe}
      leftActions={[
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
