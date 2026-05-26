import { Router, type IRouter } from "express";
import { profileSchema, sessionResponseSchema, errorResponseSchema } from "@workspace/shared";
import { buildProfileResponse, getOrCreateOwnerProfile, getRequiredProfile } from "../profiles";
import { signSession } from "../auth";

const router: IRouter = Router();

router.post("/auth/session", async (_req, res): Promise<void> => {
  const profile = await getOrCreateOwnerProfile();
  const sessionToken = await signSession({ profileId: profile.id, handle: profile.handle });
  res.json(
    sessionResponseSchema.parse({
      profile: await buildProfileResponse(profile),
      sessionToken,
    }),
  );
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;
  res.json(profileSchema.parse(await buildProfileResponse(profile)));
});

router.post("/auth/logout", (_req, res): void => {
  res.json({ ok: true });
});

router.get("/profiles", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;
  res.json([profileSchema.parse(await buildProfileResponse(profile))]);
});

void errorResponseSchema;
export default router;
