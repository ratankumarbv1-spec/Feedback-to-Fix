import { z } from "zod";
import { getDb } from "@/db";
import { withUser } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { createProject } from "@/lib/projects";
import { toReviews } from "@/lib/reviews";

const bodySchema = z.object({ name: z.string(), reviews: z.array(z.string()) });

export async function POST(request: Request) {
  return withUser(async (userId) => {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new AppError("Add a project name and at least one review.");
    // Checked again here, because the browser's own checks can be skipped.
    return { id: await createProject(getDb(), userId, body.data.name, toReviews(body.data.reviews)) };
  });
}
