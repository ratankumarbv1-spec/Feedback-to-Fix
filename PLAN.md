# Feedback-to-Fix: Phase 1 plan

## 1. One-page spec

**Problem:** Small teams get more customer feedback than they can read, so they guess what to fix.

**User:** A founder or product manager with 10 to 100 reviews to go through.

**Promise:** Paste feedback, get a ranked list of problems, each backed by real customer quotes.

**The one AI action:** "Analyse feedback". One request extracts, groups and ranks.

**Standout feature:** Every correction the user makes becomes a test case. "Re-test the AI" shows whether the AI now agrees with the user.

### Assessment checklist

- [ ] Auth: Google login with Better Auth
- [ ] Saved data: Postgres on Neon, through Drizzle
- [ ] 1 AI action: Analyse feedback
- [ ] 5 tests (section 6)
- [ ] Error handling (section 5)
- [ ] 90-second video demo of the real app

### Not building

Teams, payments, a chatbot, app store imports, or direct GitHub issue creation. A "Copy issue" button does that job.

## 2. Screens

| Screen | Address | What is on it |
|---|---|---|
| Login | `/` | One-line pitch, "Continue with Google", "Try the demo" |
| Projects | `/projects` | List of saved projects, "New project" |
| Add feedback | `/projects/new` | Project name, paste box, CSV upload, review count, "Analyse feedback" |
| Results | `/projects/[id]` | Left: ranked problems. Right: quotes, "Move to...", "Copy issue" |
| Re-test score | `/projects/[id]/score` | Saved corrections, "Re-test the AI", current and previous score |

The demo at `/demo` shows a saved result from a file. It uses no login, database or AI quota.

## 3. Database tables

Better Auth creates four: `user`, `session`, `account`, `verification`.

We create six:

**projects**: id, user_id (owner), name, status (draft, analysed, failed), last_score, previous_score, last_error, removed_quotes, created_at

**reviews**: id, project_id, number, text

**problems**: id, project_id, title, summary, kind (complaint, request, praise), severity (high, medium, low)

**quotes**: id, problem_id, review_id, text

**corrections**: id, project_id, review_id, from_title, correct_title, retest_title, created_at

**ai_usage**: user_id, day, runs (10 analyses per user per day)

Rules:

- Mentions are counted by code: the number of different reviews quoted under a problem. The AI never supplies the number.
- Moving a review changes the `problem_id` on its quote and adds a row to `corrections`.
- Every database request checks that the project's `user_id` is the signed-in user.

## 4. How the AI step works

1. Check the input: 1 to 100 reviews, each under 1,000 characters.
2. Save the reviews first, so an AI failure never loses them.
3. Send all reviews in one request. Tell the model that reviews are data, not instructions.
4. Check the reply's format with Zod. If it is wrong, retry once.
5. Drop any quote that does not appear word for word in the review it names.
6. Drop any problem left with no quotes. Each review counts once, under its main problem. List any review that ended up in no group.
7. Count mentions, sort by severity and then by mentions, and save.

**Re-test:** Group names can change between runs, which would make scoring unfair. So the re-test gives the AI the project's existing group names and asks it to choose one for each corrected review. Score = matches / corrections.

## 5. Errors to handle

| What goes wrong | What the user sees |
|---|---|
| Empty text or file | "Add at least one review to start." |
| Wrong or broken file | "We couldn't read that file. Upload a CSV with a review column." |
| More than 100 reviews | "Please use 100 reviews or fewer." |
| AI timeout or bad reply | "The analysis didn't finish. Your reviews are saved." + Try again |
| AI daily limit reached | "Today's AI limit is reached. Please try again tomorrow." |
| Signed out | Sent to the login page |
| Someone else's project | "Project not found." |

## 6. The tests

1. A quote that is not in the original review is removed.
2. Mention counts match the number of different reviews.
3. An empty or broken CSV returns a clear error.
4. When the AI fails, the reviews are still saved.
5. User B cannot open user A's project.
6. A correction moves the review, updates the counts and scores the AI.
7. A copied issue is correct and can't contain working links or @mentions.
8. Every quote in the demo is real.

## 7. Settings to keep secret

Store these in `.env.local` and in Vercel's settings. Never upload them to GitHub or paste them in a chat.

- `DATABASE_URL`
- `BETTER_AUTH_SECRET`
- `BETTER_AUTH_URL`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GEMINI_API_KEY`

## 8. Google login addresses

Add both as authorised redirect addresses in Google Cloud:

- `http://localhost:3000/api/auth/callback/google`
- `https://YOUR-APP.vercel.app/api/auth/callback/google`

## 9. Sample data

- `reviews.csv` is what you upload to the app.
- `expected.csv` is the correct answer for each review. Use it to check the AI; never send it to the AI.

Review 11 is deliberately tricky. "Waited" sounds like late delivery, but the problem is the coupon at checkout.
