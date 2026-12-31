import type { Metadata } from "next";
import { DemoResults } from "@/components/demo-results";
import { button, SiteHeader } from "@/components/ui";
import data from "@/data/demo.json";
import type { SavedProblem } from "@/lib/problems";
import { signIn } from "../actions";

export const metadata: Metadata = { title: "Demo | Feedback-to-Fix" };

// A saved result, so the demo needs no login, database or AI request.
const demo = { ...data, problems: data.problems as SavedProblem[] };

export default function DemoPage() {
  return (
    <>
      <SiteHeader>
        <form action={signIn}><button className={button.text}>Use your own reviews</button></form>
      </SiteHeader>
      <DemoResults demo={demo} />
    </>
  );
}
