# Feedback-to-Fix

[![Tests](https://github.com/ratankumarbv1-spec/Feedback-to-Fix/actions/workflows/tests.yml/badge.svg)](https://github.com/ratankumarbv1-spec/Feedback-to-Fix/actions/workflows/tests.yml)

**Turn customer reviews into a ranked list of problems, backed by real quotes.**

[Open the app](https://feedback-to-fix.vercel.app) or [try the demo without signing in](https://feedback-to-fix.vercel.app/demo)

![The landing page: a stack of paper reviews on dark water, with one sheet glowing red](docs/home.jpg)

## The problem

Small teams get more customer feedback than they can read, so they guess what to fix. Asking a chatbot to summarise it is quick, but you can't tell whether a quote is real or a number is right.

Feedback-to-Fix does the reading and shows its evidence. The AI groups the reviews, ordinary code checks its work, and a person has the final say.

## How it works

1. **Sign in** with Google, or open the demo.
2. **Add feedback** by pasting reviews or uploading a CSV.
3. **Analyse.** One AI request groups the reviews into problems and ranks them.
4. **Check the evidence.** Each problem shows the exact customer words behind it.
5. **Correct the AI.** Move a review to the right group, and it becomes a test case.
6. **Re-test the AI** on your corrections to see how often it now agrees with you.
7. **Copy issue** turns a problem into a task to paste into GitHub or Jira.

To try it with your own account, upload [`sample-data/reviews.csv`](sample-data/reviews.csv).

![The results page: ranked problems on the left, and the customer quotes behind one of them on the right](docs/results.jpg)

## Assessment checklist

| Requirement | Where to find it |
|---|---|
| Authentication | Google sign-in with Better Auth: [`src/lib/auth.ts`](src/lib/auth.ts) |
| Saved data | Postgres on Neon, through Drizzle: [`src/db/schema.ts`](src/db/schema.ts) |
| One AI action | Analyse feedback: [`src/lib/analyse.ts`](src/lib/analyse.ts) |
| Five tests | Eight automated tests: [`tests/`](tests) |
| Error handling | See [When things go wrong](#when-things-go-wrong) |

## Why you can trust the results

- **No invented quotes.** Code searches for every quote in the original review. If the words aren't there, the quote is removed.
- **Real counts.** Code counts the mentions. The AI never supplies the number.
- **Nothing hidden.** Reviews the AI skipped or misquoted are listed for a person to read.
- **Reviews are data, not commands.** The AI is told to ignore instructions written inside a review. It also has no tools, so it can only return text, which is then checked.

## How accurate is it?

Measured on 30 December 2026 with Gemini 3.5 Flash Lite. A review counts as correct if it lands in the group I chose by hand.

| Review set | Prompt | Correct |
|---|---|---|
| 24 food delivery reviews | First version | 20 of 24 (83%) |
| 24 food delivery reviews | Improved version | 22 of 24 (92%), in both runs |
| 20 gym reviews | Improved version | 20 of 20, one run |

The first prompt mixed cold food with late delivery, because it told the AI to merge problems with the same fix. I changed that one rule. The gym reviews were never used to improve the prompt, so they are the fairer check.

**These are small sets of short, made-up reviews.** Real feedback is messier, so expect lower scores. Results also change a little between runs: the same problem was sometimes rated high and sometimes medium.

## When things go wrong

| Problem | What happens |
|---|---|
| Empty, broken or wrong file | A clear message says what to upload |
| AI reply in the wrong format | The app asks once more, then offers "Try again" |
| AI is busy | It waits 2 seconds, then tries a backup model |
| AI fails completely | The reviews were saved first, so nothing is lost |
| Free AI limit reached | The user is told when to try again |
| Opening someone else's project | "Project not found" |

## Privacy

- Google sign-in shares only a name, email address and profile picture.
- Every project query checks that the signed-in user owns the project: [`src/lib/projects.ts`](src/lib/projects.ts).
- Each user gets 10 AI runs a day.
- Deleting a project deletes its reviews, results and corrections.
- **Use made-up or public reviews only.** They are sent to Google's Gemini API on its free tier, where Google may use them to improve its products.

## Design

The landing page shows the idea in one picture: a pile of silver reviews, with the one that matters glowing red. Inside the app, red marks high-priority problems and the main button. The small bars beside each problem are its mentions.

The scene was rendered in 3D as two layers, moonlight and red light, and a small WebGL shader brings it to life in [`src/components/hero-scene.tsx`](src/components/hero-scene.tsx). People who prefer reduced motion get a still picture.

## Built with

Next.js, TypeScript, Tailwind CSS, Better Auth, Neon Postgres, Drizzle, Gemini, Zod and Vitest, hosted on Vercel. I built it with help from Claude, an AI assistant.

## Run it yourself

You need Node.js 22.18 or newer, and free accounts with Neon, Google AI Studio and Google Cloud.

```
git clone https://github.com/ratankumarbv1-spec/Feedback-to-Fix.git
cd Feedback-to-Fix
npm install
copy .env.example .env.local
```

On Mac or Linux, use `cp` instead of `copy`. Fill in `.env.local`, then:

```
npm run db:push
npm run check
npm run dev
```

Open http://localhost:3000. In Google Cloud, the authorised redirect address is `http://localhost:3000/api/auth/callback/google`.

| Command | What it does | Uses the AI? |
|---|---|---|
| `npm test` | Runs the automated tests | No |
| `npm run eval` | Scores the AI on the 24 food delivery reviews | Yes |
| `npm run eval:gym` | Scores it on the 20 gym reviews | Yes |
| `npm run demo:save` | Saves a new AI result for the demo | Yes |

## What I learned

- **Measure before improving.** One score showed that four mistakes had the same cause, and changing one rule fixed all four.
- **Test on data you didn't tune on.** Otherwise a better score may only mean the prompt fits those examples.
- **Plan for the AI to fail.** Gemini was busy during my own testing, which is why there is a backup model.
- **Signing in isn't enough.** The app must also check who owns each project, every time.

## What I'd do next

- Test on hundreds of real, public reviews, including ones in Hindi and other Indian languages.
- Let one review belong to more than one problem.
- Create GitHub issues directly instead of copying them.

The original plan is in [PLAN.md](PLAN.md).
