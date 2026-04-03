import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, bookmarksTable, profilesTable } from "@workspace/db";
import {
  createProfileBodySchema,
  errorResponseSchema,
  profileSchema,
} from "@workspace/shared";
import { buildProfileResponse, upsertProfileIdentity } from "../profiles";

const router: IRouter = Router();

router.get("/profiles", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      profile: profilesTable,
      bookmarkCount: sql<number>`cast(count(${bookmarksTable.id}) as integer)`,
    })
    .from(profilesTable)
    .leftJoin(bookmarksTable, eq(bookmarksTable.profileId, profilesTable.id))
    .groupBy(profilesTable.id)
    .orderBy(profilesTable.displayName, profilesTable.handle);

  res.json(
    rows.map(({ profile, bookmarkCount }) =>
      profileSchema.parse({
        id: profile.id,
        twitterUserId: profile.twitterUserId ?? null,
        handle: profile.handle,
        displayName: profile.displayName,
        avatarUrl: profile.avatarUrl ?? null,
        bookmarkCount,
        createdAt: profile.createdAt.toISOString(),
        updatedAt: profile.updatedAt.toISOString(),
      }),
    ),
  );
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
