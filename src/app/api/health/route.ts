import { getDb } from "@/db";
import { projects } from "@/db/schema";

export const dynamic = "force-dynamic";

// Open /api/health to see whether the app can reach its database and tables.
export async function GET() {
  try {
    await getDb().select({ id: projects.id }).from(projects).limit(1);
    return Response.json({ ok: true });
  } catch (error) {
    // Details go to the server log only, never to the visitor.
    console.error("Health check failed:", error);
    return Response.json({ ok: false }, { status: 503 });
  }
}
