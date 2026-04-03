import { Router, type IRouter } from "express";
import { and, eq, isNull, isNotNull, sql } from "drizzle-orm";
import { db, bookmarksTable, categoriesTable } from "@workspace/db";
import { getRequiredProfile } from "../profiles";

const router: IRouter = Router();

router.get("/stats", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const [totalResult] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(bookmarksTable)
    .where(eq(bookmarksTable.profileId, profile.id));

  const [categorizedResult] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(bookmarksTable)
    .where(
      and(
        eq(bookmarksTable.profileId, profile.id),
        isNotNull(bookmarksTable.categoryId),
      ),
    );

  const [uncategorizedResult] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(bookmarksTable)
    .where(
      and(
        eq(bookmarksTable.profileId, profile.id),
        isNull(bookmarksTable.categoryId),
      ),
    );

  const byCategory = await db
    .select({
      categoryId: categoriesTable.id,
      categoryName: categoriesTable.name,
      count: sql<number>`cast(count(${bookmarksTable.id}) as integer)`,
    })
    .from(categoriesTable)
    .leftJoin(
      bookmarksTable,
      and(
        eq(bookmarksTable.categoryId, categoriesTable.id),
        eq(bookmarksTable.profileId, profile.id),
      ),
    )
    .where(eq(categoriesTable.profileId, profile.id))
    .groupBy(categoriesTable.id)
    .orderBy(sql`count(${bookmarksTable.id}) desc`);

  res.json({
    total: totalResult?.count ?? 0,
    categorized: categorizedResult?.count ?? 0,
    uncategorized: uncategorizedResult?.count ?? 0,
    byCategory: byCategory.map((item) => ({
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      count: item.count,
    })),
  });
});

export default router;
