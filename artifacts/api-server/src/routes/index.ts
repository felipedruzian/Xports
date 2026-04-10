import { Router, type IRouter } from "express";
import aiRouter from "./ai";
import healthRouter from "./health";
import bookmarksRouter from "./bookmarks";
import categoriesRouter from "./categories";
import profilesRouter from "./profiles";
import statsRouter from "./stats";
import authRouter from "./auth";
import { authMiddleware } from "../auth";

const router: IRouter = Router();

router.use(authMiddleware);
router.use(healthRouter);
router.use(aiRouter);
router.use(authRouter);
router.use(profilesRouter);
router.use(bookmarksRouter);
router.use(categoriesRouter);
router.use(statsRouter);

export default router;
