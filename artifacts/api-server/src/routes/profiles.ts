import { Router, type IRouter } from "express";
import {
  createProfileBodySchema,
  errorResponseSchema,
  profileSchema,
} from "@workspace/shared";
import { buildProfileResponse, getRequiredProfile, upsertProfileIdentity } from "../profiles";

const router: IRouter = Router();

router.get("/profiles", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  res.json([profileSchema.parse(await buildProfileResponse(profile))]);
});

router.post("/profiles", async (req, res): Promise<void> => {
  const parsed = createProfileBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(errorResponseSchema.parse({ error: parsed.error.message }));
    return;
  }

  const profile = await upsertProfileIdentity(parsed.data);
  res.status(201).json(profileSchema.parse(await buildProfileResponse(profile)));
});

export default router;
