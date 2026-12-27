"use client";

import { useMemo, useState } from "react";
import { AddSavingsModal } from "@/components/AddSavingsModal";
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
  const [activeGoalId, setActiveGoalId] = useState<string | undefined>();

  const { dayId } = today;
  const overview = useMemo(() => {
    const totalSaved = state.goals.reduce((s, g) => s + g.currentSaved, 0);
    const active = state.goals.filter(
      (g) => g.currentSaved < g.targetAmount,
    ).length;
    const monthStart = monthStartId(dayId);
    const savedThisMonth = state.transactions
      .filter(
        (t) =>
          t.type === "savings" && t.dayId >= monthStart && t.dayId <= dayId,
      )
      .reduce((s, t) => s + t.amount, 0);
    return { totalSaved, active, savedThisMonth };
  }, [dayId, state.goals, state.transactions]);

  const activeGoals = state.goals.filter(
    (g) => g.currentSaved < g.targetAmount,
  );
  const completedGoals = state.goals.filter(
    (g) => g.currentSaved >= g.targetAmount,
  );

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
          { label: "Active", value: String(overview.active) },
          { label: "Completed", value: String(completedGoals.length) },
        ]}
      />

      <div className="stagger space-y-4">
        <section className="space-y-4">
          {activeGoals.length === 0 ? (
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
          ) : (
            activeGoals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onAdd={() => {
                  setActiveGoalId(goal.id);
                  setSavingsOpen(true);
                }}
                onEdit={() => openEdit(goal)}
                onDelete={() => {
                  if (window.confirm(`Delete goal “${goal.name}”?`)) {
                    deleteGoal(goal.id);
                  }
                }}
              />
            ))
          )}
        </section>

        {completedGoals.length > 0 && (
          <section className="space-y-3">
            <h2 className="px-5 pt-2 text-lg font-semibold">Completed</h2>
            {completedGoals.map((goal) => (
              <Surface key={goal.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[var(--color-deep)]">
                      {goal.icon || "🎧"} {goal.name}
                    </p>
                    <p className="mt-1 text-sm text-[var(--color-deep)]/75">
                      {formatPeso(goal.currentSaved)} /{" "}
                      {formatPeso(goal.targetAmount)}
                    </p>
                    <p className="mt-2 text-sm font-medium text-[var(--color-deep)]/75">
                      ✓ Goal completed
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete goal “${goal.name}”?`)) {
                        deleteGoal(goal.id);
                      }
                    }}
                    className="cursor-pointer text-[13px] font-semibold text-red-700"
                  >
                    Delete
                  </button>
                </div>
              </Surface>
            ))}
          </section>
        )}

        <Surface>
          <SectionHead title={COPY.suggestedGoals} />
          <ul className="-mb-3 -mt-2 divide-y divide-[var(--color-mist)]">
            {GOAL_TEMPLATES.map((t) => (
              <li key={t.name}>
                <button
                  type="button"
                  onClick={() => openCreateFromTemplate(t)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 py-3 text-left"
                >
                  <span className="min-w-0">
                    <span className="block font-medium">{t.name}</span>
                    <span className="block text-sm text-[var(--color-deep)]/75">
                      {t.blurb}
                    </span>
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums">
                    {formatPeso(t.targetAmount)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Surface>
      </div>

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
        goals={state.goals}
        preferredGoalId={activeGoalId}
        onSubmit={addSavings}
      />
    </div>
  );
}

function GoalCard({
  goal,
  onAdd,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  onAdd: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const pct = Math.min(
    100,
    Math.round((goal.currentSaved / goal.targetAmount) * 100) || 0,
  );
  const pace = savingsPace(goal);
  const milestones = goalMilestones(goal);
  const icon =
    goal.icon || (goal.category ? GOAL_CATEGORY_ICONS[goal.category] : "🎯");

  return (
    <Surface>
      <SectionHead title={`${icon} ${goal.name}`} sub={goal.category} />

      <div className="flex items-center gap-4">
        <RingProgress percent={pct} size={88} stroke={9} label={`${pct}%`} />
        <div className="min-w-0 flex-1 text-sm">
          <p className="text-xl font-bold tabular-nums">
            {formatPeso(goal.currentSaved)}
          </p>
          <p>of {formatPeso(goal.targetAmount)}</p>
          <p className="text-[var(--color-deep)]/75">
            {formatPeso(goalRemaining(goal))} remaining
          </p>
        </div>
      </div>

      {(goal.targetDate || pace.perWeek !== null) && (
        <p className="mt-4 rounded-xl bg-[var(--color-mist)] px-4 py-3 text-sm">
          {goal.targetDate && `Target: ${formatLongDate(goal.targetDate)}. `}
          {pace.perWeek !== null &&
            `Save ${formatPeso(pace.perWeek)} a week${
              pace.perDay !== null
                ? `, or ${formatPeso(pace.perDay)} a day`
                : ""
            }.`}
        </p>
      )}

      <ul className="mt-4 flex flex-wrap gap-2" aria-label="Milestones">
        {milestones.map((m) => (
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

      <button
        type="button"
        onClick={onAdd}
        className="btn-save mt-5 min-h-12 w-full cursor-pointer rounded-xl text-sm font-semibold text-white"
      >
        Add Savings
      </button>
      <div className="-mb-3 mt-2 grid grid-cols-2 gap-3 text-sm font-semibold">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${goal.name}`}
          className="min-h-11 cursor-pointer"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${goal.name}`}
          className="min-h-11 cursor-pointer text-red-700"
        >
          Delete
        </button>
      </div>
    </Surface>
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
