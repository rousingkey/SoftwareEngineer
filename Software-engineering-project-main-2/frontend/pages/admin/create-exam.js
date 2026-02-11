import { useState } from "react";
import { useRouter } from "next/router";
import AdminLayout from "../../components/adminScreen/AdminLayout";

const defaultButtonStyle = {
  display: "block",
  textAlign: "center",
  padding: "10px 16px",
  marginBottom: 8,
  borderRadius: 15,
  border: "1px solid #000000",
  background: "#000000",
  color: "#ffffff",
  fontSize: 16,
  fontWeight: "bold",
  fontFamily: '"Roboto", sans-serif',
  cursor: "pointer",
  transition: "all 0.2s ease-in-out",
};

function AdminCreateExam() {
  const [topic, setTopic] = useState("");
  const [num, setNum] = useState(5);
  const [difficulty, setDifficulty] = useState("Medium");
  const [questionTypeUI, setQuestionTypeUI] = useState("Mixed");
  const [provider, setProvider] = useState("openai");

  const [showDrawer, setShowDrawer] = useState(false);
  const [examTitle, setExamTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [description, setDescription] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const router = useRouter();
  const toggleDrawer = () => setShowDrawer((prev) => !prev);

  function handlePreValidation(e) {
    e.preventDefault();
    setError("");
    if (!topic.trim()) return setError("Please enter a topic.");
    if (+num < 1) return setError("Please enter at least 1 question.");
    setShowDrawer(true);
  }

  async function readJSONWithDebug(resp) {
    const text = await resp.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(
        `Server returned non-JSON (status ${resp.status}) from ${resp.url}:\n` +
          text.slice(0, 300)
      );
    }
    if (!resp.ok) throw new Error(data?.error || `HTTP ${resp.status}`);
    return data;
  }

  async function handleGenerate() {
    try {
      setError("");
      if (!examTitle.trim() || !dueDate.trim()) {
        return setError("Please enter an exam title and due date.");
      }

      setLoading(true);

      const payload = {
        topic,
        numQuestions: Number(num),
        difficulty: difficulty.toLowerCase(),
        questionType: questionTypeUI.toLowerCase(),
        provider,
        title: examTitle,
        dueDate,
        description,
      };

      const res = await fetch("/api/generate-exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      const data = await readJSONWithDebug(res);

      const assessmentId =
        data.assessmentId || data.id || data.assessment?.id;

      if (!assessmentId) {
        throw new Error(
          "Exam generated, but server did not return an assessmentId."
        );
      }

      const examFromApi =
        data.exam || data.generatedExam || data.examData || null;

      const rawQuestions =
        examFromApi?.questions || data.items || [];

      const normalizedExam = {
        title: examFromApi?.title || examTitle || "Exam",
        questions: Array.isArray(rawQuestions) ? rawQuestions : [],
      };

      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          "latestExam",
          JSON.stringify({ assessmentId, exam: normalizedExam })
        );
      }

      router.push("/admin/past-exams");
    } catch (err) {
      console.error("Error in handleGenerate:", err);
      setError(err.message || String(err));
    } finally {
      setLoading(false);
      setShowDrawer(false);
    }
  }

  return (
    <div style={{ color: "#ffffff", margin: "-35px 0", padding: 16, position: "relative" }}>
      <h1 style={{ fontFamily: "Times New Roman, serif" }}>Create Exam</h1>

      {/* Overlay / Back Button */}
      <div
        onClick={toggleDrawer}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,0.5)",
          opacity: showDrawer ? 1 : 0,
          visibility: showDrawer ? "visible" : "hidden",
          transition: "opacity 0.3s ease, visibility 0.3s ease, background 0.2s ease",
          zIndex: 5,
          cursor: "pointer",
        }}
        onMouseEnter={(e) =>
          (e.currentTarget.style.background = "rgba(0,0,0,0.6)")
        }
        onMouseLeave={(e) =>
          (e.currentTarget.style.background = "rgba(0,0,0,0.5)")
        }
      />

      {/* Drawer */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          height: "100%",
          width: 400,
          background: "#1e1e1e",
          color: "#fff",
          padding: 24,
          boxShadow: "0 0 20px rgba(0,0,0,0.4)",
          transform: showDrawer ? "translateX(0)" : "translateX(100%)",
          transition: "transform 0.4s ease",
          zIndex: 10,
        }}
      >
        <h2 style={{ fontSize: 20, fontWeight: "bold", marginBottom: 20 }}>
          Finalize Exam
        </h2>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleGenerate();
          }}
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          <label>
            <div style={{ marginBottom: 4 }}>Exam Title</div>
            <input
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              style={{
                width: "100%",
                padding: 8,
                borderRadius: 4,
                border: "1px solid #444",
                background: "#2a2a2a",
                color: "#fff",
              }}
            />
          </label>

          <label>
            <div style={{ marginBottom: 4 }}>Due Date</div>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              style={{
                width: "100%",
                padding: 8,
                borderRadius: 4,
                border: "1px solid #444",
                background: "#2a2a2a",
                color: "#fff",
              }}
            />
          </label>

          <label>
            <div style={{ marginBottom: 4 }}>Description</div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows="4"
              style={{
                width: "100%",
                padding: 8,
                borderRadius: 4,
                border: "1px solid #444",
                background: "#2a2a2a",
                color: "#fff",
              }}
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "10px 16px",
              background: "#8e00ecff",
              color: "#fff",
              border: "none",
              borderRadius: 6,
              fontWeight: "bold",
              cursor: "pointer",
              transition: "all 0.2s ease-in-out",
            }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.transform = "scale(1.05)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.transform = "scale(1)")
            }
          >
            {loading ? "Generating…" : "Save & Generate"}
          </button>
        </form>
      </div>

      {/* Main config form */}
      <form
        onSubmit={handlePreValidation}
        style={{ display: "grid", gap: 12, maxWidth: 520, marginTop: 50 }}
      >
        <label>
          Topic
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            style={{
              width: "97%",
              padding: 8,
              borderRadius: 4,
              border: "1px solid #444",
            }}
          />
        </label>

        <label>
          AI Platform for Generation
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
            style={{
              width: "100%",
              padding: 8,
              borderRadius: 4,
              border: "1px solid #444",
            }}
          >
            <option value="openai">OpenAI</option>
            <option value="perplexity">Perplexity</option>
            <option value="gemini">Gemini</option>
          </select>
        </label>

        <label>
          Questions
          <input
            type="number"
            min="1"
            max="100"
            value={num}
            onChange={(e) => setNum(e.target.value)}
            style={{
              width: "97%",
              padding: 8,
              borderRadius: 4,
              border: "1px solid #444",
            }}
          />
        </label>

        <label>
          Difficulty
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            style={{
              width: "100%",
              padding: 8,
              borderRadius: 4,
              border: "1px solid #444",
            }}
          >
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
            <option>Impossible</option>
          </select>
        </label>

        <label>
          Question Type
          <select
            value={questionTypeUI}
            onChange={(e) => setQuestionTypeUI(e.target.value)}
            style={{
              width: "100%",
              padding: 8,
              borderRadius: 4,
              border: "1px solid #444",
            }}
          >
            <option>Multiple Choice</option>
            <option>Free Response</option>
            <option>Mixed</option>
          </select>
        </label>

        <button
          type="submit"
          disabled={loading || !topic.trim()}
          style={defaultButtonStyle}
          onMouseEnter={(e) =>
            (e.currentTarget.style.transform = "scale(1.05)")
          }
          onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
        >
          Create Exam
        </button>

        {error && <p style={{ color: "crimson", marginTop: 12 }}>{error}</p>}
      </form>
    </div>
  );
}

AdminCreateExam.getLayout = (page) => <AdminLayout>{page}</AdminLayout>;

export default AdminCreateExam;