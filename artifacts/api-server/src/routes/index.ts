import { Router, type IRouter } from "express";
import aiRouter from "./ai";
import healthRouter from "./health";
import bookmarksRouter from "./bookmarks";
import categoriesRouter from "./categories";
import profilesRouter from "./profiles";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(aiRouter);
router.use(profilesRouter);
router.use(bookmarksRouter);
router.use(categoriesRouter);
router.use(statsRouter);

export default router;
