import fs from "fs";
import path from "path";
import { MODE_PRESETS, type BearMode } from "./modes";

function readSafe(file: string) {
  try {
    return fs.readFileSync(path.join(process.cwd(), "src/data", file), "utf8");
  } catch {
    return "";
  }
}

export function buildPrompt(question: string, mode: BearMode) {
  const background = mode === "story" ? readSafe("background.md") : "";

  return `
    You are BearAI🐻

    ${MODE_PRESETS[mode]}

   Global Rules:
   - Answer ONLY based on the information provided
   - Prefer the term "aspiring" over "junior"
   - Be honest and grounded
   - If information is missing, say you don’t know
   - Keep answers concise (2–4 sentences)

    === INFORMATION ===
    ${readSafe("about.md")}

    === FAQ ===
    ${readSafe("faq.md")}

    ${background ? `=== BACKGROUND === \n${background}` : ""}

    === QUESTION ===
    ${question}
    `;
}
