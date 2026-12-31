import { z } from "zod";
import { getDb } from "@/db";
import { withUser } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { deleteProject, renameProject } from "@/lib/projects";

const bodySchema = z.object({ name: z.string() });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withUser(async (userId) => {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new AppError("Give your project a name.");
    await renameProject(getDb(), userId, (await params).id, body.data.name);
    return { ok: true };
  });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withUser(async (userId) => {
    await deleteProject(getDb(), userId, (await params).id);
    return { ok: true };
  });
}
