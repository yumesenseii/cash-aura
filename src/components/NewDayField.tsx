"use client";

/** Shown when an entry is being saved on a day that has no starting cash. */
export function NewDayField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block rounded-2xl bg-[var(--color-mist)]/60 p-3">
      <span className="block text-sm font-semibold text-[var(--color-deep)]">
        It&apos;s a new day. How much cash did you start with? (₱)
      </span>
      <input
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="e.g. 500"
        className="mt-2 w-full rounded-2xl border border-[var(--color-deep)]/15 bg-[var(--color-cream)] px-4 py-3 text-lg font-semibold text-[var(--color-deep)] outline-none focus:border-[var(--color-soft)]"
      />
    </label>
  );
}
