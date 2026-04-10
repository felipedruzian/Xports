import { Router, type IRouter } from "express";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { db, bookmarksTable, categoriesTable } from "@workspace/db";
import {
  categorizeBodySchema,
  createBookmarksBodySchema,
  errorResponseSchema,
  exportBookmarksParamsSchema,
  getBookmarksParamsSchema,
  idParamSchema,
  updateBookmarkBodySchema,
  type AiProviderId,
} from "@workspace/shared";
import { categorizeWithAi, getAiOptions } from "../services/ai";
import {
  buildProfileResponse,
  getRequiredProfile,
  normalizeHandle,
  upsertProfileIdentity,
} from "../profiles";
import { signSession } from "../auth";

const router: IRouter = Router();

function normalizeTags(tags: string[] | undefined) {
  return [...new Set((tags ?? []).map((tag) => tag.trim()).filter(Boolean))];
}

function bookmarkToResponse(
  bookmark: typeof bookmarksTable.$inferSelect,
  categoryName?: string | null,
) {
  return {
    id: bookmark.id,
    profileId: bookmark.profileId,
    tweetId: bookmark.tweetId,
    text: bookmark.text,
    authorName: bookmark.authorName,
    authorHandle: normalizeHandle(bookmark.authorHandle),
    authorAvatar: bookmark.authorAvatar ?? null,
    tweetUrl: bookmark.tweetUrl,
    bookmarkedAt: bookmark.bookmarkedAt ?? null,
    mediaUrls: bookmark.mediaUrls ?? [],
    likeCount: bookmark.likeCount ?? null,
    retweetCount: bookmark.retweetCount ?? null,
    replyCount: bookmark.replyCount ?? null,
    categoryId: bookmark.categoryId ?? null,
    categoryName: categoryName ?? null,
    notes: bookmark.notes ?? null,
    tags: bookmark.tags ?? [],
    createdAt: bookmark.createdAt.toISOString(),
  };
}

function detectMediaType(mediaUrls: string[]): "Vídeo" | "GIF" | "Foto" | "Sem mídia" {
  if (!mediaUrls || mediaUrls.length === 0) return "Sem mídia";
  const urls = mediaUrls.join(" ");
  if (/amplify_video|ext_tw_video/.test(urls)) return "Vídeo";
  if (/tweet_video/.test(urls)) return "GIF";
  if (/pbs\.twimg\.com\/media\//.test(urls)) return "Foto";
  return "Sem mídia";
}

async function ensureCategory(
  profileId: number,
  name: string,
  color: string,
  existingCategories: (typeof categoriesTable.$inferSelect)[],
) {
  let category = existingCategories.find(
    (item) => item.profileId === profileId && item.name.toLowerCase() === name.toLowerCase(),
  );

  if (!category) {
    const [created] = await db
      .insert(categoriesTable)
      .values({
        profileId,
        name,
        color,
      })
      .returning();

    category = created;
    existingCategories.push(created);
  }

  return category;
}

router.get("/bookmarks/export", async (req, res): Promise<void> => {
  const query = exportBookmarksParamsSchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json(errorResponseSchema.parse({ error: query.error.message }));
    return;
  }

  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const conditions: any[] = [eq(bookmarksTable.profileId, profile.id)];

  if (query.data.category) {
    if (query.data.category === "uncategorized") {
      conditions.push(sql`${bookmarksTable.categoryId} IS NULL`);
    } else {
      const [category] = await db
        .select()
        .from(categoriesTable)
        .where(
          and(
            eq(categoriesTable.profileId, profile.id),
            sql`lower(${categoriesTable.name}) = lower(${query.data.category})`,
          ),
        )
        .limit(1);

      if (category) {
        conditions.push(eq(bookmarksTable.categoryId, category.id));
      } else {
        res.json({ bookmarks: [], total: 0, page: 1, limit: 0 });
        return;
      }
    }
  }

  const rows = await db
    .select({
      bookmark: bookmarksTable,
      categoryName: categoriesTable.name,
    })
    .from(bookmarksTable)
    .leftJoin(categoriesTable, eq(bookmarksTable.categoryId, categoriesTable.id))
    .where(and(...conditions))
    .orderBy(bookmarksTable.createdAt);

  const bookmarks = rows.map((row) =>
    bookmarkToResponse(row.bookmark, row.categoryName),
  );

  if (query.data.format === "csv") {
    const headers = [
      "id",
      "tweetId",
      "text",
      "authorName",
      "authorHandle",
      "tweetUrl",
      "bookmarkedAt",
      "categoryName",
      "tags",
      "notes",
      "likeCount",
      "retweetCount",
      "replyCount",
    ];

    const csvRows = bookmarks.map((bookmark) =>
      headers
        .map((header) => {
          const value = (bookmark as Record<string, unknown>)[header];
          if (Array.isArray(value)) return `"${value.join(", ")}"`;
          if (value === null || value === undefined) return "";
          return `"${String(value).replace(/"/g, '""')}"`;
        })
        .join(","),
    );

    const csv = [headers.join(","), ...csvRows].join("\n");
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=bookmarks.csv");
    res.send(csv);
    return;
  }

  res.json({ bookmarks, total: bookmarks.length, page: 1, limit: bookmarks.length });
});

router.get("/bookmarks/categorize", async (_req, res): Promise<void> => {
  res.status(405).json(errorResponseSchema.parse({ error: "Use POST to categorize." }));
});

router.post("/bookmarks/categorize", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const parsed = categorizeBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(errorResponseSchema.parse({ error: parsed.error.message }));
    return;
  }

  const {
    bookmarkIds,
    mode,
    keyword,
    dateFrom,
    dateTo,
    categoryName,
    provider,
    model,
  } = parsed.data;

  let booksToProcess: (typeof bookmarksTable.$inferSelect)[];

  if (mode === "keyword" && keyword) {
    booksToProcess = await db
      .select()
      .from(bookmarksTable)
      .where(
        and(
          eq(bookmarksTable.profileId, profile.id),
          ilike(bookmarksTable.text, `%${keyword}%`),
        ),
      );
  } else if (mode === "timePeriod" && dateFrom) {
    const fromDate = new Date(dateFrom);
    const toDate = dateTo ? new Date(dateTo) : new Date();
    booksToProcess = await db
      .select()
      .from(bookmarksTable)
      .where(
        and(
          eq(bookmarksTable.profileId, profile.id),
          sql`${bookmarksTable.bookmarkedAt} >= ${fromDate.toISOString()}`,
          sql`${bookmarksTable.bookmarkedAt} <= ${toDate.toISOString()}`,
        ),
      );
  } else if (mode === "quotes") {
    booksToProcess = await db
      .select()
      .from(bookmarksTable)
      .where(eq(bookmarksTable.profileId, profile.id));
  } else {
    booksToProcess = await db
      .select()
      .from(bookmarksTable)
      .where(
        bookmarkIds.length > 0
          ? and(
              eq(bookmarksTable.profileId, profile.id),
              inArray(bookmarksTable.id, bookmarkIds),
            )
          : eq(bookmarksTable.profileId, profile.id),
      );
  }

  if (booksToProcess.length === 0) {
    res.json({ updated: 0, results: [] });
    return;
  }

  const existingCategories = await db
    .select()
    .from(categoriesTable)
    .where(eq(categoriesTable.profileId, profile.id));

  const results: { bookmarkId: number; categoryId: number; categoryName: string }[] = [];

  if (mode === "mediaType") {
    const mediaColors: Record<string, string> = {
      "Vídeo": "#EF4444",
      "GIF": "#F59E0B",
      "Foto": "#10B981",
      "Sem mídia": "#6B7280",
    };

    for (const bookmark of booksToProcess) {
      const mediaType = detectMediaType(bookmark.mediaUrls ?? []);
      const category = await ensureCategory(
        profile.id,
        mediaType,
        mediaColors[mediaType],
        existingCategories,
      );
      await db
        .update(bookmarksTable)
        .set({ categoryId: category.id })
        .where(
          and(
            eq(bookmarksTable.id, bookmark.id),
            eq(bookmarksTable.profileId, profile.id),
          ),
        );
      results.push({
        bookmarkId: bookmark.id,
        categoryId: category.id,
        categoryName: category.name,
      });
    }

    res.json({ updated: results.length, results });
    return;
  }

  if (mode === "author") {
    for (const bookmark of booksToProcess) {
      const handle = normalizeHandle(bookmark.authorHandle ?? "");
      const currentTags: string[] = bookmark.tags ?? [];
      if (!currentTags.includes(handle)) {
        await db
          .update(bookmarksTable)
          .set({ tags: [...currentTags, handle] })
          .where(
            and(
              eq(bookmarksTable.id, bookmark.id),
              eq(bookmarksTable.profileId, profile.id),
            ),
          );
      }

      results.push({ bookmarkId: bookmark.id, categoryId: 0, categoryName: handle });
    }

    res.json({ updated: results.length, results });
    return;
  }

  if (mode === "quotes") {
    const quoteCategory = await ensureCategory(
      profile.id,
      "Quote Tweets",
      "#8B5CF6",
      existingCategories,
    );
    const quotePattern = /https?:\/\/(x\.com|twitter\.com)\/\w+\/status\/\d+/i;

    for (const bookmark of booksToProcess) {
      const isQuote =
        (bookmark.tags ?? []).includes("quote") ||
        quotePattern.test(bookmark.text ?? "");

      if (!isQuote) continue;

      await db
        .update(bookmarksTable)
        .set({ categoryId: quoteCategory.id })
        .where(
          and(
            eq(bookmarksTable.id, bookmark.id),
            eq(bookmarksTable.profileId, profile.id),
          ),
        );
      results.push({
        bookmarkId: bookmark.id,
        categoryId: quoteCategory.id,
        categoryName: quoteCategory.name,
      });
    }

    res.json({ updated: results.length, results });
    return;
  }

  if (mode === "keyword" && keyword) {
    const categoryLabel = categoryName || `Keyword: ${keyword}`;
    const colors = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const category = await ensureCategory(
      profile.id,
      categoryLabel,
      color,
      existingCategories,
    );

    for (const bookmark of booksToProcess) {
      await db
        .update(bookmarksTable)
        .set({ categoryId: category.id })
        .where(
          and(
            eq(bookmarksTable.id, bookmark.id),
            eq(bookmarksTable.profileId, profile.id),
          ),
        );
      results.push({
        bookmarkId: bookmark.id,
        categoryId: category.id,
        categoryName: category.name,
      });
    }

    res.json({ updated: results.length, results });
    return;
  }

  if (mode === "timePeriod" && dateFrom) {
    const from = new Date(dateFrom);
    const to = dateTo ? new Date(dateTo) : new Date();
    const label =
      categoryName ||
      `${from.toLocaleDateString("pt-BR", {
        month: "short",
        year: "numeric",
      })} – ${to.toLocaleDateString("pt-BR", {
        month: "short",
        year: "numeric",
      })}`;
    const category = await ensureCategory(
      profile.id,
      label,
      "#14B8A6",
      existingCategories,
    );

    for (const bookmark of booksToProcess) {
      await db
        .update(bookmarksTable)
        .set({ categoryId: category.id })
        .where(
          and(
            eq(bookmarksTable.id, bookmark.id),
            eq(bookmarksTable.profileId, profile.id),
          ),
        );
      results.push({
        bookmarkId: bookmark.id,
        categoryId: category.id,
        categoryName: category.name,
      });
    }

    res.json({ updated: results.length, results });
    return;
  }

  const aiOptions = getAiOptions();
  const chosenProvider: AiProviderId | undefined =
    provider ?? aiOptions.defaultProvider ?? undefined;

  if (!chosenProvider) {
    res.status(400).json(
      errorResponseSchema.parse({
        error: "No AI provider is configured for categorization.",
      }),
    );
    return;
  }

  const assignments = await categorizeWithAi({
    bookmarks: booksToProcess.map((bookmark) => ({
      id: bookmark.id,
      authorHandle: normalizeHandle(bookmark.authorHandle),
      text: bookmark.text,
    })),
    existingCategories: existingCategories.map((category) => category.name),
    provider: chosenProvider,
    model,
  });

  for (const assignment of assignments) {
    const colors = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const category = await ensureCategory(
      profile.id,
      assignment.category,
      color,
      existingCategories,
    );

    await db
      .update(bookmarksTable)
      .set({ categoryId: category.id })
      .where(
        and(
          eq(bookmarksTable.id, assignment.id),
          eq(bookmarksTable.profileId, profile.id),
        ),
      );

    results.push({
      bookmarkId: assignment.id,
      categoryId: category.id,
      categoryName: category.name,
    });
  }

  res.json({ updated: results.length, results });
});

router.get("/bookmarks", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const query = getBookmarksParamsSchema.safeParse(req.query);
  if (!query.success) {
    res.status(400).json(errorResponseSchema.parse({ error: query.error.message }));
    return;
  }

  const page = query.data.page ?? 1;
  const limit = query.data.limit ?? 20;
  const offset = (page - 1) * limit;

  const conditions: any[] = [eq(bookmarksTable.profileId, profile.id)];

  if (query.data.search) {
    const pattern = `%${query.data.search}%`;
    conditions.push(
      or(
        ilike(bookmarksTable.text, pattern),
        ilike(bookmarksTable.authorName, pattern),
        ilike(bookmarksTable.authorHandle, pattern),
        sql`array_to_string(${bookmarksTable.tags}, ',') ilike ${pattern}`,
      ),
    );
  }

  if (query.data.category) {
    if (query.data.category === "uncategorized") {
      conditions.push(sql`${bookmarksTable.categoryId} IS NULL`);
    } else {
      const [category] = await db
        .select()
        .from(categoriesTable)
        .where(
          and(
            eq(categoriesTable.profileId, profile.id),
            sql`lower(${categoriesTable.name}) = lower(${query.data.category})`,
          ),
        )
        .limit(1);
      if (category) {
        conditions.push(eq(bookmarksTable.categoryId, category.id));
      }
    }
  }

  const whereClause = and(...conditions);

  const [countResult] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(bookmarksTable)
    .where(whereClause);

  const sortColumn = {
    createdAt: bookmarksTable.createdAt,
    bookmarkedAt: bookmarksTable.bookmarkedAt,
    likeCount: bookmarksTable.likeCount,
    retweetCount: bookmarksTable.retweetCount,
  }[query.data.sortBy ?? "createdAt"] ?? bookmarksTable.createdAt;

  const sortFn = (query.data.sortOrder ?? "desc") === "asc" ? asc : desc;

  const rows = await db
    .select({
      bookmark: bookmarksTable,
      categoryName: categoriesTable.name,
    })
    .from(bookmarksTable)
    .leftJoin(categoriesTable, eq(bookmarksTable.categoryId, categoriesTable.id))
    .where(whereClause)
    .orderBy(sortFn(sortColumn))
    .limit(limit)
    .offset(offset);

  const bookmarks = rows.map((row) =>
    bookmarkToResponse(row.bookmark, row.categoryName),
  );

  res.json({
    bookmarks,
    total: countResult?.count ?? 0,
    page,
    limit,
  });
});

router.post("/bookmarks", async (req, res): Promise<void> => {
  const parsed = createBookmarksBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(errorResponseSchema.parse({ error: parsed.error.message }));
    return;
  }

  if (!parsed.data.profile) {
    res.status(400).json(errorResponseSchema.parse({
      error: "O arquivo de importação precisa conter dados do perfil (@handle, nome).",
    }));
    return;
  }

  const profile = await upsertProfileIdentity(parsed.data.profile);

  let imported = 0;
  let skipped = 0;

  for (const item of parsed.data.bookmarks) {
    const existing = await db
      .select({ id: bookmarksTable.id })
      .from(bookmarksTable)
      .where(
        and(
          eq(bookmarksTable.profileId, profile.id),
          eq(bookmarksTable.tweetId, item.tweetId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      skipped++;
      continue;
    }

    await db.insert(bookmarksTable).values({
      profileId: profile.id,
      tweetId: item.tweetId,
      text: item.text,
      authorName: item.authorName,
      authorHandle: normalizeHandle(item.authorHandle),
      authorAvatar: item.authorAvatar ?? null,
      tweetUrl: item.tweetUrl,
      bookmarkedAt: item.bookmarkedAt ?? null,
      mediaUrls: item.mediaUrls ?? [],
      likeCount: item.likeCount ?? null,
      retweetCount: item.retweetCount ?? null,
      replyCount: item.replyCount ?? null,
      tags: normalizeTags(item.tags),
    });

    imported++;
  }

  const sessionToken = await signSession({ profileId: profile.id, handle: profile.handle });

  res.status(201).json({
    imported,
    skipped,
    total: parsed.data.bookmarks.length,
    profile: await buildProfileResponse(profile),
    sessionToken,
  });
});

router.get("/bookmarks/:id", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const params = idParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json(errorResponseSchema.parse({ error: params.error.message }));
    return;
  }

  const [row] = await db
    .select({
      bookmark: bookmarksTable,
      categoryName: categoriesTable.name,
    })
    .from(bookmarksTable)
    .leftJoin(categoriesTable, eq(bookmarksTable.categoryId, categoriesTable.id))
    .where(
      and(
        eq(bookmarksTable.id, params.data.id),
        eq(bookmarksTable.profileId, profile.id),
      ),
    );

  if (!row) {
    res.status(404).json(errorResponseSchema.parse({ error: "Bookmark not found" }));
    return;
  }

  res.json(bookmarkToResponse(row.bookmark, row.categoryName));
});

router.get("/bookmarks/:id/media", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const params = idParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json(errorResponseSchema.parse({ error: params.error.message }));
    return;
  }

  const index = parseInt((req.query.index as string) ?? "0", 10) || 0;

  const [row] = await db
    .select()
    .from(bookmarksTable)
    .where(
      and(
        eq(bookmarksTable.id, params.data.id),
        eq(bookmarksTable.profileId, profile.id),
      ),
    );

  if (!row) {
    res.status(404).json(errorResponseSchema.parse({ error: "Bookmark not found." }));
    return;
  }

  const urls: string[] = row.mediaUrls ?? [];
  if (urls.length === 0) {
    res.status(404).json(errorResponseSchema.parse({ error: "No media available for this bookmark." }));
    return;
  }

  let mediaUrl = urls[Math.min(index, urls.length - 1)];

  if (/pbs\.twimg\.com\/media\//.test(mediaUrl)) {
    mediaUrl = mediaUrl.replace(/[?&]name=\w+/, "").replace(/\?$/, "") + "?name=orig";
  }

  if (/tweet_video_thumb/.test(mediaUrl)) {
    const mp4 = urls.find((url) => url.includes("tweet_video") && url.endsWith(".mp4"));
    if (mp4) mediaUrl = mp4;
  }

  try {
    const upstream = await fetch(mediaUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });
    if (!upstream.ok) {
      res.status(502).json(errorResponseSchema.parse({ error: "Failed to fetch media." }));
      return;
    }

    const contentType = upstream.headers.get("content-type") ?? "application/octet-stream";
    const ext = contentType.includes("video") || mediaUrl.endsWith(".mp4")
      ? "mp4"
      : contentType.includes("gif")
        ? "gif"
        : contentType.includes("png")
          ? "png"
          : "jpg";
    const filename = `xport-media-${row.tweetId}-${index}.${ext}`;

    res.setHeader("Content-Type", contentType);
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    if (upstream.headers.get("content-length")) {
      res.setHeader("Content-Length", upstream.headers.get("content-length")!);
    }

    const buffer = await upstream.arrayBuffer();
    res.send(Buffer.from(buffer));
  } catch {
    res.status(502).json(errorResponseSchema.parse({ error: "Failed to proxy media." }));
  }
});

router.patch("/bookmarks/:id", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const params = idParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json(errorResponseSchema.parse({ error: params.error.message }));
    return;
  }

  const parsed = updateBookmarkBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(errorResponseSchema.parse({ error: parsed.error.message }));
    return;
  }

  const updateData: Partial<typeof bookmarksTable.$inferInsert> = {};
  if (parsed.data.categoryId !== undefined) updateData.categoryId = parsed.data.categoryId;
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;
  if (parsed.data.tags !== undefined) updateData.tags = normalizeTags(parsed.data.tags);

  const [bookmark] = await db
    .update(bookmarksTable)
    .set(updateData)
    .where(
      and(
        eq(bookmarksTable.id, params.data.id),
        eq(bookmarksTable.profileId, profile.id),
      ),
    )
    .returning();

  if (!bookmark) {
    res.status(404).json(errorResponseSchema.parse({ error: "Bookmark not found" }));
    return;
  }

  let categoryName: string | null = null;
  if (bookmark.categoryId) {
    const [category] = await db
      .select()
      .from(categoriesTable)
      .where(
        and(
          eq(categoriesTable.id, bookmark.categoryId),
          eq(categoriesTable.profileId, profile.id),
        ),
      );
    categoryName = category?.name ?? null;
  }

  res.json(bookmarkToResponse(bookmark, categoryName));
});

router.delete("/bookmarks/:id", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const params = idParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json(errorResponseSchema.parse({ error: params.error.message }));
    return;
  }

  const [bookmark] = await db
    .delete(bookmarksTable)
    .where(
      and(
        eq(bookmarksTable.id, params.data.id),
        eq(bookmarksTable.profileId, profile.id),
      ),
    )
    .returning();

  if (!bookmark) {
    res.status(404).json(errorResponseSchema.parse({ error: "Bookmark not found" }));
    return;
  }

  res.sendStatus(204);
});

export default router;
