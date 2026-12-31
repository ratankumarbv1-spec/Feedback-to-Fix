import { expect, test, vi } from "vitest";
import { checkFiles, extractReviews } from "../src/lib/extract.ts";

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);

test("10. a screenshot is read into clean reviews", async () => {
  const askAi = vi.fn(async () => JSON.stringify({ reviews: ["  Food came\n late. ", "", "Paneer nahi mila"] }));

  expect(await extractReviews(checkFiles([png]), askAi)).toEqual(["Food came late.", "Paneer nahi mila"]);
  expect(askAi).toHaveBeenCalledWith(expect.objectContaining({ files: [expect.objectContaining({ mimeType: "image/png" })] }));
});

test("11. unsafe, oversized or empty uploads give a clear error", async () => {
  const program = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]); // a Windows program, whatever its name says
  expect(() => checkFiles([program])).toThrow("Only PDF, PNG, JPG and WebP");
  expect(() => checkFiles([new Uint8Array(4_000_001)])).toThrow("under 4 MB");
  expect(() => checkFiles(Array(6).fill(png))).toThrow("between 1 and 5");

  await expect(extractReviews(checkFiles([png]), async () => '{"reviews":[]}')).rejects.toThrow("couldn't find any reviews");
});
