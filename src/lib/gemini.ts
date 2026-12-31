import { ApiError, GoogleGenAI } from "@google/genai";
import { AppError } from "./errors.ts";

export const MODEL = "gemini-3.5-flash-lite";
export const BACKUP_MODEL = "gemini-3.1-flash-lite"; // used only when the main model is busy

export type AiFile = { mimeType: string; data: string }; // data is base64
export type AiRequest = { instructions: string; input: string; schema: object; files?: AiFile[] };
export type AskAi = (request: AiRequest & { model: string }) => Promise<string>;

export class AiBusyError extends Error {}

// Sends one request to Gemini and returns its reply as text.
export const askGemini: AskAi = async ({ model, instructions, input, schema, files = [] }) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not set");

  const client = new GoogleGenAI({
    apiKey,
    // One attempt only: automatic retries would use up the free daily limit.
    httpOptions: { timeout: 45_000, retryOptions: { attempts: 1 } },
  });

  try {
    const response = await client.models.generateContent({
      model,
      contents: [{ role: "user", parts: [...files.map((file) => ({ inlineData: file })), { text: input }] }],
      config: {
        systemInstruction: instructions,
        responseMimeType: "application/json",
        responseJsonSchema: schema,
      },
    });
    return response.text ?? "";
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) {
      throw new AppError("The free AI limit is reached. Wait a minute and try again. If it still fails, try tomorrow.", 429);
    }
    if (error instanceof ApiError && error.status === 503) throw new AiBusyError(`${model} is busy`);
    throw error;
  }
};
