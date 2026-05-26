import { z } from "zod";

export const healthStatusSchema = z.object({ status: z.literal("ok") });
export type HealthStatus = z.infer<typeof healthStatusSchema>;

export const profileSchema = z.object({
  id: z.number(),
  handle: z.string(),
  displayName: z.string(),
  avatarUrl: z.string().nullable().optional(),
  bookmarkCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Profile = z.infer<typeof profileSchema>;

export const bookmarkSchema = z.object({
  tweetId: z.string(),
  url: z.string(),
  text: z.string(),
  authorHandle: z.string(),
  authorName: z.string(),
  authorAvatar: z.string().nullable().optional(),
  postedAt: z.string().nullable().optional(),
  bookmarkedAt: z.string().nullable().optional(),
  syncedAt: z.string(),
  language: z.string().nullable().optional(),
  likeCount: z.number().nullable().optional(),
  repostCount: z.number().nullable().optional(),
  replyCount: z.number().nullable().optional(),
  quoteCount: z.number().nullable().optional(),
  bookmarkCount: z.number().nullable().optional(),
  viewCount: z.number().nullable().optional(),
  mediaCount: z.number(),
  linkCount: z.number(),
  primaryCategory: z.string().nullable().optional(),
  categories: z.array(z.string()),
  primaryDomain: z.string().nullable().optional(),
  domains: z.array(z.string()),
  folderNames: z.array(z.string()),
  articleTitle: z.string().nullable().optional(),
  articleSite: z.string().nullable().optional(),
  ingestedVia: z.string().nullable().optional(),
  mediaUrls: z.array(z.string()),
  notes: z.string().nullable().optional(),
  userTags: z.array(z.string()),
});
export type Bookmark = z.infer<typeof bookmarkSchema>;

export const bookmarkListResponseSchema = z.object({
  bookmarks: z.array(bookmarkSchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
});
export type BookmarkListResponse = z.infer<typeof bookmarkListResponseSchema>;

export const updateBookmarkBodySchema = z.object({
  notes: z.string().nullable().optional(),
  userTags: z.array(z.string()).optional(),
});
export type UpdateBookmarkBody = z.infer<typeof updateBookmarkBodySchema>;

export const facetItemSchema = z.object({ value: z.string(), count: z.number() });
export type FacetItem = z.infer<typeof facetItemSchema>;

export const facetsSchema = z.object({
  categories: z.array(facetItemSchema),
  domains: z.array(facetItemSchema),
  languages: z.array(facetItemSchema),
  folders: z.array(facetItemSchema),
});
export type Facets = z.infer<typeof facetsSchema>;

export const statsSchema = z.object({
  total: z.number(),
  classified: z.number(),
  unclassified: z.number(),
  facets: facetsSchema,
});
export type Stats = z.infer<typeof statsSchema>;

export const syncStatusSchema = z.object({
  available: z.boolean(),
  totalBookmarks: z.number(),
  lastSyncedAt: z.string().nullable(),
  dbMtime: z.string().nullable(),
  jsonlMtime: z.string().nullable(),
  dataDir: z.string(),
});
export type SyncStatus = z.infer<typeof syncStatusSchema>;

export const errorResponseSchema = z.object({ error: z.string() });
export type ErrorResponse = z.infer<typeof errorResponseSchema>;

export const sessionResponseSchema = z.object({
  profile: profileSchema,
  sessionToken: z.string(),
});
export type SessionResponse = z.infer<typeof sessionResponseSchema>;

export const sortBySchema = z.enum(["postedAt", "syncedAt", "likeCount", "repostCount"]);
export type SortBy = z.infer<typeof sortBySchema>;

export const getBookmarksParamsSchema = z.object({
  category: z.string().optional(),
  domain: z.string().optional(),
  language: z.string().optional(),
  folder: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(200).optional(),
  sortBy: sortBySchema.optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});
export type GetBookmarksParams = z.infer<typeof getBookmarksParamsSchema>;

export const exportBookmarksFormatSchema = z.enum(["json", "csv"]);
export type ExportBookmarksFormat = z.infer<typeof exportBookmarksFormatSchema>;

export const exportBookmarksParamsSchema = z.object({
  format: exportBookmarksFormatSchema.optional(),
  category: z.string().optional(),
  domain: z.string().optional(),
  language: z.string().optional(),
  folder: z.string().optional(),
  search: z.string().optional(),
});
export type ExportBookmarksParams = z.infer<typeof exportBookmarksParamsSchema>;
