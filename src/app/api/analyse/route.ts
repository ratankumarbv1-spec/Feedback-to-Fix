import { z } from "zod";
import { analyseFeedback } from "@/lib/analyse";
import { AppError } from "@/lib/errors";
import { toReviews } from "@/lib/reviews";

export const maxDuration = 120;

const bodySchema = z.object({ reviews: z.array(z.string()) });

export async function POST(request: Request) {
  // Until sign-in exists, a public version would let anyone use up the free AI limit.
  if (process.env.VERCEL) {
    return Response.json({ error: "Analysis opens on the live site once sign-in is ready." }, { status: 403 });
  }

  try {
    const body = bodySchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new AppError("Add at least one review to start.");
    // Check again here, because the browser's own checks can be skipped.
    return Response.json(await analyseFeedback(toReviews(body.data.reviews)));
  } catch (error) {
    if (error instanceof AppError) return Response.json({ error: error.message }, { status: error.status });
    console.error("Analysis failed:", error);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
