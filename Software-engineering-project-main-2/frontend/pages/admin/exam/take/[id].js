// pages/admin/exam/take/[id].js
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import AutoMath from "../../../../components/AutoMath";
import AdminLayout from "../../../../components/adminScreen/AdminLayout";
import QuestionHelp from "../../../../components/QuestionHelp";

function TakeExamPage() {
    const [endTime, setEndTime] = useState(null); // NEW

    const router = useRouter();
    const { id } = router.query; // this is assessmentId from the URL

    const [loading, setLoading] = useState(true);
    const [attempt, setAttempt] = useState(null);
    const [error, setError] = useState("");
    const [answers, setAnswers] = useState({}); // questionId -> radio index or text

    // Start the exam when the page loads
    useEffect(() => {
        if (!id) return; // wait for router to be ready

        async function startExam() {
            try {
                setLoading(true);
                setError("");

                const res = await fetch(`/api/exams/${id}/start`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    // no body needed; backend uses auth/me + cookies
                });

                const data = await res.json();
                console.log("START EXAM DATA:", data);

                if (!res.ok || data.ok !== true) {
                    throw new Error(data.error || `Failed to start exam (HTTP ${res.status})`);
                }

                setAttempt(data);
                if (data.timeLimitMins != null) {
                    const end = Date.now() + data.timeLimitMins * 60 * 1000;
                    setEndTime(end);
                }
            } catch (err) {
                console.error("Error starting exam:", err);
                setError(err.message || "Failed to start exam.");
            } finally {
                setLoading(false);
            }
        }

        startExam();
    }, [id]);

    function handleMcqChange(questionId, optionIndex) {
        setAnswers((prev) => ({
            ...prev,
            [questionId]: optionIndex,
        }));
    }

    function handleFreeResponseChange(questionId, text) {
        setAnswers((prev) => ({
            ...prev,
            [questionId]: text,
        }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (!attempt) return;

        try {
            const res = await fetch(`/api/exams/${attempt.attemptId}/submit`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ answers }),
            });

            const data = await res.json();

            if (!res.ok || data.ok !== true) {
                throw new Error(data.error || `Failed to submit (HTTP ${res.status})`);
            }

            // Go to results page for this attempt
            router.push(`/admin/exam/results/${attempt.attemptId}`);
        } catch (err) {
            console.error("Error submitting exam:", err);
            alert(err.message || "Failed to submit exam.");
        }
    }

    if (loading) {
        return (
            <div style={{ 
                
                color: "#fafafaff",
                padding: 24 }}>
                
                <h1 style={{ color: "#fafafa" }}>Starting exam…</h1>
                
                <p>Please wait.</p>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ 
                
                color: "#fafafaff",
                padding: 24 }}>

                <h1>Unable to start exam</h1>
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
        );
    }

    if (!attempt) {
        return (
            <div style={{ 
                
                color: "#fafafaff",
                padding: 24 }}>
                <h1>No exam loaded</h1>
            </div>
        );
    }

    const { title, questions, timeLimitMins } = attempt;

    return (
        <div style={{ 
            
            color: "#ffffffff",
            maxWidth: 900, 
            margin: "0 auto", 
            padding: 24 }}>
           
           
            <h1>Take Exam</h1>

            <h2 style={{ marginTop: 8 }}>
                <AutoMath text={title || ""} />
            </h2>

            {timeLimitMins != null && (
                <p style={{ marginTop: 4 }}>
                    Time limit: <strong>{timeLimitMins} minutes</strong>
                    {endTime && (
                        <>
                            {" "}
                            (ends at{" "}
                            {new Date(endTime).toLocaleTimeString(undefined, {
                                hour: "2-digit",
                                minute: "2-digit",
                            })}
                            )
                        </>
                    )}
                </p>
            )}


            <form onSubmit={handleSubmit} style={{ marginTop: 16 }}>
                <ol>
                    {questions?.map((q, index) => ( // NEW: added index
                        <li key={q.questionId} style={{ marginBottom: 16 }}>
                            <div style={{ marginBottom: 6 }}>
                                <AutoMath text={q.text || ""} />
                            </div>

                            {(() => {
                                // 1) Figure out the type field (several possible names)
                                const rawType =
                                    q.type ||
                                    q.questionType ||
                                    q.kind ||
                                    q.questionKind ||
                                    q.question_type ||
                                    q.question_kind;

                                const isMcq =
                                    rawType === "MCQ" ||
                                    rawType === "MULTIPLE_CHOICE" ||
                                    rawType === "MULTIPLE_CHOICE_SINGLE" ||
                                    rawType === "MULTI_CHOICE";

                                // 2) Figure out where the options live.
                                // Try common names first:
                                let rawOptions =
                                    (Array.isArray(q.options) && q.options) ||
                                    (Array.isArray(q.choices) && q.choices) ||
                                    (Array.isArray(q.answers) && q.answers) ||
                                    (Array.isArray(q.answerOptions) && q.answerOptions) ||
                                    (Array.isArray(q.choiceOptions) && q.choiceOptions) ||
                                    [];

                                // If we still didn't find anything but this looks like an MCQ,
                                // grab the first array-valued property on the question as a last resort.
                                if (isMcq && rawOptions.length === 0) {
                                    const anyArrayProp = Object.values(q).find((v) => Array.isArray(v));
                                    if (Array.isArray(anyArrayProp)) {
                                        rawOptions = anyArrayProp;
                                    }
                                }

                                if (!isMcq || rawOptions.length === 0) return null;

                                return (
                                    <ul style={{ listStyle: "none", paddingLeft: 0 }}>
                                        {rawOptions.map((opt, optIdx) => {
                                            // opt might be a string or an object
                                            const label =
                                                typeof opt === "string"
                                                    ? opt
                                                    : opt.text ??
                                                    opt.choiceText ??
                                                    opt.answerText ??
                                                    opt.label ??
                                                    "";

                                            return (
                                                <li key={optIdx} style={{ marginBottom: 4 }}>
                                                    <label style={{ cursor: "pointer" }}>
                                                        <input
                                                            type="radio"
                                                            name={`q-${q.questionId}`}
                                                            value={optIdx}
                                                            checked={answers[q.questionId] === optIdx}
                                                            onChange={() => handleMcqChange(q.questionId, optIdx)}
                                                            style={{ marginRight: 6 }}
                                                        />
                                                        <AutoMath text={label} />
                                                    </label>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                );
                            })()}

                            {q.type === "FREE_RESPONSE" && (
                                <textarea
                                    rows={4}
                                    style={{ width: "75%", padding: 8, borderRadius: 4 }}
                                    value={answers[q.questionId] || ""}
                                    onChange={(e) =>
                                        handleFreeResponseChange(q.questionId, e.target.value)
                                    }
                                    placeholder="Type your answer here…"
                                />
                            )}

                            {/* per-question help widget */}
                            <QuestionHelp
                                examTitle={title}
                                questionText={q.text || ""}
                                questionNumber={index + 1}
                            />
                        </li>
                    ))}
                </ol>

                <button
                    type="submit"
                    style={{
                        padding: "10px 16px",
                        background: "#000",
                        color: "#ffffffff",
                        borderRadius: 8,
                        border: "none",
                        fontWeight: "bold",
                        cursor: "pointer",
                    }}
                >
                    Submit
                </button>
            </form>
        </div>
    );
}

// Wrap in Admin layout (same as preview)
TakeExamPage.getLayout = (page) => <AdminLayout>{page}</AdminLayout>;

export default TakeExamPage;
