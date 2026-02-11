// components/QuestionHelp.jsx
import { useState } from "react";

export default function QuestionHelp({ examTitle, questionText, questionNumber }) {
  const [isOpen, setIsOpen] = useState(false);
  const [userPrompt, setUserPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAsk() {
    setLoading(true);
    setError("");
    setAnswer("");

    try {
      const res = await fetch("/api/exam-help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content:
                "You are a helpful tutor inside an exam app. " +
                "Give hints and step-by-step guidance, but avoid just giving the final answer outright. " +
                "Keep explanations clear and concise.",
            },
            {
              role: "user",
              content:
                `Exam: ${examTitle || "Untitled exam"}\n` +
                (questionNumber ? `Question #${questionNumber}\n` : "") +
                `Question: ${questionText || ""}\n\n` +
                (userPrompt
                  ? `Student request: ${userPrompt}`
                  : "Please give me a hint on how to approach this question."),
            },
          ],
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Request failed with ${res.status}`);
      }

      const data = await res.json();
      setAnswer(data.answer || "No reply.");
    } catch (e) {
      console.error(e);
      setError(e.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ marginTop: 8 }}>
      <button
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        style={{
          fontSize: 12,
          padding: "4px 8px",
          borderRadius: 4,
          border: "1px solid #3b3b3bff",
          background: "#7026faff",
          cursor: "pointer",
        }}
      >
        {isOpen ? "Hide help" : "Need a hint?"}
      </button>

      {isOpen && (
        <div
          style={{
            marginTop: 8,
            padding: 8,
            borderRadius: 4,
            border: "1px solid #3b3a3aff",
            background: "#202020ff",
            fontSize: 13,
          }}
        >
          <div style={{ marginBottom: 6, fontWeight: 500 }}>
            Ask for help on this question
          </div>

          <textarea
            value={userPrompt}
            onChange={(e) => setUserPrompt(e.target.value)}
            placeholder="e.g. I'm stuck on the setup / I'm confused about the definitions…"
            rows={3}
            style={{
              width: "100%",
              resize: "vertical",
              padding: 6,
              fontSize: 13,
              borderRadius: 4,
              color: "#ffffffff",
              border: "1px solid #0c0b0bff",
              background: "#2e2e2eff",
              boxSizing: "border-box",
              marginBottom: 6,
            }}
          />

          <button
            type="button"
            onClick={handleAsk}
            disabled={loading}
            style={{
              fontSize: 12,
              padding: "4px 10px",
              borderRadius: 4,
              border: "none",
              cursor: loading ? "default" : "pointer",
              background: loading ? "#ccc" : "#2d6cdf",
              color: "#fff",
            }}
          >
            {loading ? "Thinking..." : "Ask for help"}
          </button>

          {error && (
            <div style={{ marginTop: 6, color: "#b00020" }}>
              {error}
            </div>
          )}

          {answer && (
            <div
              style={{
                marginTop: 8,
                padding: 6,
                borderRadius: 4,
                background: "#2e2d2dff",
                border: "1px solid #080707ff",
                whiteSpace: "pre-wrap",
              }}
            >
              {answer}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
