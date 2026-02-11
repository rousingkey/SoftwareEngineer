// pages/admin/exam/preview.js
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import AutoMath from "../../../components/AutoMath";
import AdminLayout from "../../../components/adminScreen/AdminLayout";


function PreviewExamPage() {
  const router = useRouter();

  // support both ?assessmentId= and ?id= just in case
  const rawId = router.query.assessmentId || router.query.id;
  const assessmentId = rawId ? Number(rawId) : null;

  const [loading, setLoading] = useState(true);
  const [exam, setExam] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!assessmentId) return;

    async function loadExam() {
      try {
        setLoading(true);
        setError("");

        const res = await fetch(`/api/assessments/${assessmentId}/preview`);
        const data = await res.json();

        if (!res.ok || data.ok !== true) {
          throw new Error(data.error || `Failed to load exam (HTTP ${res.status})`);
        }

        setExam(data);
      } catch (err) {
        console.error("Error loading exam preview:", err);
        setError(err.message || "Failed to load exam preview.");
      } finally {
        setLoading(false);
      }
    }

    loadExam();
  }, [assessmentId]);

  if (!assessmentId) {
    return (
      <AdminLayout>
        <div style={{ 
          
          color: "#fafafaff",
          padding: 24
          
          }}>
          <h1>Exam Preview</h1>
          <p style={{ color: "crimson" }}>No assessmentId provided in URL.</p>
        </div>
      </AdminLayout>
    );
  }

  if (loading) {
    return (
      <AdminLayout>
        <div style={{ 
          
          color: "#fafafaff",
          padding: 24 
          
          }}>
          <h1>Exam Preview</h1>
          <p>Loading exam…</p>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div style={{ padding: 24 }}>
          <h1>Exam Preview</h1>
          <p style={{ color: "crimson" }}>{error}</p>
          <button
            onClick={() => router.push("/admin/past-exams")}
            style={{
              marginTop: 12,
              padding: "8px 14px",
              borderRadius: 6,
              border: "1px solid #000",
            }}
          >
            Back to Past Exams
          </button>
        </div>
      </AdminLayout>
    );
  }

  const { title, timeLimitMins, questions } = exam;

  return (
    <AdminLayout>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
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

<h1 style={{ color: "#fafafa" }}>Preview Exam</h1>

        <h2 style={{ 
          color: "#fafafaff",
          marginTop: 8 }}>
          <AutoMath text={title || ""} />
        </h2>

        {timeLimitMins != null && (
          <p style={{ 
            
            color: "#fafafaff",
            marginTop: 4 
            
            }}>
            Time limit: <strong>{timeLimitMins} minutes</strong>
          </p>
        )}

        <ol style={{ 
          color: "#fafafaff",
          marginTop: 16 }}>
          {questions?.map((q) => (
            <li key={q.questionId} style={{ marginBottom: 16 }}>
              <div style={{ 
                color: "#fafafaff",
                marginBottom: 6 }}>
                <AutoMath text={q.text || ""} />
              </div>

              {q.type === "MCQ" && Array.isArray(q.options) && (
                <ul style={{ paddingLeft: 24 }}>
                  {q.options.map((opt, idx) => (
                    <li key={idx}>
                      <AutoMath text={opt} />
                      {q.correctText && opt === q.correctText && (
                        <span style={{ 
                          
                          marginLeft: 8, 
                          color: "#2bec65ff", 
                          fontStyle: "italic" 
                          
                          }}>
                          (correct)
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {q.type === "FREE_RESPONSE" && (
                <p style={{ 
                  
                  fontStyle: "italic", 
                  color: "#f0f0f0ff" 
                  
                  }}>
                  Free-response question (no predefined options).
                </p>
              )}
            </li>
          ))}
        </ol>
      </div>
    </AdminLayout>
  );
}

export default PreviewExamPage;
