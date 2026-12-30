import { and, asc, count, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "../db/index.ts";
import { aiUsage, problems, projects, quotes, reviews } from "../db/schema.ts";
import { analyseFeedback } from "./analyse.ts";
import { AppError } from "./errors.ts";
import { countMentions, rankProblems, type Analysis, type Problem } from "./problems.ts";
import type { Review } from "./reviews.ts";

export const DAILY_RUNS = 10;

export type SavedProblem = Problem & { id: string };

// Authorization: what may this user see? Every function here takes the signed-in user's id
// and only touches projects they own. Someone else's project looks the same as a missing one.
const ownedBy = (userId: string, projectId: string) => and(eq(projects.id, projectId), eq(projects.userId, userId));
const isId = (id: string) => z.uuid().safeParse(id).success;
const notFound = () => new AppError("Project not found.", 404);

export async function createProject(db: Db, userId: string, name: string, list: Review[]): Promise<string> {
  const cleanName = name.trim();
  if (!cleanName) throw new AppError("Give your project a name.");
  if (cleanName.length > 80) throw new AppError("Please keep the project name under 80 characters.");

  // A transaction saves everything or nothing, so a project never ends up with half its reviews.
  return db.transaction(async (tx) => {
    const [project] = await tx.insert(projects).values({ userId, name: cleanName }).returning({ id: projects.id });
    await tx.insert(reviews).values(list.map((r) => ({ projectId: project.id, ...r })));
    return project.id;
  });
}

export async function listProjects(db: Db, userId: string) {
  return db
    .select({ id: projects.id, name: projects.name, status: projects.status, createdAt: projects.createdAt, reviews: count(reviews.id) })
    .from(projects)
    .leftJoin(reviews, eq(reviews.projectId, projects.id))
    .where(eq(projects.userId, userId))
    .groupBy(projects.id)
    .orderBy(desc(projects.createdAt));
}

export async function getProject(db: Db, userId: string, projectId: string) {
  if (!isId(projectId)) return null;
  const [project] = await db.select().from(projects).where(ownedBy(userId, projectId));
  if (!project) return null;

  const reviewRows = await db.select().from(reviews).where(eq(reviews.projectId, projectId)).orderBy(asc(reviews.number));
  const problemRows = await db.select().from(problems).where(eq(problems.projectId, projectId)).orderBy(asc(problems.title));
  const quoteRows = problemRows.length === 0 ? [] : await db
    .select({ problemId: quotes.problemId, review: reviews.number, text: quotes.text })
    .from(quotes)
    .innerJoin(reviews, eq(reviews.id, quotes.reviewId))
    .where(inArray(quotes.problemId, problemRows.map((p) => p.id)))
    .orderBy(asc(reviews.number));

  const savedProblems = problemRows.map(({ id, title, summary, kind, severity }): SavedProblem => {
    const own = quoteRows.filter((q) => q.problemId === id).map(({ review, text }) => ({ review, text }));
    return { id, title, summary, kind, severity, quotes: own, mentions: countMentions(own) };
  });
  const grouped = new Set(quoteRows.map((q) => q.review));

  return {
    ...project,
    reviews: reviewRows.map(({ number, text }): Review => ({ number, text })),
    problems: rankProblems(savedProblems),
    ungrouped: reviewRows.map((r) => r.number).filter((n) => !grouped.has(n)),
  };
}

export async function deleteProject(db: Db, userId: string, projectId: string): Promise<void> {
  if (!isId(projectId)) throw notFound();
  const deleted = await db.delete(projects).where(ownedBy(userId, projectId)).returning({ id: projects.id });
  if (deleted.length === 0) throw notFound();
}

// Runs the AI on a saved project. The reviews are already in the database, so a failure never loses them.
export async function analyseProject(db: Db, userId: string, projectId: string, analyse = analyseFeedback): Promise<void> {
  const project = await getProject(db, userId, projectId);
  if (!project) throw notFound();
  if (project.status === "analysed") throw new AppError("This project is already analysed.", 409);

  try {
    await useDailyRun(db, userId);
    await saveAnalysis(db, projectId, await analyse(project.reviews));
  } catch (error) {
    const message = error instanceof AppError
      ? error.message
      : "Something went wrong during the analysis. Your reviews are saved, so you can try again.";
    await db.update(projects).set({ status: "failed", lastError: message })
      .where(and(ownedBy(userId, projectId), sql`${projects.status} <> 'analysed'`));
    throw error;
  }
}

async function saveAnalysis(db: Db, projectId: string, analysis: Analysis): Promise<void> {
  await db.transaction(async (tx) => {
    // Lock the project, so two analyses finishing together can't both save their results.
    const [project] = await tx.select({ status: projects.status }).from(projects).where(eq(projects.id, projectId)).for("update");
    if (!project || project.status === "analysed") return;

    const rows = await tx.select({ id: reviews.id, number: reviews.number }).from(reviews).where(eq(reviews.projectId, projectId));
    const idOf = new Map(rows.map((r) => [r.number, r.id]));

    for (const { title, summary, kind, severity, quotes: found } of analysis.problems) {
      const [problem] = await tx.insert(problems).values({ projectId, title, summary, kind, severity }).returning({ id: problems.id });
      await tx.insert(quotes).values(found.map((q) => ({ problemId: problem.id, reviewId: idOf.get(q.review)!, text: q.text })));
    }
    await tx.update(projects)
      .set({ status: "analysed", lastError: null, removedQuotes: analysis.removedQuotes.length })
      .where(eq(projects.id, projectId));
  });
}

// Adds one to today's count, unless the user has reached the limit. One statement, so it can't be raced.
async function useDailyRun(db: Db, userId: string): Promise<void> {
  const rows = await db.insert(aiUsage)
    .values({ userId, day: sql`current_date`, runs: 1 })
    .onConflictDoUpdate({
      target: [aiUsage.userId, aiUsage.day],
      set: { runs: sql`${aiUsage.runs} + 1` },
      setWhere: lt(aiUsage.runs, DAILY_RUNS),
    })
    .returning({ runs: aiUsage.runs });
  if (rows.length === 0) {
    throw new AppError(`You've used all ${DAILY_RUNS} analyses for today. Your reviews are saved, so please try again tomorrow.`, 429);
  }
}
