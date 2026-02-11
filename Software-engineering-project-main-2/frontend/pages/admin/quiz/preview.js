// pages/admin/quiz/preview.js
import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AutoMath from "../../../components/AutoMath";
import AdminLayout from "../../../components/adminScreen/AdminLayout";
import ReactMarkdown from "react-markdown";

const isBrowser = typeof window !== "undefined";

function InlineHelp({ questionText }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // messages shown in the transcript (we'll mark user-typed vs internal)
  const [messages, setMessages] = useState([
    {
      role: "system",
      content:
        "You are a Socratic tutor. Give exactly ONE short hint (1–2 sentences) per request. Do NOT reveal the solution unless the student explicitly says 'reveal answer'. Prefer asking guiding questions.",
    },
    { role: "assistant", content: "Click ‘Get Hint’ to start. Ask for ‘Next Hint’ if you need more." },
  ]);

  const [hintStep, setHintStep] = useState(1);
  const [revealed, setRevealed] = useState(false);

  // --- helpers ---
  const normalizeMath = (text = "") =>
    String(text)
      .replace(/\\\[/g, "$$")
      .replace(/\\\]/g, "$$")
      .replace(/\\\(/g, "$")
      .replace(/\\\)/g, "$")
      .replace(/\r?\n{3,}/g, "\n\n")
      .trim();

  // Build the internal user prompt we send to the API,
  // but DON'T show these internals in the transcript.
  function buildInternalPrompt(extra) {
    return [
      `Question: ${questionText}`,
      `Hint step: ${hintStep}`,
      extra, // e.g., "Give one hint..." / "Reveal answer..."
    ]
      .filter(Boolean)
      .join("\n");
  }

  async function askTutor(internalPrompt, showUserText = null) {
    setLoading(true);

    // Add a hidden/internal user message for the API call
    const nextForUi = [
      ...messages,
      ...(showUserText
        ? [{ role: "user", content: showUserText, meta: { typed: true } }]
        : []),
    ];

    // What we actually send to the API (strip meta + use internalPrompt)
    const apiMessages = [
      ...nextForUi.map(({ role, content }) => ({ role, content })).filter(m => m.role !== "user" || m.meta?.typed), // keep only typed user msgs
      { role: "user", content: internalPrompt }, // append internal instruction user msg
    ];

    setMessages(nextForUi);

    try {
      const res = await fetch("/api/quiz-help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: apiMessages.map(({ role, content }) => ({ role, content })) }),
      });
      const data = await res.json().catch(() => ({}));
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.answer || "Sorry, I couldn't get a reply." },
      ]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Network error. Try again." }]);
    } finally {
      setLoading(false);
    }
  }

  const getHint = () => {
    setRevealed(false);
    const internal = buildInternalPrompt(
      "Give ONE concise hint only (1–2 sentences). Ask a guiding question. Do NOT reveal the solution."
    );
    askTutor(internal);
  };

  const nextHint = () => {
    setHintStep((s) => s + 1);
    getHint();
  };

  const revealAnswer = () => {
    setRevealed(true);
    const internal = buildInternalPrompt(
      "The student explicitly requests: reveal answer. Provide a brief solution outline (3–5 short steps) and the final answer."
    );
    askTutor(internal);
  };

  const sendFreeform = () => {
    const txt = input.trim();
    if (!txt) return;
    setInput("");
    const internal = buildInternalPrompt(
      revealed
        ? `Student follow-up: ${txt}\nYou may show the solution succinctly.`
        : `Student follow-up: ${txt}\nGive ONE small hint only; do NOT reveal the solution.`
    );
    // show the student's typed message, but not the internal lines
    askTutor(internal, txt);
  };

  return (
    <div style={{ marginTop: 8 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #ddd", background: "#fff" }}
      >
        {open ? "Close Help" : "Get Help"}
      </button>

      {open && (
        <div style={{ marginTop: 8, padding: 10, border: "1px solid #e5e5e5", borderRadius: 8, maxWidth: 560 }}>
          {/* controls */}
          <div style={{ display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
            <button onClick={getHint} disabled={loading} style={{ padding: "6px 10px", borderRadius: 6 }}>
              {loading ? "…" : "Get Hint"}
            </button>
            <button onClick={nextHint} disabled={loading} style={{ padding: "6px 10px", borderRadius: 6 }}>
              {loading ? "…" : "Next Hint"}
            </button>
            <button onClick={revealAnswer} disabled={loading} style={{ padding: "6px 10px", borderRadius: 6 }}>
              {loading ? "…" : "Reveal Answer"}
            </button>
            <span style={{ alignSelf: "center", color: "#555" }}>Hint #{hintStep}</span>
          </div>

          {/* transcript: hide system; hide internal user prompts */}
          <div style={{ maxHeight: 180, overflowY: "auto", marginBottom: 8 }}>
            {messages
              .filter((m) => m.role !== "system")
              .filter((m) => !(m.role === "user" && !m.meta?.typed)) // hide internal "Question/Hint step" user messages
              .map((m, i) => (
                <div key={i} style={{ margin: "6px 0", whiteSpace: "pre-wrap" }}>
                  <strong>{m.role === "user" ? "You" : "Tutor"}:</strong>{" "}
                  <AutoMath text={normalizeMath(m.content)} />
                </div>
              ))}
          </div>

          {/* freeform */}
          <div style={{ display: "flex", gap: 6 }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a follow-up…"
              style={{ flex: 1, padding: 8, borderRadius: 6, border: "1px solid #ddd" }}
            />
            <button
              onClick={sendFreeform}
              disabled={loading}
              style={{ padding: "8px 12px", borderRadius: 6, background: "#000", color: "#fff" }}
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function QuizPreview() {
  const router = useRouter();
  const [quiz, setQuiz] = useState(null);
  const [showAnswers, setShowAnswers] = useState(false);
  const [showExplanations, setShowExplanations] = useState(false);

  // Load the quiz we saved in sessionStorage
  useEffect(() => {
    if (!isBrowser) return;
    try {
      const raw = sessionStorage.getItem("latestQuiz");
      if (raw) setQuiz(JSON.parse(raw));
    } catch {
      // ignore parse errors
    }
  }, []);

  // best-effort helper to read answers regardless of shape
  const getAnswerText = (q) => {
    if (!q) return null;
    if (q.type === "mcq" && Array.isArray(q.options) && Number.isInteger(q.answerIndex)) {
      const t = q.options[q.answerIndex];
      return typeof t === "string" ? t : null;
    }
    return q.answerText ?? q.answer ?? q.correct ?? q.solution ?? null;
  };

  const mcLetter = (q) =>
    q?.type === "mcq" && Number.isInteger(q?.answerIndex)
      ? String.fromCharCode(65 + q.answerIndex)
      : null;

  if (!quiz) {
    return (
      <div style={{ maxWidth: 900, margin: "-25px 0", padding: 16 }}>
        <h1>No quiz to show</h1>
        <p>Go create one first.</p>
        <button
          onClick={() => router.push("/admin/create-quiz")}
          style={{ padding: "10px 16px", background: "black", color: "white", borderRadius: 8 }}
        >
          Generate a New Quiz
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 900, padding: 16, margin: "-35px 0" }}>
      <h1>Quiz Preview</h1>

      {/* Action bar */}
      <div style={{ display: "flex", gap: 8, margin: "8px 0 16px" }}>
        <button
          onClick={() => router.push("/admin/create-quiz")}
          style={{ padding: "10px 16px", background: "black", color: "white", borderRadius: 8 }}
        >
          Generate a New Quiz
        </button>

        <button
          onClick={() => setShowAnswers((s) => !s)}
          style={{
            padding: "10px 16px",
            borderRadius: 8,
            border: "1px solid #ddd",
            background: showAnswers ? "#111" : "#fff",
            color: showAnswers ? "#fff" : "#111",
          }}
        >
          {showAnswers ? "Hide Answers" : "Show Answers"}
        </button>

        <button
          onClick={() => setShowExplanations((s) => !s)}
          disabled={!showAnswers}
          style={{
            padding: "10px 16px",
            borderRadius: 8,
            border: "1px solid #ddd",
            background: showExplanations ? "#111" : "#fff",
            color: showExplanations ? "#fff" : "#111",
            opacity: !showAnswers ? 0.6 : 1,
            cursor: !showAnswers ? "not-allowed" : "pointer",
          }}
        >
          {showExplanations ? "Hide Explanations" : "Show Explanations"}
        </button>
      </div>

      <h2><AutoMath text={quiz.title || ""} /></h2>

      <ol>
        {quiz.questions?.map((q, i) => {
          const ansText = getAnswerText(q);
          const letter = mcLetter(q);
          return (
            <li key={q?.id || i} style={{ marginBottom: 14 }}>
              <div><AutoMath text={q?.prompt || ""} /></div>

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

              {showAnswers && (ansText || letter) && (
                <div style={{ marginTop: 6 }}>
                  <strong>Answer:</strong>{" "}
                  {letter ? `${letter}. ` : ""}
                  {ansText ? <AutoMath text={ansText} /> : null}
                </div>
              )}

              {showAnswers && showExplanations && q?.explanation && (
                <div style={{ color: "#555", marginTop: 4 }}>
                  Why: <AutoMath text={q.explanation} />
                </div>
              )}
              <InlineHelp questionText={q?.prompt || ""} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

QuizPreview.getLayout = (page) => <AdminLayout>{page}</AdminLayout>;

