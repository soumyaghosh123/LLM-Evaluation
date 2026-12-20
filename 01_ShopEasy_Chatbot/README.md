# ShopBot: the ShopSphere support chatbot

**Live demo:** https://shopsphere-chatbot.vercel.app

ShopBot is a customer support chatbot for ShopSphere, a fictional e-commerce store. It answers questions about products, shipping, returns, refunds and accounts. You can run it locally and evaluate it with DeepEval. It was built from [BUILD_PROMPT.md](BUILD_PROMPT.md).

| Component | Port |
|---|---|
| FastAPI Backend | 8201 |
| React + Vite Frontend | 5173 |

## Architecture

```
Browser (React, 5173) ──/chat, /health──► FastAPI (8201) ──► Groq model
```

- **Knowledge:** every policy, product and rule is in `SYSTEM_PROMPT` in [backend/app.py](backend/app.py). There is no database or RAG.
- **Stateless server:** the browser keeps the conversation and sends it with every question.
- **Navigation stays on screen:** choosing a category or opening the catalogue sends nothing to the bot. Only questions go to `/chat`.

**Stack:** Python, FastAPI, Pydantic and the Groq SDK in the backend. React and Vite in the frontend.

## Set up

You need Python 3.12+, Node.js (tested with Node 24) and a [Groq API key](https://console.groq.com/keys).

This project keeps its keys in one file, `LLM_Evalution/.env` (the main repo folder). Add these two lines to it:

```
GROQ_API_KEY=your_groq_api_key_here
CHATBOT_MODEL=qwen/qwen3.8-27b
```

[.env.sample](.env.sample) lists the same names. `.env` files are gitignored. Without `CHATBOT_MODEL` the backend uses `llama-3.3-70b-versatile`, which this project's Groq key couldn't use on 2026-12-20.

If you copy this folder elsewhere, put a `.env` next to this README and use `--env-file ../.env` in the command below.

## Run

Open two terminals in `01_ShopEasy_Chatbot`. The commands are for PowerShell.

**Terminal 1, backend**

```powershell
cd backend
python -m venv .venv                  # first time only
.venv\Scripts\Activate.ps1
pip install -r requirements.txt       # first time only
uvicorn app:app --reload --port 8201 --env-file ../../.env
```

**Terminal 2, frontend**

```powershell
cd frontend
npm install                           # first time only
npm run dev
```

Open http://localhost:5173.

After you change `app.py`, check that the backend terminal shows `Application startup complete` again. If it stays on `Reloading...`, press Ctrl+C and start it again.

To use one server only, run `npm run build` in `frontend`, then restart the backend. It serves the UI at http://localhost:8201.

## Deploy to Vercel

The live site is https://shopsphere-chatbot.vercel.app. [vercel.json](vercel.json) runs the frontend and the backend as two services in one project, and sends `/chat` and `/health` to the backend.

To publish your changes, run this in `01_ShopEasy_Chatbot`:

```powershell
vercel deploy --prod
```

Vercel doesn't read your `.env`. `GROQ_API_KEY` and `CHATBOT_MODEL` are set in the Vercel project under **Settings > Environment Variables**. After you change one there, deploy again.

The site is public and has no login, so every visitor's question counts toward your Groq limits.

## Live and mock mode

- **Live:** `GROQ_API_KEY` is set. Answers come from the Groq model.
- **Mock:** there is no key. Every reply is the same canned text starting with `[mock mode`, and the UI shows a notice. Don't evaluate these replies.

## API

Keep these shapes as they are. The evaluation framework depends on them.

### `GET /health`

```json
{"status": "ok", "model": "qwen/qwen3.8-27b", "groq_configured": true}
```

### `POST /chat`

Request. `history` holds the earlier turns, or `null`.

```json
{
  "message": "How much does it cost?",
  "history": [
    {"role": "user", "content": "Tell me about SS-EL-101."},
    {"role": "assistant", "content": "The Wireless Headphones have Bluetooth 5.3..."}
  ]
}
```

Response. `mode` is `live` or `mock`. `usage` comes from the Groq completion, and is `null` in mock mode.

```json
{
  "reply": "The Wireless Headphones cost $79.99.",
  "model": "qwen/qwen3.8-27b",
  "mode": "live",
  "usage": {"prompt_tokens": 900, "completion_tokens": 12}
}
```

| Problem | Status |
|---|---|
| Groq returns an error, including a rate limit | 502, with the message in `detail` |
| Empty message, or a `role` other than `user` or `assistant` | 422 |

The model runs at temperature 0.3 with at most 400 output tokens.

## Connect DeepEval

The framework that BUILD_PROMPT.md mentions (`framework/`) isn't in this repo yet. When you add it:

1. Start the backend and check that `/health` shows `"groq_configured": true`.
2. In the framework's settings, point `CHATBOT_URL` at this backend (port 8201) and keep `CHATBOT_REPLY_FIELD=reply`.
3. Make sure the expected answers in `framework/eval_datasets/data/goldens.json` match the facts in `SYSTEM_PROMPT`.

**Check your Groq limits before a big run.** On 2026-12-20 this project's key allowed 100 requests a day for `qwen/qwen3.8-27b`. Over the limit, `/chat` returns 502 with a 429 message inside.

## Change a product or policy

Change it in all three places:

1. `SYSTEM_PROMPT` in [backend/app.py](backend/app.py)
2. The product cards in [frontend/src/data.js](frontend/src/data.js), if it's a product
3. The expected answers in your evaluation data
