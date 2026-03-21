import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { apiRouter } from "./routes/index.js";

const app = express();
const PORT = parseInt(process.env["PORT"] ?? "3001", 10);

// ─── Global Middleware ─────────────────────────────────────────────

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:", "https://tmigkpzogbtwfsifxbvi.supabase.co"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
}));
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests from any localhost port (Vite picks a free port)
      if (!origin || /^https?:\/\/localhost(:\d+)?$/.test(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));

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
