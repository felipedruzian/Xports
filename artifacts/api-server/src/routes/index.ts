import { Router, type IRouter } from "express";
import authRouter from "./auth";
import bookmarksRouter from "./bookmarks";
import exportRouter from "./export";
import healthRouter from "./health";
import statsRouter from "./stats";
import syncRouter from "./sync";
import { authMiddleware } from "../auth";

const router: IRouter = Router();

router.use(authMiddleware);
router.use(healthRouter);
router.use(authRouter);
router.use(syncRouter);
router.use(exportRouter);
router.use(bookmarksRouter);
router.use(statsRouter);

export default router;
