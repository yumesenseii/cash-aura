"use client";

import { useEffect, useState } from "react";
import { SectionHead, Surface } from "@/components/ui/Surface";
import {
  reminderStatus,
  turnOffReminder,
  turnOnReminder,
  type ReminderStatus,
} from "@/lib/reminders";

const HELP: Record<Exclude<ReminderStatus, "on" | "off">, string> = {
  install:
    "iPhones only allow this from the Home Screen app. Open this page in Safari, tap Share, then Add to Home Screen. Open Cashora from the new icon and turn it on there.",
  blocked:
    "Notifications for Cashora are blocked on this device. Allow them in your device's settings, then come back here.",
  unsupported: "This browser can't show notifications.",
};

export function DailyReminderCard() {
  const [status, setStatus] = useState<ReminderStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const check = () => {
      reminderStatus()
        .then((next) => active && setStatus(next))
        .catch(() => active && setStatus("unsupported"));
    };
    check();
    // The answer can change in the phone's settings while the app is open.
    document.addEventListener("visibilitychange", check);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  async function toggle(on: boolean) {
    setBusy(true);
    setError("");
    try {
      if (on) setStatus(await turnOnReminder());
      else {
        await turnOffReminder();
        setStatus("off");
      }
    } catch {
      setError("That didn't work. Check your connection and try again.");
    }
    setBusy(false);
  }

  const canToggle = status === "on" || status === "off";

  return (
    <Surface>
      <SectionHead title="Reminders" />
      <label className="flex cursor-pointer items-center justify-between gap-4">
        <span className="min-w-0">
          <span className="block font-medium">Every morning at 8</span>
          <span className="block text-sm text-[var(--color-deep)]/75">
            A notification to track your cash, even when Cashora is closed. It
            arrives between 8:00 and 8:59.
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          className="switch"
          checked={status === "on"}
          disabled={!canToggle || busy}
          onChange={(e) => toggle(e.target.checked)}
        />
      </label>
      <p role="status" className="text-sm">
        {busy && <span className="mt-3 block">One moment…</span>}
        {status && !canToggle && (
          <span className="mt-3 block rounded-xl bg-[var(--color-tan)] px-4 py-3 text-[#4f2f1a]">
            {HELP[status as keyof typeof HELP]}
          </span>
        )}
        {error && <span className="mt-3 block text-red-700">{error}</span>}
      </p>
    </Surface>
  );
}
