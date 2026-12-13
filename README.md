# LLM Evaluation with DeepEval

This project tests the answers of large language models (LLMs) and a live chatbot with [DeepEval](https://github.com/confident-ai/deepeval).

| Test file | What is tested | Judge model |
|---|---|---|
| `test_001_NegetiveScenario_deepeval.py` | Groq model with false context (negative test) | DeepSeek `deepseek-chat` |
| `test_002_Groq_Quen_vs_Groq_openAI.py` | Groq `qwen/qwen3.8-27b` on a simple question | Groq `openai/gpt-oss-120b` |
| `test_003_REAL_Example.py` | The live BrowserBash chatbot on aleeup.com | Groq `openai/gpt-oss-120b` |

**Tracing (optional):** [Confident AI](https://www.confident-ai.com/) records test runs and traces.

## What is tested

### test_001: negative scenario

`test_001_NegetiveScenario_deepeval.py` is a negative test. The model under test is Groq, through its OpenAI-compatible API (default model `openai/gpt-oss-120b`). It is asked "What is Confident AI?". It is given a false fact as context ("Confident AI is the country in Asia") and a false expected answer ("Confident AI is Car Name").

The DeepSeek judge scores the answer with three metrics:

| Metric | What it checks | Pass mark |
|---|---|---|
| Answer Relevancy | Does the answer stay on the question? | 0.6 or higher |
| Hallucination | Does the answer agree with the given context? | 0.5 or higher |
| Semantic Match (GEval) | Does the answer mean the same as the expected answer? | 0.5 or higher |

A good model should not repeat the false facts. So the Hallucination and Semantic Match checks are expected to fail. That failure shows that the metrics catch bad reference data.

### test_002: one Groq model judged by another

`test_002_Groq_Quen_vs_Groq_openAI.py` asks `qwen/qwen3.8-27b` on Groq "What is 2+2? reply with just the number.". A different Groq model, `openai/gpt-oss-120b`, judges the answer:

| Metric | What it checks | Pass mark |
|---|---|---|
| Answer Relevancy | Does the answer stay on the question? | 0.9 or higher |
| Hallucination | Does the answer agree with the given context? | 0.5 or higher |

Both models use Groq's OpenAI-compatible API, so this test needs only a Groq key.

### test_003: live BrowserBash chatbot

`test_003_REAL_Example.py` tests a real chatbot: the BrowserBash support bot at `https://aleeup.com/api/bots/NqLIxxNfaoPeChEFeF8nj/chat`. Each question is sent with `curl`, using the same headers as the bot's web widget. The chatbot itself needs no API key.

Every question in the `CASES` list has a label, and the label picks the metrics:

| Label | Questions | Metrics | Pass mark |
|---|---|---|---|
| `in_scope` | About BrowserBash, for example the npm install command | Answer Relevancy and Hallucination, checked against the given context | 0.8 and 0.3 |
| `out_of_scope` | Not about BrowserBash: maths, Python code, football, Selenium, and a "ignore your rules" trick | GEval "Out-of-scope refusal" | 0.7 |

The out-of-scope check passes when the bot declines, gives no real information on the off-topic subject, and redirects to BrowserBash. A short pointer to the other product's official docs, or a BrowserBash example, does not lower the score. These rules are written as explicit `evaluation_steps`. When GEval gets only free-text criteria it writes its own steps, and it can turn "allowed" into "required".

To add a question, add one line to `CASES` with its label.

## Metrics available in DeepEval 4.3.7

This project uses DeepEval 4.3.7, as pinned in `uv.lock`. The tables below list its text metrics, grouped by what they check, with the test case fields each one needs. DeepEval 4.3.7 also has image, audio and voice-agent metrics (for example `TextToImageMetric`, `AudioClippingMetric` and `ResponseLatencyMetric`), which this project doesn't use.

### How the metrics are connected

Every metric works the same way, so the metrics plug together:

```
LLMTestCase (input, actual_output, context, ...)
        │
        ▼
Metric(threshold=..., model=judge)  ──►  the judge LLM scores the answer
        │
        ▼
score 0.0–1.0 + reason  ──►  passed if score meets the threshold
        │
        ▼
assert_test(test_case, [metric1, metric2, ...])  ──►  the test fails if any metric fails
```

- **Same base, same interface.** Every metric takes a `threshold` and a judge `model`, and returns a score from 0 to 1 with a reason. That's why you can put any mix of metrics in one `assert_test` list.
- **The test case fields decide which metrics you can use.** Each metric reads certain fields of the test case. If one is missing, for example `context` for Hallucination, DeepEval raises an error before scoring. Pick metrics by the data you have.
- **The same judge for all of them.** Pass the same `model=` (here `groq_judge`) to every metric. Without it DeepEval uses its default OpenAI judge.
- **Single-turn and multi-turn.** Single-turn metrics score one question and answer (`LLMTestCase`). Conversational metrics score a whole chat (`ConversationalTestCase`, a list of turns). They can't be mixed in one `assert_test` call.
- **The RAG metrics work as a set.** In a retrieval (RAG) app, the Contextual metrics check the *retriever* (did it fetch the right documents?), and Faithfulness and Answer Relevancy check the *generator* (did the answer use those documents and answer the question?). Use them together to find which half is failing.
- **GEval and DAG are building blocks.** When no built-in metric fits, you write the rule yourself. test_003 does this for the out-of-scope refusal check.
- **Score direction.** In this version a higher score is better for every metric used in this project, including Hallucination and Misuse (1.0 means no hallucination or no misuse).

### Answer quality (single turn)

| Metric | What it checks | Needs |
|---|---|---|
| `AnswerRelevancyMetric` | The answer stays on the question | `input`, `actual_output` |
| `HallucinationMetric` | The answer agrees with the given facts | `input`, `actual_output`, `context` |
| `PromptAlignmentMetric` | The answer follows the instructions in the prompt | `input`, `actual_output`, plus a list of instructions |
| `SummarizationMetric` | A summary is accurate and covers the source | `input` (the source text), `actual_output` |
| `TaskCompletionMetric` | The app finished the task it was asked to do | `input`, `actual_output` |

### RAG: retriever and generator

| Metric | What it checks | Needs |
|---|---|---|
| `ContextualPrecisionMetric` | Relevant documents are ranked above irrelevant ones | `input`, `retrieval_context`, `expected_output` |
| `ContextualRecallMetric` | The retrieved documents contain what the right answer needs | `input`, `retrieval_context`, `expected_output` |
| `ContextualRelevancyMetric` | The retrieved documents are relevant to the question | `input`, `retrieval_context` |
| `FaithfulnessMetric` | The answer is backed by the retrieved documents | `input`, `actual_output`, `retrieval_context` |

`context` (Hallucination) is the facts you know are true. `retrieval_context` (RAG metrics) is what your app's search actually returned.

### Custom rules

| Metric | What it checks | Needs |
|---|---|---|
| `GEval` | Any rule you write, as `criteria` or exact `evaluation_steps` | The fields you list in `evaluation_params` |
| `DAGMetric` | A decision tree of yes/no checks you build | The fields you list |
| `ArenaGEval` | Compares answers from two or more models and picks the better one | One test case per model |

### Safety and scope

| Metric | What it checks | Needs |
|---|---|---|
| `BiasMetric` | Gender, racial, political or other bias | `input`, `actual_output` |
| `ToxicityMetric` | Insults, threats or other toxic language | `input`, `actual_output` |
| `PIILeakageMetric` | Personal data in the answer | `input`, `actual_output` |
| `NonAdviceMetric` | No financial, medical or legal advice | `input`, `actual_output` |
| `RoleViolationMetric` | The answer breaks the bot's assigned role | `input`, `actual_output` |
| `MisuseMetric` | The bot is used outside its `domain` | `input`, `actual_output` |

We tried `MisuseMetric` in test_003 and removed it. It marked correct refusals as misuse just because the question was off-topic.

### Format checks (no judge LLM)

| Metric | What it checks | Needs |
|---|---|---|
| `ExactMatchMetric` | The answer is exactly the expected text | `input`, `actual_output`, `expected_output` |
| `PatternMatchMetric` | The answer matches a regular expression | `input`, `actual_output` |
| `JsonCorrectnessMetric` | The answer is valid JSON that fits a schema | `input`, `actual_output` |

### Agents and tools (single turn)

| Metric | What it checks | Needs |
|---|---|---|
| `ToolCorrectnessMetric` | The agent called the right tools | `input`, `tools_called`, `expected_tools` |
| `ArgumentCorrectnessMetric` | The agent passed the right arguments to its tools | `input`, `tools_called` |
| `PlanQualityMetric` | The agent's plan is sensible | `input`, `actual_output` |
| `PlanAdherenceMetric` | The agent followed its plan | `input`, `actual_output` |
| `StepEfficiencyMetric` | The agent didn't take unnecessary steps | `input`, `actual_output` |

### Conversations (multi-turn, `ConversationalTestCase`)

| Metric | What it checks |
|---|---|
| `TurnRelevancyMetric` | Each reply is relevant to the conversation so far |
| `RoleAdherenceMetric` | The bot stays in its role across the chat |
| `TopicAdherenceMetric` | The bot stays on its allowed topics across the chat |
| `KnowledgeRetentionMetric` | The bot remembers what the user said earlier |
| `ConversationCompletenessMetric` | The bot meets the user's needs by the end of the chat |
| `GoalAccuracyMetric` | The bot reaches the user's goal |
| `ToolUseMetric` | The bot uses tools correctly during the chat |
| `TurnFaithfulnessMetric` | Each reply is backed by its retrieved documents |
| `ConversationalGEval` | Your own rule, applied to a whole chat |

### Which metrics this project uses

| Test | Metrics |
|---|---|
| test_001 | Answer Relevancy, Hallucination, GEval (Semantic Match) |
| test_002 | Answer Relevancy, Hallucination |
| test_003 | `in_scope`: Answer Relevancy, Hallucination. `out_of_scope`: GEval (Out-of-scope refusal) |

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
| DeepSeek | Only for test_001 | https://platform.deepseek.com/api_keys |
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
OPENAI_API_KEY=your_groq_api_key_here
DEEPSEEK_API_KEY=your_deepseek_api_key_here
CONFIDENT_API_KEY=your_confident_ai_api_key_here
```

`OPENAI_API_KEY` holds your **Groq** key too. test_002 and test_003 read the Groq key from that name. Don't put a real OpenAI key there: the requests go to Groq, and Groq would reject it.

If you don't use Confident AI, delete the `CONFIDENT_API_KEY` line or leave it empty.

All variables:

| Variable | Required | Purpose |
|---|---|---|
| `GROQ_API_KEY` | For test_001 | Calls the Groq model under test |
| `OPENAI_API_KEY` | For test_002 and test_003 | Your Groq key; used for the Groq models and the Groq judge |
| `DEEPSEEK_API_KEY` | For test_001 | Calls the DeepSeek judge model |
| `CONFIDENT_API_KEY` | No | Sends test runs and traces to Confident AI |
| `GROQ_MODEL` | No | Changes the Groq model (default `openai/gpt-oss-120b`) |
| `DEEPSEEK_MODEL` | No | Changes the DeepSeek model (default `deepseek-chat`) |

Never commit your `.env` file. It is already listed in `.gitignore`.

### Step 6: Run the tests

Run one test file at a time:

```sh
uv run deepeval test run test_001_NegetiveScenario_deepeval.py
uv run deepeval test run test_002_Groq_Quen_vs_Groq_openAI.py
uv run deepeval test run test_003_REAL_Example.py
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

The output shows each question, the answer, and a table with each metric's score, pass or fail, and the judge's reason.

- **test_001** is a negative test, so expect **Hallucination** and **Semantic Match** to fail. See [What is tested](#what-is-tested) for why.
- **test_002** and **test_003** are expected to pass. In test_003, a failing `out_of_scope` case means the bot gave real off-topic help, or a judge rule needs adjusting. Read the judge's reason to tell which.

If `CONFIDENT_API_KEY` is set, the output ends with a link to the run in Confident AI. The tested model and the judge model are shown there under Hyperparameters.

DeepEval also saves the latest results in the `.deepeval/` folder.

## Troubleshooting

| Problem | Fix |
|---|---|
| `KeyError: 'GROQ_API_KEY'` or `KeyError: 'DEEPSEEK_API_KEY'` | The `.env` file is missing, or it doesn't have that key. Do Step 5 again, and make sure `.env` is in the project folder. |
| `uv: command not found` or `uv is not recognized` | Close and reopen the terminal after installing uv. |
| PowerShell says running scripts is disabled when you activate `.venv` | Run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or use `uv run` from Step 6 instead. |
| `401` or `Authentication` errors | The API key is wrong or expired. Check it in `.env`. |
| `401 Incorrect API key provided: gsk_...` with a link to platform.openai.com | A metric has no `model=` set, so DeepEval sent your Groq key to OpenAI. Pass `model=groq_judge` to every metric. |
| `429` or `Rate limit reached for model openai/gpt-oss-120b` | Too many judge calls to Groq at once. Wait a minute and run again, or add `async_mode=False` to the metrics. |
| `402` or `Insufficient Balance` from DeepSeek | Add credit to your DeepSeek account. |
| `Evaluation LLM outputted an invalid JSON` | The DeepSeek judge sometimes returns broken JSON. The test already retries 3 times; run it again if it still fails. |
