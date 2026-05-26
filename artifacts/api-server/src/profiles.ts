import type { Request, Response } from "express";
import { eq } from "drizzle-orm";
import { db, profilesTable, type ProfileRow } from "@workspace/db";
import { errorResponseSchema } from "@workspace/shared";
import { config } from "./config";
import { getSyncStatus } from "./services/fieldtheory-source";

export function normalizeHandle(handle: string): string {
  return handle.replace(/^@+/, "").trim().toLowerCase();
}

export async function buildProfileResponse(profile: ProfileRow) {
  const status = getSyncStatus();
  return {
    id: profile.id,
    handle: profile.handle,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl ?? null,
    bookmarkCount: status.totalBookmarks,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  };
}

export async function getOrCreateOwnerProfile(): Promise<ProfileRow> {
  const handle = normalizeHandle(config.ftOwnerHandle);
  const displayName = config.ftOwnerDisplayName;

  const [existing] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.handle, handle))
    .limit(1);

  if (existing) return existing;

  const [created] = await db
    .insert(profilesTable)
    .values({ handle, displayName })
    .returning();
  return created;
}

export async function getRequiredProfile(req: Request, res: Response): Promise<ProfileRow | null> {
  const profileId = req.authProfileId;
  if (!profileId) {
    res.status(401).json(errorResponseSchema.parse({ error: "Autenticação necessária." }));
    return null;
  }
  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.id, profileId))
    .limit(1);
  if (!profile) {
    res.status(401).json(errorResponseSchema.parse({ error: "Sessão inválida." }));
    return null;
  }
  return profile;
}
