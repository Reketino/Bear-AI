#  BearAI

**A personal AI assistant API built with Next.js, Groq and Google Gemini.**

BearAI is an AI-powered assistant backend designed to provide reliable responses through multiple AI providers. It uses Groq as its primary provider and automatically falls back to Google Gemini when the primary provider encounters certain errors.

The project focuses on reliability, maintainability, API security and a clean backend architecture.

---

##  Features

- **Multiple AI providers** – Groq as the primary provider and Google Gemini as fallback.
- **Automatic fallback** – switches to Gemini when Groq encounters rate limits, server errors, connection issues or empty responses.
- **Multiple conversation modes** – Professional, Casual, Fun and Story.
- **Rate limiting** – limits requests to help prevent API abuse.
- **CORS protection** – restricts browser requests to configured origins.
- **Request validation** – validates incoming questions and limits their length.
- **Error handling** – handles provider failures and returns appropriate HTTP status codes.
- **No-store responses** – prevents API responses from being cached.
- **TypeScript** – provides type safety throughout the application.

---

## Tech Stack

| Technology    | Purpose              |
| ------------- | -------------------- |
| Next.js 16    | API framework        |
| TypeScript    | Type safety          |
| Groq          | Primary AI provider  |
| Google Gemini | Fallback AI provider |
| Tailwind CSS  | Styling              |
| Vercel        | Deployment           |

---

##  AI Provider Architecture

BearAI uses a primary/fallback provider strategy.

```mermaid
flowchart TD
    A[Incoming Request] --> B[Request Validation]
    B --> C[Rate Limiting]
    C --> D[Build Prompt]
    D --> E[Groq]
    E -->|Successful response| F[Return Answer]
    E -->|Rate limit / server error / connection failure| G[Google Gemini]
    G -->|Successful response| F
    G -->|Failure| H[Return 503]
```

### Primary provider

**Groq**

BearAI currently uses:

`openai/gpt-oss-120b`

### Fallback provider

**Google Gemini**

BearAI falls back to Gemini when the primary provider encounters certain recoverable failures, including:

- Rate limiting (`429`)
- Server errors (`5xx`)
- Connection errors
- Timeouts
- Empty responses

---

## Conversation Modes

BearAI supports different response styles.

| Mode           | Description                                        |
| -------------- | -------------------------------------------------- |
| `professional` | Clear, structured and professional responses       |
| `casual`       | Friendly and conversational                        |
| `fun`          | Playful responses with personality                 |
| `story`        | More narrative and storytelling-oriented responses |

---

## Security & API Protection

BearAI includes several measures to protect the API:

- Origin allowlist for CORS
- Rate limiting
- Maximum question length
- Error handling for AI provider failures
- No-store response headers
- Environment variables for API credentials

### CORS

Only configured origins are allowed to access the API through browser-based requests.

Configured origins currently include:

- `https://reketino.no`
- `https://www.reketino.no`
- `http://localhost:3000`
- `http://127.0.0.1:3000`

> CORS is a browser security mechanism and is not a replacement for authentication or server-side access control.

### Rate limiting

The API currently limits requests to:

- **5 requests**
- **Per 10-second window**
- **Per tracked IP address**

The current rate limiter uses an in-memory store and is intended for the current deployment setup. A distributed rate-limiting solution is planned for future improvements.

---

##  Getting Started

### Prerequisites

- Node.js
- npm
- Groq API key
- Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/Reketino/bear-ai.git
cd bear-ai
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env.local` file in the project root:

```env
GROQ_API_KEY=your_groq_api_key
GEMINI_API_KEY=your_gemini_api_key
```

Replace the values with your own API keys.

**Never commit API keys or secrets to GitHub.**

### 4. Run the development server

```bash
npm run dev
```

The API will be available at:

```text
http://localhost:3000/api/chat
```

---

## API

### `POST /api/chat`

Send a question to BearAI.

#### Request

```json
{
  "question": "What is the difference between React and Next.js?",
  "mode": "professional"
}
```

#### Supported modes

```text
professional
casual
fun
story
```

#### Successful response

```json
{
  "answer": "React is a JavaScript library for building user interfaces..."
}
```

### HTTP Status Codes

| Status | Description              |
| ------ | ------------------------ |
| `200`  | Successful response      |
| `400`  | Invalid request          |
| `429`  | Rate limit exceeded      |
| `500`  | Unexpected server error  |
| `503`  | AI providers unavailable |

---

## Project Structure

```text
bear-ai/
├── src/
│   ├── app/
│   │   └── api/
│   │       └── chat/
│   │           └── route.ts
│   └── lib/
│       ├── ai.ts
│       ├── modes.ts
│       └── prompt.ts
├── public/
├── .env.local
├── next.config.ts
├── package.json
└── README.md
```

---

## About the Project

BearAI is a personal development project built to explore AI integration, backend development, API security and reliability.

The project is developed iteratively, with a focus on understanding the underlying systems rather than simply making them work.

---

**Built with curiosity, code and a bear. 🐻**
