/** The small calendar square beside a payment. Brown means due soon. */
export function DateChip({
  dayId,
  urgent,
}: {
  dayId: string;
  urgent: boolean;
}) {
  const date = new Date(`${dayId}T12:00:00`);
  return (
    <span
      className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl leading-none text-white"
      style={{
        background: urgent ? "var(--grad-brown)" : "var(--grad-blue)",
      }}
    >
      <span className="text-[13px]">
        {date.toLocaleDateString("en-PH", { month: "short" })}
      </span>
      <span className="mt-1 text-xl font-bold tabular-nums">
        {date.getDate()}
      </span>
    </span>
  );
}
