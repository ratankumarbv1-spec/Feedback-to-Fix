import type { Problem } from "./problems.ts";

// Turns a problem into a task that can be pasted into GitHub, Jira or similar.
export function issueText(problem: Problem): string {
  const count = `${problem.mentions} ${problem.mentions === 1 ? "review" : "reviews"}`;
  const request = problem.kind === "request";
  return [
    `## ${plain(problem.title)}`,
    `**Priority:** ${problem.severity[0].toUpperCase()}${problem.severity.slice(1)}, from ${count}`,
    plain(problem.summary),
    `### What customers ${request ? "asked for" : "said"}`,
    problem.quotes.map((q) => `- "${plain(q.text)}" (review ${q.review})`).join("\n"),
    "### Done when",
    `- [ ] ${request ? "The request is built, or declined with a reason" : "The cause is found and fixed"}\n- [ ] Each review above has been checked against the change`,
  ].join("\n\n") + "\n";
}

// Reviews are written by strangers, so their text must not turn into links, formatting or @mentions
// that notify real people. The invisible character after @ stops GitHub treating it as a name.
function plain(text: string): string {
  return text.replace(/[\\`*_[\]<>#|~]/g, "\\$&").replace(/@/g, "@\u200B").replace(/:\/\//g, ":\u200B//").replace(/\bwww\./gi, "$&\u200B");
}
