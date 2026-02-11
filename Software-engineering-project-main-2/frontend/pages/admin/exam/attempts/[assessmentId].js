// pages/admin/exam/attempts/[assessmentId].js
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import AdminLayout from "../../../../components/adminScreen/AdminLayout";

function ExamAttemptsPage() {
  const router = useRouter();
  const { assessmentId } = router.query;

  const [loading, setLoading] = useState(true);
  const [attempts, setAttempts] = useState([]);
  const [examTitle, setExamTitle] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!assessmentId) return;

    async function loadData() {
      try {
        setLoading(true);
        setError("");

        // 1) Attempts for this exam
        const [attemptRes, previewRes] = await Promise.all([
          fetch(`/api/attempts/list?assessmentId=${assessmentId}`),
          fetch(`/api/assessments/${assessmentId}/preview`),
        ]);

        const attemptsData = await attemptRes.json();
        const previewData = await previewRes.json();

        if (!attemptRes.ok || attemptsData.ok === false) {
          throw new Error(
            attemptsData.error ||
              `Failed to load attempts (HTTP ${attemptRes.status})`
          );
        }

        // exam title from preview API (shape might be {title} or {assessment:{title}})
        const title =
          previewData.title ||
          previewData.assessment?.title ||
          previewData.assessment?.Assessment?.title ||
          "";

        setExamTitle(title);
        setAttempts(attemptsData.attempts || []);
      } catch (err) {
        console.error("Error loading attempts:", err);
        setError(err.message || "Failed to load attempts.");
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, [assessmentId]);

  if (!assessmentId) {
    return (
      <div style={{ color: "#fafafaff", padding: 24 }}>
        <h1>Exam Attempts</h1>
        <p>No assessmentId in URL.</p>
      </div>
    );
  }

  return (
    <div style={{ color: "#fafafaff", maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <button
        onClick={() => router.back()}
        style={{
          marginBottom: 16,
          padding: "8px 16px",
          background: "#000",
          color: "#fff",
          borderRadius: 8,
          border: "none",
          cursor: "pointer",
        }}
      >
        ←
      </button>

      <h1>Exam Attempts</h1>
      {examTitle && (
        <h2 style={{ marginTop: 4, fontWeight: "normal" }}>
          <em>{examTitle}</em>
        </h2>
      )}

      {loading && <p>Loading…</p>}

      {error && !loading && (
        <p style={{ color: "crimson", marginTop: 8 }}>{error}</p>
      )}

      {!loading && !error && attempts.length === 0 && (
        <p style={{ marginTop: 16 }}>You have not taken this exam yet.</p>
      )}

      {!loading && !error && attempts.length > 0 && (
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginTop: 16,
            fontSize: 14,
          }}
        >
          <thead>
            <tr>
              <th
                style={{
                  textAlign: "left",
                  borderBottom: "1px solid #ccc",
                  padding: "8px 4px",
                }}
              >
                Attempt #
              </th>
              <th
                style={{
                  textAlign: "left",
                  borderBottom: "1px solid #ccc",
                  padding: "8px 4px",
                }}
              >
                Started
              </th>
              <th
                style={{
                  textAlign: "left",
                  borderBottom: "1px solid #ccc",
                  padding: "8px 4px",
                }}
              >
                Submitted
              </th>
              <th
                style={{
                  textAlign: "left",
                  borderBottom: "1px solid #ccc",
                  padding: "8px 4px",
                }}
              >
                Score
              </th>
              <th
                style={{
                  textAlign: "left",
                  borderBottom: "1px solid #ccc",
                  padding: "8px 4px",
                }}
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {attempts.map((a, idx) => (
              <tr key={a.attemptId}>
                <td style={{ padding: "6px 4px" }}>{idx + 1}</td>
                <td style={{ padding: "6px 4px" }}>
                  {a.startedAt
                    ? new Date(a.startedAt).toLocaleString()
                    : "—"}
                </td>
                <td style={{ padding: "6px 4px" }}>
                  {a.submittedAt
                    ? new Date(a.submittedAt).toLocaleString()
                    : "—"}
                </td>
                <td style={{ padding: "6px 4px" }}>
                  {a.score != null ? Number(a.score).toFixed(2) : "N/A"}
                </td>
                <td style={{ padding: "6px 4px" }}>
                  <button
                    onClick={() =>
                      router.push(`/admin/exam/results/${a.attemptId}`)
                    }
                    style={{
                      padding: "4px 10px",
                      borderRadius: 6,
                      border: "1px solid #000",
                      background: "#000",
                      color: "#fff",
                      cursor: "pointer",
                    }}
                  >
                    View Results
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

ExamAttemptsPage.getLayout = (page) => <AdminLayout>{page}</AdminLayout>;

export default ExamAttemptsPage;
