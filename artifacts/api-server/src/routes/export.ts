import { Router, type IRouter } from "express";
import { errorResponseSchema, exportBookmarksParamsSchema } from "@workspace/shared";
import { listBookmarks } from "../services/fieldtheory-source";
import { getRequiredProfile } from "../profiles";

const router: IRouter = Router();

function csvEscape(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  const s = String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

router.get("/bookmarks/export", async (req, res): Promise<void> => {
  const profile = await getRequiredProfile(req, res);
  if (!profile) return;

  const parsed = exportBookmarksParamsSchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json(errorResponseSchema.parse({ error: parsed.error.message }));
    return;
  }

  const { format = "json", ...filters } = parsed.data;
  const result = listBookmarks({ ...filters, page: 1, limit: 200 });
  const all = [...result.bookmarks];
  if (result.total > all.length) {
    const totalPages = Math.ceil(result.total / 200);
    for (let p = 2; p <= totalPages; p++) {
      const next = listBookmarks({ ...filters, page: p, limit: 200 });
      all.push(...next.bookmarks);
    }
  }

  if (format === "csv") {
    const header = [
      "tweetId",
      "url",
      "authorHandle",
      "authorName",
      "postedAt",
      "language",
      "primaryCategory",
      "categories",
      "primaryDomain",
      "folderNames",
      "likeCount",
      "repostCount",
      "text",
    ];
    const rows = all.map((b) =>
      [
        b.tweetId,
        b.url,
        b.authorHandle,
        b.authorName,
        b.postedAt ?? "",
        b.language ?? "",
        b.primaryCategory ?? "",
        b.categories.join("|"),
        b.primaryDomain ?? "",
        b.folderNames.join("|"),
        b.likeCount ?? "",
        b.repostCount ?? "",
        b.text,
      ]
        .map(csvEscape)
        .join(","),
    );
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="bookmarks-${Date.now()}.csv"`);
    res.send([header.join(","), ...rows].join("\n"));
    return;
  }

  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="bookmarks-${Date.now()}.json"`);
  res.json(all);
});

export default router;
