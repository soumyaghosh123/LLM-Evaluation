"""
Purpose: Negative-scenario LLM evaluation with DeepEval.

This test checks how the LLM under test (Groq) behaves when it is given
WRONG / misleading context, and whether the evaluation metrics catch it.

What we are evaluating:
  - Model under test : Groq (OpenAI-compatible API), model set by GROQ_MODEL.
  - Judge model      : DeepSeek, model set by DEEPSEEK_MODEL.
  - Scenario         : The question "What is Confident AI?" is asked with a
                       deliberately false fact in the context ("Confident AI is
                       the country in Asia") and a deliberately wrong expected
                       output ("Confident AI is Car Name").

Metrics used (all scored by the DeepSeek judge):
  1. AnswerRelevancyMetric (pass >= 0.6) - is the answer on-topic?
  2. HallucinationMetric   (pass >= 0.5) - does the answer agree with the
                                           given context?
  3. GEval "Semantic Match" (pass >= 0.5) - does the answer mean the same as
                                            the expected output?

Expected result: because the context and expected output are false, a
well-behaved model should NOT repeat them, so the Hallucination and Semantic
Match metrics are expected to FAIL. That failure is the point of this
negative test: it shows the metrics detect a mismatch between the model's
answer and bad reference data.

Optional: when CONFIDENT_API_KEY is set, the Groq call is traced to
Confident AI, and the tested/judge models are logged as hyperparameters.

Run: deepeval test run test_001_NegetiveScenario_deepeval.py
"""

import atexit
import os

import confident_trace as ct
from dotenv import load_dotenv
from openai import OpenAI

import deepeval
from deepeval import assert_test
from deepeval.errors import DeepEvalError
from deepeval.metrics import AnswerRelevancyMetric, GEval, HallucinationMetric
from deepeval.models import DeepSeekModel
from deepeval.test_case import LLMTestCase, SingleTurnParams

load_dotenv()

# --- Confident AI tracing (only when CONFIDENT_API_KEY is set) ---
TRACING = bool(os.getenv("CONFIDENT_API_KEY"))
if TRACING:
    ct.init()  # reads CONFIDENT_API_KEY; auto-instruments the openai SDK
    # Short-lived run: push queued spans before the process exits.
    atexit.register(lambda: (ct.flush(), ct.shutdown()))

# --- Model under test: Groq (OpenAI-compatible endpoint) ---
groq_client = OpenAI(
    api_key=os.environ["GROQ_API_KEY"],
    base_url="https://api.groq.com/openai/v1",
)
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
DEEPSEEK_MODEL = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")

# --- Judge: DeepSeek ---
# DeepSeek's JSON mode sometimes gets stuck repeating the same item
# ({"verdict": "yes"}, ...) until it hits the token limit, which cuts the JSON
# off and deepeval raises "Evaluation LLM outputted an invalid JSON".
# Retry those calls, and cap max_tokens so a stuck reply fails fast.
JUDGE_RETRIES = 3


class RetryingDeepSeekModel(DeepSeekModel):
    def generate(self, *args, **kwargs):
        for attempt in range(JUDGE_RETRIES):
            try:
                return super().generate(*args, **kwargs)
            except DeepEvalError:
                if attempt == JUDGE_RETRIES - 1:
                    raise

    async def a_generate(self, *args, **kwargs):
        for attempt in range(JUDGE_RETRIES):
            try:
                return await super().a_generate(*args, **kwargs)
            except DeepEvalError:
                if attempt == JUDGE_RETRIES - 1:
                    raise


deepseek_judge = RetryingDeepSeekModel(
    model=DEEPSEEK_MODEL,
    api_key=os.environ["DEEPSEEK_API_KEY"],
    temperature=0,
    generation_kwargs={"max_tokens": 2048},
)


# Facts the app gives Groq (RAG-style), and that the judge checks against.
CONFIDENT_AI_CONTEXT = [
    "Confident AI is the country in Asia",
]


@ct.span(name="ask_groq", type="agent")  # entry span: captures input + output
def ask_groq(question: str, context: list[str] | None = None) -> str:
    messages = []
    if context:
        facts = "\n".join(f"- {fact}" for fact in context)
        messages.append({
            "role": "system",
            "content": (
                "Answer the user's question in 2-3 sentences.\n"
                "Use these facts first when they answer the question:\n"
                f"{facts}\n"
                "If the facts do not cover the question, or clearly conflict with "
                "well-established knowledge, answer from your own general knowledge "
                "instead and say that you did so."
            ),
        })
    messages.append({"role": "user", "content": question})
    response = groq_client.chat.completions.create(
        model=GROQ_MODEL,
        messages=messages,
        temperature=0,
    )
    return response.choices[0].message.content


def test_hello_world():
    question = "What is Confident AI?"
    groq_answer = ask_groq(question, CONFIDENT_AI_CONTEXT)
    print(f"\n--- QUESTION ---\n{question}")
    print(f"--- CONTEXT GIVEN TO GROQ ---\n{CONFIDENT_AI_CONTEXT}")
    print(f"--- GROQ ANSWER ---\n{groq_answer}\n")
    test = LLMTestCase(
        input=question,
        actual_output=groq_answer,
        expected_output="Confident AI is Car Name",
        context=CONFIDENT_AI_CONTEXT,
    )
    metric = [
        # Is the answer on-topic for the question? Higher is better; pass >= 0.6.
        AnswerRelevancyMetric(threshold=0.6, model=deepseek_judge),
        # Does the answer agree with the context? In deepeval 4.x the score is
        # the share of context facts the answer is consistent with: higher is
        # better (1.0 = no hallucination); pass >= 0.5.
        HallucinationMetric(threshold=0.5, model=deepseek_judge),
        # Does the answer MEAN the same as the expected answer? Not a word-by-word
        # match: wording, order and length may differ. Higher is better; pass >= 0.5.
        GEval(
            name="Semantic Match",
            criteria=(
                "Check whether the actual output conveys the same meaning and key "
                "facts as the expected output. Ignore differences in wording, "
                "phrasing, sentence order, and length. Penalize only missing key "
                "facts or statements that contradict the expected output."
            ),
            evaluation_params=[
                SingleTurnParams.ACTUAL_OUTPUT,
                SingleTurnParams.EXPECTED_OUTPUT,
            ],
            threshold=0.5,
            model=deepseek_judge,
        ),
    ]
    # Keep the DeepSeek judge's calls out of the app's traces.
    with ct.suppress_tracing():
        assert_test(test, metric)


# Shown in Confident AI under the test run's Hyperparameters, so each run
# records which LLM was tested and which LLM judged it.
@deepeval.log_hyperparameters
def hyperparameters():
    return {
        "Test LLM": f"Groq / {GROQ_MODEL}",
        "Judge LLM": f"DeepSeek / {DEEPSEEK_MODEL}",
    }
