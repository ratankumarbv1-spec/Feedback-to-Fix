import { and, asc, count, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "../db/index.ts";
import { aiUsage, corrections, problems, projects, quotes, reviews } from "../db/schema.ts";
import { analyseFeedback, sortIntoGroups } from "./analyse.ts";
import { AppError } from "./errors.ts";
import { countMentions, orderProblems, type Analysis, type SavedProblem } from "./problems.ts";
import type { Review } from "./reviews.ts";

export const DAILY_RUNS = 10;
export const MAX_PROJECTS = 50;

// Authorization: what may this user see? Every function here takes the signed-in user's id
// and only touches projects they own. Someone else's project looks the same as a missing one.
const ownedBy = (userId: string, projectId: string) => and(eq(projects.id, projectId), eq(projects.userId, userId));
const isId = (id: string) => z.uuid().safeParse(id).success;
const notFound = () => new AppError("Project not found.", 404);

function checkName(name: string): string {
  const clean = name.replace(/\s+/g, " ").trim();
  if (!clean) throw new AppError("Give your project a name.");
  if (clean.length > 80) throw new AppError("Please keep the project name under 80 characters.");
  return clean;
}

export async function createProject(db: Db, userId: string, name: string, list: Review[]): Promise<string> {
  const cleanName = checkName(name);

  const [{ total }] = await db.select({ total: count() }).from(projects).where(eq(projects.userId, userId));
  if (total >= MAX_PROJECTS) throw new AppError(`You have ${MAX_PROJECTS} projects, which is the limit. Delete one to add another.`);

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
  const correctionRows = await db
    .select({ review: reviews.number, text: reviews.text, from: corrections.fromTitle, correct: corrections.correctTitle, retest: corrections.retestTitle })
    .from(corrections)
    .innerJoin(reviews, eq(reviews.id, corrections.reviewId))
    .where(eq(corrections.projectId, projectId))
    .orderBy(asc(reviews.number));

  return {
    ...project,
    reviews: reviewRows.map(({ number, text }): Review => ({ number, text })),
    problems: orderProblems(savedProblems),
    corrections: correctionRows,
    ungrouped: reviewRows.map((r) => r.number).filter((n) => !grouped.has(n)),
  };
}

export async function renameProject(db: Db, userId: string, projectId: string, name: string): Promise<void> {
  const cleanName = checkName(name);
  if (!isId(projectId)) throw notFound();
  const renamed = await db.update(projects).set({ name: cleanName }).where(ownedBy(userId, projectId)).returning({ id: projects.id });
  if (renamed.length === 0) throw notFound();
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
export async function useDailyRun(db: Db, userId: string): Promise<void> {
  const rows = await db.insert(aiUsage)
    .values({ userId, day: sql`current_date`, runs: 1 })
    .onConflictDoUpdate({
      target: [aiUsage.userId, aiUsage.day],
      set: { runs: sql`${aiUsage.runs} + 1` },
      setWhere: lt(aiUsage.runs, DAILY_RUNS),
    })
    .returning({ runs: aiUsage.runs });
  if (rows.length === 0) {
    throw new AppError(`You've used all ${DAILY_RUNS} AI runs for today. Your work is safe, so please try again tomorrow.`, 429);
  }
}

// Moves a review to the right problem, and keeps the correction as a test case for the AI.
export async function moveReview(db: Db, userId: string, projectId: string, reviewNumber: number, toProblemId: string): Promise<void> {
  if (!isId(projectId)) throw notFound();
  if (!isId(toProblemId)) throw new AppError("Choose a problem to move it to.");

  await db.transaction(async (tx) => {
    // Lock the project, so two moves at the same moment can't clash.
    const [project] = await tx.select({ id: projects.id }).from(projects).where(ownedBy(userId, projectId)).for("update");
    if (!project) throw notFound();

    const [target] = await tx.select().from(problems).where(and(eq(problems.id, toProblemId), eq(problems.projectId, projectId)));
    const [review] = await tx.select().from(reviews).where(and(eq(reviews.number, reviewNumber), eq(reviews.projectId, projectId)));
    if (!target || !review) throw new AppError("That review or problem no longer exists. Refresh the page.", 404);

    const [current] = await tx
      .select({ quoteId: quotes.id, problemId: problems.id, title: problems.title })
      .from(quotes)
      .innerJoin(problems, eq(problems.id, quotes.problemId))
      .where(eq(quotes.reviewId, review.id));
    if (current?.problemId === target.id) return;

    if (current) await tx.update(quotes).set({ problemId: target.id }).where(eq(quotes.id, current.quoteId));
    else await tx.insert(quotes).values({ problemId: target.id, reviewId: review.id, text: review.text });

    // One correction per review: what the AI said first, and what the user says now.
    const [earlier] = await tx.select().from(corrections).where(eq(corrections.reviewId, review.id));
    if (earlier && earlier.fromTitle === target.title) {
      await tx.delete(corrections).where(eq(corrections.id, earlier.id)); // moved back, so the AI was right
    } else if (earlier) {
      await tx.update(corrections).set({ correctTitle: target.title, retestTitle: null }).where(eq(corrections.id, earlier.id));
    } else {
      await tx.insert(corrections).values({
        projectId, reviewId: review.id, fromTitle: current?.title ?? "Not grouped", correctTitle: target.title,
      });
    }
  });
}

// Gives the AI the corrected reviews again, without the answers, and scores it against the user.
export async function retestProject(db: Db, userId: string, projectId: string, sort = sortIntoGroups): Promise<number> {
  const project = await getProject(db, userId, projectId);
  if (!project) throw notFound();
  if (project.corrections.length === 0) throw new AppError("Move at least one review first, so there is something to test.");

  await useDailyRun(db, userId);
  const chosen = await sort(
    project.corrections.map((c) => ({ number: c.review, text: c.text })),
    project.problems.map(({ title, summary }) => ({ title, summary })),
  );
  const answer = (review: number) => chosen.get(review) ?? "No answer";
  const matches = project.corrections.filter((c) => answer(c.review) === c.correct).length;
  const score = Math.round((100 * matches) / project.corrections.length);

  await db.transaction(async (tx) => {
    for (const c of project.corrections) {
      // Skip a correction the user changed while the AI was working.
      await tx.update(corrections).set({ retestTitle: answer(c.review) }).where(and(
        eq(corrections.projectId, projectId),
        eq(corrections.correctTitle, c.correct),
        inArray(corrections.reviewId, tx.select({ id: reviews.id }).from(reviews).where(and(eq(reviews.projectId, projectId), eq(reviews.number, c.review)))),
      ));
    }
    await tx.update(projects).set({ previousScore: sql`${projects.lastScore}`, lastScore: score }).where(ownedBy(userId, projectId));
  });
  return score;
}
