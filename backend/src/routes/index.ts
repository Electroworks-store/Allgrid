import { Router } from "express";
import { artifactRouter } from "./artifacts.js";

// ─── API Router ────────────────────────────────────────────────────
// Mount all resource routers here. Modular structure makes it easy
// to add /api/likes, /api/comments, etc. in Stage 2.

const router = Router();

router.use("/artifacts", artifactRouter);

// Stage 2 placeholders:
// router.use("/likes", likeRouter);
// router.use("/comments", commentRouter);

export { router as apiRouter };
