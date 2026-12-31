import { AppError } from "./errors.ts";

export type Review = { number: number; text: string };

export const MAX_REVIEWS = 100;
export const MAX_REVIEW_LENGTH = 1000;

const REVIEW_COLUMNS = ["review", "reviews", "text", "feedback", "comment"];
export const MAX_UPLOAD = 4_000_000; // bytes. Vercel refuses requests over 4.5 MB.
export const MAX_AI_FILES = 5;

const BAD_FILE = "We couldn't read that file. Upload a CSV with a review column.";

// Tidies spaces, drops blank reviews, checks the limits, and numbers what is left.
export function toReviews(texts: string[]): Review[] {
  const clean = texts.map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (clean.length === 0) throw new AppError("Add at least one review to start.");
  if (clean.length > MAX_REVIEWS) {
    throw new AppError(`Please use ${MAX_REVIEWS} reviews or fewer. You added ${clean.length}.`);
  }
  const long = clean.findIndex((t) => t.length > MAX_REVIEW_LENGTH);
  if (long !== -1) {
    throw new AppError(`Review ${long + 1} is too long. Please keep each one under ${MAX_REVIEW_LENGTH} characters.`);
  }
  return clean.map((text, i) => ({ number: i + 1, text }));
}

// Pasted text: one review per line.
export function parsePastedText(text: string): Review[] {
  return toReviews(text.split(/\r?\n/));
}

export function parseCsv(content: string): Review[] {
  const text = content.replace(/^\uFEFF/, "");
  if (!text.trim()) throw new AppError("Add at least one review to start.");

  const [header, ...rows] = readRows(text);
  const names = header.map((h) => h.trim().toLowerCase());
  const column = names.findIndex((name) => REVIEW_COLUMNS.includes(name));
  if (column === -1) throw new AppError(BAD_FILE);

  return toReviews(rows.map((row) => row[column] ?? ""));
}

// Splits a CSV into rows and cells. Quoted cells may contain commas, line breaks and "" for a quote.
function readRows(text: string): string[][] {
  if (text.includes("\0")) throw new AppError(BAD_FILE); // not a text file
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (char === '"' && cell === "") quoted = true;
    else if (char === ",") { row.push(cell); cell = ""; }
    else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row);
      row = []; cell = "";
    } else cell += char;
  }
  if (quoted) throw new AppError(BAD_FILE); // a quote was opened but never closed
  row.push(cell);
  rows.push(row);
  return rows.filter((r) => r.some((c) => c.trim()));
}
