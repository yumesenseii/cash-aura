import { openPayments } from "./payments";
import type { Payment } from "./types";

export type ReminderStatus =
  | "on"
  | "off"
  /** Notifications were refused in the phone's settings. */
  | "blocked"
  /** iPhones allow them only from the Home Screen app. */
  | "install"
  | "unsupported";

function isAppleTouchDevice(): boolean {
  return (
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager.getSubscription()) ?? null;
}

export async function reminderStatus(): Promise<ReminderStatus> {
  const supported =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;
  if (!supported) return isAppleTouchDevice() ? "install" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted") return "off";
  return (await currentSubscription()) ? "on" : "off";
}

function decodeKey(key: string): Uint8Array<ArrayBuffer> {
  const base64 = key.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64.padEnd(Math.ceil(key.length / 4) * 4, "="));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

/** Call straight from a tap: phones only ask for permission then. */
export async function turnOnReminder(): Promise<ReminderStatus> {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return permission === "denied" ? "blocked" : "off";
  }
  await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none",
  });
  const registration = await navigator.serviceWorker.ready;
  await (await registration.pushManager.getSubscription())?.unsubscribe();

  const response = await fetch("/api/push/key");
  if (!response.ok) throw new Error("Reminder key unavailable");
  const { key } = (await response.json()) as { key: string };
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: decodeKey(key),
  });
  const saved = await fetch("/api/push/subscription", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(subscription),
  }).catch(() => null);
  if (!saved?.ok) {
    await subscription.unsubscribe();
    throw new Error("Reminder not saved");
  }
  return "on";
}

export async function turnOffReminder(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  const subscription = await currentSubscription();
  if (!subscription) return;
  await fetch("/api/push/subscription", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ endpoint: subscription.endpoint }),
  }).catch(() => null);
  await subscription.unsubscribe();
}

/** Lets the reminder name what is due, without sending it anywhere. */
export async function shareDuePayments(payments: Payment[]): Promise<void> {
  if (!("caches" in window)) return;
  try {
    const cache = await caches.open("cashora-reminders");
    const due = openPayments(payments)
      .slice(0, 20)
      .map(({ name, dueDate }) => ({ name, dueDate }));
    await cache.put("/due-payments", Response.json(due));
  } catch {
    // The reminder still arrives, only without the payment's name.
  }
}
