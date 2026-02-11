// pages/api/generate-quiz.js
import { generateQuiz } from "../../lib/llm";

const QT_MAP = {
  mcq: "mcq",
  "multiple choice": "mcq",
  "multiple_choice": "mcq",
  short: "short",
  "free response": "short",
  "free_response": "short",
  mixed: "mixed",
};

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const {
    topic,
    length,
    numQuestions,
    difficulty,
    questionType,
    question_type,
    type,
    provider = "openai",
    model,
  } = req.body || {};

  if (!topic || !String(topic).trim()) {
    return res.status(400).json({ error: "Missing topic" });
  }

  // count: accept length or numQuestions; clamp 1..25
  const nRaw = Number.isFinite(Number(length)) ? Number(length) : Number(numQuestions);
  const count = Math.max(1, Math.min(Number.isFinite(nRaw) ? nRaw : 5, 25));

  const diff = String(difficulty || "medium").toLowerCase();

  // normalize question type
  const qtIncoming = String(questionType || question_type || type || "mixed").toLowerCase();
  const qt = QT_MAP[qtIncoming] || "mixed";

  try {
    const quiz = await generateQuiz({
      topic: String(topic).trim(),
      numQuestions: count,
      difficulty: diff,
      questionType: qt,
      provider,
      model,
    });

    if (!quiz?.questions?.length) {
      return res.status(502).json({ error: "Model returned no questions" });
    }

    return res.status(200).json({ quiz });
  } catch (e) {
    console.error("generate-quiz error:", e);
    return res.status(500).json({ error: "Internal error" });
  }
}


