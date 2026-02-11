// components/FreeResponseFeedback.jsx
import { useState } from "react";

export default function FreeResponseFeedback({
  questionText,
  studentAnswer,
  correctAnswer,
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");

  const studentText = (studentAnswer || "").trim();
  if (!studentText) {
    // No answer → no feedback button
    return null;
  }

  async function requestFeedback() {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/exam-help", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content:
                "You are giving feedback on a student's free-response exam answer. " +
                "Compare the student's answer with the expected answer. " +
                "Be brief and constructive: say what is correct, what is missing, and how they could improve.",
            },
            {
              role: "user",
              content:
                `Question: ${questionText}\n\n` +
                `Student answer: ${studentText}\n\n` +
                (correctAnswer
                  ? `Expected / correct answer: ${correctAnswer}`
                  : "The instructor did not provide a single canonical answer."),
            },
          ],
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Request failed with ${res.status}`);
      }

      const data = await res.json();
      setFeedback(data.answer || "No feedback available.");
      setOpen(true);
    } catch (e) {
      setError(e.message || "Failed to get feedback.");
      setOpen(true);
    } finally {
      setLoading(false);
    }
  }

  function handleClick() {
    if (!feedback && !error) {
      // first time → fetch
      requestFeedback();
    } else {
      // toggle visibility
      setOpen((o) => !o);
    }
  }

  return (
    <div style={{ marginTop: 8 }}>
      <button
        type="button"
        onClick={handleClick}
        disabled={loading}
        style={{
          fontSize: 12,
          padding: "4px 10px",
          borderRadius: 4,
          border: "1px solid #ccc",
          background: "#f9f9f9",
          cursor: loading ? "default" : "pointer",
        }}
      >
        {loading
          ? "Getting AI feedback..."
          : open
          ? "Hide AI feedback"
          : "Show AI feedback"}
      </button>

      {open && (
        <div
          style={{
            marginTop: 6,
            padding: 8,
            borderRadius: 4,
            border: "1px solid #ddd",
            background: "#fafafa",
            fontSize: 13,
            whiteSpace: "pre-wrap",
          }}
        >
          {error ? (
            <span style={{ color: "#b00020" }}>{error}</span>
          ) : (
            feedback || "No feedback yet."
          )}
        </div>
      )}
    </div>
  );
}
