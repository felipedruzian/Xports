import { Router, type IRouter } from "express";
import { and, eq, inArray } from "drizzle-orm";
import { db, bookmarkAnnotationsTable } from "@workspace/db";
import {
  bookmarkSchema,
  bookmarkListResponseSchema,
  errorResponseSchema,
  getBookmarksParamsSchema,
  updateBookmarkBodySchema,
  type Bookmark,
} from "@workspace/shared";
import {
  getBookmark,
  listBookmarks,
  type FtBookmark,
} from "../services/fieldtheory-source";
import { getRequiredProfile } from "../profiles";

const router: IRouter = Router();

interface AnnotationRecord {
  notes: string | null;
  userTags: string[];
}

async function loadAnnotations(profileId: number, tweetIds: string[]): Promise<Map<string, AnnotationRecord>> {
  const map = new Map<string, AnnotationRecord>();
  if (tweetIds.length === 0) return map;
  const rows = await db
    .select()
    .from(bookmarkAnnotationsTable)
    .where(
      and(
        eq(bookmarkAnnotationsTable.profileId, profileId),
        inArray(bookmarkAnnotationsTable.tweetId, tweetIds),
      ),
    );
  for (const row of rows) {
    map.set(row.tweetId, { notes: row.notes ?? null, userTags: row.userTags ?? [] });
  }
  return map;
}

function mergeAnnotation(b: FtBookmark, ann?: AnnotationRecord): Bookmark {
  return bookmarkSchema.parse({
    ...b,
    notes: ann?.notes ?? null,
    userTags: ann?.userTags ?? [],
  });
}

router.get("/bookmarks", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const parsed = getBookmarksParamsSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(errorResponseSchema.parse({ error: parsed.error.message }));
    return;
  }

  const result = listBookmarks(parsed.data);
  const annotations = await loadAnnotations(
    profile.id,
    result.bookmarks.map((b) => b.tweetId),
  );
  const merged = result.bookmarks.map((b) => mergeAnnotation(b, annotations.get(b.tweetId)));

  res.json(
    bookmarkListResponseSchema.parse({
      bookmarks: merged,
      total: result.total,
      page: result.page,
      limit: result.limit,
    }),
  );
});

router.get("/bookmarks/:tweetId", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const tweetId = req.params.tweetId;
  const bookmark = getBookmark(tweetId);
  if (!bookmark) {
    res.status(404).json(errorResponseSchema.parse({ error: "Bookmark não encontrado." }));
    return;
  }
  const annotations = await loadAnnotations(profile.id, [tweetId]);
  res.json(mergeAnnotation(bookmark, annotations.get(tweetId)));
});

router.patch("/bookmarks/:tweetId", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const tweetId = req.params.tweetId;
  const bookmark = getBookmark(tweetId);
  if (!bookmark) {
    res.status(404).json(errorResponseSchema.parse({ error: "Bookmark não encontrado." }));
    return;
  }

  const parsed = updateBookmarkBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(errorResponseSchema.parse({ error: parsed.error.message }));
    return;
  }

  const { notes, userTags } = parsed.data;
  const isEmpty = (notes === null || notes === undefined) && (!userTags || userTags.length === 0);

  if (isEmpty) {
    await db
      .delete(bookmarkAnnotationsTable)
      .where(
        and(
          eq(bookmarkAnnotationsTable.profileId, profile.id),
          eq(bookmarkAnnotationsTable.tweetId, tweetId),
        ),
      );
    res.json(mergeAnnotation(bookmark));
    return;
  }

  await db
    .insert(bookmarkAnnotationsTable)
    .values({
      profileId: profile.id,
      tweetId,
      notes: notes ?? null,
      userTags: userTags ?? [],
    })
    .onConflictDoUpdate({
      target: [bookmarkAnnotationsTable.profileId, bookmarkAnnotationsTable.tweetId],
      set: {
        notes: notes ?? null,
        userTags: userTags ?? [],
      },
    });

  res.json(
    mergeAnnotation(bookmark, {
      notes: notes ?? null,
      userTags: userTags ?? [],
    }),
  );
});

export default router;
