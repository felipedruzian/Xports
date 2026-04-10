import type { Request, Response } from "express";
import { eq, sql } from "drizzle-orm";
import { db, bookmarksTable, profilesTable, type ProfileRow } from "@workspace/db";
import { errorResponseSchema, type ProfileIdentity } from "@workspace/shared";

function cleanValue(value: string | null | undefined): string | null {
  const normalized = value?.trim();
  return normalized ? normalized : null;
}

export function normalizeHandle(handle: string): string {
  return handle.replace(/^@+/, "").trim().toLowerCase();
}

function normalizeProfileIdentity(input: ProfileIdentity) {
  return {
    twitterUserId: cleanValue(input.twitterUserId ?? null),
    handle: normalizeHandle(input.handle),
    displayName: input.displayName.trim(),
    avatarUrl: cleanValue(input.avatarUrl ?? null),
  };
}

async function countBookmarks(profileId: number): Promise<number> {
  const [result] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(bookmarksTable)
    .where(eq(bookmarksTable.profileId, profileId));

  return result?.count ?? 0;
}

export async function buildProfileResponse(profile: ProfileRow) {
  return {
    id: profile.id,
    twitterUserId: profile.twitterUserId ?? null,
    handle: profile.handle,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl ?? null,
    bookmarkCount: await countBookmarks(profile.id),
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  };
}

async function findProfileByIdentity(identity: ReturnType<typeof normalizeProfileIdentity>) {
  if (identity.twitterUserId) {
    const [byTwitterId] = await db
      .select()
      .from(profilesTable)
      .where(eq(profilesTable.twitterUserId, identity.twitterUserId))
      .limit(1);

    if (byTwitterId) {
      return byTwitterId;
    }
  }

  const [byHandle] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.handle, identity.handle))
    .limit(1);

  return byHandle ?? null;
}

export async function upsertProfileIdentity(input: ProfileIdentity): Promise<ProfileRow> {
  const identity = normalizeProfileIdentity(input);
  const existing = await findProfileByIdentity(identity);

  if (existing) {
    const [updated] = await db
      .update(profilesTable)
      .set({
        twitterUserId: identity.twitterUserId ?? existing.twitterUserId,
        handle: identity.handle,
        displayName: identity.displayName,
        avatarUrl: identity.avatarUrl,
      })
      .where(eq(profilesTable.id, existing.id))
      .returning();

    return updated;
  }

  const [created] = await db
    .insert(profilesTable)
    .values(identity)
    .returning();

  return created;
}

export async function getRequiredProfile(req: Request, res: Response): Promise<ProfileRow | null> {
  const profileId = req.authProfileId;

  if (!profileId) {
    res.status(401).json(
      errorResponseSchema.parse({
        error: "Autenticação necessária.",
      }),
    );
    return null;
  }

  const [profile] = await db
    .select()
    .from(profilesTable)
    .where(eq(profilesTable.id, profileId))
    .limit(1);

  if (!profile) {
    res.status(401).json(
      errorResponseSchema.parse({
        error: "Sessão inválida.",
      }),
    );
    return null;
  }

  return profile;
}
