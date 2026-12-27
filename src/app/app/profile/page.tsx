"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { DailyReminderCard } from "@/components/DailyReminderCard";
import { Modal } from "@/components/Modal";
import { PageHero } from "@/components/PageHero";
import { SectionHead, Surface } from "@/components/ui/Surface";
import { useCashora } from "@/context/CashoraContext";
import { COPY, FAQ_ITEMS, PRODUCT } from "@/lib/content";
import { turnOffReminder } from "@/lib/reminders";
import type { UserPrefs } from "@/lib/types";
import {
  dayStreak,
  formatLongDate,
  formatPeso,
  lifetimeStats,
  monthStartId,
  parsePeso,
  roundCents,
  todayId,
} from "@/lib/utils";

type Rhythm = NonNullable<UserPrefs["allowanceRhythm"]>;

const RHYTHMS: Record<Rhythm, string> = {
  daily: "Daily baon",
  weekly: "Weekly allowance",
  irregular: "Irregular cash",
};

const SHEETS = {
  details: "Edit your details",
  install: "Add to Home Screen",
  faq: "Questions",
  privacy: "Your data",
  about: "About Cashora",
} as const;

export default function ProfilePage() {
  const { state, updatePrefs, resetAll, today } = useCashora();
  const router = useRouter();
  const { prefs } = state;
  const { dayId } = today;
  const name = prefs.name.trim();
  const life = lifetimeStats(state.transactions, state.days);
  const [sheet, setSheet] = useState<keyof typeof SHEETS | null>(null);
  const startingCash = today.hasDay
    ? today.starting
    : prefs.defaultStartingCash || 500;

  const habits = useMemo(() => {
    const streak = dayStreak(state.days, dayId);

    const flow = life.spent + life.saved;
    const saveRatio = flow > 0 ? Math.round((life.saved / flow) * 100) : 0;

    const monthStart = monthStartId(dayId);
    const monthSaved = state.transactions
      .filter(
        (t) =>
          t.type === "savings" && t.dayId >= monthStart && t.dayId <= dayId,
      )
      .reduce((s, t) => s + t.amount, 0);

    const oldest = [...state.days].sort((a, b) =>
      a.date.localeCompare(b.date),
    )[0];

    return {
      streak,
      saveRatio,
      monthSaved,
      trackingSince: oldest?.date,
    };
  }, [dayId, state.days, state.transactions, life.spent, life.saved]);

  function exportData() {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cashora-backup-${todayId()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function confirmReset() {
    const sure =
      window.confirm(
        "Reset Cashora on this device?\n\nYour name, cash logs, goals and payments will be deleted. This cannot be undone.",
      ) &&
      window.confirm(
        "Final confirm: permanently erase all Cashora data on this device?",
      );
    if (!sure) return;
    turnOffReminder().catch(() => {});
    resetAll();
    router.replace("/app/onboarding");
  }

  return (
    <div>
      <PageHero
        title={name || "Profile"}
        sub={
          habits.trackingSince
            ? `Tracking since ${formatLongDate(habits.trackingSince)}`
            : "Your details and settings"
        }
        stats={[
          {
            label: "Streak",
            value: `${habits.streak} ${habits.streak === 1 ? "day" : "days"}`,
          },
          { label: "Days tracked", value: String(life.daysTracked) },
          { label: "Entries", value: String(life.logs) },
        ]}
      />

      <div className="stagger space-y-4">
        <DailyReminderCard />

        <Surface className="px-5 pt-5">
          <SectionHead title="Your details" />
          <Rows>
            <Row
              label="Name"
              value={name || "Add your name"}
              onClick={() => setSheet("details")}
            />
            <Row
              label="Allowance"
              value={RHYTHMS[prefs.allowanceRhythm ?? "daily"]}
              onClick={() => setSheet("details")}
            />
            <Row
              label={
                today.hasDay ? "Starting cash today" : "Usual starting cash"
              }
              value={formatPeso(startingCash)}
              onClick={() => setSheet("details")}
            />
          </Rows>
        </Surface>

        <Surface>
          <SectionHead title="Evening cash check" />
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span className="text-sm text-[var(--color-deep)]/75">
              A card on Home that asks if you logged everything.
            </span>
            <input
              type="checkbox"
              role="switch"
              className="switch"
              checked={prefs.dailyCheckEnabled}
              onChange={(e) =>
                updatePrefs({ dailyCheckEnabled: e.target.checked })
              }
            />
          </label>
          {prefs.dailyCheckEnabled && (
            <label className="mt-4 flex items-center justify-between gap-4">
              <span className="font-medium">Show it from</span>
              <input
                type="time"
                value={prefs.dailyCheckTime}
                onChange={(e) =>
                  e.target.value &&
                  updatePrefs({ dailyCheckTime: e.target.value })
                }
                className="field !w-36 cursor-pointer"
              />
            </label>
          )}
        </Surface>

        <Surface className="px-5 pt-5">
          <SectionHead title="Your totals" />
          <Rows>
            <Row
              label="Saved this month"
              value={formatPeso(habits.monthSaved)}
            />
            <Row
              label="Saved since you started"
              value={formatPeso(life.saved)}
            />
            <Row
              label="Spent since you started"
              value={formatPeso(life.spent)}
            />
            <Row
              label="Saved out of cash used"
              value={`${habits.saveRatio}%`}
            />
          </Rows>
        </Surface>

        <Surface className="px-5 pt-5">
          <SectionHead title="Help and data" />
          <Rows>
            <Row label="Export a backup" onClick={exportData} />
            <Row label="Your data" onClick={() => setSheet("privacy")} />
            <Row label="Questions" onClick={() => setSheet("faq")} />
            <Row
              label="Add to Home Screen"
              onClick={() => setSheet("install")}
            />
            <Row label="About Cashora" onClick={() => setSheet("about")} />
          </Rows>
        </Surface>

        <button
          type="button"
          onClick={confirmReset}
          className="min-h-12 w-full cursor-pointer rounded-2xl bg-white font-semibold text-red-700"
        >
          Reset all data
        </button>

        <p className="text-center text-[13px] text-[var(--color-deep)]/75">
          {PRODUCT.sticky}
        </p>
      </div>

      <Modal
        open={sheet !== null}
        title={sheet ? SHEETS[sheet] : ""}
        onClose={() => setSheet(null)}
      >
        {sheet === "details" && (
          <DetailsForm
            startingCash={startingCash}
            onDone={() => setSheet(null)}
          />
        )}
        {sheet === "install" && (
          <ol className="space-y-3">
            {COPY.installSteps.map((step, i) => (
              <li key={step} className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[image:var(--grad-blue)] text-sm font-bold text-white">
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        )}
        {sheet === "faq" && (
          <div className="divide-y divide-[var(--color-mist)]">
            {FAQ_ITEMS.map((item) => (
              <details key={item.q} className="group py-3">
                <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 font-medium">
                  {item.q}
                  <span aria-hidden className="text-xl group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="pt-2 text-sm leading-relaxed text-[var(--color-deep)]/80">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        )}
        {sheet === "privacy" && (
          <div className="space-y-3 text-[15px] leading-relaxed">
            <p>
              Your name, cash logs, goals and payments stay on{" "}
              <strong>this device</strong>. There is no account and nothing is
              synced.
            </p>
            <p>
              If you turn on the morning reminder, Cashora also stores this
              device&apos;s notification address online so it can reach you.
              Turning it off deletes that.
            </p>
            <p>
              Deleting the app or clearing your browser&apos;s data erases your
              entries, so export a backup first.
            </p>
          </div>
        )}
        {sheet === "about" && (
          <div className="space-y-3 text-[15px] leading-relaxed">
            <p>{PRODUCT.about}</p>
            <p>{PRODUCT.disclaimer}</p>
          </div>
        )}
      </Modal>
    </div>
  );
}

function Rows({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y divide-[var(--color-mist)] border-t border-[var(--color-mist)]">
      {children}
    </div>
  );
}

/** A settings line. It only looks tappable when it does something. */
function Row({
  label,
  value,
  onClick,
}: {
  label: string;
  value?: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <span className="shrink-0">{label}</span>
      <span className="flex min-w-0 items-center gap-2">
        {value && (
          <span
            className={`truncate tabular-nums ${
              onClick ? "text-[var(--color-deep)]/75" : "font-semibold"
            }`}
          >
            {value}
          </span>
        )}
        {onClick && (
          <svg
            width="8"
            height="14"
            viewBox="0 0 8 14"
            fill="none"
            stroke="#7d95a9"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0"
            aria-hidden
          >
            <path d="M1 1l6 6-6 6" />
          </svg>
        )}
      </span>
    </>
  );
  const className =
    "flex min-h-[3.25rem] w-full items-center justify-between gap-4 py-2 text-left text-[15px]";
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={`${className} cursor-pointer`}
    >
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
}

function DetailsForm({
  startingCash,
  onDone,
}: {
  startingCash: number;
  onDone: () => void;
}) {
  const { state, today, updatePrefs, setDefaultStartingCash } = useCashora();
  const [name, setName] = useState(state.prefs.name);
  const [rhythm, setRhythm] = useState<Rhythm>(
    state.prefs.allowanceRhythm ?? "daily",
  );
  const [cash, setCash] = useState(String(startingCash));
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amount = parsePeso(cash);
    if (amount === null) return setError("Enter an amount greater than 0.");
    const committed = roundCents(today.spent + today.saved);
    if (amount !== startingCash && today.hasDay && amount < committed) {
      return setError(
        `You already logged ${formatPeso(committed)} in spending and savings today. Enter that or more, or fix those entries in History.`,
      );
    }
    updatePrefs({ name: name.trim(), allowanceRhythm: rhythm });
    if (amount !== startingCash) setDefaultStartingCash(amount);
    onDone();
  }

  const label = "mb-1 block text-sm font-medium";
  return (
    <form
      onSubmit={handleSubmit}
      onChange={() => setError("")}
      className="space-y-4"
      noValidate
    >
      <label className="block">
        <span className={label}>Display name</span>
        <input
          className="field"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your name"
        />
      </label>
      <label className="block">
        <span className={label}>Allowance rhythm</span>
        <select
          className="field cursor-pointer"
          value={rhythm}
          onChange={(e) => setRhythm(e.target.value as Rhythm)}
        >
          {Object.entries(RHYTHMS).map(([value, text]) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={label}>Starting cash (₱)</span>
        <input
          className="field"
          inputMode="decimal"
          value={cash}
          onChange={(e) => setCash(e.target.value)}
        />
        <span className="mt-1 block text-[13px] text-[var(--color-deep)]/75">
          {today.hasDay
            ? "Updates today, and is saved for new days"
            : "Saved for new days"}
        </span>
      </label>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="btn-save min-h-12 w-full cursor-pointer rounded-xl font-semibold text-white"
      >
        Save
      </button>
    </form>
  );
}
