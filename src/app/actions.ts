"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";

export async function signIn() {
  const { url } = await getAuth().api.signInSocial({
    body: { provider: "google", callbackURL: "/projects", errorCallbackURL: "/?signin=failed" },
    headers: await headers(),
  });
  redirect(url!);
}

export async function signOut() {
  await getAuth().api.signOut({ headers: await headers() });
  redirect("/");
}
