import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

function createAuth() {
  // BETTER_AUTH_SECRET and BETTER_AUTH_URL are read from the environment automatically.
  return betterAuth({
    database: drizzleAdapter(getDb(), { provider: "pg", schema }),
    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        prompt: "select_account",
      },
    },
    account: { encryptOAuthTokens: true },
    plugins: [nextCookies()], // must stay last
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

// Created the first time it is needed, so the app can build without any keys.
export function getAuth() {
  return (auth ??= createAuth());
}

// Authentication: who is making this request? The session is checked in the database.
export const getUser = cache(async () => {
  const requestHeaders = await headers(); // read first, so Next.js knows this page differs per visitor
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
});

// For pages that need a signed-in user.
export async function requireUser() {
  return (await getUser()) ?? redirect("/");
}
