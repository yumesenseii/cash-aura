import { addDays, openPayments } from "./payments";
import type { Payment } from "./types";
import { formatPeso } from "./utils";

function escapeText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/([;,])/g, "\\$1").replace(/\r?\n/g, "\\n");
}

/** Calendar files allow at most 75 bytes per line. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let part = "";
  for (const char of line) {
    if (encoder.encode(part + char).length > 73) {
      parts.push(part);
      part = "";
    }
    part += char;
  }
  parts.push(part);
  return parts.join("\r\n ");
}

function repeatRule(payment: Payment): string[] {
  if (payment.repeat === "none") return [];
  const count = payment.paymentsLeft ? `;COUNT=${payment.paymentsLeft}` : "";
  if (payment.repeat === "weekly") return [`RRULE:FREQ=WEEKLY${count}`];
  // For the 29th to 31st, use the last matching day so no month is skipped.
  const days =
    payment.dueDay <= 28
      ? `BYMONTHDAY=${payment.dueDay}`
      : `BYMONTHDAY=${Array.from({ length: payment.dueDay - 27 }, (_, i) => 28 + i).join(",")};BYSETPOS=-1`;
  return [`RRULE:FREQ=MONTHLY;${days}${count}`];
}

/** A calendar file with an alert 3 days before and on the due date, at 9 AM. */
export function buildPaymentCalendar(
  payments: Payment[],
  now = new Date()
): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, "");
  const compact = (dayId: string) => dayId.replace(/-/g, "");
  const events = openPayments(payments).flatMap((p) => {
    const title = escapeText(`Pay ${p.name}: ${formatPeso(p.amount)}`);
    const alarm = (trigger: string) => [
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${title}`,
      `TRIGGER:${trigger}`,
      "END:VALARM",
    ];
    return [
      "BEGIN:VEVENT",
      `UID:${p.id}@cashora`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(p.dueDate)}`,
      `DTEND;VALUE=DATE:${compact(addDays(p.dueDate, 1))}`,
      `SUMMARY:${title}`,
      ...(p.note ? [`DESCRIPTION:${escapeText(p.note)}`] : []),
      ...repeatRule(p),
      ...alarm("-P2DT15H"),
      ...alarm("PT9H"),
      "END:VEVENT",
    ];
  });
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Cashora//Payments//EN",
      ...events,
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}

/** Opens the share sheet where it is supported, otherwise downloads the file. */
export async function sendPaymentsToCalendar(payments: Payment[]) {
  const file = new File(
    [buildPaymentCalendar(payments)],
    "cashora-payments.ics",
    { type: "text/calendar" }
  );
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
