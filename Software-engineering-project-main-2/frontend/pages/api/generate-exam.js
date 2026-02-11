// pages/api/generate-exam.js
import { generateExam } from "../../lib/llm";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = req.body || {};
    const topic = String(body.topic || "").trim();
    if (!topic) return res.status(400).json({ error: "Missing topic" });

    // counts
    const nRaw = Number.isFinite(Number(body.length))
      ? Number(body.length)
      : Number(body.numQuestions);
    const numQuestions = Math.max(
      1,
      Math.min(Number.isFinite(nRaw) ? nRaw : 5, 100)
    );

    // difficulty + question type
    const difficulty = String(body.difficulty || "medium").toLowerCase();
    const qtIncoming = String(
      body.questionType || body.question_type || body.type || "mixed"
    ).toLowerCase();
    const QT_MAP = {
      mcq: "mcq",
      "multiple choice": "mcq",
      multiple_choice: "mcq",
      short: "short",
      "free response": "short",
      free_response: "short",
      mixed: "mixed",
    };
    const questionType = QT_MAP[qtIncoming] || "mixed";

    // 1) Call LLM
    const exam = await generateExam({
      topic,
      numQuestions,
      difficulty,
      questionType,
    });

    if (!exam?.questions || !Array.isArray(exam.questions) || !exam.questions.length) {
      return res.status(502).json({ error: "Model returned no questions" });
    }

    // 2) Normalize into `items` shape
    const toStr = (v) => (v == null ? "" : String(v)).trim();
    const toStrArray = (v) => {
      if (Array.isArray(v)) return v.map((x) => toStr(x)).filter(Boolean);
      try {
        const parsed = typeof v === "string" ? JSON.parse(v) : v;
        return Array.isArray(parsed)
          ? parsed.map((x) => toStr(x)).filter(Boolean)
          : [];
      } catch {
        return [];
      }
    };

    const items = exam.questions.map((q) => {
      const text =
        toStr(q.text) ||
        toStr(q.question) ||
        toStr(q.prompt) ||
        "";

      let options = toStrArray(q.options ?? q.choices ?? null);

      // dedupe options (case-sensitive, preserve order)
      if (options.length) {
        const seen = new Set();
        options = options.filter((o) =>
          seen.has(o) ? false : (seen.add(o), true)
        );
      }

      // infer correct answer
      let correct = null;
      if (q.correct != null) correct = toStr(q.correct);
      else if (q.answer != null) correct = toStr(q.answer);
      else if (Number.isInteger(q.correct_index) && options[q.correct_index]) {
        correct = options[q.correct_index];
      } else if (
        Number.isInteger(q.answer_index) &&
        options[q.answer_index]
      ) {
        correct = options[q.answer_index];
      } else if (Array.isArray(q.answers) && q.answers.length) {
        correct = toStr(q.answers[0]);
      } else if (typeof q.explanation === "string" && options.length) {
        const exp = q.explanation.toLowerCase();
        const hit = options.find((o) => exp.includes(o.toLowerCase()));
        if (hit) correct = hit;
      }

      // MCQ
      if (options.length >= 2) {
        if (!correct) correct = options[0];

        const ci = options.find(
          (o) => o.toLowerCase() === correct.toLowerCase()
        );
        if (ci) correct = ci;
        else {
          options = [correct, ...options];
          const seen2 = new Set();
          options = options.filter((o) => {
            const key = o.toLowerCase();
            if (seen2.has(key)) return false;
            seen2.add(key);
            return true;
          });
        }

        return { text, type: "MCQ", options, answer: { correct } };
      }

      // FREE_RESPONSE
      return {
        text,
        type: "FREE_RESPONSE",
        options: null,
        answer: q.rubric ? { rubric: toStr(q.rubric) } : null,
      };
    });

    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

    // 3) generate-only mode (no DB write, but full items & exam back)
    const titleForExam = toStr(body.title) || `${topic} Quiz`;

    const previewQuestions = items.map((item) => {
      const options = item.options || [];
      if (item.type === "MCQ") {
        const correct = toStr(item.answer?.correct || "");
        let idx = -1;
        if (correct) {
          idx = options.findIndex(
            (o) => o.toLowerCase() === correct.toLowerCase()
          );
        }
        return {
          prompt: item.text,
          type: "mcq",
          options,
          answerIndex: idx >= 0 ? idx : null,
          answerText: correct || null,
        };
      } else {
        return {
          prompt: item.text,
          type: "free_response",
          options: [],
          answerIndex: null,
          answerText: item.answer?.rubric
            ? toStr(item.answer.rubric)
            : null,
        };
      }
    });

    const examForPreview = {
      title: titleForExam,
      questions: previewQuestions,
    };

    if (body.generateOnly) {
      return res.status(200).json({
        ok: true,
        mode: "generateOnly",
        topic,
        numQuestions: items.length,
        items,
        exam: examForPreview,
      });
    }

    // 4) Create → validate → publish (your existing route does the heavy lifting)
    
const createResp = await fetch(`${baseUrl}/api/assessments/create`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    cookie: req.headers.cookie || "",
  },
  body: JSON.stringify({
    title: titleForExam,
    description: toStr(body.description) || "generated",
    // we’ve scrapped classId, so don’t send it at all
    timeLimitMin: Number.isFinite(Number(body.timeLimitMin))
      ? Number(body.timeLimitMin)
      : 20,
    items,
  }),
});


    const created = await createResp.json();
    if (!createResp.ok) {
      return res.status(createResp.status).json({
        ok: false,
        error: created?.error || "Create failed",
        details: created?.issues || created?.details || null,
        itemsTried: items.length,
      });
    }

    // 🔥 This is what the admin preview needs
    return res.status(200).json({
      ok: true,
      assessmentId: created.assessmentId,
      published: !!created.published,
      exam: examForPreview,
    });
  } catch (err) {
    console.error("[generate-exam] error:", err);
    return res.status(500).json({ error: "Internal error" });
  }
}







