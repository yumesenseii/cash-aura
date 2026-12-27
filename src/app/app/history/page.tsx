"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Modal } from "@/components/Modal";
import { TxIcon } from "@/components/ui/TxIcon";
import { PageHero } from "@/components/PageHero";
import { SectionHead, Surface } from "@/components/ui/Surface";
import { useCashora } from "@/context/CashoraContext";
import { COPY } from "@/lib/content";
import {
  EXPENSE_CATEGORIES,
  HISTORY_BUCKETS,
  type HistoryBucket,
  type Transaction,
} from "@/lib/types";
import {
  dayTotals,
  formatDayLabel,
  formatLongDate,
  formatPeso,
  formatTime,
  mapToHistoryBucket,
  monthStartId,
  overCashMessage,
  parsePeso,
  roundCents,
  sortTimeline,
  todayId,
  txDescription,
} from "@/lib/utils";

type DateFilter = "all" | "today" | "week" | "month";
type TypeFilter = "all" | "expense" | "savings" | "income";

function ChipRow<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`cursor-pointer rounded-full px-2.5 py-1 text-[13px] font-semibold transition-colors ${
              active
                ? "bg-[var(--color-deep)] text-white"
                : "bg-[var(--color-mist)] text-[var(--color-deep)]/75 hover:text-[var(--color-deep)]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function FilterLabel({ children }: { children: ReactNode }) {
  return (
    <p className="mb-1.5 text-[13px] font-bold text-[var(--color-deep)]/75">
      {children}
    </p>
  );
}

function HistoryFilterControl({
  dateFilter,
  setDateFilter,
  typeFilter,
  setTypeFilter,
  bucket,
  setBucket,
  query,
  setQuery,
  activeCount,
  onClear,
}: {
  dateFilter: DateFilter;
  setDateFilter: (v: DateFilter) => void;
  typeFilter: TypeFilter;
  setTypeFilter: (v: TypeFilter) => void;
  bucket: HistoryBucket;
  setBucket: (v: HistoryBucket) => void;
  query: string;
  setQuery: (v: string) => void;
  activeCount: number;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDoc(e: MouseEvent) {
      if (!panelRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-deep)]/12 bg-[var(--color-off)] px-3 py-2 text-[13px] font-semibold text-[var(--color-deep)] shadow-sm transition hover:bg-[var(--color-mist)]/70"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M4 6h16M7 12h10M10 18h4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        Filter
        {activeCount > 0 ? (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-brown)] px-1 text-[13px] font-bold text-white">
            {activeCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="History filters"
          className="absolute right-0 z-30 mt-2 w-[min(calc(100vw-2rem),19.5rem)] space-y-3 rounded-2xl border border-[var(--color-deep)]/10 bg-[var(--color-off)] p-4 text-[var(--color-deep)] shadow-[var(--shadow-lift)]"
        >
          <div>
            <FilterLabel>Period</FilterLabel>
            <ChipRow
              value={dateFilter}
              onChange={setDateFilter}
              options={[
                { id: "all", label: "All" },
                { id: "today", label: "Today" },
                { id: "week", label: "Week" },
                { id: "month", label: "Month" },
              ]}
            />
          </div>

          <div>
            <FilterLabel>Type</FilterLabel>
            <ChipRow
              value={typeFilter}
              onChange={setTypeFilter}
              options={[
                { id: "all", label: "All" },
                { id: "expense", label: "Expenses" },
                { id: "savings", label: "Savings" },
                { id: "income", label: "Income" },
              ]}
            />
          </div>

          <div>
            <FilterLabel>Category</FilterLabel>
            <select
              value={bucket}
              onChange={(e) => setBucket(e.target.value as HistoryBucket)}
              className="field cursor-pointer"
            >
              {HISTORY_BUCKETS.map((b) => (
                <option key={b} value={b}>
                  {b === "All" ? "All categories" : b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FilterLabel>Search</FilterLabel>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search transactions"
              className="field"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClear();
              }}
              className="flex-1 cursor-pointer rounded-xl bg-[var(--color-mist)] py-2 text-[13px] font-semibold text-[var(--color-deep)]/75"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="btn-save flex-1 cursor-pointer rounded-xl py-2 text-[13px] font-semibold text-white"
            >
              Done
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function HistoryPage() {
  const { state, today, updateTransaction, deleteTransaction } = useCashora();
  const { dayId: currentDay } = today;
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [bucket, setBucket] = useState<HistoryBucket>("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const activeFilterCount =
    (dateFilter !== "all" ? 1 : 0) +
    (typeFilter !== "all" ? 1 : 0) +
    (bucket !== "All" ? 1 : 0) +
    (query.trim() ? 1 : 0);

  const rangeIds = useMemo(() => {
    if (dateFilter === "today") return { start: currentDay, end: currentDay };
    if (dateFilter === "week") {
      const d = new Date(`${currentDay}T12:00:00`);
      d.setDate(d.getDate() - 6);
      return { start: todayId(d), end: currentDay };
    }
    if (dateFilter === "month") {
      return { start: monthStartId(currentDay), end: currentDay };
    }
    return { start: "0000-01-01", end: "9999-12-31" };
  }, [currentDay, dateFilter]);

  const filteredTxs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.transactions
      .filter((t) => t.dayId >= rangeIds.start && t.dayId <= rangeIds.end)
      .filter((t) => {
        if (typeFilter === "all") return true;
        if (typeFilter === "income") return t.type === "starting";
        if (typeFilter === "expense") return t.type === "expense";
        return t.type === "savings";
      })
      .filter((t) => {
        if (bucket === "All") return true;
        return mapToHistoryBucket(t) === bucket;
      })
      .filter((t) => {
        if (!q) return true;
        const hay = [
          txDescription(t),
          String(t.category || ""),
          String(t.note || ""),
          String(t.amount),
          mapToHistoryBucket(t),
        ]
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .sort(
        (a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
      );
  }, [state.transactions, rangeIds, typeFilter, bucket, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, Transaction[]>();
    filteredTxs.forEach((t) => {
      const list = map.get(t.dayId) || [];
      list.push(t);
      map.set(t.dayId, list);
    });
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredTxs]);

  const summary = useMemo(() => {
    const monthStart = monthStartId(currentDay);
    const monthTx = state.transactions.filter(
      (t) => t.dayId >= monthStart && t.dayId <= currentDay,
    );
    const spent = monthTx
      .filter((t) => t.type === "expense")
      .reduce((s, t) => s + t.amount, 0);
    const saved = monthTx
      .filter((t) => t.type === "savings")
      .reduce((s, t) => s + t.amount, 0);
    const count = monthTx.filter((t) => t.type !== "starting").length;
    return { spent, saved, count };
  }, [currentDay, state.transactions]);

  const breakdown = useMemo(() => {
    const expenseTx = filteredTxs.filter((t) => t.type === "expense");
    const total = expenseTx.reduce((s, t) => s + t.amount, 0);
    const map = new Map<string, number>();
    expenseTx.forEach((t) => {
      const key = mapToHistoryBucket(t);
      map.set(key, (map.get(key) || 0) + t.amount);
    });
    return [...map.entries()]
      .map(([name, amount]) => ({
        name,
        amount,
        pct: total > 0 ? Math.round((amount / total) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredTxs]);

  const selected = selectedId
    ? state.transactions.find((t) => t.id === selectedId) || null
    : null;

  return (
    <div>
      <PageHero
        title="History"
        action={
          <HistoryFilterControl
            dateFilter={dateFilter}
            setDateFilter={setDateFilter}
            typeFilter={typeFilter}
            setTypeFilter={setTypeFilter}
            bucket={bucket}
            setBucket={setBucket}
            query={query}
            setQuery={setQuery}
            activeCount={activeFilterCount}
            onClear={() => {
              setDateFilter("all");
              setTypeFilter("all");
              setBucket("All");
              setQuery("");
            }}
          />
        }
        label="Spent this month"
        amount={summary.spent}
        stats={[
          { label: "Saved", value: formatPeso(summary.saved) },
          { label: "Entries", value: String(summary.count) },
          { label: "Cash now", value: formatPeso(today.currentCash) },
        ]}
      />

      <div className="stagger space-y-4">
        {grouped.length === 0 ? (
          <Surface>
            <SectionHead
              title={COPY.historyEmpty}
              sub={COPY.historyEmptyHint}
            />
            <Link
              href="/app"
              className="btn-save flex min-h-12 cursor-pointer items-center justify-center rounded-xl text-sm font-semibold text-white"
            >
              Log cash on Home
            </Link>
          </Surface>
        ) : (
          <div className="space-y-4">
            {grouped.map(([dayId, txs]) => {
              const totals = dayTotals(dayId, state.transactions);
              const sorted = sortTimeline(txs);
              return (
                <Surface key={dayId}>
                  <SectionHead
                    title={formatDayLabel(dayId)}
                    sub={formatLongDate(dayId)}
                  />
                  <div>
                    <div className="flex items-center justify-between py-2 text-sm">
                      <span className="font-medium text-[var(--color-deep)]">
                        Starting Cash
                      </span>
                      <span className="font-semibold tabular-nums text-[var(--color-deep)]">
                        {formatPeso(totals.starting)}
                      </span>
                    </div>

                    {sorted
                      .filter((t) => t.type !== "starting")
                      .map((tx) => (
                        <button
                          key={tx.id}
                          type="button"
                          onClick={() => {
                            setSelectedId(tx.id);
                            setEditing(false);
                          }}
                          className="flex w-full cursor-pointer items-center gap-3 border-t border-[var(--color-mist)] py-3 text-left"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--color-mist)] text-base">
                            <TxIcon tx={tx} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-start justify-between gap-2">
                              <span className="font-medium text-[var(--color-deep)]">
                                {txDescription(tx)}
                              </span>
                              <span
                                className={`shrink-0 font-semibold tabular-nums ${
                                  tx.type === "expense"
                                    ? "text-[var(--color-brown)]"
                                    : "text-[var(--color-deep)]"
                                }`}
                              >
                                {tx.type === "expense" ? "−" : "+"}
                                {formatPeso(tx.amount)}
                              </span>
                            </span>
                            <span className="mt-0.5 block text-[13px] text-[var(--color-deep)]/75">
                              {formatTime(tx.timestamp)} ·{" "}
                              {mapToHistoryBucket(tx)}
                            </span>
                          </span>
                        </button>
                      ))}

                    <div className="flex items-center justify-between border-t border-[var(--color-mist)] pt-3">
                      <span className="font-semibold text-[var(--color-deep)]">
                        Ending Cash
                      </span>
                      <span className="font-bold tabular-nums text-[var(--color-deep)]">
                        {formatPeso(totals.currentCash)}
                      </span>
                    </div>
                  </div>
                </Surface>
              );
            })}
          </div>
        )}

        {breakdown.length > 0 && (
          <Surface>
            <SectionHead title="Where it went" sub="Based on your filters" />
            <ul className="space-y-3">
              {breakdown.slice(0, 6).map((row) => (
                <li key={row.name}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-[var(--color-deep)]">{row.name}</span>
                    <span className="tabular-nums text-[var(--color-deep)]">
                      {formatPeso(row.amount)} · {row.pct}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--color-mist)]">
                    <div
                      className="grow h-full rounded-full bg-[image:var(--grad-brown)]"
                      style={{ width: `${row.pct}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </Surface>
        )}
      </div>

      <TransactionDetailModal
        tx={selected}
        cashLeft={
          selected
            ? roundCents(
                dayTotals(selected.dayId, state.transactions).currentCash +
                  selected.amount,
              )
            : 0
        }
        goals={state.goals}
        editing={editing}
        onEdit={() => setEditing(true)}
        onCancelEdit={() => setEditing(false)}
        onClose={() => {
          setSelectedId(null);
          setEditing(false);
        }}
        onSave={(patch) => {
          if (!selected) return;
          updateTransaction(selected.id, patch);
          setEditing(false);
        }}
        onDelete={() => {
          if (!selected) return;
          if (window.confirm("Delete this transaction?")) {
            deleteTransaction(selected.id);
            setSelectedId(null);
            setEditing(false);
          }
        }}
      />
    </div>
  );
}

type TransactionPatch = {
  amount?: number;
  category?: string;
  note?: string;
  goalId?: string | null;
};

function TransactionDetailModal({
  tx,
  cashLeft,
  goals,
  editing,
  onEdit,
  onCancelEdit,
  onClose,
  onSave,
  onDelete,
}: {
  tx: Transaction | null;
  /** Cash that day without this entry. */
  cashLeft: number;
  goals: { id: string; name: string }[];
  editing: boolean;
  onEdit: () => void;
  onCancelEdit: () => void;
  onClose: () => void;
  onSave: (patch: TransactionPatch) => void;
  onDelete: () => void;
}) {
  if (!tx) {
    return (
      <Modal open={false} title="Transaction" onClose={onClose}>
        {null}
      </Modal>
    );
  }

  return (
    <Modal
      open={Boolean(tx)}
      title={editing ? "Edit transaction" : "Transaction details"}
      onClose={onClose}
    >
      {!editing ? (
        <div className="space-y-3">
          <DetailRow label="Description" value={txDescription(tx)} />
          <DetailRow
            label="Amount"
            value={`${tx.type === "expense" ? "−" : tx.type === "savings" ? "+" : ""}${formatPeso(tx.amount)}`}
          />
          <DetailRow label="Category" value={mapToHistoryBucket(tx)} />
          <DetailRow label="Date" value={formatLongDate(tx.dayId)} />
          <DetailRow label="Time" value={formatTime(tx.timestamp)} />
          <DetailRow label="Notes" value={tx.note?.trim() || "—"} />
          <div className="flex gap-2 pt-2">
            {tx.type !== "starting" && (
              <>
                <button
                  type="button"
                  onClick={onEdit}
                  className="btn-save flex-1 cursor-pointer rounded-xl py-2.5 text-sm font-semibold text-white"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={onDelete}
                  className="flex-1 cursor-pointer rounded-xl bg-red-700/90 py-2.5 text-sm font-semibold text-white"
                >
                  Delete
                </button>
              </>
            )}
            {tx.type === "starting" && (
              <p className="text-sm text-[var(--color-deep)]/75">
                Edit starting cash from Home → Edit start.
              </p>
            )}
          </div>
        </div>
      ) : (
        <EditTransactionForm
          key={tx.id}
          tx={tx}
          cashLeft={cashLeft}
          goals={goals}
          onCancel={onCancelEdit}
          onSave={onSave}
        />
      )}
    </Modal>
  );
}

function EditTransactionForm({
  tx,
  cashLeft,
  goals,
  onCancel,
  onSave,
}: {
  tx: Transaction;
  cashLeft: number;
  goals: { id: string; name: string }[];
  onCancel: () => void;
  onSave: (patch: TransactionPatch) => void;
}) {
  const [amount, setAmount] = useState(String(tx.amount));
  const [category, setCategory] = useState(String(tx.category || ""));
  const [note, setNote] = useState(tx.note || "");
  const [goalId, setGoalId] = useState(tx.goalId || "");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = parsePeso(amount);
    if (value === null) {
      setError("Enter an amount above zero, like 50 or 10.50.");
      return;
    }
    // Lowering an amount, or changing only the note, is always fine.
    const over = value > tx.amount ? overCashMessage(value, cashLeft) : null;
    if (over && tx.type === "savings") {
      setError(
        `You had ${formatPeso(Math.max(cashLeft, 0))} to save that day. Enter that or less.`,
      );
      return;
    }
    if (over && !warning) {
      setWarning(over);
      return;
    }
    onSave({
      amount: value,
      category: category || undefined,
      note: note.trim() || "",
      goalId: tx.type === "savings" ? goalId || null : undefined,
    });
  }

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <label className="block text-sm">
        <span className="mb-1 block text-[var(--color-deep)]/75">Amount</span>
        <input
          inputMode="decimal"
          value={amount}
          onChange={(e) => {
            setAmount(e.target.value);
            setError("");
            setWarning("");
          }}
          className="field"
        />
      </label>
      {tx.type === "expense" && (
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--color-deep)]/75">
            Category
          </span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="field cursor-pointer"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      )}
      {tx.type === "savings" && !tx.paymentId && goals.length > 0 && (
        <label className="block text-sm">
          <span className="mb-1 block text-[var(--color-deep)]/75">Goal</span>
          <select
            value={goalId}
            onChange={(e) => setGoalId(e.target.value)}
            className="field cursor-pointer"
          >
            <option value="">None</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="block text-sm">
        <span className="mb-1 block text-[var(--color-deep)]/75">Notes</span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="field"
        />
      </label>
      {(error || warning) && (
        <p role="alert" className="text-sm text-red-700">
          {error || warning}
        </p>
      )}
      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 cursor-pointer rounded-xl bg-[var(--color-mist)] py-2.5 text-sm font-medium"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="btn-save flex-1 cursor-pointer rounded-xl py-2.5 text-sm font-semibold text-white"
        >
          {warning ? "Save anyway" : "Save"}
        </button>
      </div>
    </form>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-xl bg-[var(--color-mist)]/40 px-3 py-2.5">
      <span className="text-[13px] font-semibold text-[var(--color-deep)]/75">
        {label}
      </span>
      <span className="text-right text-sm font-medium text-[var(--color-deep)]">
        {value}
      </span>
    </div>
  );
}
