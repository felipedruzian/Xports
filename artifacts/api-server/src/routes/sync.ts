import { Router, type IRouter } from "express";
import { syncStatusSchema } from "@workspace/shared";
import { getSyncStatus } from "../services/fieldtheory-source";

const router: IRouter = Router();

router.get("/sync/status", (_req, res): void => {
  res.json(syncStatusSchema.parse(getSyncStatus()));
});

export default router;
