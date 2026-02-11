import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import assessmentsRoutes from "./routes/assessments.js"; // ← NEW

dotenv.config();

const app = express();
app.use(express.json());
app.use(cookieParser());

// allow frontend to call API with cookies
app.use(cors({
  origin: process.env.CORS_ORIGIN || "http://localhost:3000",
  credentials: true
}));

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/auth", authRoutes);
app.use("/assessments", assessmentsRoutes); // ← NEW

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));

