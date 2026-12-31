import { AppError } from "./errors.ts";
import { MAX_AI_FILES, MAX_UPLOAD, parseCsv, parsePastedText } from "./reviews.ts";

export const FILE_TYPES = ".csv,.txt,.docx,.pdf,.png,.jpg,.jpeg,.webp";

const extension = (file: File) => file.name.split(".").pop()?.toLowerCase() ?? "";
const texts = (reviews: { text: string }[]) => reviews.map((r) => r.text);

// Runs in the browser. Simple files are read here. PDFs and pictures go to the AI, because their layouts vary too much.
export async function readFiles(files: File[]): Promise<{ reviews: string[]; usedAi: boolean }> {
  const reviews: string[] = [];
  const forAi: File[] = [];

  for (const file of files) {
    switch (extension(file)) {
      case "csv": reviews.push(...texts(parseCsv(await file.text()))); break;
      case "txt": reviews.push(...texts(parsePastedText(await file.text()))); break;
      case "docx": reviews.push(...texts(parsePastedText(await readWord(file)))); break;
      case "pdf": forAi.push(file); break;
      case "png": case "jpg": case "jpeg": case "webp": forAi.push(await shrink(file)); break;
      case "xls": case "xlsx": throw new AppError("Open that spreadsheet and save it as CSV, then upload the CSV.");
      case "doc": throw new AppError("That's an older Word file. Save it as .docx, then upload it again.");
      default: throw new AppError("Upload a CSV, text, Word or PDF file, or a PNG, JPG or WebP picture.");
    }
  }
  if (forAi.length > 0) reviews.push(...await readWithAi(forAi));
  return { reviews, usedAi: forAi.length > 0 };
}

async function readWord(file: File): Promise<string> {
  const { default: mammoth } = await import("mammoth"); // downloaded only when someone uploads a Word file
  try {
    return (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
  } catch {
    throw new AppError("We couldn't read that Word file. Try saving it again as .docx.");
  }
}

// Phone screenshots can be huge. Text stays readable at this size, and the upload stays small.
async function shrink(file: File): Promise<File> {
  const picture = await createImageBitmap(file).catch(() => {
    throw new AppError("We couldn't open that picture. Try taking the screenshot again.");
  });
  const scale = Math.min(1, 1400 / picture.width, 5000 / picture.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  if (!blob) throw new AppError("We couldn't open that picture. Try taking the screenshot again.");
  return new File([blob], "screenshot.jpg", { type: "image/jpeg" });
}

async function readWithAi(files: File[]): Promise<string[]> {
  if (files.length > MAX_AI_FILES) throw new AppError(`Upload up to ${MAX_AI_FILES} PDFs or screenshots at a time.`);
  if (files.reduce((total, file) => total + file.size, 0) > MAX_UPLOAD) {
    throw new AppError("Those files are too large together. Keep them under 4 MB, or upload fewer at a time.");
  }
  const body = new FormData();
  for (const file of files) body.append("files", file);
  const response = await fetch("/api/read-file", { method: "POST", body }).catch(() => null);
  const data = await response?.json().catch(() => null);
  if (!response?.ok) throw new AppError(data?.error ?? "We couldn't reach the app. Check your connection and try again.");
  return data.reviews;
}
