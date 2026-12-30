import { getDb } from "@/db";
import { withUser } from "@/lib/api";
import { deleteProject } from "@/lib/projects";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withUser(async (userId) => {
    await deleteProject(getDb(), userId, (await params).id);
    return { ok: true };
  });
}
