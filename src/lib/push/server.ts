import { createHash } from "node:crypto";
import { del, get, list, put } from "@vercel/blob";
import {
  generateVAPIDKeys,
  sendNotification,
  type PushSubscription,
  type VapidKeys,
} from "web-push";
import type { PushMessage } from "./rules";

/**
 * Private storage for reminders. It holds this app's signing keys and the
 * notification addresses of phones that asked for reminders. Never cash data.
 */
const KEYS_PATH = "push/keys.json";
const SUBS_PREFIX = "push/subscriptions/";
const SENT_PREFIX = "push/sent/";
const CONTACT = "https://cash-aura-mu.vercel.app";

async function readJson<T>(path: string): Promise<T | null> {
  const file = await get(path, { access: "private", useCache: false });
  if (!file || file.statusCode !== 200) return null;
  return (await new Response(file.stream).json()) as T;
}

function writeJson(path: string, value: unknown, allowOverwrite: boolean) {
  return put(path, JSON.stringify(value), {
    access: "private",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite,
  });
}

let keys: VapidKeys | null = null;

/** Made once, the first time someone turns reminders on. */
async function getKeys(): Promise<VapidKeys> {
  keys ??= await readJson<VapidKeys>(KEYS_PATH);
  if (keys) return keys;
  const fresh = generateVAPIDKeys();
  try {
    await writeJson(KEYS_PATH, fresh, false);
    keys = fresh;
  } catch (error) {
    // Another request may have made them a moment earlier.
    keys = await readJson<VapidKeys>(KEYS_PATH);
    if (!keys) throw error;
  }
  return keys;
}

export async function getPublicKey(): Promise<string> {
  return (await getKeys()).publicKey;
}

function subscriptionPath(endpoint: string): string {
  const id = createHash("sha256").update(endpoint).digest("hex");
  return `${SUBS_PREFIX}${id}.json`;
}

export async function saveSubscription(subscription: PushSubscription) {
  await writeJson(subscriptionPath(subscription.endpoint), subscription, true);
}

export async function removeSubscription(endpoint: string) {
  await del(subscriptionPath(endpoint));
}

/** "gone" means the phone no longer accepts notifications from Cashora. */
export async function send(
  subscription: PushSubscription,
  message: PushMessage,
): Promise<"sent" | "gone" | "failed"> {
  const { publicKey, privateKey } = await getKeys();
  try {
    await sendNotification(subscription, JSON.stringify(message), {
      vapidDetails: { subject: CONTACT, publicKey, privateKey },
      TTL: 6 * 60 * 60,
      urgency: "high",
      timeout: 10_000,
    });
    return "sent";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) return "gone";
    console.error("Reminder not delivered", status ?? error);
    return "failed";
  }
}

/** True for the first call of the day only, so nobody is reminded twice. */
export async function claimDay(day: string): Promise<boolean> {
  try {
    await writeJson(`${SENT_PREFIX}${day}.json`, { day }, false);
  } catch (error) {
    if (await readJson(`${SENT_PREFIX}${day}.json`)) return false;
    throw error;
  }
  const { blobs } = await list({ prefix: SENT_PREFIX });
  const old = blobs.filter((b) => !b.pathname.endsWith(`${day}.json`));
  if (old.length) await del(old.map((b) => b.url));
  return true;
}

export async function sendToEveryone(message: PushMessage) {
  const totals = { sent: 0, gone: 0, failed: 0 };
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: SUBS_PREFIX, cursor, limit: 100 });
    await Promise.all(
      page.blobs.map(async ({ pathname }) => {
        const subscription = await readJson<PushSubscription>(pathname);
        if (!subscription) return;
        const result = await send(subscription, message);
        totals[result] += 1;
        if (result === "gone") await del(pathname);
      }),
    );
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return totals;
}
