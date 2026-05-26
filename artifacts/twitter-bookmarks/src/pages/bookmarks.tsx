import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Layout } from "@/components/layout";
import { useGetBookmarks, useGetStats, type Bookmark } from "@workspace/api-client-react";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
  Search,
  X,
} from "lucide-react";

const SORT_OPTIONS = [
  { value: "syncedAt", label: "Sincronizados (recentes)" },
  { value: "postedAt", label: "Postados (recentes)" },
  { value: "likeCount", label: "Mais curtidos" },
  { value: "repostCount", label: "Mais retweetados" },
] as const;

const PER_PAGE_OPTIONS = [20, 50, 100];

function readQuery(): URLSearchParams {
  if (typeof window === "undefined") return new URLSearchParams();
  return new URLSearchParams(window.location.search);
}

export default function Bookmarks() {
  const [, setLocation] = useLocation();
  const initial = readQuery();
  const [search, setSearch] = useState(initial.get("search") ?? "");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [category, setCategory] = useState(initial.get("category") ?? "");
  const [domain, setDomain] = useState(initial.get("domain") ?? "");
  const [language, setLanguage] = useState(initial.get("language") ?? "");
  const [folder, setFolder] = useState(initial.get("folder") ?? "");
  const [sortBy, setSortBy] = useState<string>(initial.get("sortBy") ?? "syncedAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">(
    (initial.get("sortOrder") as "asc" | "desc") ?? "desc",
  );
  const [page, setPage] = useState(Number(initial.get("page")) || 1);
  const [limit, setLimit] = useState(Number(initial.get("limit")) || 20);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (category) params.set("category", category);
    if (domain) params.set("domain", domain);
    if (language) params.set("language", language);
    if (folder) params.set("folder", folder);
    if (sortBy !== "syncedAt") params.set("sortBy", sortBy);
    if (sortOrder !== "desc") params.set("sortOrder", sortOrder);
    if (page !== 1) params.set("page", String(page));
    if (limit !== 20) params.set("limit", String(limit));
    const qs = params.toString();
    setLocation(qs ? `/bookmarks?${qs}` : "/bookmarks", { replace: true });
  }, [debouncedSearch, category, domain, language, folder, sortBy, sortOrder, page, limit, setLocation]);

  const params = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      category: category || undefined,
      domain: domain || undefined,
      language: language || undefined,
      folder: folder || undefined,
      sortBy: sortBy as "syncedAt" | "postedAt" | "likeCount" | "repostCount",
      sortOrder,
      page,
      limit,
    }),
    [debouncedSearch, category, domain, language, folder, sortBy, sortOrder, page, limit],
  );

  const { data, isLoading, error } = useGetBookmarks(params);
  const { data: stats } = useGetStats();

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;
  const facets = stats?.facets ?? { categories: [], domains: [], languages: [], folders: [] };

  const hasFilters = Boolean(category || domain || language || folder || debouncedSearch);

  return (
    <Layout>
      <div className="flex items-end justify-between mb-6">
        <div>
          <h1 className="text-3xl font-display font-bold">Bookmarks</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {data ? `${data.total.toLocaleString()} resultados` : "Carregando…"}
          </p>
        </div>
        {hasFilters && (
          <button
            onClick={() => {
              setSearch("");
              setCategory("");
              setDomain("");
              setLanguage("");
              setFolder("");
              setPage(1);
            }}
            className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" /> Limpar filtros
          </button>
        )}
      </div>

      <div className="glass-panel rounded-2xl p-4 mb-6 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder='Busca FTS5/BM25 — frases entre aspas, OR, NOT'
            className="w-full pl-10 pr-3 py-2.5 bg-background/80 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none"
          />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
          <FacetSelect
            label="Categoria"
            value={category}
            options={facets.categories}
            onChange={(v) => {
              setCategory(v);
              setPage(1);
            }}
          />
          <FacetSelect
            label="Domínio"
            value={domain}
            options={facets.domains}
            onChange={(v) => {
              setDomain(v);
              setPage(1);
            }}
          />
          <FacetSelect
            label="Língua"
            value={language}
            options={facets.languages}
            onChange={(v) => {
              setLanguage(v);
              setPage(1);
            }}
          />
          <FacetSelect
            label="Folder"
            value={folder}
            options={facets.folders}
            onChange={(v) => {
              setFolder(v);
              setPage(1);
            }}
          />
          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split("-");
              setSortBy(sb);
              setSortOrder(so as "asc" | "desc");
            }}
            className="px-3 py-2 bg-background/80 border border-border rounded-xl text-sm"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={`${o.value}-desc`}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error ? (
        <div className="glass-panel rounded-2xl p-6 border border-destructive/40 bg-destructive/5 flex gap-3">
          <AlertCircle className="w-5 h-5 text-destructive shrink-0" />
          <p className="text-sm">{(error as Error).message}</p>
        </div>
      ) : null}

      {isLoading && !data ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-secondary/40 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : data && data.bookmarks.length > 0 ? (
        <>
          <div className="space-y-3">
            {data.bookmarks.map((b) => (
              <Card key={b.tweetId} bookmark={b} />
            ))}
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="text-sm text-muted-foreground">
              Página {data.page} de {totalPages}
            </div>
            <div className="flex items-center gap-2">
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="px-2 py-1.5 bg-background/80 border border-border rounded-lg text-sm"
              >
                {PER_PAGE_OPTIONS.map((n) => (
                  <option key={n} value={n}>
                    {n}/pg
                  </option>
                ))}
              </select>
              <PagerBtn onClick={() => setPage(1)} disabled={page === 1}>
                <ChevronsLeft className="w-4 h-4" />
              </PagerBtn>
              <PagerBtn onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1}>
                <ChevronLeft className="w-4 h-4" />
              </PagerBtn>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={page}
                onChange={(e) => {
                  const n = Math.min(totalPages, Math.max(1, Number(e.target.value) || 1));
                  setPage(n);
                }}
                className="w-16 px-2 py-1.5 bg-background/80 border border-border rounded-lg text-sm text-center"
              />
              <PagerBtn onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages}>
                <ChevronRight className="w-4 h-4" />
              </PagerBtn>
              <PagerBtn onClick={() => setPage(totalPages)} disabled={page === totalPages}>
                <ChevronsRight className="w-4 h-4" />
              </PagerBtn>
            </div>
          </div>
        </>
      ) : (
        <div className="glass-panel rounded-2xl p-10 text-center text-muted-foreground">
          Nenhum bookmark encontrado.
        </div>
      )}
    </Layout>
  );
}

function FacetSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; count: number }>;
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="px-3 py-2 bg-background/80 border border-border rounded-xl text-sm"
    >
      <option value="">{label}: todos</option>
      {options.slice(0, 50).map((o) => (
        <option key={o.value} value={o.value}>
          {o.value} ({o.count})
        </option>
      ))}
    </select>
  );
}

function PagerBtn({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="p-1.5 rounded-lg bg-secondary/50 hover:bg-secondary disabled:opacity-30 disabled:hover:bg-secondary/50"
    >
      {children}
    </button>
  );
}

function Card({ bookmark }: { bookmark: Bookmark }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="bg-card/80 border border-border rounded-2xl p-4 shadow-sm hover:border-primary/30 transition-colors"
    >
      <header className="flex items-start gap-3 mb-2">
        {bookmark.authorAvatar ? (
          <img
            src={bookmark.authorAvatar}
            alt={bookmark.authorName}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover bg-secondary"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-xs font-medium">
            {bookmark.authorHandle.slice(0, 2).toUpperCase()}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{bookmark.authorName}</p>
          <p className="text-xs text-muted-foreground truncate">@{bookmark.authorHandle}</p>
        </div>
        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-muted-foreground hover:text-foreground p-1"
          aria-label="Abrir no X"
        >
          <ExternalLink className="w-4 h-4" />
        </a>
      </header>

      <p className="text-sm whitespace-pre-line line-clamp-6 mb-3">{bookmark.text}</p>

      {bookmark.mediaUrls.length > 0 && (
        <div className="flex gap-2 mb-3 overflow-x-auto">
          {bookmark.mediaUrls.slice(0, 4).map((url, i) => (
            <img
              key={i}
              src={url}
              alt=""
              referrerPolicy="no-referrer"
              loading="lazy"
              className="h-32 rounded-lg object-cover bg-secondary"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          ))}
        </div>
      )}

      <footer className="flex flex-wrap items-center gap-2 text-xs">
        {bookmark.primaryCategory && bookmark.primaryCategory !== "unclassified" && (
          <Badge tone="primary">{bookmark.primaryCategory}</Badge>
        )}
        {bookmark.primaryDomain && <Badge tone="purple">{bookmark.primaryDomain}</Badge>}
        {bookmark.language && <Badge tone="muted">{bookmark.language}</Badge>}
        {bookmark.folderNames.map((f) => (
          <Badge key={f} tone="emerald">
            📁 {f}
          </Badge>
        ))}
        {bookmark.userTags.map((t) => (
          <Badge key={t} tone="orange">
            {t}
          </Badge>
        ))}
        <span className="ml-auto text-muted-foreground tabular-nums">
          ♥ {bookmark.likeCount?.toLocaleString() ?? 0} · ↻ {bookmark.repostCount?.toLocaleString() ?? 0}
        </span>
      </footer>
    </motion.article>
  );
}

const TONE: Record<string, string> = {
  primary: "bg-primary/10 text-primary border-primary/20",
  purple: "bg-purple-500/10 text-purple-300 border-purple-500/20",
  emerald: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
  orange: "bg-orange-500/10 text-orange-300 border-orange-500/20",
  muted: "bg-secondary text-muted-foreground border-border",
};

function Badge({ tone, children }: { tone: keyof typeof TONE; children: React.ReactNode }) {
  return <span className={`px-2 py-0.5 rounded-full border text-xs ${TONE[tone]}`}>{children}</span>;
}
