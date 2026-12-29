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
