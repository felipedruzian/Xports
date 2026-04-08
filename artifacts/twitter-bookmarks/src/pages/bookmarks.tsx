import { useEffect, useRef, useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { ProfileEmptyState } from "@/components/profile-empty-state";
import {
  useGetAiOptions,
  useGetBookmarks,
  useGetCategories,
} from "@workspace/api-client-react";
import { useActiveProfile } from "@/hooks/use-active-profile";
import { useBookmarkActions } from "@/hooks/use-bookmark-actions";
import { Bookmark as BookmarkType } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDate, formatNumber, cn } from "@/lib/utils";
import {
  Search,
  Filter,
  Wand2,
  User,
  Film,
  MessageCircle,
  Repeat2,
  Heart,
  ExternalLink,
  Edit3,
  Trash2,
  Image as ImageIcon,
  ChevronDown,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export default function Bookmarks() {
  const { activeProfile, activeProfileId } = useActiveProfile();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>(() =>
    new URLSearchParams(window.location.search).get("category") ?? ""
  );
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [sortBy, setSortBy] = useState<"createdAt" | "bookmarkedAt" | "likeCount" | "retweetCount">("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [aiProvider, setAiProvider] = useState("");
  const [aiModel, setAiModel] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(handler);
  }, [search]);

  const { data, isLoading } = useGetBookmarks(activeProfileId, {
    search: debouncedSearch,
    category: selectedCategory || undefined,
    page,
    limit,
    sortBy,
    sortOrder,
  }, {
    query: {
      enabled: Boolean(activeProfileId),
    },
  });
  
  const { data: categories } = useGetCategories(activeProfileId, {
    query: {
      enabled: Boolean(activeProfileId),
    },
  });
  const { data: aiOptions } = useGetAiOptions();
  const { categorizeBookmarks } = useBookmarkActions();
  const [showCatMenu, setShowCatMenu] = useState(false);
  const [pendingMode, setPendingMode] = useState<string | null>(null);
  const [keyword, setKeyword] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const catMenuRef = useRef<HTMLDivElement>(null);
  const aiEnabled = (aiOptions?.providers.length ?? 0) > 0;

  useEffect(() => {
    if (!aiOptions?.providers.length) return;

    const activeProvider =
      aiOptions.providers.find((provider) => provider.id === aiProvider) ??
      aiOptions.providers[0];

    if (!activeProvider) return;
    if (!aiProvider) setAiProvider(activeProvider.id);
    if (!aiModel) setAiModel(activeProvider.defaultModel);
  }, [aiModel, aiOptions, aiProvider]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (catMenuRef.current && !catMenuRef.current.contains(e.target as Node)) {
        setShowCatMenu(false);
        setPendingMode(null);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const runCategorize = (
    mode: string,
    extra?: Record<string, string | undefined>,
  ) => {
    setShowCatMenu(false);
    setPendingMode(null);
    categorizeBookmarks.mutate({ data: { bookmarkIds: [], mode: mode as any, ...extra } });
  };

  const handleModeClick = (mode: string) => {
    if (mode === "ai") {
      if (aiEnabled) {
        setPendingMode(mode);
      }
      return;
    }

    if (mode === "keyword" || mode === "timePeriod") {
      setPendingMode(mode);
    } else {
      runCategorize(mode);
    }
  };

  if (!activeProfile) {
    return (
      <Layout>
        <ProfileEmptyState
          title="Nenhum perfil ativo para explorar"
          description="Importe um JSON com os bookmarks do seu perfil para começar a filtrar, categorizar e baixar mídias."
        />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-display font-bold text-foreground">Tweets</h1>
            <p className="text-muted-foreground mt-2">
              Organize e explore a coleção de @{activeProfile.handle}.
            </p>
          </div>
          
          <div className="relative" ref={catMenuRef}>
            <button 
              onClick={() => { setShowCatMenu(v => !v); setPendingMode(null); }}
              disabled={categorizeBookmarks.isPending}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-primary text-white rounded-xl font-medium shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {categorizeBookmarks.isPending ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              ) : (
                <Wand2 className="w-5 h-5" />
              )}
              Auto Categorizar
              <ChevronDown className={cn("w-4 h-4 transition-transform", showCatMenu && "rotate-180")} />
            </button>

            {showCatMenu && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                className="absolute right-0 top-full mt-2 w-64 bg-card border border-border rounded-xl shadow-2xl z-50 overflow-hidden"
              >
                {!pendingMode ? (
                  <div className="p-1.5 space-y-0.5">
                    {([
                      { mode: "ai", icon: Wand2, iconCls: "text-purple-400", bgCls: "bg-purple-500/10", label: "Por IA", desc: aiEnabled ? "Categoriza pelo conteúdo" : "Configure OpenAI ou Ollama no servidor" },
                      { mode: "mediaType", icon: Film, iconCls: "text-red-400", bgCls: "bg-red-500/10", label: "Por Mídia", desc: "Vídeo · GIF · Foto · Sem mídia" },
                      { mode: "quotes", icon: MessageCircle, iconCls: "text-violet-400", bgCls: "bg-violet-500/10", label: "Quote Tweets", desc: "Tweets que citam outro tweet" },
                      { mode: "author", icon: User, iconCls: "text-blue-400", bgCls: "bg-blue-500/10", label: "Por Autor", desc: "Adiciona @handle como tag" },
                      { mode: "keyword", icon: Search, iconCls: "text-emerald-400", bgCls: "bg-emerald-500/10", label: "Por Palavra-chave", desc: "Filtra por palavra no texto" },
                      { mode: "timePeriod", icon: Filter, iconCls: "text-teal-400", bgCls: "bg-teal-500/10", label: "Por Período", desc: "Filtra por intervalo de datas" },
                    ] as const).map(({ mode, icon: Icon, iconCls, bgCls, label, desc }) => (
                      <button
                        key={mode}
                        onClick={() => handleModeClick(mode)}
                        disabled={mode === "ai" && !aiEnabled}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-primary/10 text-left transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <div className={`p-1.5 ${bgCls} rounded-md`}>
                          <Icon className={`w-4 h-4 ${iconCls}`} />
                        </div>
                        <div>
                          <p className="text-sm font-medium">{label}</p>
                          <p className="text-xs text-muted-foreground">{desc}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : pendingMode === "ai" ? (
                  <div className="p-4 space-y-3">
                    <p className="text-sm font-medium">Categorização por IA</p>
                    <div className="space-y-2">
                      <div>
                        <label className="text-xs text-muted-foreground">Provedor</label>
                        <select
                          value={aiProvider}
                          onChange={(event) => {
                            const nextProvider = aiOptions?.providers.find(
                              (provider) => provider.id === event.target.value,
                            );
                            setAiProvider(event.target.value);
                            if (nextProvider) {
                              setAiModel(nextProvider.defaultModel);
                            }
                          }}
                          className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none mt-1"
                        >
                          {aiOptions?.providers.map((provider) => (
                            <option key={provider.id} value={provider.id}>
                              {provider.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Modelo</label>
                        <input
                          type="text"
                          value={aiModel}
                          onChange={(event) => setAiModel(event.target.value)}
                          className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none mt-1"
                          placeholder="Ex: gpt-4o-mini ou llama3.2:3b"
                        />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setPendingMode(null)} className="flex-1 py-1.5 text-xs rounded-lg bg-secondary text-muted-foreground hover:text-foreground">Voltar</button>
                      <button
                        onClick={() =>
                          aiProvider &&
                          runCategorize("ai", {
                            provider: aiProvider,
                            model: aiModel || undefined,
                          })
                        }
                        disabled={!aiProvider}
                        className="flex-1 py-1.5 text-xs rounded-lg bg-primary text-white disabled:opacity-40"
                      >Aplicar</button>
                    </div>
                  </div>
                ) : pendingMode === "keyword" ? (
                  <div className="p-4 space-y-3">
                    <p className="text-sm font-medium">Por Palavra-chave</p>
                    <input
                      autoFocus
                      type="text"
                      placeholder="ex: inteligência artificial"
                      value={keyword}
                      onChange={e => setKeyword(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && keyword && runCategorize("keyword", { keyword, categoryName: `Keyword: ${keyword}` })}
                      className="w-full px-3 py-2 bg-secondary border border-border rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none"
                    />
                    <div className="flex gap-2">
                      <button onClick={() => setPendingMode(null)} className="flex-1 py-1.5 text-xs rounded-lg bg-secondary text-muted-foreground hover:text-foreground">Voltar</button>
                      <button
                        onClick={() => keyword && runCategorize("keyword", { keyword, categoryName: `Keyword: ${keyword}` })}
                        disabled={!keyword}
                        className="flex-1 py-1.5 text-xs rounded-lg bg-primary text-white disabled:opacity-40"
                      >Aplicar</button>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 space-y-3">
                    <p className="text-sm font-medium">Por Período</p>
                    <div className="space-y-2">
                      <div>
                        <label className="text-xs text-muted-foreground">De</label>
                        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
                          className="w-full px-3 py-1.5 bg-secondary border border-border rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none mt-1" />
                      </div>
                      <div>
                        <label className="text-xs text-muted-foreground">Até</label>
                        <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
                          className="w-full px-3 py-1.5 bg-secondary border border-border rounded-lg text-sm focus:ring-2 focus:ring-primary outline-none mt-1" />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setPendingMode(null)} className="flex-1 py-1.5 text-xs rounded-lg bg-secondary text-muted-foreground hover:text-foreground">Voltar</button>
                      <button
                        onClick={() => dateFrom && runCategorize("timePeriod", { dateFrom, dateTo })}
                        disabled={!dateFrom}
                        className="flex-1 py-1.5 text-xs rounded-lg bg-primary text-white disabled:opacity-40"
                      >Aplicar</button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <input
                type="text"
                placeholder="Buscar por texto, autor ou tags..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="w-full pl-12 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-foreground"
              />
            </div>
            <div className="relative w-full md:w-56">
              <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <select
                value={selectedCategory}
                onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
                className="w-full pl-11 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-foreground appearance-none"
              >
                <option value="">Todas as categorias</option>
                <option value="uncategorized">Sem categoria</option>
                {categories?.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 items-center">
            <div className="flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-muted-foreground" />
              <select
                value={`${sortBy}:${sortOrder}`}
                onChange={(e) => {
                  const [by, order] = e.target.value.split(":") as [typeof sortBy, typeof sortOrder];
                  setSortBy(by); setSortOrder(order); setPage(1);
                }}
                className="px-3 py-2 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground appearance-none"
              >
                <option value="createdAt:desc">Mais recentes</option>
                <option value="createdAt:asc">Mais antigos</option>
                <option value="bookmarkedAt:desc">Salvos recentemente</option>
                <option value="likeCount:desc">Mais curtidos</option>
                <option value="retweetCount:desc">Mais retweetados</option>
              </select>
            </div>
            <select
              value={limit}
              onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
              className="px-3 py-2 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 text-foreground appearance-none"
            >
              <option value={10}>10 por página</option>
              <option value={20}>20 por página</option>
              <option value={50}>50 por página</option>
            </select>
            {data && (
              <span className="text-xs text-muted-foreground ml-auto">
                {data.total.toLocaleString()} bookmarks
              </span>
            )}
          </div>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {[1,2,3,4,5,6].map(i => (
              <div key={i} className="h-80 bg-secondary/30 rounded-2xl animate-pulse"></div>
            ))}
          </div>
        ) : data?.bookmarks.length === 0 ? (
          <div className="py-24 text-center glass-panel rounded-3xl">
            <img 
              src={`${import.meta.env.BASE_URL}images/empty-bookmarks.png`}
              alt="Nenhum bookmark" 
              className="w-48 h-48 object-cover mx-auto rounded-full mb-6 opacity-80"
            />
            <h3 className="text-xl font-bold font-display">Nenhum bookmark encontrado</h3>
            <p className="text-muted-foreground mt-2 mb-6">Ajuste os filtros ou importe novos dados.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              <AnimatePresence>
                {data?.bookmarks.map((bookmark) => (
                  <BookmarkCard key={bookmark.id} bookmark={bookmark} categories={categories || []} />
                ))}
              </AnimatePresence>
            </div>
            
            {/* Pagination */}
            {data && data.total > limit && (() => {
              const totalPages = Math.ceil(data.total / limit);
              return (
                <div className="flex justify-center items-center gap-2 mt-8 flex-wrap">
                  <button
                    onClick={() => setPage(1)}
                    disabled={page === 1}
                    className="px-3 py-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-40 text-sm"
                  >
                    «
                  </button>
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="p-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>Página</span>
                    <input
                      type="number"
                      min={1}
                      max={totalPages}
                      value={page}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (v >= 1 && v <= totalPages) setPage(v);
                      }}
                      className="w-14 px-2 py-1.5 bg-card border border-border rounded-lg text-center focus:ring-2 focus:ring-primary outline-none text-foreground"
                    />
                    <span>de {totalPages}</span>
                  </div>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="p-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setPage(totalPages)}
                    disabled={page === totalPages}
                    className="px-3 py-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-40 text-sm"
                  >
                    »
                  </button>
                </div>
              );
            })()}
          </>
        )}
      </div>
    </Layout>
  );
}

function getMediaInfo(mediaUrls: string[]) {
  const isThumb = (u: string) => /video_thumb|_thumb/.test(u);
  const urls = mediaUrls ?? [];
  const allJoined = urls.join(" ");

  const mediaType: "Vídeo" | "GIF" | "Foto" | null =
    /amplify_video|ext_tw_video/.test(allJoined) ? "Vídeo" :
    /tweet_video/.test(allJoined) ? "GIF" :
    /pbs\.twimg\.com\/media\//.test(allJoined) ? "Foto" : null;

  const photoUrl = urls.find(u => /pbs\.twimg\.com\/media\//.test(u));
  const thumbnail: string | null =
    urls.find(u => isThumb(u)) ??
    (photoUrl ? photoUrl.replace(/[?&]name=\w+/, '') + "?name=small" : null);

  const downloadable = urls
    .map((url, i) => ({ url, originalIndex: i }))
    .filter(({ url }) => !isThumb(url))
    .map(({ url, originalIndex }, i) => ({
      originalIndex,
      label: mediaType === "Foto" ? (urls.filter(u => !isThumb(u)).length > 1 ? `Foto ${i + 1}` : "Foto") : mediaType ?? `Mídia ${i + 1}`,
    }));

  return { mediaType, thumbnail: mediaType ? thumbnail : null, downloadable };
}

function BookmarkCard({ bookmark, categories }: { bookmark: BookmarkType, categories: any[] }) {
  const [isEditing, setIsEditing] = useState(false);
  const [showDownloadMenu, setShowDownloadMenu] = useState(false);
  const { updateBookmark, deleteBookmark } = useBookmarkActions();
  const [formData, setFormData] = useState({
    categoryId: bookmark.categoryId || "",
    notes: bookmark.notes || "",
    tags: bookmark.tags.join(", ")
  });

  const { mediaType, thumbnail: mediaThumbnail, downloadable: downloadableMedia } = useMemo(
    () => getMediaInfo(bookmark.mediaUrls ?? []),
    [bookmark.mediaUrls]
  );

  const handleSave = () => {
    updateBookmark.mutate({
      id: bookmark.id,
      data: {
        categoryId: formData.categoryId ? Number(formData.categoryId) : null,
        notes: formData.notes,
        tags: formData.tags.split(",").map(t => t.trim()).filter(Boolean)
      }
    }, {
      onSuccess: () => setIsEditing(false)
    });
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="bg-card/80 border border-white/5 shadow-lg rounded-2xl p-6 flex flex-col group hover:border-white/10 transition-colors hover:shadow-xl will-change-transform hover:-translate-y-px"
      >
        {/* Header: Author & Actions */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3 overflow-hidden">
            {bookmark.authorAvatar ? (
              <img
                src={bookmark.authorAvatar}
                alt=""
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-full bg-secondary object-cover"
                onError={(e) => {
                  const img = e.currentTarget;
                  img.style.display = "none";
                  const fallback = img.nextElementSibling as HTMLElement | null;
                  if (fallback) fallback.style.display = "flex";
                }}
              />
            ) : null}
            <div
              className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-blue-600 items-center justify-center text-white font-bold text-sm"
              style={{ display: bookmark.authorAvatar ? "none" : "flex" }}
            >
              {bookmark.authorName.charAt(0)}
            </div>
            <div className="truncate">
              <h4 className="font-semibold text-foreground truncate">{bookmark.authorName}</h4>
              <p className="text-xs text-muted-foreground truncate">@{bookmark.authorHandle}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => setIsEditing(true)} className="p-1.5 text-muted-foreground hover:text-primary bg-secondary/50 rounded-md" title="Editar">
              <Edit3 className="w-4 h-4" />
            </button>
            {downloadableMedia.length > 0 && (
              <div className="relative group/dl">
                <button
                  className="p-1.5 text-muted-foreground hover:text-emerald-400 bg-secondary/50 rounded-md"
                  title="Baixar mídia"
                  onClick={() => {
                    if (downloadableMedia.length === 1) {
                      window.open(`/api/bookmarks/${bookmark.id}/media?index=${downloadableMedia[0].originalIndex}`, "_blank");
                    } else {
                      setShowDownloadMenu(v => !v);
                    }
                  }}
                >
                  <ImageIcon className="w-4 h-4" />
                </button>
                {showDownloadMenu && downloadableMedia.length > 1 && (
                  <div className="absolute right-0 top-full mt-1 bg-card border border-border rounded-xl shadow-2xl z-50 min-w-[140px] overflow-hidden">
                    {downloadableMedia.map((item, i) => (
                      <a
                        key={item.originalIndex}
                        href={`/api/bookmarks/${bookmark.id}/media?index=${item.originalIndex}`}
                        download
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 px-3 py-2 text-xs hover:bg-primary/10 transition-colors"
                        onClick={() => setShowDownloadMenu(false)}
                      >
                        <ImageIcon className="w-3 h-3 text-muted-foreground" />
                        {item.label}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
            <a href={bookmark.tweetUrl} target="_blank" rel="noreferrer" className="p-1.5 text-muted-foreground hover:text-blue-400 bg-secondary/50 rounded-md" title="Abrir no X">
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Content */}
        <p className="text-sm text-foreground/90 line-clamp-3 mb-3 whitespace-pre-wrap">
          {bookmark.text}
        </p>

        {/* Media thumbnail */}
        {mediaThumbnail && (
          <a
            href={bookmark.tweetUrl}
            target="_blank"
            rel="noreferrer"
            className="block mb-3 rounded-xl overflow-hidden border border-white/5 relative group/thumb"
          >
            <img
              src={mediaThumbnail}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full max-h-48 object-cover"
              onError={(e) => { (e.currentTarget.parentElement as HTMLElement).style.display = "none"; }}
            />
            <div className="absolute inset-0 bg-black/0 group-hover/thumb:bg-black/20 transition-colors flex items-center justify-center">
              {mediaType !== "Foto" && (
                <div className="w-10 h-10 rounded-full bg-black/50 flex items-center justify-center opacity-0 group-hover/thumb:opacity-100 transition-opacity">
                  {mediaType === "Vídeo" || mediaType === "GIF"
                    ? <Film className="w-5 h-5 text-white" />
                    : <ImageIcon className="w-5 h-5 text-white" />}
                </div>
              )}
            </div>
            <div className={`absolute top-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${
              mediaType === "Vídeo" ? "bg-red-500/80 text-white" :
              mediaType === "GIF" ? "bg-yellow-500/80 text-black" :
              "bg-black/50 text-white"
            }`}>
              {mediaType === "Vídeo" ? <Film className="w-3 h-3" /> : mediaType === "GIF" ? <span className="font-bold text-[10px]">GIF</span> : <ImageIcon className="w-3 h-3" />}
              {mediaType}
            </div>
          </a>
        )}

        {/* Stats & Meta */}
        <div className="mt-auto pt-3 border-t border-white/5">
          <div className="flex justify-between items-center text-xs text-muted-foreground mb-2">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1"><MessageCircle className="w-3 h-3" /> {formatNumber(bookmark.replyCount)}</span>
              <span className="flex items-center gap-1"><Repeat2 className="w-3 h-3" /> {formatNumber(bookmark.retweetCount)}</span>
              <span className="flex items-center gap-1"><Heart className="w-3 h-3" /> {formatNumber(bookmark.likeCount)}</span>
            </div>
            <span className="text-[11px]">{formatDate(bookmark.createdAt)}</span>
          </div>
          <div className="flex flex-wrap gap-1.5 items-center">
            {bookmark.categoryName && (
              <span className="px-2 py-0.5 rounded bg-primary/10 text-primary text-[11px] font-medium border border-primary/20">
                {bookmark.categoryName}
              </span>
            )}
            {bookmark.tags?.slice(0, 3).map(tag => (
              <span key={tag} className="text-[11px] text-muted-foreground">#{tag}</span>
            ))}
            {bookmark.tags?.length > 3 && <span className="text-[11px] text-muted-foreground">+{bookmark.tags.length - 3}</span>}
          </div>
        </div>
      </motion.div>

      {/* Edit Dialog */}
      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <DialogContent className="bg-card border-border sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Bookmark</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Category</label>
              <select 
                className="w-full px-3 py-2 bg-secondary border border-border rounded-lg focus:ring-2 focus:ring-primary outline-none"
                value={formData.categoryId}
                onChange={e => setFormData({ ...formData, categoryId: e.target.value })}
              >
                <option value="">Uncategorized</option>
                {categories?.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Tags (comma separated)</label>
              <input 
                type="text" 
                className="w-full px-3 py-2 bg-secondary border border-border rounded-lg focus:ring-2 focus:ring-primary outline-none"
                value={formData.tags}
                onChange={e => setFormData({ ...formData, tags: e.target.value })}
                placeholder="tech, ai, frontend"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Personal Notes</label>
              <textarea 
                className="w-full px-3 py-2 bg-secondary border border-border rounded-lg focus:ring-2 focus:ring-primary outline-none h-24 resize-none"
                value={formData.notes}
                onChange={e => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Why did you save this?"
              />
            </div>
          </div>

          <DialogFooter className="flex items-center justify-between sm:justify-between w-full">
            <button 
              onClick={() => {
                if(confirm("Are you sure you want to delete this bookmark?")) {
                  deleteBookmark.mutate({ id: bookmark.id });
                }
              }}
              className="text-destructive text-sm font-medium hover:underline flex items-center gap-1"
            >
              <Trash2 className="w-4 h-4" /> Delete
            </button>
            
            <div className="flex gap-2">
              <button 
                onClick={() => setIsEditing(false)}
                className="px-4 py-2 rounded-lg bg-secondary text-foreground font-medium"
              >
                Cancel
              </button>
              <button 
                onClick={handleSave}
                disabled={updateBookmark.isPending}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground font-medium"
              >
                {updateBookmark.isPending ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
