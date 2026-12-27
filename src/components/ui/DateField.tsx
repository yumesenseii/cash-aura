"use client";

/** A date box that says what to do while it is empty, which iPhones don't. */
export function DateField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <span className="relative block">
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`field cursor-pointer ${value ? "" : "date-empty"}`}
      />
      {!value && (
        <span aria-hidden className="date-hint">
          Pick a date
        </span>
      )}
    </span>
  );
}
