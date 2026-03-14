import { Router, type IRouter } from "express";
import { eq, isNull, isNotNull, sql } from "drizzle-orm";
import { db, bookmarksTable, categoriesTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/stats", async (_req, res): Promise<void> => {
  const [totalResult] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(bookmarksTable);

  const [categorizedResult] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(bookmarksTable)
    .where(isNotNull(bookmarksTable.categoryId));

  const [uncategorizedResult] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(bookmarksTable)
    .where(isNull(bookmarksTable.categoryId));

  const byCategory = await db
    .select({
      categoryId: categoriesTable.id,
      categoryName: categoriesTable.name,
      count: sql<number>`cast(count(${bookmarksTable.id}) as integer)`,
    })
    .from(categoriesTable)
    .leftJoin(bookmarksTable, eq(bookmarksTable.categoryId, categoriesTable.id))
    .groupBy(categoriesTable.id)
    .orderBy(sql`count(${bookmarksTable.id}) desc`);

  res.json({
    total: totalResult?.count ?? 0,
    categorized: categorizedResult?.count ?? 0,
    uncategorized: uncategorizedResult?.count ?? 0,
    byCategory,
  });
});

export default router;
