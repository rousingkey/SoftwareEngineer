// pages/api/attempts/[attemptId].js
import mysql from "mysql2/promise";
import { parse } from "url";

function makePool() {
    const url = process.env.DATABASE_URL;
    if (!url) {
        throw new Error("Missing DATABASE_URL");
    }

    const { auth, hostname, port, pathname } = parse(url);
    const [user, password] = (auth || "").split(":");
    const database = (pathname || "/").slice(1);

    return mysql.createPool({
        host: hostname,
        port: Number(port || 3306),
        user,
        password,
        database,
        waitForConnections: true,
        connectionLimit: 10,
    });
}

let pool;
function getPool() {
    if (!pool) pool = makePool();
    return pool;
}

export default async function handler(req, res) {
    if (req.method !== "GET") {
        res.setHeader("Allow", "GET");
        return res.status(405).json({ error: "Method Not Allowed" });
    }

    try {
        const attemptId = Number(req.query.attemptId);
        if (!attemptId) {
            return res.status(400).json({ error: "Missing attemptId" });
        }

        const p = getPool();

        // 1. Get attempt row
        const [attemptRows] = await p.query(
            "SELECT * FROM ExamAttempts WHERE attemptId = ?",
            [attemptId]
        );

        if (attemptRows.length === 0) {
            return res.status(404).json({ error: "Attempt not found" });
        }

        const attempt = attemptRows[0];

        // 2. Get assessment title
        let assessmentTitle = null;
        try {
            const [assRows] = await p.query(
                "SELECT title FROM Assessments WHERE assessmentId = ?",
                [attempt.assessmentId]
            );
            if (assRows.length > 0) {
                assessmentTitle = assRows[0].title;
            }
        } catch (e) {
            console.error("Error loading assessment title:", e);
        }

        // 3. Parse stored student responses (JSON column or text)
        let studentResponses = {};
        try {
            const raw = attempt.responses;

            if (!raw) {
                studentResponses = {};
            } else if (typeof raw === "object") {
                // MySQL JSON column already parsed
                studentResponses = raw;
            } else if (typeof raw === "string") {
                studentResponses = JSON.parse(raw);
            } else {
                studentResponses = {};
            }
        } catch {
            studentResponses = {};
        }

        // 4. Load questions + correct answers
        const [qRows] = await p.query(
            "SELECT questionId, text, type, options, answer FROM Questions WHERE assessmentId = ?",
            [attempt.assessmentId]
        );

        const questions = qRows.map((q) => {
            // --- Options parsing (robust) ---
            let opts = [];
            if (q.options != null) {
                try {
                    if (typeof q.options === "string") {
                        const parsed = JSON.parse(q.options);
                        if (Array.isArray(parsed)) {
                            opts = parsed;
                        } else {
                            opts = [parsed];
                        }
                    } else if (Array.isArray(q.options)) {
                        opts = q.options;
                    } else {
                        opts = [String(q.options)];
                    }
                } catch {
                    // If it wasn't valid JSON, treat as a single option
                    opts = [String(q.options)];
                }
            }

            // --- Correct answer parsing (robust) ---
            let ans = null;
            if (q.answer != null) {
                try {
                    if (typeof q.answer === "string") {
                        ans = JSON.parse(q.answer);
                    } else {
                        ans = q.answer;
                    }
                } catch {
                    // Not JSON: keep raw value (e.g. "9")
                    ans = q.answer;
                }
            }

            // --- Student answer lookup (string vs numeric keys) ---
            const qidStr = String(q.questionId);
            const studentAnswer =
                studentResponses[qidStr] !== undefined
                    ? studentResponses[qidStr]
                    : studentResponses[q.questionId] ?? null;

            return {
                questionId: q.questionId,
                text: q.text,
                type: q.type,
                options: opts,
                correctAnswer: ans,
                studentAnswer,
            };
        });

        // 5. Return attempt + questions
        return res.status(200).json({
            ok: true,
            attemptId: attempt.attemptId,
            assessmentId: attempt.assessmentId,
            assessmentTitle,
            score: attempt.score,
            submittedAt: attempt.submittedAt,
            questions,
        });
    } catch (err) {
        console.error("Attempt load error:", err);
        return res.status(500).json({
            error: "Server error",
            detail: err.message,
        });
    }
}
