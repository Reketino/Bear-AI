import { buildPrompt } from "@/lib/prompt";
import { getGroqClient, getGeminiClient } from "@/lib/ai";
import type { BearMode } from "@/lib/modes";

const ALLOWED_ORIGINS = [
  "https://reketino.no",
  "https://www.reketino.no",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]

const CORS_METHODS = "POST, OPTIONS";
const CORS_HEADERS = "Content-Type";

type RateEntry = {
  count: number;
  lastReset: number;
};

type ChatRequest = {
  question?: unknown;
  mode?: unknown;
};

declare global {
  var _bearRateLimit: Map<string, RateEntry> | undefined;
}

const RATE_LIMIT_WINDOW = 10_000;
const MAX_REQUESTS = 5;
const MAX_QUESTION_LENGTH = 2_000;

const VALID_MODES: BearMode[] = ["professional", "casual", "fun", "story"];

globalThis._bearRateLimit ??= new Map<string, RateEntry>();

const rateLimit = globalThis._bearRateLimit;

class AllProvidersFailedError extends Error {
  constructor() {
    super("All AI providers failed.");
    this.name = "AllProvidersFailedError";
  }
}

class EmptyProviderResponseError extends Error {
  constructor(provider: string) {
    super(`${provider} returned an empty response.`);
    this.name = "EmptyProviderResponseError";
  }
}

 function isAllowedOrigin(origin: string): boolean {
    return ALLOWED_ORIGINS.includes(origin);
  }

  function getCorsHeaders(origin: string | null): HeadersInit {
    const headers: HeadersInit = {
      "Access-Control-Allow-Methods": CORS_METHODS,
      "Access-Control-Allow-Headers": CORS_HEADERS,
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    };

    if (origin && isAllowedOrigin(origin)) {
      headers["Access-Control-Allow-Origin"] = origin;
    }

    return headers;
  }
  
  function jsonResponse(
    data: { answer: string },
    status: number,
    origin: string | null,
  ) {
    return new Response(JSON.stringify(data), {
      status,
      headers: {
        ...getCorsHeaders(origin),
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  }

function shouldFallbackToGemini(error: unknown): boolean {
  if (error instanceof EmptyProviderResponseError) {
    return true;
  }

  if (typeof error === "object" && error !== null && "status" in error) {
    const status = error.status;

    if (typeof status === "number") {
      return status === 429 || status >= 500;
    }
  }

  if (error instanceof Error) {
    return [
      "APIConnectionError",
      "APIConnectionTimeoutError",
      "AbortError",
      "TimeoutError",
    ].includes(error.name);
  }

  return false;
}

async function generateWithGroq(prompt: string): Promise<string> {
  const completion = await getGroqClient().chat.completions.create({
    model: "openai/gpt-oss-120b",
    messages: [
      {
        role: "system",
        content: "You are BearAI.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    reasoning_effort: "low",
    max_completion_tokens: 500,
  });

  const answer = completion.choices[0]?.message?.content?.trim();

  if (!answer) {
    throw new EmptyProviderResponseError("Groq");
  }

  return answer;
}

async function generateWithGemini(prompt: string): Promise<string> {
  const response = await getGeminiClient().models.generateContent({
    model: "gemini-3.8-flash",
    contents: prompt,
    config: {
      maxOutputTokens: 500,
    },
  });

  const answer = response.text?.trim();

  if (!answer) {
    throw new EmptyProviderResponseError("Gemini");
  }

  return answer;
}

async function generateAnswer(prompt: string): Promise<string> {
  try {
    return await generateWithGroq(prompt);
  } catch (groqError) {
    if (!shouldFallbackToGemini(groqError)) {
      throw groqError;
    }
    console.warn("Groq unavailable. Switching to Gemini.", groqError);
  }

  try {
    return await generateWithGemini(prompt);
  } catch (geminiError) {
    console.error("Both AI providers failed:", {
      geminiError,
    });

    throw new AllProvidersFailedError();
  }
}

export async function OPTIONS(req: Request) {
  const origin = req.headers.get("origin")
  
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}

export async function POST(req: Request) {
  const origin = req.headers.get("origin");

  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

    const now = Date.now();
    const entry = rateLimit.get(ip);

    if (!entry || now - entry.lastReset > RATE_LIMIT_WINDOW) {
      rateLimit.set(ip, {
        count: 1,
        lastReset: now,
      });
    } else {
      if (entry.count >= MAX_REQUESTS) {
        return jsonResponse(
          {
            answer: "🐻 BearAI is out of breath. Give him a moment!",
          },
          429,
          origin,
        );
      }

      entry.count++;
    }

    const body = (await req.json()) as ChatRequest;

    const question =
      typeof body.question === "string" ? body.question.trim() : "";

    const mode = VALID_MODES.includes(body.mode as BearMode)
      ? (body.mode as BearMode)
      : "professional";

    if (!question) {
      return jsonResponse(
        {
          answer: "No question for BearAI provided.",
        },
        400,
        origin,
      );
    }

    if (question.length > MAX_QUESTION_LENGTH) {
      return jsonResponse(
        {
          answer: "That's a little too much for BearAI! Keep it shorter.",
        },
        400,
        origin,
      );
    }

    const prompt = buildPrompt(question, mode);

    const answer = await generateAnswer(prompt);

    return jsonResponse({ answer }, 200, origin);
  } catch (error) {
    if (error instanceof AllProvidersFailedError) {
      return jsonResponse(
        {
          answer:
            "🐻 Both of BearAI's AI providers are temporarily unavailable. Please try again soon!",
        },
        503,
        origin,
      );
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      error.status === 429
    ) {
      return jsonResponse(
        {
          answer: "🐻 BearAI needs a short break. Try again soon!",
        },
        429,
        origin,
      );
    }

    console.error("BearAI API error:", error);

    return jsonResponse(
      {
        answer: "Something went wrong. BearAI will be back shortly!",
      },
      500,
      origin,
    );
  }
}
