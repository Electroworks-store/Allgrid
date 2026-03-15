import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { apiRouter } from "./routes/index.js";

const app = express();
const PORT = parseInt(process.env["PORT"] ?? "3001", 10);

// ─── Global Middleware ─────────────────────────────────────────────

app.use(helmet());
app.use(
  cors({
    origin: process.env["CORS_ORIGIN"] ?? "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json({ limit: "2mb" }));

// ─── Health Check ──────────────────────────────────────────────────

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ─── API Routes ────────────────────────────────────────────────────

app.use("/api", apiRouter);

// ─── Start ─────────────────────────────────────────────────────────

app.listen(PORT, () => {
  console.log(`[allgrid] API server running on http://localhost:${PORT}`);
});

export default app;
