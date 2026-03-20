import { Router } from "express";
import { artifactRouter } from "./artifacts.js";
import { collectionRouter } from "./collections.js";
import { userRouter } from "./users.js";
import { authRouter } from "./auth.js";
import { searchRouter } from "./search.js";

const router = Router();

router.use("/auth", authRouter);
router.use("/artifacts", artifactRouter);
router.use("/collections", collectionRouter);
router.use("/users", userRouter);
router.use("/search", searchRouter);

// Stage 2 placeholders:
// router.use("/likes", likeRouter);
// router.use("/comments", commentRouter);

export { router as apiRouter };
