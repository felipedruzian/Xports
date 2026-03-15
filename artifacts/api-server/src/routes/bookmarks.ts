import { Router, type IRouter } from "express";
import { eq, ilike, and, sql, inArray } from "drizzle-orm";
import { db, bookmarksTable, categoriesTable } from "@workspace/db";
import {
  CreateBookmarksBody,
  UpdateBookmarkBody,
  UpdateBookmarkParams,
  DeleteBookmarkParams,
  GetBookmarkParams,
  GetBookmarksQueryParams,
  ExportBookmarksQueryParams,
  CategorizeBookmarksBody,
} from "@workspace/api-zod";
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

const router: IRouter = Router();

function bookmarkToResponse(
  bookmark: typeof bookmarksTable.$inferSelect,
  categoryName?: string | null
) {
  return {
    id: bookmark.id,
    tweetId: bookmark.tweetId,
    text: bookmark.text,
    authorName: bookmark.authorName,
    authorHandle: bookmark.authorHandle,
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

router.get("/bookmarks/export", async (req, res): Promise<void> => {
  const query = ExportBookmarksQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const conditions = [];
  if (query.data.category) {
    const cat = await db
      .select()
      .from(categoriesTable)
      .where(ilike(categoriesTable.name, query.data.category))
      .limit(1);
    if (cat[0]) {
      conditions.push(eq(bookmarksTable.categoryId, cat[0].id));
    }
  }

  const rows = await db
    .select({
      bookmark: bookmarksTable,
      categoryName: categoriesTable.name,
    })
    .from(bookmarksTable)
    .leftJoin(categoriesTable, eq(bookmarksTable.categoryId, categoriesTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(bookmarksTable.createdAt);

  const bookmarks = rows.map((r) => bookmarkToResponse(r.bookmark, r.categoryName));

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
    const csvRows = bookmarks.map((b) =>
      headers
        .map((h) => {
          const val = (b as Record<string, unknown>)[h];
          if (Array.isArray(val)) return `"${val.join(", ")}"`;
          if (val === null || val === undefined) return "";
          return `"${String(val).replace(/"/g, '""')}"`;
        })
        .join(",")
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
  res.status(405).json({ error: "Use POST to categorize" });
});

function detectMediaType(mediaUrls: string[]): "Vídeo" | "GIF" | "Foto" | "Sem mídia" {
  if (!mediaUrls || mediaUrls.length === 0) return "Sem mídia";
  const urls = mediaUrls.join(" ");
  if (/amplify_video|ext_tw_video/.test(urls)) return "Vídeo";
  if (/tweet_video/.test(urls)) return "GIF";
  if (/pbs\.twimg\.com\/media\//.test(urls)) return "Foto";
  return "Sem mídia";
}

async function ensureCategory(
  name: string,
  color: string,
  existingCategories: (typeof categoriesTable.$inferSelect)[]
) {
  let cat = existingCategories.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (!cat) {
    const [newCat] = await db
      .insert(categoriesTable)
      .values({ name, color })
      .returning();
    cat = newCat;
    existingCategories.push(newCat);
  }
  return cat;
}

router.post("/bookmarks/categorize", async (req, res): Promise<void> => {
  const parsed = CategorizeBookmarksBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { bookmarkIds, mode } = parsed.data;

  const booksToProcess = await db
    .select()
    .from(bookmarksTable)
    .where(inArray(bookmarksTable.id, bookmarkIds));

  if (booksToProcess.length === 0) {
    res.json({ updated: 0, results: [] });
    return;
  }

  const existingCategories = await db.select().from(categoriesTable);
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
      const category = await ensureCategory(mediaType, mediaColors[mediaType], existingCategories);
      await db
        .update(bookmarksTable)
        .set({ categoryId: category.id })
        .where(eq(bookmarksTable.id, bookmark.id));
      results.push({ bookmarkId: bookmark.id, categoryId: category.id, categoryName: category.name });
    }

    res.json({ updated: results.length, results });
    return;
  }

  if (mode === "author") {
    for (const bookmark of booksToProcess) {
      const handle = (bookmark.authorHandle ?? "").replace(/^@/, "");
      const currentTags: string[] = bookmark.tags ?? [];
      if (!currentTags.includes(handle)) {
        await db
          .update(bookmarksTable)
          .set({ tags: [...currentTags, handle] })
          .where(eq(bookmarksTable.id, bookmark.id));
      }
      results.push({ bookmarkId: bookmark.id, categoryId: 0, categoryName: handle });
    }
    res.json({ updated: results.length, results });
    return;
  }

  const categoryNames = existingCategories.map((c) => c.name);
  const defaultCategories = [
    "Technology",
    "News",
    "Science",
    "Finance",
    "Entertainment",
    "Sports",
    "Health",
    "Education",
    "Politics",
    "Humor",
    "Art & Design",
    "Business",
    "Travel",
    "Food",
    "Other",
  ];

  const allCategoryNames = [...new Set([...categoryNames, ...defaultCategories])];

  const prompt = `You are a content categorizer. Given a list of tweets/bookmarks, assign each one to the most appropriate category.

Available categories: ${allCategoryNames.join(", ")}

Tweets to categorize:
${booksToProcess.map((b, i) => `${i + 1}. ID:${b.id} | @${b.authorHandle}: ${b.text.substring(0, 200)}`).join("\n")}

Respond with a JSON array like:
[{"id": <bookmarkId>, "category": "<categoryName>"}, ...]

Only respond with the JSON array, nothing else.`;

  const response = await openai.chat.completions.create({
    model: "gpt-5-mini",
    messages: [{ role: "user", content: prompt }],
    max_completion_tokens: 2048,
  });

  const content = response.choices[0]?.message?.content ?? "[]";

  let assignments: { id: number; category: string }[] = [];
  try {
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      assignments = JSON.parse(jsonMatch[0]);
    }
  } catch {
    assignments = [];
  }

  for (const assignment of assignments) {
    const colors = ["#3B82F6", "#10B981", "#F59E0B", "#EF4444", "#8B5CF6", "#EC4899", "#14B8A6"];
    const color = colors[Math.floor(Math.random() * colors.length)];
    const category = await ensureCategory(assignment.category, color, existingCategories);

    await db
      .update(bookmarksTable)
      .set({ categoryId: category.id })
      .where(eq(bookmarksTable.id, assignment.id));

    results.push({
      bookmarkId: assignment.id,
      categoryId: category.id,
      categoryName: category.name,
    });
  }

  res.json({ updated: results.length, results });
});

router.get("/bookmarks", async (req, res): Promise<void> => {
  const query = GetBookmarksQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const page = query.data.page ?? 1;
  const limit = query.data.limit ?? 20;
  const offset = (page - 1) * limit;

  const conditions = [];

  if (query.data.search) {
    conditions.push(ilike(bookmarksTable.text, `%${query.data.search}%`));
  }

  if (query.data.category) {
    if (query.data.category === "uncategorized") {
      conditions.push(sql`${bookmarksTable.categoryId} IS NULL`);
    } else {
      const cat = await db
        .select()
        .from(categoriesTable)
        .where(ilike(categoriesTable.name, query.data.category))
        .limit(1);
      if (cat[0]) {
        conditions.push(eq(bookmarksTable.categoryId, cat[0].id));
      }
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [countResult] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(bookmarksTable)
    .where(whereClause);

  const rows = await db
    .select({
      bookmark: bookmarksTable,
      categoryName: categoriesTable.name,
    })
    .from(bookmarksTable)
    .leftJoin(categoriesTable, eq(bookmarksTable.categoryId, categoriesTable.id))
    .where(whereClause)
    .orderBy(bookmarksTable.createdAt)
    .limit(limit)
    .offset(offset);

  const bookmarks = rows.map((r) => bookmarkToResponse(r.bookmark, r.categoryName));

  res.json({
    bookmarks,
    total: countResult?.count ?? 0,
    page,
    limit,
  });
});

router.post("/bookmarks", async (req, res): Promise<void> => {
  const parsed = CreateBookmarksBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  let imported = 0;
  let skipped = 0;

  for (const item of parsed.data.bookmarks) {
    const existing = await db
      .select({ id: bookmarksTable.id })
      .from(bookmarksTable)
      .where(eq(bookmarksTable.tweetId, item.tweetId))
      .limit(1);

    if (existing.length > 0) {
      skipped++;
      continue;
    }

    await db.insert(bookmarksTable).values({
      tweetId: item.tweetId,
      text: item.text,
      authorName: item.authorName,
      authorHandle: item.authorHandle,
      authorAvatar: item.authorAvatar ?? null,
      tweetUrl: item.tweetUrl,
      bookmarkedAt: item.bookmarkedAt ?? null,
      mediaUrls: item.mediaUrls ?? [],
      likeCount: item.likeCount ?? null,
      retweetCount: item.retweetCount ?? null,
      replyCount: item.replyCount ?? null,
    });

    imported++;
  }

  res.status(201).json({
    imported,
    skipped,
    total: parsed.data.bookmarks.length,
  });
});

router.get("/bookmarks/:id", async (req, res): Promise<void> => {
  const params = GetBookmarkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({
      bookmark: bookmarksTable,
      categoryName: categoriesTable.name,
    })
    .from(bookmarksTable)
    .leftJoin(categoriesTable, eq(bookmarksTable.categoryId, categoriesTable.id))
    .where(eq(bookmarksTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Bookmark not found" });
    return;
  }

  res.json(bookmarkToResponse(row.bookmark, row.categoryName));
});

router.patch("/bookmarks/:id", async (req, res): Promise<void> => {
  const params = UpdateBookmarkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateBookmarkBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Partial<typeof bookmarksTable.$inferInsert> = {};
  if (parsed.data.categoryId !== undefined) updateData.categoryId = parsed.data.categoryId;
  if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;
  if (parsed.data.tags !== undefined) updateData.tags = parsed.data.tags;

  const [bookmark] = await db
    .update(bookmarksTable)
    .set(updateData)
    .where(eq(bookmarksTable.id, params.data.id))
    .returning();

  if (!bookmark) {
    res.status(404).json({ error: "Bookmark not found" });
    return;
  }

  let categoryName: string | null = null;
  if (bookmark.categoryId) {
    const [cat] = await db
      .select()
      .from(categoriesTable)
      .where(eq(categoriesTable.id, bookmark.categoryId));
    categoryName = cat?.name ?? null;
  }

  res.json(bookmarkToResponse(bookmark, categoryName));
});

router.delete("/bookmarks/:id", async (req, res): Promise<void> => {
  const params = DeleteBookmarkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [bookmark] = await db
    .delete(bookmarksTable)
    .where(eq(bookmarksTable.id, params.data.id))
    .returning();

  if (!bookmark) {
    res.status(404).json({ error: "Bookmark not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
