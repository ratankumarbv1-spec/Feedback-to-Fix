import { z } from "zod";
import { getDb } from "@/db";
import { withUser } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { moveReview } from "@/lib/projects";

const bodySchema = z.object({ review: z.number().int().min(1).max(1000), problemId: z.string() });

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return withUser(async (userId) => {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new AppError("Choose a problem to move it to.");
    await moveReview(getDb(), userId, (await params).id, body.data.review, body.data.problemId);
    return { ok: true };
  });
}
