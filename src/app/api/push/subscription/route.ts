import { isPushEndpoint, parseSubscription } from "@/lib/push/rules";
import { removeSubscription, saveSubscription, send } from "@/lib/push/server";

async function readBody(request: Request): Promise<unknown> {
  const text = await request.text();
  if (text.length > 4000) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Turns reminders on for one phone and sends it a first notification. */
export async function POST(request: Request) {
  const subscription = parseSubscription(await readBody(request));
  if (!subscription) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const result = await send(subscription, {
    title: "Daily reminder is on",
    body: "Cashora will remind you every morning at 8.",
  });
  if (result !== "sent") {
    return Response.json({ error: result }, { status: 502 });
  }
  await saveSubscription(subscription);
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const body = (await readBody(request)) as { endpoint?: unknown } | null;
  if (!isPushEndpoint(body?.endpoint)) {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  await removeSubscription(body.endpoint);
  return Response.json({ ok: true });
}
