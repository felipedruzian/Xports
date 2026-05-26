import {
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { profilesTable } from "./profiles";

export const bookmarkAnnotationsTable = pgTable(
  "bookmark_annotations",
  {
    id: serial("id").primaryKey(),
    profileId: integer("profile_id")
      .notNull()
      .references(() => profilesTable.id, { onDelete: "cascade" }),
    tweetId: text("tweet_id").notNull(),
    notes: text("notes"),
    userTags: text("user_tags").array().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => ({
    profileTweetUnique: uniqueIndex("bookmark_annotations_profile_tweet_idx").on(
      table.profileId,
      table.tweetId,
    ),
    profileIdx: index("bookmark_annotations_profile_idx").on(table.profileId),
  }),
);

export const insertAnnotationSchema = createInsertSchema(bookmarkAnnotationsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertAnnotation = z.infer<typeof insertAnnotationSchema>;
export type AnnotationRow = typeof bookmarkAnnotationsTable.$inferSelect;
