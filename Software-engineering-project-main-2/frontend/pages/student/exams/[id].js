import { useEffect, useState } from "react";
import { useRouter } from "next/router";

export default function TakeExam() {
  const router = useRouter();
  const { id } = router.query; // assessmentId from URL
  const [attemptId, setAttemptId] = useState(null);
  const [expiresAt, setExpiresAt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({}); // { [questionId]: value }
  const [status, setStatus] = useState("");

  // Normalize a value into a string array (used for MCQ options)
  const toStringArray = (v) => {
    if (Array.isArray(v)) return v.map((x) => String(x));
    if (v == null) return [];
    try {
      const parsed = typeof v === "string" ? JSON.parse(v) : v;
      return Array.isArray(parsed) ? parsed.map((x) => String(x)) : [];
    } catch {
      return [];
    }
  };

  // Fallback prompt: prefer q.text; if blank, try options[0]; else placeholder
  const promptOf = (q) => {
    const t = (q.text ?? "").trim();
    if (t) return t;
    const opts = toStringArray(q.options);
    return opts.length ? String(opts[0]) : "(Question missing text)";
  };

  // Start exam
  const startExam = async (assessmentId) => {
    setStatus("Starting exam...");
    const r = await fetch(`/api/exams/${assessmentId}/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: 2 }), // TODO: replace with real session user
    });
    const data = await r.json();
    if (!r.ok || !data.ok) throw new Error(data.error || "Failed to start");
    setAttemptId(data.attemptId);
    setExpiresAt(data.expiresAt);
    setQuestions((data.questions || []).map((q) => ({
      ...q,
      _prompt: promptOf(q),
      _options: q.type === "MCQ" ? toStringArray(q.options) : null,
    })));
    setStatus("");
  };

  useEffect(() => {
    if (!id) return;
    startExam(id).catch((e) => setStatus(e.message));
  }, [id]);

  const choose = async (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    if (!attemptId) return;
    await fetch(`/api/attempts/${attemptId}/answer`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId, value }),
    });
  };

  const submit = async () => {
    if (!attemptId) return;
    setStatus("Submitting…");
    const r = await fetch(`/api/attempts/${attemptId}/submit`, { method: "POST" });
    const data = await r.json();
    if (!r.ok || !data.ok) {
      setStatus(data.error || "Submit failed");
      return;
    }
    setStatus(`Submitted! Score: ${data.score}/${data.total}`);
  };

  return (
    <main className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-2">Exam</h1>
      {expiresAt && (
        <p className="text-sm mb-4">
          Ends at: {new Date(expiresAt).toLocaleTimeString()}
        </p>
      )}
      {status && <p className="mb-4 text-blue-700">{status}</p>}

      {questions.map((q, idx) => (
        <div key={q.questionId} className="border rounded p-4 mb-4">
          <p className="font-medium mb-2">
            {idx + 1}. {q._prompt}
          </p>

          {q.type === "MCQ" ? (
            <div className="space-y-2">
              {(q._options || []).map((opt, i) => (
                <label key={i} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name={`q-${q.questionId}`}
                    checked={answers[q.questionId] === opt}
                    onChange={() => choose(q.questionId, opt)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
              {(!q._options || q._options.length === 0) && (
                <p className="text-sm text-gray-600">No options provided.</p>
              )}
            </div>
          ) : (
            <textarea
              className="w-full border rounded p-2"
              rows={4}
              value={answers[q.questionId] || ""}
              onChange={(e) => choose(q.questionId, e.target.value)}
              placeholder="Type your answer…"
            />
          )}
        </div>
      ))}

      {!!questions.length && (
        <button
          onClick={submit}
          className="px-4 py-2 rounded bg-black text-white"
        >
          Submit
        </button>
      )}
    </main>
  );
}

