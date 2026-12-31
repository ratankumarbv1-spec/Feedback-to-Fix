import { getDb } from "@/db";
import { withUser } from "@/lib/api";
import { AppError } from "@/lib/errors";
import { checkFiles, extractReviews } from "@/lib/extract";
import { useDailyRun as countDailyRun } from "@/lib/projects";

export const maxDuration = 120;

// Files are read and then forgotten. They are never saved.
export async function POST(request: Request) {
  return withUser(async (userId) => {
    const form = await request.formData().catch(() => null);
    const uploads = form?.getAll("files").filter((item): item is File => item instanceof File) ?? [];
    if (uploads.length === 0) throw new AppError("Choose a file first.");
    const files = checkFiles(await Promise.all(uploads.map(async (file) => new Uint8Array(await file.arrayBuffer()))));
    await countDailyRun(getDb(), userId);
    return { reviews: await extractReviews(files) };
  });
}
