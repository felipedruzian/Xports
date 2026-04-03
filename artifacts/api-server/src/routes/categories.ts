import { Router, type IRouter } from "express";
import { and, eq, ne, sql } from "drizzle-orm";
import { db, categoriesTable, bookmarksTable } from "@workspace/db";
import {
  createCategoryBodySchema,
  errorResponseSchema,
  idParamSchema,
  updateCategoryBodySchema,
} from "@workspace/shared";
import { getRequiredProfile } from "../profiles";

const router: IRouter = Router();

async function findCategoryByName(
  profileId: number,
  name: string,
  excludeId?: number,
) {
  const [category] = await db
    .select()
    .from(categoriesTable)
    .where(
      excludeId
        ? and(
            eq(categoriesTable.profileId, profileId),
            sql`lower(${categoriesTable.name}) = lower(${name})`,
            ne(categoriesTable.id, excludeId),
          )
        : and(
            eq(categoriesTable.profileId, profileId),
            sql`lower(${categoriesTable.name}) = lower(${name})`,
          ),
    )
    .limit(1);

  return category ?? null;
}

router.get("/categories", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const categories = await db
    .select({
      id: categoriesTable.id,
      profileId: categoriesTable.profileId,
      name: categoriesTable.name,
      color: categoriesTable.color,
      description: categoriesTable.description,
      createdAt: categoriesTable.createdAt,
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
    .orderBy(categoriesTable.name);

  res.json(
    categories.map((category) => ({
      ...category,
      createdAt: category.createdAt.toISOString(),
    })),
  );
});

router.post("/categories", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const parsed = createCategoryBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(errorResponseSchema.parse({ error: parsed.error.message }));
    return;
  }

  const existing = await findCategoryByName(profile.id, parsed.data.name);
  if (existing) {
    res
      .status(409)
      .json(errorResponseSchema.parse({ error: "A category with this name already exists." }));
    return;
  }

  const [category] = await db
    .insert(categoriesTable)
    .values({
      ...parsed.data,
      profileId: profile.id,
    })
      .returning();

  res.status(201).json({
    ...category,
    count: 0,
    createdAt: category.createdAt.toISOString(),
  });
});

router.patch("/categories/:id", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const params = idParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json(errorResponseSchema.parse({ error: params.error.message }));
    return;
  }

  const parsed = updateCategoryBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json(errorResponseSchema.parse({ error: parsed.error.message }));
    return;
  }

  if (parsed.data.name) {
    const existing = await findCategoryByName(
      profile.id,
      parsed.data.name,
      params.data.id,
    );
    if (existing) {
      res
        .status(409)
        .json(
          errorResponseSchema.parse({
            error: "A category with this name already exists.",
          }),
        );
      return;
    }
  }

  if (Object.keys(parsed.data).length === 0) {
    res.status(400).json(errorResponseSchema.parse({ error: "No category fields were provided." }));
    return;
  }

  const [category] = await db
    .update(categoriesTable)
    .set(parsed.data)
    .where(
      and(
        eq(categoriesTable.id, params.data.id),
        eq(categoriesTable.profileId, profile.id),
      ),
    )
    .returning();

  if (!category) {
    res.status(404).json({ error: "Category not found" });
    return;
  }

  const [countResult] = await db
    .select({ count: sql<number>`cast(count(*) as integer)` })
    .from(bookmarksTable)
    .where(
      and(
        eq(bookmarksTable.profileId, profile.id),
        eq(bookmarksTable.categoryId, category.id),
      ),
    );

  res.json({
    ...category,
    count: countResult?.count ?? 0,
    createdAt: category.createdAt.toISOString(),
  });
});

router.delete("/categories/:id", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const params = idParamSchema.safeParse(req.params);
  if (!params.success) {
    res.status(400).json(errorResponseSchema.parse({ error: params.error.message }));
    return;
  }

  const [category] = await db
    .delete(categoriesTable)
    .where(
      and(
        eq(categoriesTable.id, params.data.id),
        eq(categoriesTable.profileId, profile.id),
      ),
    )
    .returning();

  if (!category) {
    res.status(404).json({ error: "Category not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
