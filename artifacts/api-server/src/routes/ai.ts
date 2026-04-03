import { Router, type IRouter } from "express";
import { aiOptionsResponseSchema } from "@workspace/shared";
import { getAiOptions } from "../services/ai";

const router: IRouter = Router();

router.get("/ai/options", (_req, res) => {
  res.json(aiOptionsResponseSchema.parse(getAiOptions()));
});

export default router;
