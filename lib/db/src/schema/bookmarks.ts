import { index, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { categoriesTable } from "./categories";
import { profilesTable } from "./profiles";

export const bookmarksTable = pgTable(
  "bookmarks",
  {
    id: serial("id").primaryKey(),
    profileId: integer("profile_id").notNull().references(() => profilesTable.id, { onDelete: "cascade" }),
    tweetId: text("tweet_id").notNull(),
    text: text("text").notNull(),
    authorName: text("author_name").notNull(),
    authorHandle: text("author_handle").notNull(),
    authorAvatar: text("author_avatar"),
    tweetUrl: text("tweet_url").notNull(),
    bookmarkedAt: text("bookmarked_at"),
    mediaUrls: text("media_urls").array().notNull().default([]),
    likeCount: integer("like_count"),
    retweetCount: integer("retweet_count"),
    replyCount: integer("reply_count"),
    categoryId: integer("category_id").references(() => categoriesTable.id, { onDelete: "set null" }),
    notes: text("notes"),
    tags: text("tags").array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  },
  (table) => ({
    profileTweetUnique: uniqueIndex("bookmarks_profile_tweet_id_unique_idx").on(table.profileId, table.tweetId),
    categoryIdx: index("bookmarks_category_id_idx").on(table.categoryId),
    profileCreatedIdx: index("bookmarks_profile_created_at_idx").on(table.profileId, table.createdAt),
  }),
);

export const insertBookmarkSchema = createInsertSchema(bookmarksTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBookmark = z.infer<typeof insertBookmarkSchema>;
export type BookmarkRow = typeof bookmarksTable.$inferSelect;
