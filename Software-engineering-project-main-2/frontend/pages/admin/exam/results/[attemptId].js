import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import AutoMath from "../../../../components/AutoMath";
import AdminLayout from "../../../../components/adminScreen/AdminLayout";
import FreeResponseFeedback from "../../../../components/FreeResponseFeedback";

// Helper: figure out correct index & text for MCQs
function getMcqCorrectInfo(q) {
    const opts = Array.isArray(q.options) ? q.options : [];
    const ans = q.correctAnswer;

    let correctIndex = null;
    let correctText = null;

    if (typeof ans === "number") {
        // stored as index
        correctIndex = ans;
        correctText = opts[ans] ?? null;
    } else if (typeof ans === "string") {
        // stored as the correct option text
        correctText = ans;
        const idx = opts.indexOf(ans);
        correctIndex = idx >= 0 ? idx : null;
    } else if (ans && typeof ans === "object") {
        // common shapes: { correctIndex }, { index }, { correct: "text" }
        if (typeof ans.correctIndex === "number") {
            correctIndex = ans.correctIndex;
            correctText = opts[correctIndex] ?? null;
        } else if (typeof ans.index === "number") {
            correctIndex = ans.index;
            correctText = opts[correctIndex] ?? null;
        } else if (typeof ans.correct === "string") {
            correctText = ans.correct;
            const idx = opts.indexOf(ans.correct);
            correctIndex = idx >= 0 ? idx : null;
        }
    }

    return { correctIndex, correctText };
}


function ExamResultsPage() {
    const router = useRouter();
    const { attemptId } = router.query;

    const [loading, setLoading] = useState(true);
    const [result, setResult] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!attemptId) return;

        async function loadResult() {
            try {
                setLoading(true);
                setError("");

                const res = await fetch(`/api/attempts/${attemptId}`);
                const data = await res.json();

                if (!res.ok || data.ok === false) {
                    throw new Error(data.error || `Failed to load result (HTTP ${res.status})`);
                }

                setResult(data);
            } catch (err) {
                console.error("Error loading exam result:", err);
                setError(err.message || "Failed to load exam result.");
            } finally {
                setLoading(false);
            }
        }

        loadResult();
    }, [attemptId]);

    if (!attemptId) {
        return (
            <div style={{color: "#fafafaff", padding: 24 }}>
                <h1>Exam Results</h1>
                <p>No attemptId in URL.</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div style={{ color: "#fafafaff", padding: 24 }}>
                <h1>Exam Results</h1>
                <p>Loading…</p>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ color: "#fafafaff", padding: 24 }}>
                <h1>Exam Results</h1>
                <p style={{ color: "crimson" }}>{error}</p>
                <button
                    onClick={() => router.push("/admin/past-exams")}
                    style={{
                        color: "#ffffffff",
                        marginTop: 12,
                        padding: "8px 14px",
                        borderRadius: 6,
                        border: "1px solid #000",
                    }}
                >
                    Back to Past Exams
                </button>
            </div>
        );
    }

    const { score, submittedAt, questions, assessmentTitle } = result;
    const submittedDate = submittedAt ? new Date(submittedAt) : null;

    // 🔹 Safely coerce score to a number (MySQL often gives strings)
    const numericScore =
        score === null || score === undefined || score === ""
            ? null
            : Number(score);

    const totalQuestions = questions.length;
    const scoreDisplay =
        numericScore !== null && !Number.isNaN(numericScore)
            ? numericScore.toFixed(2)
            : "N/A";

    const totalDisplay = Number(totalQuestions).toFixed(2);

    return (
        <div style={{color: "#f0f0f0ff", maxWidth: 960, margin: "0 auto", padding: 24 }}>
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

            <h1 style={{ color: "#fafafaff", marginTop: 8 }}>Exam Results</h1>

            {/* 🔹 Show exam name */}
            {assessmentTitle && (
                <h2 style={{ color: "#ecececff", marginTop: 4, fontWeight: "normal" }}>
                    <em>{assessmentTitle}</em>
                </h2>
            )}

            <p style={{ color: "#fafafaff", marginTop: 8 }}>
                Score: <strong>{scoreDisplay} / {totalDisplay}</strong>
            </p>
            <p style={{ color: "#fdfcfcff" }}>
                Submitted:{" "}
                {submittedDate
                    ? submittedDate.toLocaleString(undefined, {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                        second: "2-digit",
                    })
                    : "Unknown"}
            </p>





            <hr style={{ margin: "16px 0" }} />

            <ol>
                {questions.map((q) => {
                    let studentDisplay = "";
                    let isCorrect = null;

                    const opts = Array.isArray(q.options) ? q.options : [];

                    if (q.type === "MCQ") {
                        const studentIndex =
                            q.studentAnswer === null || q.studentAnswer === undefined
                                ? null
                                : Number(q.studentAnswer);

                        const { correctIndex, correctText } = getMcqCorrectInfo(q);

                        const studentOption =
                            studentIndex != null && opts[studentIndex] !== undefined
                                ? opts[studentIndex]
                                : null;

                        studentDisplay =
                            studentOption != null ? studentOption : "(no answer)";

                        if (studentIndex != null && correctIndex != null) {
                            isCorrect = studentIndex === correctIndex;
                        } else {
                            isCorrect = null;
                        }

                        const borderColor =
                            isCorrect === true
                                ? "#00fc00ff"
                                : isCorrect === false
                                    ? "crimson"
                                    : "#ccc";

                        return (
                            <li key={q.questionId} style={{ marginBottom: 20 }}>
                                <div
                                    style={{
                                        border: `1px solid ${borderColor}`,
                                        borderRadius: 8,
                                        padding: 12,
                                        borderColor: "#0a0909ff",
                                        background: "#b6b6b6ff",
                                        color: "#000000ff",
                                    }}
                                >
                                    <div style={{ marginBottom: 8 }}>
                                        <AutoMath text={q.text || ""} />
                                    </div>

                                    <ul style={{ listStyle: "none", paddingLeft: 0 }}>
                                        {opts.map((opt, idx) => {
                                            const isChosen = studentIndex === idx;
                                            const thisIsCorrect = correctIndex === idx;

                                            return (
                                                <li
                                                    key={idx}
                                                    style={{
                                                        padding: "2px 0",
                                                        fontWeight: isChosen ? "bold" : "normal",
                                                        color: thisIsCorrect
                                                            ? "green"
                                                            : isChosen && !thisIsCorrect
                                                                ? "crimson"
                                                                : "inherit",
                                                    }}
                                                >
                                                    <span style={{ marginRight: 6 }}>
                                                        {isChosen ? "●" : "○"}
                                                    </span>
                                                    <AutoMath text={opt} />
                                                    {thisIsCorrect && (
                                                        <span
                                                            style={{
                                                                marginLeft: 6,
                                                                fontSize: 12,
                                                                fontStyle: "italic",
                                                            }}
                                                        >
                                                            (correct)
                                                        </span>
                                                    )}
                                                    {isChosen && !thisIsCorrect && (
                                                        <span
                                                            style={{
                                                                marginLeft: 6,
                                                                fontSize: 12,
                                                                fontStyle: "italic",
                                                            }}
                                                        >
                                                            (your choice)
                                                        </span>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    <p style={{ marginTop: 6, fontSize: 14 }}>
                                        <strong>Correct answer:</strong>{" "}
                                        {correctText != null ? String(correctText) : "(not provided)"}
                                    </p>
                                    <p style={{ marginTop: 2, fontSize: 14 }}>
                                        <strong>Your answer:</strong>{" "}
                                        {studentOption != null ? String(studentOption) : "(no answer)"}
                                    </p>

                                </div>
                            </li>
                        );
                    }

                    // FREE_RESPONSE or others

                    // raw student answer (before "(no answer)" formatting)
                    const rawStudent =
                        q.studentAnswer == null ? "" : String(q.studentAnswer);

                    const studentFR =
                        rawStudent.trim() === "" ? "(no answer)" : rawStudent;

                    // Try to format the expected / correct answer if provided
                    let expectedLabel = null;
                    const ca = q.correctAnswer;

                    if (ca !== null && ca !== undefined && ca !== "") {
                        if (typeof ca === "string" || typeof ca === "number") {
                            expectedLabel = String(ca);
                        } else if (Array.isArray(ca)) {
                            expectedLabel = ca.join(", ");
                        } else if (typeof ca === "object" && ca.correct) {
                            expectedLabel = String(ca.correct);
                        } else {
                            expectedLabel = JSON.stringify(ca);
                        }
                    }

                    return (
                        <li key={q.questionId} style={{ marginBottom: 20 }}>
                            <div
                                style={{
                                    border: "1px solid #030303ff",
                                    borderRadius: 8,
                                    padding: 12,
                                    background: "#b6b6b6ff",
                                    color: "#000000ff",
                                }}
                            >
                                <div style={{color: "#000000ff", marginBottom: 8 }}>
                                    <AutoMath text={q.text || ""} />
                                </div>

                                <p>
                                    <strong>Your answer:</strong> {studentFR}
                                </p>

                                {expectedLabel && (
                                    <p style={{ marginTop: 4, fontSize: 14, color: "#555" }}>
                                        <strong>Expected answer:</strong> {expectedLabel}
                                    </p>
                                )}

                                {/* 🔹 AI feedback on free-response */}
                                <FreeResponseFeedback
                                    questionText={q.text || ""}
                                    studentAnswer={rawStudent}
                                    correctAnswer={expectedLabel}
                                />
                            </div>
                        </li>
                    );

                })}

            </ol>
        </div>
    );
}

ExamResultsPage.getLayout = (page) => <AdminLayout>{page}</AdminLayout>;

export default ExamResultsPage;
