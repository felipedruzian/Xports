import { Router, type IRouter } from "express";
import { db, profilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { errorResponseSchema, profileSchema } from "@workspace/shared";
import { buildProfileResponse } from "../profiles";

const router: IRouter = Router();

router.get("/auth/me", async (req, res): Promise<void> => {
  if (!req.authProfileId) {
    res.status(401).json(errorResponseSchema.parse({ error: "Não autenticado." }));
    return;
  }

  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.id, req.authProfileId))
    .limit(1);

  if (!profile) {
    res.status(401).json(errorResponseSchema.parse({ error: "Sessão inválida." }));
    return;
  }

  res.json(profileSchema.parse(await buildProfileResponse(profile)));
});

router.post("/auth/logout", (_req, res): void => {
  res.json({ ok: true });
});

export default router;
