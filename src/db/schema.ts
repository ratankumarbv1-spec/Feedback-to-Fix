import { boolean, date, index, integer, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const time = (name: string) => timestamp(name, { withTimezone: true });

// ---------- Better Auth tables ----------

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: time("created_at").notNull().defaultNow(),
  updatedAt: time("updated_at").notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: time("expires_at").notNull(),
  token: text("token").notNull().unique(),
  createdAt: time("created_at").notNull().defaultNow(),
  updatedAt: time("updated_at").notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
}, (t) => [index("session_user_id_idx").on(t.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: time("access_token_expires_at"),
  refreshTokenExpiresAt: time("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: time("created_at").notNull().defaultNow(),
  updatedAt: time("updated_at").notNull().defaultNow(),
}, (t) => [index("account_user_id_idx").on(t.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: time("expires_at").notNull(),
  createdAt: time("created_at").notNull().defaultNow(),
  updatedAt: time("updated_at").notNull().defaultNow(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

// ---------- Our tables ----------

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  // The owner. Every query must check this against the signed-in user.
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  status: text("status", { enum: ["draft", "analysed", "failed"] }).notNull().default("draft"),
  lastError: text("last_error"), // why the last analysis failed, in words the user can read
  removedQuotes: integer("removed_quotes").notNull().default(0),
  // Re-test scores, as percentages.
  lastScore: integer("last_score"),
  previousScore: integer("previous_score"),
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [index("projects_user_id_idx").on(t.userId)]);

export const reviews = pgTable("reviews", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  number: integer("number").notNull(),
  text: text("text").notNull(),
}, (t) => [uniqueIndex("reviews_project_number_idx").on(t.projectId, t.number)]);

export const problems = pgTable("problems", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  kind: text("kind", { enum: ["complaint", "request", "praise"] }).notNull(),
  severity: text("severity", { enum: ["high", "medium", "low"] }).notNull(),
}, (t) => [index("problems_project_id_idx").on(t.projectId)]);

// A quote links one review to one problem. Mentions are counted from these rows.
export const quotes = pgTable("quotes", {
  id: uuid("id").primaryKey().defaultRandom(),
  problemId: uuid("problem_id").notNull().references(() => problems.id, { onDelete: "cascade" }),
  reviewId: uuid("review_id").notNull().references(() => reviews.id, { onDelete: "cascade" }),
  text: text("text").notNull(),
}, (t) => [index("quotes_problem_id_idx").on(t.problemId)]);

// Each time the user corrects the AI, we keep it as a test case.
export const corrections = pgTable("corrections", {
  id: uuid("id").primaryKey().defaultRandom(),
  projectId: uuid("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  reviewId: uuid("review_id").notNull().references(() => reviews.id, { onDelete: "cascade" }),
  fromTitle: text("from_title").notNull(),
  correctTitle: text("correct_title").notNull(),
  retestTitle: text("retest_title"), // the group the AI chose in the latest re-test
  createdAt: time("created_at").notNull().defaultNow(),
}, (t) => [index("corrections_project_id_idx").on(t.projectId), uniqueIndex("corrections_review_id_idx").on(t.reviewId)]);

// How many analyses each user has started per day, so one person can't use up the free AI limit.
export const aiUsage = pgTable("ai_usage", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  day: date("day").notNull(),
  runs: integer("runs").notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.day] })]);
