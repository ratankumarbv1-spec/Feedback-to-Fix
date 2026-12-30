import { getUser } from "./auth";
import { AppError } from "./errors";

// Wraps an API route: checks who is signed in, and turns errors into safe messages.
export async function withUser(run: (userId: string) => Promise<unknown>): Promise<Response> {
  try {
    const user = await getUser();
    if (!user) throw new AppError("Please sign in again.", 401);
    return Response.json(await run(user.id));
  } catch (error) {
    if (error instanceof AppError) return Response.json({ error: error.message }, { status: error.status });
    console.error("Request failed:", error);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
