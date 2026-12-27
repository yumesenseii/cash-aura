import { getPublicKey } from "@/lib/push/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return Response.json(
      { key: await getPublicKey() },
      { headers: { "Cache-Control": "public, s-maxage=86400" } },
    );
  } catch (error) {
    console.error("Reminder key unavailable", error);
    return Response.json({ error: "unavailable" }, { status: 503 });
  }
}
