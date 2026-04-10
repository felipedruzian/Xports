import { z } from "zod";

export const healthStatusSchema = z.object({
  status: z.literal("ok"),
});

export type HealthStatus = z.infer<typeof healthStatusSchema>;

export const profileIdentitySchema = z.object({
  twitterUserId: z.string().min(1).nullable().optional(),
  handle: z.string().min(1),
  displayName: z.string().min(1),
  avatarUrl: z.string().url().nullable().optional(),
});

export type ProfileIdentity = z.infer<typeof profileIdentitySchema>;

export const profileSchema = z.object({
  id: z.number(),
  twitterUserId: z.string().nullable().optional(),
  handle: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable().optional(),
  bookmarkCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Profile = z.infer<typeof profileSchema>;

export const createProfileBodySchema = profileIdentitySchema;

export type CreateProfileBody = z.infer<typeof createProfileBodySchema>;

export const bookmarkSchema = z.object({
  id: z.number(),
  profileId: z.number(),
  tweetId: z.string(),
  text: z.string(),
  authorName: z.string(),
  authorHandle: z.string(),
  authorAvatar: z.string().nullable().optional(),
  tweetUrl: z.string(),
  bookmarkedAt: z.string().nullable().optional(),
  mediaUrls: z.array(z.string()),
  likeCount: z.number().nullable().optional(),
  retweetCount: z.number().nullable().optional(),
  replyCount: z.number().nullable().optional(),
  categoryId: z.number().nullable().optional(),
  categoryName: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  tags: z.array(z.string()),
  createdAt: z.string(),
});

export type Bookmark = z.infer<typeof bookmarkSchema>;

export const bookmarkListResponseSchema = z.object({
  bookmarks: z.array(bookmarkSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
});

export type BookmarkListResponse = z.infer<typeof bookmarkListResponseSchema>;

export const importBookmarkItemSchema = z.object({
  tweetId: z.string().min(1),
  text: z.string(),
  authorName: z.string().min(1),
  authorHandle: z.string().min(1),
  authorAvatar: z.string().nullable().optional(),
  tweetUrl: z.string().url(),
  bookmarkedAt: z.string().nullable().optional(),
  mediaUrls: z.array(z.string()).optional(),
  likeCount: z.number().nullable().optional(),
  retweetCount: z.number().nullable().optional(),
  replyCount: z.number().nullable().optional(),
  tags: z.array(z.string()).optional(),
});

export type ImportBookmarkItem = z.infer<typeof importBookmarkItemSchema>;

export const createBookmarksBodySchema = z.object({
  profile: profileIdentitySchema.optional(),
  bookmarks: z.array(importBookmarkItemSchema),
});

export type CreateBookmarksBody = z.infer<typeof createBookmarksBodySchema>;

export const importResultSchema = z.object({
  imported: z.number(),
  skipped: z.number(),
  total: z.number(),
  profile: profileSchema,
  sessionToken: z.string(),
});

export type ImportResult = z.infer<typeof importResultSchema>;

export const updateBookmarkBodySchema = z.object({
  categoryId: z.number().nullable().optional(),
  notes: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
});

export type UpdateBookmarkBody = z.infer<typeof updateBookmarkBodySchema>;

export const categorizeModeSchema = z.enum([
  "ai",
  "mediaType",
  "author",
  "quotes",
  "keyword",
  "timePeriod",
]);

export type CategorizeMode = z.infer<typeof categorizeModeSchema>;

export const aiProviderIdSchema = z.enum(["openai", "ollama"]);

export type AiProviderId = z.infer<typeof aiProviderIdSchema>;

export const categorizeBodySchema = z.object({
  bookmarkIds: z.array(z.number()).default([]),
  mode: categorizeModeSchema.default("ai"),
  keyword: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  categoryName: z.string().optional(),
  provider: aiProviderIdSchema.optional(),
  model: z.string().optional(),
});

export type CategorizeBody = z.infer<typeof categorizeBodySchema>;

export const categorizeResultItemSchema = z.object({
  bookmarkId: z.number(),
  categoryId: z.number(),
  categoryName: z.string(),
});

export type CategorizeResultItem = z.infer<typeof categorizeResultItemSchema>;

export const categorizeResultSchema = z.object({
  updated: z.number(),
  results: z.array(categorizeResultItemSchema),
});

export type CategorizeResult = z.infer<typeof categorizeResultSchema>;

export const categorySchema = z.object({
  id: z.number(),
  profileId: z.number(),
  name: z.string(),
  color: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  count: z.number(),
  createdAt: z.string(),
});

export type Category = z.infer<typeof categorySchema>;

export const createCategoryBodySchema = z.object({
  name: z.string().min(1),
  color: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
});

export type CreateCategoryBody = z.infer<typeof createCategoryBodySchema>;

export const updateCategoryBodySchema = z.object({
  name: z.string().min(1).optional(),
  color: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
});

export type UpdateCategoryBody = z.infer<typeof updateCategoryBodySchema>;

export const statsByCategoryItemSchema = z.object({
  categoryId: z.number(),
  categoryName: z.string(),
  count: z.number(),
});

export type StatsByCategoryItem = z.infer<typeof statsByCategoryItemSchema>;

export const statsSchema = z.object({
  total: z.number(),
  categorized: z.number(),
  uncategorized: z.number(),
  byCategory: z.array(statsByCategoryItemSchema),
});

export type Stats = z.infer<typeof statsSchema>;

export const errorResponseSchema = z.object({
  error: z.string(),
});

export type ErrorResponse = z.infer<typeof errorResponseSchema>;

export const getBookmarksParamsSchema = z.object({
  category: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  sortBy: z.enum(["createdAt", "bookmarkedAt", "likeCount", "retweetCount"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

export type GetBookmarksParams = z.infer<typeof getBookmarksParamsSchema>;

export const exportBookmarksFormatSchema = z.enum(["json", "csv"]);

export type ExportBookmarksFormat = z.infer<typeof exportBookmarksFormatSchema>;

export const exportBookmarksParamsSchema = z.object({
  format: exportBookmarksFormatSchema.optional(),
  category: z.string().optional(),
  profileId: z.coerce.number().int().positive().optional(),
});

export type ExportBookmarksParams = z.infer<typeof exportBookmarksParamsSchema>;

export const idParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type IdParam = z.infer<typeof idParamSchema>;

export const aiProviderOptionSchema = z.object({
  id: aiProviderIdSchema,
  label: z.string(),
  defaultModel: z.string(),
});

export type AiProviderOption = z.infer<typeof aiProviderOptionSchema>;

export const aiOptionsResponseSchema = z.object({
  providers: z.array(aiProviderOptionSchema),
  defaultProvider: aiProviderIdSchema.nullable(),
});

export type AiOptionsResponse = z.infer<typeof aiOptionsResponseSchema>;
