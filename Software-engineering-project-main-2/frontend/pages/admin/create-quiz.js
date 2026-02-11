// pages/admin/create-quiz.js
import { useState } from "react";
import { useRouter } from "next/router";
import AutoMath from "../../components/AutoMath";
import AdminLayout from "../../components/adminScreen/AdminLayout";

export default function AdminCreateQuizzes() {
  const [topic, setTopic] = useState("");
  const [num, setNum] = useState(5);
  const [difficulty, setDifficulty] = useState("Medium"); // UI label; normalize on submit
  const [questionTypeUI, setQuestionTypeUI] = useState("Mixed"); // UI label
  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState(null);
  const [error, setError] = useState("");
  const router = useRouter();
  const [provider, setProvider] = useState("OpenAI");

  // Toggles (both default hidden)
  const [showAnswers, setShowAnswers] = useState(false);
  const toggleAnswers = () => setShowAnswers((s) => !s);
  const [showExplanations, setShowExplanations] = useState(false);
  const toggleExplanations = () => setShowExplanations((s) => !s);

  // Robust normalizer: UI label -> backend/render code
  function normalizeQT(label) {
    const s = String(label || "").toLowerCase().trim();
    if (s.includes("free")) return "short"; // "Free Response"
    if (s.includes("mult") || s.includes("choice")) return "mcq"; // "Multiple Choice"
    return "mixed"; // "Mixed" or anything else
  }

  // Safely get an answer string from any question
  function getAnswerText(q) {
    if (!q) return null;
    if (q.type === "mcq" && Array.isArray(q.options) && Number.isInteger(q.answerIndex)) {
      const t = q.options[q.answerIndex];
      return typeof t === "string" ? t : null;
    }
    return q.answerText ?? q.answer ?? q.correct ?? q.solution ?? null;
  }

  // If user asked for Free Response but backend returned MCQs, convert client-side
  function coerceFreeResponseIfNeeded(qz, selectedCode) {
    if (!qz || !Array.isArray(qz.questions)) return qz;
    if (selectedCode !== "short") return qz;

    const converted = {
      ...qz,
      questions: qz.questions.map((q) => {
        if (q?.type === "short") return q; // already FR
        const ans = getAnswerText(q);
        return {
          ...q,
          type: "short",
          answerText: ans || "",
          options: undefined,
          answerIndex: undefined,
        };
      }),
    };
    return converted;
  }

  // Add answerIndex if backend only gave an answer string
  function ensureAnswerIndex(q) {
    if (q?.type !== "mcq" || !Array.isArray(q.options)) return q;
    if (Number.isInteger(q.answerIndex)) return q;

    const answerText = q.answerText ?? q.answer ?? q.correct ?? q.solution ?? null;
    if (!answerText) return q;

    const idx = q.options.findIndex(
      (opt) => String(opt).trim().toLowerCase() === String(answerText).trim().toLowerCase()
    );
    return idx >= 0 ? { ...q, answerIndex: idx } : q;
  }

  async function handleGenerate(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setQuiz(null);

    // reset toggles for a fresh view each time
    setShowAnswers(false);
    setShowExplanations(false);

    try {
      const selectedCode = normalizeQT(questionTypeUI);

      const payload = {
        topic: (topic || "").trim(),
        numQuestions: Number(num),
        difficulty: String(difficulty || "").toLowerCase(), // easy|medium|hard|impossible
        // send multiple shapes to maximize backend compatibility
        questionType: selectedCode,
        question_type: selectedCode,
        type: selectedCode,
        provider,
      };

      if (!payload.topic) throw new Error("Please enter a topic.");
      if (!payload.numQuestions || payload.numQuestions < 1) {
        throw new Error("Questions must be at least 1.");
      }

      const res = await fetch("/api/generate-quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to generate quiz.");

      let finalQuiz = coerceFreeResponseIfNeeded(data.quiz ?? null, selectedCode);

      // ensure MCQs have answerIndex so the ✅ can show
      if (finalQuiz?.questions) {
        finalQuiz = {
          ...finalQuiz,
          questions: finalQuiz.questions.map(ensureAnswerIndex),
        };
      }

      // you were already doing this; keep it
      sessionStorage.setItem("latestQuiz", JSON.stringify(finalQuiz));
      router.push("/admin/quiz/preview");
      return;
    } catch (err) {
      setError(err?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 900, margin: "-35px 0", padding: 16 }}>
      <h1 style={{ fontFamily: "Times New Roman, serif" }}>Create Quizzes</h1>

      <form onSubmit={handleGenerate} style={{ display: "grid", gap: 12, maxWidth: 520 }}>
        <label style={{ display: "grid", gap: 8, width: 200 }}>
          Topic
          <input value={topic} onChange={(e) => setTopic(e.target.value)} />
        </label>

        <label style={{ display: "grid", gap: 8, width: 200 }}>
          AI Platform for Generation
          <select value={provider} onChange={(e) => setProvider(e.target.value)}>
            <option value="openai">OpenAI</option>
            <option value="perplexity">Perplexity</option>
            <option value="gemini">Gemini</option>
          </select>
        </label>


        <label style={{ display: "grid", gap: 8, width: 200 }}>
          Questions
          <input
            type="number"
            min="1"
            max="25"
            value={num}
            onChange={(e) => setNum(e.target.value)}
          />
        </label>

        <label style={{ display: "grid", gap: 8, width: 200 }}>
          Difficulty
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
            <option>Impossible</option>
          </select>
        </label>

        <label style={{ display: "grid", gap: 8, width: 200 }}>
          Question Type
          <select value={questionTypeUI} onChange={(e) => setQuestionTypeUI(e.target.value)}>
            <option>Multiple Choice</option>
            <option>Free Response</option>
            <option>Mixed</option>
          </select>
        </label>

        <button
          style={{ width: 200, height: 40, color: "white", backgroundColor: "black" }}
          type="submit"
          disabled={loading || !topic.trim()}
        >
          {loading ? "Generating…" : "Create Quiz"}
        </button>
      </form>

      {error && <p style={{ color: "crimson", marginTop: 12 }}>{error}</p>}

      {quiz && Array.isArray(quiz.questions) && (
        <div style={{ marginTop: 24 }}>
          {/* Toggles */}
          <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
            <button
              type="button"
              onClick={toggleAnswers}
              style={{
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #ddd",
                background: showAnswers ? "#111" : "#fff",
                color: showAnswers ? "#fff" : "#111",
                cursor: "pointer",
              }}
            >
              {showAnswers ? "Hide Answers" : "Show Answers"}
            </button>

            <button
              type="button"
              onClick={toggleExplanations}
              disabled={!showAnswers}
              style={{
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #ddd",
                background: showExplanations ? "#111" : "#fff",
                color: showExplanations ? "#fff" : "#111",
                cursor: !showAnswers ? "not-allowed" : "pointer",
                opacity: !showAnswers ? 0.6 : 1,
              }}
            >
              {showExplanations ? "Hide Explanations" : "Show Explanations"}
            </button>
          </div>

          <h2>
            <AutoMath text={quiz.title || ""} />
          </h2>
          <ol>
            {quiz.questions.map((q, i) => {
              const ansText = getAnswerText(q);
              const mcLetter =
                q?.type === "mcq" && Number.isInteger(q?.answerIndex)
                  ? String.fromCharCode(65 + q.answerIndex)
                  : null;

              return (
                <li key={q?.id || i} style={{ marginBottom: 12 }}>
                  <div>
                    <AutoMath text={q?.prompt || ""} />
                  </div>

                  {/* Only render options for true MCQ */}
                  {q?.type === "mcq" && Array.isArray(q.options) && (
                    <ul style={{ listStyle: "upper-alpha", marginTop: 6 }}>
                      {q.options.map((opt, idx) => (
                        <li key={idx} style={{ marginTop: 2 }}>
                          <AutoMath text={opt || ""} />
                          {showAnswers && idx === q?.answerIndex ? " ✅" : ""}
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Answer line only when answers are shown */}
                  {showAnswers && (ansText || mcLetter) && (
                    <div style={{ marginTop: 6 }}>
                      <strong>Answer:</strong>{" "}
                      {mcLetter ? `${mcLetter}. ` : ""}
                      {ansText ? <AutoMath text={ansText} /> : null}
                    </div>
                  )}

                  {/* Explanations only when toggle is on (and answers shown) */}
                  {showAnswers && showExplanations && q?.explanation && (
                    <div style={{ color: "#555", marginTop: 4 }}>
                      Why: <AutoMath text={q.explanation} />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}

// attach your sidebar layout (so it always shows)
AdminCreateQuizzes.getLayout = (page) => <AdminLayout>{page}</AdminLayout>;
