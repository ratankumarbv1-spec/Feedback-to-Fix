import { getDb } from "@/db";
import { withUser } from "@/lib/api";
import { retestProject } from "@/lib/projects";

export const maxDuration = 120;

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withUser(async (userId) => ({ score: await retestProject(getDb(), userId, (await params).id) }));
}
