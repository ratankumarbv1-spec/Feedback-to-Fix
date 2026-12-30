# Feedback-to-Fix

Turn customer reviews into a ranked list of problems, backed by real quotes.

The plan is in [PLAN.md](PLAN.md).

## Run it

```
npm install
copy .env.example .env.local
```

Fill in `.env.local`, then:

```
npm run db:push
npm run check
npm run dev
```

Open http://localhost:3000. On Mac or Linux, use `cp` instead of `copy`.

## Test it

| Command | What it does | Uses the AI? |
|---|---|---|
| `npm test` | Runs the automated tests | No |
| `npm run eval` | Analyses 24 sample reviews and scores the AI against the correct groups | Yes, 1 request |
| `npm run eval:gym` | The same check on 20 gym reviews that were never used to improve the prompt | Yes, 1 request |

## How the AI step stays honest

- The AI's reply must match a fixed format, or it is asked once more.
- Every quote is searched for in the original review. If the words aren't there, the quote is removed.
- Mentions are counted by code, not by the AI.
- Reviews the AI skipped or misquoted are listed, not hidden.

## Corrections become tests

Move a review the AI put in the wrong group, and the app saves it as a test case. **Re-test the AI** asks it to sort those reviews again, without showing it your answers, and scores how often it agrees with you. The grouping rules are shared by the first analysis and the re-test, so a better prompt should raise the score.

## Login and privacy

- Google sign-in uses Better Auth. The app asks only for name and email.
- Every project query in `src/lib/projects.ts` checks that the signed-in user owns the project.
- Reviews are saved before the AI runs, so an AI failure never loses them.
- Each user can start 10 AI runs a day, to protect the free AI limit.

The code for the AI checks is in `src/lib/analyse.ts` and `src/lib/problems.ts`.
