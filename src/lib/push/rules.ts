import type { PushSubscription } from "web-push";

/** The services phones and browsers use to deliver notifications. */
const PUSH_HOSTS = [
  "push.apple.com",
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "notify.windows.com",
];

/** Only real push services, so the server can't be pointed anywhere else. */
export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 1000) return false;
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.port &&
      PUSH_HOSTS.some(
        (h) => url.hostname === h || url.hostname.endsWith(`.${h}`),
      )
    );
  } catch {
    return false;
  }
}

/** Keeps the address and keys only. Null when it isn't a subscription. */
export function parseSubscription(body: unknown): PushSubscription | null {
  if (!body || typeof body !== "object") return null;
  const { endpoint, keys } = body as Record<string, unknown>;
  if (!isPushEndpoint(endpoint) || !keys || typeof keys !== "object") {
    return null;
  }
  const { p256dh, auth } = keys as Record<string, unknown>;
  const isKey = (key: unknown): key is string =>
    typeof key === "string" && /^[\w-]{16,120}={0,2}$/.test(key);
  if (!isKey(p256dh) || !isKey(auth)) return null;
  return { endpoint, keys: { p256dh, auth } };
}

/** The day and hour in the Philippines, which is always UTC+8. */
export function manilaClock(now: Date): { day: string; hour: number } {
  const local = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return { day: local.toISOString().slice(0, 10), hour: local.getUTCHours() };
}

const MORNING_LINES = [
  "Set your starting cash for today.",
  "Magkano ang cash mo ngayon? Log it before you spend.",
  "Save a little first, then spend the rest.",
  "Start today's log so no ₱20 goes missing.",
];

export type PushMessage = { title: string; body: string };

export function morningMessage(day: string): PushMessage {
  const dayNumber = Math.floor(Date.parse(day) / 86_400_000);
  return {
    title: "Good morning! Time to track your cash",
    body: MORNING_LINES[dayNumber % MORNING_LINES.length],
  };
}
