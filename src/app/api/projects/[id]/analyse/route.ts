import { getDb } from "@/db";
import { withUser } from "@/lib/api";
import { analyseProject } from "@/lib/projects";

export const maxDuration = 120;

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withUser(async (userId) => {
    await analyseProject(getDb(), userId, (await params).id);
    return { ok: true };
  });
}
