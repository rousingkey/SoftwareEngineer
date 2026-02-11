import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method Not Allowed" });

  try {
    const attemptId = Number(req.query.attemptId);
    if (!attemptId) return res.status(400).json({ error: "Missing attemptId" });

    // 1) load attempt + its assessment's questions
    const attempt = await prisma.examAttempts.findUnique({
      where: { attemptId },
      include: {
        Assessments: {
          include: { questions: true },
        },
      },
    });
    if (!attempt) return res.status(404).json({ error: "Attempt not found" });
    if (attempt.submittedAt) return res.status(400).json({ error: "Already submitted" });

    // time limit check
    if (attempt.timeLimitMins) {
      const expires = new Date(attempt.startedAt.getTime() + attempt.timeLimitMins * 60_000);
      if (new Date() > expires) return res.status(400).json({ error: "Attempt expired" });
    }

    // 2) grade (MCQ: compare saved value with correct answer in question.answer JSON)
    const responses = attempt.responses || {};
    let correct = 0;
    let total = 0;

    for (const q of attempt.Assessments.questions) {
      // Only grade MCQ automatically; ignore FREE_RESPONSE here
      if (q.type !== "MCQ") continue;

      total += 1;

      const given = responses[String(q.questionId)] ?? responses[q.questionId]; // handle numeric/string keys
      // question.answer is JSON; we expect { "correct": "4" } OR { "answers": ["4"] }
      let correctVal = null;
      try {
        if (q.answer && typeof q.answer === "object") {
          if (Array.isArray(q.answer.answers)) correctVal = q.answer.answers[0];
          if (q.answer.correct !== undefined) correctVal = q.answer.correct;
        }
      } catch (_) {}

      if (given != null && correctVal != null && String(given) === String(correctVal)) {
        correct += 1;
      }
    }

    // 3) save score and submit
    await prisma.examAttempts.update({
      where: { attemptId },
      data: {
        submittedAt: new Date(),
        score: total === 0 ? 0 : correct, // store raw correct count; you can change to % later
      },
    });

    return res.status(200).json({ ok: true, score: correct, total });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}
