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

## Requirements

- Python 3.12
- [uv](https://docs.astral.sh/uv/)
- API keys for Groq and DeepSeek. A Confident AI key is optional.

## Setup

1. Install the dependencies:

   ```sh
   uv sync
   ```

2. Activate the environment (Windows PowerShell):

   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```

3. Copy the example environment file and add your keys:

   ```sh
   cp .env.example .env
   ```

   | Variable | Required | Purpose |
   |---|---|---|
   | `GROQ_API_KEY` | Yes | Calls the model under test |
   | `DEEPSEEK_API_KEY` | Yes | Calls the judge model |
   | `CONFIDENT_API_KEY` | No | Sends test runs and traces to Confident AI |
   | `GROQ_MODEL` | No | Changes the Groq model (default `openai/gpt-oss-120b`) |
   | `DEEPSEEK_MODEL` | No | Changes the DeepSeek model (default `deepseek-chat`) |

   Never commit your `.env` file.

## Run the tests

```sh
deepeval test run test_001_NegetiveScenario_deepeval.py
```

The output shows the question, the context, the model's answer, and each metric's score and reason. If `CONFIDENT_API_KEY` is set, the run also appears in Confident AI, with the tested model and the judge model shown under Hyperparameters.
