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

The code for this is in `src/lib/analyse.ts` and `src/lib/problems.ts`.
