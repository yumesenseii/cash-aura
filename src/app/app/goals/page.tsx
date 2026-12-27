"use client";

import { useMemo, useState } from "react";
import { AddSavingsModal } from "@/components/AddSavingsModal";
import { GoalRow } from "@/components/GoalRow";
import { Modal } from "@/components/Modal";
import { heroAction, PageHero } from "@/components/PageHero";
import { DateField } from "@/components/ui/DateField";
import { SectionHead, Surface } from "@/components/ui/Surface";
import { RingProgress } from "@/components/ui/RingProgress";
import { useCashora } from "@/context/CashoraContext";
import { COPY, GOAL_TEMPLATES } from "@/lib/content";
import {
  GOAL_CATEGORIES,
  GOAL_CATEGORY_ICONS,
  type Goal,
  type GoalCategory,
} from "@/lib/types";
import {
  formatLongDate,
  formatPeso,
  goalMilestones,
  goalPercent,
  goalRemaining,
  monthStartId,
  savingsPace,
} from "@/lib/utils";

export default function GoalsPage() {
  const { state, today, createGoal, updateGoal, deleteGoal, addSavings } =
    useCashora();
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [savingsOpen, setSavingsOpen] = useState(false);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [swipedId, setSwipedId] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [activeGoalId, setActiveGoalId] = useState<string | undefined>();

  const { dayId } = today;
  const overview = useMemo(() => {
    const totalSaved = state.goals.reduce((s, g) => s + g.currentSaved, 0);
    const monthStart = monthStartId(dayId);
    const savedThisMonth = state.transactions
      .filter(
        (t) =>
          t.type === "savings" && t.dayId >= monthStart && t.dayId <= dayId,
      )
      .reduce((s, t) => s + t.amount, 0);
    return { totalSaved, savedThisMonth };
  }, [dayId, state.goals, state.transactions]);

  const current = state.goals.filter((g) => !g.archivedAt);
  const activeGoals = current.filter((g) => g.currentSaved < g.targetAmount);
  const completedGoals = current.filter(
    (g) => g.currentSaved >= g.targetAmount,
  );
  const archivedGoals = state.goals.filter((g) => g.archivedAt);
  const opened = state.goals.find((g) => g.id === openedId);

  function addTo(goal: Goal) {
    setOpenedId(null);
    setActiveGoalId(goal.id);
    setSavingsOpen(true);
  }

  function toggleArchive(goal: Goal) {
    setOpenedId(null);
    updateGoal(goal.id, {
      archivedAt: goal.archivedAt ? undefined : new Date().toISOString(),
    });
  }

  function confirmDelete(goal: Goal) {
    if (
      window.confirm(
        `Delete goal “${goal.name}”?\n\nIts savings entries stay in History.`,
      )
    ) {
      setOpenedId(null);
      deleteGoal(goal.id);
    }
  }

  function renderRows(goals: Goal[]) {
    return (
      <ul className="divide-y divide-[var(--color-mist)] border-t border-[var(--color-mist)]">
        {goals.map((goal) => (
          <li key={goal.id}>
            <GoalRow
              goal={goal}
              side={swipedId === goal.id ? "left" : null}
              onSwipe={(side) => setSwipedId(side ? goal.id : null)}
              onOpen={() => setOpenedId(goal.id)}
              onAdd={() => addTo(goal)}
              onArchive={() => toggleArchive(goal)}
              onDelete={() => confirmDelete(goal)}
            />
          </li>
        ))}
      </ul>
    );
  }

  function openCreateFromTemplate(t: (typeof GOAL_TEMPLATES)[number]) {
    setEditingGoal(null);
    setShowForm(true);
    // prefill via session - we'll use form defaults through a draft state
    setDraft({
      name: t.name,
      targetAmount: String(t.targetAmount),
      currentSaved: "0",
      targetDate: "",
      category: "Other",
    });
  }

  const [draft, setDraft] = useState({
    name: "",
    targetAmount: "",
    currentSaved: "0",
    targetDate: "",
    category: "Other" as GoalCategory,
  });

  function openCreate() {
    setEditingGoal(null);
    setDraft({
      name: "",
      targetAmount: "",
      currentSaved: "0",
      targetDate: "",
      category: "Other",
    });
    setShowForm(true);
  }

  function openEdit(goal: Goal) {
    setEditingGoal(goal);
    setDraft({
      name: goal.name,
      targetAmount: String(goal.targetAmount),
      currentSaved: String(goal.currentSaved),
      targetDate: goal.targetDate || "",
      category: goal.category || "Other",
    });
    setShowForm(true);
  }

  const livePace = useMemo(() => {
    const target = Number(draft.targetAmount) || 0;
    const current = Number(draft.currentSaved) || 0;
    return savingsPace({
      id: "draft",
      name: draft.name,
      targetAmount: target,
      currentSaved: current,
      createdAt: "",
      targetDate: draft.targetDate || undefined,
      category: draft.category,
    });
  }, [draft]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const target = Number(draft.targetAmount);
    const current = Number(draft.currentSaved) || 0;
    if (!draft.name.trim() || !target || target <= 0) return;

    const icon = GOAL_CATEGORY_ICONS[draft.category];
    if (editingGoal) {
      updateGoal(editingGoal.id, {
        name: draft.name.trim(),
        targetAmount: target,
        currentSaved: Math.max(0, current),
        targetDate: draft.targetDate || undefined,
        category: draft.category,
        icon,
      });
    } else {
      createGoal({
        name: draft.name.trim(),
        targetAmount: target,
        currentSaved: Math.max(0, current),
        targetDate: draft.targetDate || undefined,
        category: draft.category,
        icon,
      });
    }
    setShowForm(false);
    setEditingGoal(null);
  }

  return (
    <div>
      <PageHero
        title="Goals"
        action={
          <button type="button" onClick={openCreate} className={heroAction}>
            New goal
          </button>
        }
        label="Total saved"
        amount={overview.totalSaved}
        stats={[
          { label: "This month", value: formatPeso(overview.savedThisMonth) },
          { label: "Active", value: String(activeGoals.length) },
          { label: "Completed", value: String(completedGoals.length) },
        ]}
      />

      <div className="stagger space-y-4">
        {current.length === 0 && (
          <Surface>
            <SectionHead
              title={COPY.goalsEmptyTitle}
              sub={COPY.goalsEmptyBody}
            />
            <button
              type="button"
              onClick={openCreate}
              className="btn-save min-h-13 w-full cursor-pointer rounded-2xl font-semibold text-white"
            >
              {COPY.createGoal}
            </button>
          </Surface>
        )}

        {activeGoals.length > 0 && (
          <Surface className="overflow-hidden">
            <div className="px-5 pt-5">
              <SectionHead
                title="Active goals"
                sub="Swipe left to archive or delete"
              />
            </div>
            {renderRows(activeGoals)}
          </Surface>
        )}

        {completedGoals.length > 0 && (
          <Surface className="overflow-hidden">
            <div className="px-5 pt-5">
              <SectionHead title="Completed" />
            </div>
            {renderRows(completedGoals)}
          </Surface>
        )}

        <Surface>
          <SectionHead title={COPY.suggestedGoals} />
          <ul className="flex flex-wrap gap-2">
            {GOAL_TEMPLATES.map((t) => (
              <li key={t.name}>
                <button
                  type="button"
                  onClick={() => openCreateFromTemplate(t)}
                  className="min-h-11 cursor-pointer rounded-xl bg-[var(--color-mist)] px-3.5 text-sm font-medium"
                >
                  {t.name} <strong>{formatPeso(t.targetAmount)}</strong>
                </button>
              </li>
            ))}
          </ul>
        </Surface>

        {archivedGoals.length > 0 && (
          <Surface className="overflow-hidden">
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              aria-expanded={showArchived}
              className="flex min-h-14 w-full cursor-pointer items-center justify-between px-5 text-left text-lg font-semibold"
            >
              Archived ({archivedGoals.length})
              <span className="text-sm text-[#21669f]">
                {showArchived ? "Hide" : "Show"}
              </span>
            </button>
            {showArchived && renderRows(archivedGoals)}
          </Surface>
        )}
      </div>

      <Modal
        open={Boolean(opened)}
        title={opened?.name ?? ""}
        onClose={() => setOpenedId(null)}
      >
        {opened && (
          <GoalDetails
            goal={opened}
            onAdd={() => addTo(opened)}
            onEdit={() => {
              setOpenedId(null);
              openEdit(opened);
            }}
            onArchive={() => toggleArchive(opened)}
            onDelete={() => confirmDelete(opened)}
          />
        )}
      </Modal>

      <Modal
        open={showForm}
        title={editingGoal ? "Edit goal" : "Create a goal"}
        onClose={() => {
          setShowForm(false);
          setEditingGoal(null);
        }}
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <Field
            label="Goal name"
            value={draft.name}
            onChange={(v) => setDraft((d) => ({ ...d, name: v }))}
            placeholder="e.g. OJT Expenses"
          />
          <Field
            label="Target amount (₱)"
            value={draft.targetAmount}
            onChange={(v) => setDraft((d) => ({ ...d, targetAmount: v }))}
            placeholder="10000"
            inputMode
          />
          <Field
            label="Current amount (₱)"
            value={draft.currentSaved}
            onChange={(v) => setDraft((d) => ({ ...d, currentSaved: v }))}
            placeholder="0"
            inputMode
          />
          <label className="block text-sm">
            <span className="mb-1 block text-[var(--color-deep)]/75">
              Target date
            </span>
            <DateField
              value={draft.targetDate}
              onChange={(targetDate) => setDraft((d) => ({ ...d, targetDate }))}
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-[var(--color-deep)]/75">
              Category
            </span>
            <select
              value={draft.category}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  category: e.target.value as GoalCategory,
                }))
              }
              className="field cursor-pointer"
            >
              {GOAL_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {GOAL_CATEGORY_ICONS[c]} {c}
                </option>
              ))}
            </select>
          </label>

          {(livePace.remaining > 0 || draft.targetDate) && (
            <div className="rounded-2xl bg-[var(--color-mist)]/50 p-3 text-sm text-[var(--color-deep)]">
              <p className="font-semibold">
                {formatPeso(livePace.remaining)} remaining
              </p>
              {livePace.perDay !== null && livePace.perWeek !== null ? (
                <p className="mt-1 text-[var(--color-deep)]/75">
                  You need to save about{" "}
                  <strong>{formatPeso(livePace.perDay)}/day</strong> or{" "}
                  <strong>{formatPeso(livePace.perWeek)}/week</strong>
                  {livePace.daysLeft !== null
                    ? ` (${livePace.daysLeft} days left)`
                    : ""}
                  .
                </p>
              ) : (
                <p className="mt-1 text-[var(--color-deep)]/75">
                  Add a target date to see a suggested daily/weekly pace.
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            className="btn-save w-full cursor-pointer rounded-2xl py-3 font-semibold text-white"
          >
            {editingGoal ? "Save changes" : "Create goal"}
          </button>
        </form>
      </Modal>

      <AddSavingsModal
        open={savingsOpen}
        onClose={() => {
          setSavingsOpen(false);
          setActiveGoalId(undefined);
        }}
        goals={current}
        preferredGoalId={activeGoalId}
        onSubmit={addSavings}
      />
    </div>
  );
}

function GoalDetails({
  goal,
  onAdd,
  onEdit,
  onArchive,
  onDelete,
}: {
  goal: Goal;
  onAdd: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const percent = goalPercent(goal);
  const pace = savingsPace(goal);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <RingProgress percent={percent} size={88} stroke={9} />
        <div className="min-w-0 flex-1 text-sm">
          <p className="text-2xl font-bold tabular-nums">
            {formatPeso(goal.currentSaved)}
          </p>
          <p>of {formatPeso(goal.targetAmount)}</p>
          <p className="text-[var(--color-deep)]/75">
            {formatPeso(goalRemaining(goal))} remaining
          </p>
        </div>
      </div>

      {goal.targetDate && percent < 100 && (
        <p className="rounded-xl bg-[var(--color-mist)] px-4 py-3 text-sm">
          Target: {formatLongDate(goal.targetDate)}.{" "}
          {pace.perDay === null
            ? "That date has passed. Edit the goal to set a new one."
            : `Save ${formatPeso(pace.perDay)} a day${
                pace.perWeek !== null && (pace.daysLeft ?? 0) >= 7
                  ? `, or ${formatPeso(pace.perWeek)} a week`
                  : ""
              }.`}
        </p>
      )}

      <ul className="flex flex-wrap gap-2" aria-label="Milestones">
        {goalMilestones(goal).map((m) => (
          <li
            key={m.id}
            className={`rounded-full px-3 py-1 text-[13px] font-medium ${
              m.done
                ? "bg-[image:var(--grad-blue)] text-white"
                : "bg-[var(--color-mist)]"
            }`}
          >
            {m.done && <span className="sr-only">Reached: </span>}
            {m.label}
          </li>
        ))}
      </ul>

      {!goal.archivedAt && percent < 100 && (
        <button
          type="button"
          onClick={onAdd}
          className="btn-save min-h-12 w-full cursor-pointer rounded-xl font-semibold text-white"
        >
          Add Savings
        </button>
      )}
      <div className="grid grid-cols-3 gap-3 text-sm font-semibold">
        <button
          type="button"
          onClick={onEdit}
          className="min-h-11 cursor-pointer rounded-xl bg-[var(--color-mist)]"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onArchive}
          className="min-h-11 cursor-pointer rounded-xl bg-[var(--color-tan)] text-[#4f2f1a]"
        >
          {goal.archivedAt ? "Restore" : "Archive"}
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="min-h-11 cursor-pointer rounded-xl bg-red-50 text-red-700"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  inputMode?: boolean;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-[var(--color-deep)]/75">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        inputMode={inputMode ? "decimal" : undefined}
        className="field"
      />
    </label>
  );
}
