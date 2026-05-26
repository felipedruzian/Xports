import { Router, type IRouter } from "express";
import { statsSchema } from "@workspace/shared";
import { getStats } from "../services/fieldtheory-source";
import { getRequiredProfile } from "../profiles";

const router: IRouter = Router();

router.get("/stats", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;
  res.json(statsSchema.parse(getStats()));
});

export default router;
