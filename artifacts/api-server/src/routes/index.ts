import { Router, type IRouter } from "express";
import healthRouter from "./health";
import bookmarksRouter from "./bookmarks";
import categoriesRouter from "./categories";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(bookmarksRouter);
router.use(categoriesRouter);
router.use(statsRouter);

export default router;
