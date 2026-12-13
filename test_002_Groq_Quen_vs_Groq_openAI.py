"""Evaluate one Groq model's answer with a different Groq model as the judge.

The model under test (qwen/qwen3.8-27b on Groq) is asked a simple question
("What is 2+2? reply with just the number."), and its answer is scored by
gpt-oss-120b, also on Groq, through DeepEval:
  - AnswerRelevancy (threshold 0.9): the answer addresses the question.
  - Hallucination   (threshold 0.5): the answer does not contradict the context.

Both models use Groq's OpenAI-compatible API, with the Groq key read from
OPENAI_API_KEY in .env.

Run: deepeval test run test_002_Groq_Quen_vs_Groq_openAI.py
"""

#Deepeval Assert
from deepeval.metrics import AnswerRelevancyMetric, GEval, HallucinationMetric;
from deepeval.test_case import LLMTestCase;
from deepeval import assert_test;
from deepeval.models import OpenAIModel;

#Python lib
import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
GROQ_MODEL_UNDER_TEST = "qwen/qwen3.8-27b"     # test model (answers the question)
GROQ_JUDGE_MODEL      = "openai/gpt-oss-120b"  # judge model (scores the answer)

groq=OpenAI(
    api_key=os.getenv("OPENAI_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
            
)

def llm_response(question):
    response=groq.chat.completions.create(
        model=GROQ_MODEL_UNDER_TEST,
        messages=[{"role": "user", "content": question}],
        temperature=0.0,
        max_tokens=1000,
    )
    return response.choices[0].message.content.strip()

question = "What is 2+2? reply with just the number."
answer=llm_response(question)
print(f"\nLLM Response: {answer} from model: {GROQ_MODEL_UNDER_TEST} | judge: {GROQ_JUDGE_MODEL}\n")

# Judge model for DeepEval: a plain string like "qwen/..." is NOT an OpenAI model,
# so DeepEval would route it through LiteLLM. Wrap it as an OpenAI-compatible
# model pointing at Groq instead.
groq_judge = OpenAIModel(
    model=GROQ_JUDGE_MODEL,
    api_key=os.getenv("OPENAI_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
    cost_per_input_token=0,
    cost_per_output_token=0,
)

def test_deepeval_judge_qwen():
    tc=LLMTestCase(
        input=question,
        actual_output=answer,
        expected_output="4",
        context=["Basic Arithmatic Calculation"],
    )

    metrics=[
        AnswerRelevancyMetric(threshold=0.9, model=groq_judge),
        HallucinationMetric(threshold=0.5, model=groq_judge),
    ]

    assert_test(tc, metrics)



