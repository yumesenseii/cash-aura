import { manilaClock, morningMessage } from "@/lib/push/rules";
import { claimDay, sendToEveryone } from "@/lib/push/server";

export const dynamic = "force-dynamic";

/**
 * Vercel calls this once a day, from 8:00 to 8:59 in the Philippines (see
 * vercel.json). Calling it at another time, or twice, does nothing.
 */
export async function GET() {
  const { day, hour } = manilaClock(new Date());
  if (hour !== 8 && hour !== 9)
    return Response.json({ skipped: "not morning" });
  if (!(await claimDay(day))) return Response.json({ skipped: "already sent" });
  const totals = await sendToEveryone(morningMessage(day));
  console.log("Daily reminder", day, totals);
  return Response.json({ ok: true });
}
