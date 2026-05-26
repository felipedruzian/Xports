import { readFileSync, statSync, watch } from "node:fs";
import { join } from "node:path";
import Database, { type Database as Db, type Statement } from "better-sqlite3";

const DATA_DIR = process.env.FT_DATA_DIR ?? "/data/ft-bookmarks";
const DB_PATH = join(DATA_DIR, "bookmarks.db");
const JSONL_PATH = join(DATA_DIR, "bookmarks.jsonl");
const META_PATH = join(DATA_DIR, "bookmarks-meta.json");

export interface FtBookmark {
  tweetId: string;
  url: string;
  text: string;
  authorHandle: string;
  authorName: string;
  authorAvatar: string | null;
  postedAt: string | null;
  bookmarkedAt: string | null;
  syncedAt: string;
  language: string | null;
  likeCount: number | null;
  repostCount: number | null;
  replyCount: number | null;
  quoteCount: number | null;
  bookmarkCount: number | null;
  viewCount: number | null;
  mediaCount: number;
  linkCount: number;
  primaryCategory: string | null;
  categories: string[];
  primaryDomain: string | null;
  domains: string[];
  folderNames: string[];
  articleTitle: string | null;
  articleSite: string | null;
  ingestedVia: string | null;
  mediaUrls: string[];
}

export interface FtListParams {
  page?: number;
  limit?: number;
  category?: string;
  domain?: string;
  language?: string;
  folder?: string;
  search?: string;
  sortBy?: "postedAt" | "syncedAt" | "likeCount" | "repostCount";
  sortOrder?: "asc" | "desc";
}

export interface FtListResult {
  bookmarks: FtBookmark[];
  total: number;
  page: number;
  limit: number;
}

export interface FtSyncStatus {
  available: boolean;
  totalBookmarks: number;
  lastSyncedAt: string | null;
  dbMtime: string | null;
  jsonlMtime: string | null;
  dataDir: string;
}

interface JsonlRow {
  id: string;
  media?: string[];
  mediaObjects?: Array<{ type?: string; url?: string }>;
}

interface DbRow {
  id: string;
  tweet_id: string;
  url: string;
  text: string;
  author_handle: string | null;
  author_name: string | null;
  author_profile_image_url: string | null;
  posted_at: string | null;
  bookmarked_at: string | null;
  synced_at: string;
  language: string | null;
  like_count: number | null;
  repost_count: number | null;
  reply_count: number | null;
  quote_count: number | null;
  bookmark_count: number | null;
  view_count: number | null;
  media_count: number | null;
  link_count: number | null;
  primary_category: string | null;
  categories: string | null;
  primary_domain: string | null;
  domains: string | null;
  folder_names: string | null;
  folder_ids: string | null;
  article_title: string | null;
  article_site: string | null;
  ingested_via: string | null;
}

let db: Db | null = null;
let mediaIndex: Map<string, string[]> | null = null;
let watcher: ReturnType<typeof watch> | null = null;
let reloadTimer: NodeJS.Timeout | null = null;

function splitCsv(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function loadJsonlMediaIndex(): Map<string, string[]> {
  const index = new Map<string, string[]>();
  let raw: string;
  try {
    raw = readFileSync(JSONL_PATH, "utf8");
  } catch {
    return index;
  }
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    let row: JsonlRow;
    try {
      row = JSON.parse(line);
    } catch {
      continue;
    }
    const urls: string[] = [];
    if (Array.isArray(row.media)) {
      for (const u of row.media) if (typeof u === "string") urls.push(u);
    }
    if (Array.isArray(row.mediaObjects)) {
      for (const m of row.mediaObjects) {
        if (m?.url && !urls.includes(m.url)) urls.push(m.url);
      }
    }
    if (urls.length > 0) index.set(row.id, urls);
  }
  return index;
}

function openDb(): Db {
  return new Database(DB_PATH, { readonly: true, fileMustExist: true });
}

function ensureLoaded(): { db: Db; media: Map<string, string[]> } | null {
  try {
    if (!db) {
      db = openDb();
    }
    if (!mediaIndex) {
      mediaIndex = loadJsonlMediaIndex();
    }
    if (!watcher) startWatcher();
    return { db, media: mediaIndex };
  } catch {
    return null;
  }
}

function reload() {
  try {
    db?.close();
  } catch {
    /* ignore */
  }
  db = null;
  mediaIndex = null;
}

function startWatcher() {
  try {
    watcher = watch(DATA_DIR, { persistent: false }, (_event, file) => {
      if (!file) return;
      if (file !== "bookmarks.db" && file !== "bookmarks.jsonl") return;
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(reload, 2000);
    });
  } catch {
    watcher = null;
  }
}

function rowToBookmark(row: DbRow, media: Map<string, string[]>): FtBookmark {
  return {
    tweetId: row.tweet_id,
    url: row.url,
    text: row.text,
    authorHandle: row.author_handle ?? "",
    authorName: row.author_name ?? row.author_handle ?? "",
    authorAvatar: row.author_profile_image_url ?? null,
    postedAt: row.posted_at,
    bookmarkedAt: row.bookmarked_at,
    syncedAt: row.synced_at,
    language: row.language,
    likeCount: row.like_count,
    repostCount: row.repost_count,
    replyCount: row.reply_count,
    quoteCount: row.quote_count,
    bookmarkCount: row.bookmark_count,
    viewCount: row.view_count,
    mediaCount: row.media_count ?? 0,
    linkCount: row.link_count ?? 0,
    primaryCategory: row.primary_category,
    categories: splitCsv(row.categories),
    primaryDomain: row.primary_domain,
    domains: splitCsv(row.domains),
    folderNames: splitCsv(row.folder_names),
    articleTitle: row.article_title,
    articleSite: row.article_site,
    ingestedVia: row.ingested_via,
    mediaUrls: media.get(row.id) ?? [],
  };
}

const SORT_COLUMNS: Record<NonNullable<FtListParams["sortBy"]>, string> = {
  postedAt: "posted_at",
  syncedAt: "synced_at",
  likeCount: "like_count",
  repostCount: "repost_count",
};

export function listBookmarks(params: FtListParams = {}): FtListResult {
  const ctx = ensureLoaded();
  const page = params.page && params.page > 0 ? params.page : 1;
  const limit = params.limit && params.limit > 0 ? Math.min(params.limit, 200) : 20;
  if (!ctx) return { bookmarks: [], total: 0, page, limit };

  const where: string[] = [];
  const args: Array<string | number> = [];

  if (params.category) {
    where.push("(primary_category = ? OR categories LIKE ?)");
    args.push(params.category, `%${params.category}%`);
  }
  if (params.domain) {
    where.push("(primary_domain = ? OR domains LIKE ?)");
    args.push(params.domain, `%${params.domain}%`);
  }
  if (params.language) {
    where.push("language = ?");
    args.push(params.language);
  }
  if (params.folder) {
    where.push("folder_names LIKE ?");
    args.push(`%${params.folder}%`);
  }

  let sql: string;
  let countSql: string;
  if (params.search) {
    where.unshift("bookmarks_fts MATCH ?");
    args.unshift(params.search);
    sql = `SELECT b.* FROM bookmarks_fts f JOIN bookmarks b ON b.rowid = f.rowid WHERE ${where.join(" AND ")} ORDER BY rank LIMIT ? OFFSET ?`;
    countSql = `SELECT COUNT(*) AS n FROM bookmarks_fts f JOIN bookmarks b ON b.rowid = f.rowid WHERE ${where.join(" AND ")}`;
  } else {
    const sortKey = SORT_COLUMNS[params.sortBy ?? "syncedAt"];
    const order = params.sortOrder === "asc" ? "ASC" : "DESC";
    const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";
    sql = `SELECT * FROM bookmarks ${whereClause} ORDER BY ${sortKey} ${order} LIMIT ? OFFSET ?`;
    countSql = `SELECT COUNT(*) AS n FROM bookmarks ${whereClause}`;
  }

  const offset = (page - 1) * limit;
  const total = (ctx.db.prepare(countSql).get(...args) as { n: number }).n;
  const rows = ctx.db.prepare(sql).all(...args, limit, offset) as DbRow[];
  return {
    bookmarks: rows.map((r) => rowToBookmark(r, ctx.media)),
    total,
    page,
    limit,
  };
}

export function getBookmark(tweetId: string): FtBookmark | null {
  const ctx = ensureLoaded();
  if (!ctx) return null;
  const row = ctx.db.prepare("SELECT * FROM bookmarks WHERE tweet_id = ? LIMIT 1").get(tweetId) as
    | DbRow
    | undefined;
  return row ? rowToBookmark(row, ctx.media) : null;
}

export interface FtFacets {
  categories: Array<{ value: string; count: number }>;
  domains: Array<{ value: string; count: number }>;
  languages: Array<{ value: string; count: number }>;
  folders: Array<{ value: string; count: number }>;
}

function distinctCsv(stmt: Statement): Array<{ value: string; count: number }> {
  const rows = stmt.all() as Array<{ raw: string | null; n: number }>;
  const map = new Map<string, number>();
  for (const { raw, n } of rows) {
    for (const value of splitCsv(raw)) {
      map.set(value, (map.get(value) ?? 0) + n);
    }
  }
  return [...map.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count);
}

export function getFacets(): FtFacets {
  const ctx = ensureLoaded();
  if (!ctx) return { categories: [], domains: [], languages: [], folders: [] };
  return {
    categories: distinctCsv(
      ctx.db.prepare(
        "SELECT COALESCE(NULLIF(categories, ''), primary_category) AS raw, COUNT(*) AS n FROM bookmarks GROUP BY raw",
      ),
    ),
    domains: distinctCsv(
      ctx.db.prepare(
        "SELECT COALESCE(NULLIF(domains, ''), primary_domain) AS raw, COUNT(*) AS n FROM bookmarks GROUP BY raw",
      ),
    ),
    languages: (
      ctx.db
        .prepare(
          "SELECT language AS value, COUNT(*) AS count FROM bookmarks WHERE language IS NOT NULL AND language <> '' GROUP BY language ORDER BY count DESC",
        )
        .all() as Array<{ value: string; count: number }>
    ),
    folders: distinctCsv(
      ctx.db.prepare("SELECT folder_names AS raw, COUNT(*) AS n FROM bookmarks GROUP BY folder_names"),
    ),
  };
}

export interface FtStats {
  total: number;
  classified: number;
  unclassified: number;
  facets: FtFacets;
}

export function getStats(): FtStats {
  const ctx = ensureLoaded();
  if (!ctx) return { total: 0, classified: 0, unclassified: 0, facets: getFacets() };
  const total = (ctx.db.prepare("SELECT COUNT(*) AS n FROM bookmarks").get() as { n: number }).n;
  const classified = (
    ctx.db
      .prepare(
        "SELECT COUNT(*) AS n FROM bookmarks WHERE primary_category IS NOT NULL AND primary_category <> '' AND primary_category <> 'unclassified'",
      )
      .get() as { n: number }
  ).n;
  return { total, classified, unclassified: total - classified, facets: getFacets() };
}

interface MetaJson {
  lastIncrementalSyncAt?: string;
  totalBookmarks?: number;
  ownerHandle?: string;
}

function readMeta(): MetaJson {
  try {
    return JSON.parse(readFileSync(META_PATH, "utf8"));
  } catch {
    return {};
  }
}

export function getSyncStatus(): FtSyncStatus {
  const meta = readMeta();
  let dbMtime: string | null = null;
  let jsonlMtime: string | null = null;
  let total = 0;
  try {
    dbMtime = statSync(DB_PATH).mtime.toISOString();
  } catch {
    /* ignore */
  }
  try {
    jsonlMtime = statSync(JSONL_PATH).mtime.toISOString();
  } catch {
    /* ignore */
  }
  const ctx = ensureLoaded();
  if (ctx) {
    total = (ctx.db.prepare("SELECT COUNT(*) AS n FROM bookmarks").get() as { n: number }).n;
  }
  return {
    available: ctx !== null,
    totalBookmarks: total || meta.totalBookmarks || 0,
    lastSyncedAt: meta.lastIncrementalSyncAt ?? null,
    dbMtime,
    jsonlMtime,
    dataDir: DATA_DIR,
  };
}

export function getOwnerHandle(): string {
  const fromEnv = process.env.FT_OWNER_HANDLE?.trim();
  if (fromEnv) return fromEnv;
  const meta = readMeta();
  if (meta.ownerHandle) return meta.ownerHandle;
  return "fieldtheory";
}
