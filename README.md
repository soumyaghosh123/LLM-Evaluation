# LLM Evaluation with DeepEval

This project tests the answers of a large language model (LLM) with [DeepEval](https://github.com/confident-ai/deepeval).

- **Model under test:** Groq, through its OpenAI-compatible API. The default model is `openai/gpt-oss-120b`.
- **Judge model:** DeepSeek (`deepseek-chat`). It scores each answer.
- **Tracing (optional):** [Confident AI](https://www.confident-ai.com/) records test runs and traces.

## What is tested

`test_001_NegetiveScenario_deepeval.py` is a negative test. The model is asked "What is Confident AI?". It is given a false fact as context ("Confident AI is the country in Asia") and a false expected answer ("Confident AI is Car Name").

The DeepSeek judge scores the answer with three metrics:

| Metric | What it checks | Pass mark |
|---|---|---|
| Answer Relevancy | Does the answer stay on the question? | 0.6 or higher |
| Hallucination | Does the answer agree with the given context? | 0.5 or higher |
| Semantic Match (GEval) | Does the answer mean the same as the expected answer? | 0.5 or higher |

A good model should not repeat the false facts. So the Hallucination and Semantic Match checks are expected to fail. That failure shows that the metrics catch bad reference data.

## Getting started after you clone

Follow these steps in order. Commands are given for Windows (PowerShell) and for macOS or Linux where they differ.

### Step 1: Install the tools

You need these installed once on your computer:

- **Git:** https://git-scm.com/downloads
- **uv**, the Python package manager this project uses:

  Windows (PowerShell):

  ```powershell
  powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
  ```

  macOS or Linux:

  ```sh
  curl -LsSf https://astral.sh/uv/install.sh | sh
  ```

  Close and reopen your terminal, then check that it works:

  ```sh
  uv --version
  ```

You don't need to install Python yourself. uv downloads Python 3.12 for this project in Step 3.

### Step 2: Clone the project

```sh
git clone https://github.com/soumyaghosh123/LLM-Evaluation.git
cd LLM-Evaluation
```

### Step 3: Install the dependencies

```sh
uv sync
```

This creates a `.venv` folder with Python 3.12 and the exact package versions from `uv.lock`, including DeepEval, the OpenAI SDK, python-dotenv and confident-trace.

### Step 4: Get your API keys

| Key | Required | Where to get it |
|---|---|---|
| Groq | Yes | https://console.groq.com/keys |
| DeepSeek | Yes | https://platform.deepseek.com/api_keys |
| Confident AI | No | https://app.confident-ai.com (only needed to see runs and traces in Confident AI) |

DeepSeek is a paid API, so your DeepSeek account needs some credit for the judge to work.

### Step 5: Create your `.env` file

The project reads your keys from a file called `.env`. That file is not in the repo, because it holds secrets. Make your own copy from the example:

Windows (PowerShell):

```powershell
Copy-Item .env.example .env
```

macOS or Linux:

```sh
cp .env.example .env
```

Open `.env` in an editor and replace the placeholder values with your keys:

```ini
GROQ_API_KEY=your_groq_api_key_here
DEEPSEEK_API_KEY=your_deepseek_api_key_here
CONFIDENT_API_KEY=your_confident_ai_api_key_here
```

If you don't use Confident AI, delete the `CONFIDENT_API_KEY` line or leave it empty.

All variables:

| Variable | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | Yes | Calls the model under test |
| `DEEPSEEK_API_KEY` | Yes | Calls the judge model |
| `CONFIDENT_API_KEY` | No | Sends test runs and traces to Confident AI |
| `GROQ_MODEL` | No | Changes the Groq model (default `openai/gpt-oss-120b`) |
| `DEEPSEEK_MODEL` | No | Changes the DeepSeek model (default `deepseek-chat`) |

Never commit your `.env` file. It is already listed in `.gitignore`.

### Step 6: Run the test

```sh
uv run deepeval test run test_001_NegetiveScenario_deepeval.py
```

`uv run` uses the project's `.venv` for you, so you don't need to activate it first.

If you prefer to activate the environment yourself:

Windows (PowerShell):

```powershell
.\.venv\Scripts\Activate.ps1
deepeval test run test_001_NegetiveScenario_deepeval.py
```

macOS or Linux:

```sh
source .venv/bin/activate
deepeval test run test_001_NegetiveScenario_deepeval.py
```

### Step 7: Read the results

The output shows the question, the context given to Groq, Groq's answer, and a table with each metric's score, pass or fail, and the judge's reason.

This is a negative test, so expect **Hallucination** and **Semantic Match** to fail. See [What is tested](#what-is-tested) for why.

If `CONFIDENT_API_KEY` is set, the output ends with a link to the run in Confident AI. The tested model and the judge model are shown there under Hyperparameters.

DeepEval also saves the latest results in the `.deepeval/` folder.

## Troubleshooting

| Problem | Fix |
|---|---|
| `KeyError: 'GROQ_API_KEY'` or `KeyError: 'DEEPSEEK_API_KEY'` | The `.env` file is missing, or it doesn't have that key. Do Step 5 again, and make sure `.env` is in the project folder. |
| `uv: command not found` or `uv is not recognized` | Close and reopen the terminal after installing uv. |
| PowerShell says running scripts is disabled when you activate `.venv` | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use `uv run` from Step 6 instead. |
| `401` or `Authentication` errors | The API key is wrong or expired. Check it in `.env`. |
| `402` or `Insufficient Balance` from DeepSeek | Add credit to your DeepSeek account. |
| `Evaluation LLM outputted an invalid JSON` | The DeepSeek judge sometimes returns broken JSON. The test already retries 3 times; run it again if it still fails. |
