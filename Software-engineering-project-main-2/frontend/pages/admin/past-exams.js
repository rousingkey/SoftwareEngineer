import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "../../components/adminScreen/AdminLayout";

export default function PastExams() {
  const [exams, setExams] = useState([]);
  const [error, setError] = useState("");
  const router = useRouter();

  const headingColor = "#ffffffff"; // Customizable heading color

  useEffect(() => {
    async function loadExams() {
      try {
        const res = await fetch("http://localhost:4000/assessments/mine", {
          credentials: "include",
        });
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Failed to load exams");
          return;
        }

        setExams(data.assessments || []);
      } catch (err) {
        console.error(err);
        setError("Network error");
      }
    }

    loadExams();
  }, []);

  const buttonStyle = {
    padding: "6px 12px",
    border: "none",
    borderRadius: 4,
    color: "#ffffffff",
    fontWeight: "bold",
    cursor: "pointer",
    transition: "all 0.2s ease-in-out",
  };

  const handleHover = (e) => (e.currentTarget.style.transform = "scale(1.05)");
  const handleLeave = (e) => (e.currentTarget.style.transform = "scale(1)");

  return (
    <div style={{ padding: 32, background: "#0000001f", color: "#ffffff", minHeight: "100vh", fontFamily: "Arial, sans-serif" }}>
      <h1 style={{ fontFamily: "Times New Roman, serif", color: headingColor }}>
        Past Exams
      </h1>

      {error && <p style={{ color: "crimson" }}>{error}</p>}

      {exams.length === 0 && <p>You have not created any exams yet.</p>}

      <div style={{ marginTop: 20 }}>
        {exams.map((exam) => (
          <div
            key={exam.assessmentId}
            style={{
              border: "1px solid #444",
              padding: 16,
              borderRadius: 8,
              marginBottom: 16,
              background: "#1e1e1e",
            }}
          >
            <h2>{exam.title}</h2>
            <p>{exam.description}</p>
            <p style={{ fontSize: 12 }}>
              Created: {new Date(exam.createdAt).toLocaleString()}
            </p>

            {exam.isPublished !== undefined && (
              <p style={{ fontSize: 12 }}>
                Status:{" "}
                <span style={{ fontWeight: "bold", color: exam.isPublished ? "green" : "crimson" }}>
                  {exam.isPublished ? "Published" : "Draft"}
                </span>
              </p>
            )}

            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <button
                onClick={() =>
                  router.push(`/admin/exam/preview?assessmentId=${exam.assessmentId}`)
                }
                style={{ ...buttonStyle, background: "#8e00ec" }}
                onMouseEnter={handleHover}
                onMouseLeave={handleLeave}
              >
                View Exam
              </button>

              <button
                onClick={() => router.push(`/admin/exam/take/${exam.assessmentId}`)}
                style={{ ...buttonStyle, background: "#0077ff" }}
                onMouseEnter={handleHover}
                onMouseLeave={handleLeave}
              >
                Take Exam
              </button>

              <button
                onClick={() =>
                  router.push(`/admin/exam/attempts/${exam.assessmentId}`)
                }
                style={{ ...buttonStyle, background: "#00aa55" }}
                onMouseEnter={handleHover}
                onMouseLeave={handleLeave}
              >
                Results
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

PastExams.getLayout = (page) => <AdminLayout>{page}</AdminLayout>;