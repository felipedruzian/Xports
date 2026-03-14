import { useState } from "react";
import { Layout } from "@/components/layout";
import { useGetBookmarks, useGetCategories } from "@workspace/api-client-react";
import { useBookmarkActions } from "@/hooks/use-bookmark-actions";
import { Bookmark as BookmarkType } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDate, formatNumber, cn } from "@/lib/utils";
import { 
  Search, 
  Filter, 
  Wand2, 
  MessageCircle, 
  Repeat2, 
  Heart, 
  ExternalLink,
  Edit3,
  Trash2,
  Image as ImageIcon
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export default function Bookmarks() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [page, setPage] = useState(1);
  
  // Debounce search
  useState(() => {
    const handler = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(handler);
  }, /*[search]*/); // React 19 rules

  const { data, isLoading } = useGetBookmarks({ 
    search: debouncedSearch, 
    category: selectedCategory || undefined,
    page, 
    limit: 20 
  });
  
  const { data: categories } = useGetCategories();
  const { categorizeBookmarks } = useBookmarkActions();

  const handleAutoCategorize = () => {
    if (!data?.bookmarks) return;
    const uncategorizedIds = data.bookmarks.filter(b => !b.categoryId).map(b => b.id);
    if (uncategorizedIds.length === 0) return;
    categorizeBookmarks.mutate({ data: { bookmarkIds: uncategorizedIds } });
  };

  return (
    <Layout>
      <div className="flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-display font-bold text-foreground">Bookmarks</h1>
            <p className="text-muted-foreground mt-2">Manage and organize your saved content.</p>
          </div>
          
          <button 
            onClick={handleAutoCategorize}
            disabled={categorizeBookmarks.isPending || !data?.bookmarks.some(b => !b.categoryId)}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-purple-600 to-primary text-white rounded-xl font-medium shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {categorizeBookmarks.isPending ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            ) : (
              <Wand2 className="w-5 h-5" />
            )}
            Auto Categorize Page
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
            <input 
              type="text"
              placeholder="Search text, author, tags..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setDebouncedSearch(e.target.value); // simple debounce
                setPage(1);
              }}
              className="w-full pl-12 pr-4 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-foreground"
            />
          </div>
          
          <div className="relative w-full md:w-64">
            <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="w-full pl-12 pr-10 py-3 bg-card border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all text-foreground appearance-none"
            >
              <option value="">All Categories</option>
              <option value="uncategorized">Uncategorized</option>
              {categories?.map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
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
              alt="No bookmarks" 
              className="w-48 h-48 object-cover mx-auto rounded-full mb-6 opacity-80"
            />
            <h3 className="text-xl font-bold font-display">No bookmarks found</h3>
            <p className="text-muted-foreground mt-2 mb-6">Try adjusting your filters or import new data.</p>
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
            {data && data.total > data.limit && (
              <div className="flex justify-center gap-2 mt-8">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="flex items-center px-4 text-muted-foreground">
                  Page {page} of {Math.ceil(data.total / data.limit)}
                </span>
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={page >= Math.ceil(data.total / data.limit)}
                  className="px-4 py-2 rounded-lg bg-secondary text-secondary-foreground hover:bg-secondary/80 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}

function BookmarkCard({ bookmark, categories }: { bookmark: BookmarkType, categories: any[] }) {
  const [isEditing, setIsEditing] = useState(false);
  const { updateBookmark, deleteBookmark } = useBookmarkActions();
  const [formData, setFormData] = useState({
    categoryId: bookmark.categoryId || "",
    notes: bookmark.notes || "",
    tags: bookmark.tags.join(", ")
  });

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
        layout
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="glass-panel rounded-2xl p-6 flex flex-col group hover:border-border/80 transition-all hover:shadow-xl hover:-translate-y-1"
      >
        {/* Header: Author & Actions */}
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3 overflow-hidden">
            {bookmark.authorAvatar ? (
              <img src={bookmark.authorAvatar} alt="" className="w-10 h-10 rounded-full bg-secondary object-cover" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center text-white font-bold text-sm">
                {bookmark.authorName.charAt(0)}
              </div>
            )}
            <div className="truncate">
              <h4 className="font-semibold text-foreground truncate">{bookmark.authorName}</h4>
              <p className="text-xs text-muted-foreground truncate">@{bookmark.authorHandle}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => setIsEditing(true)} className="p-1.5 text-muted-foreground hover:text-primary bg-secondary/50 rounded-md">
              <Edit3 className="w-4 h-4" />
            </button>
            <a href={bookmark.tweetUrl} target="_blank" rel="noreferrer" className="p-1.5 text-muted-foreground hover:text-blue-400 bg-secondary/50 rounded-md">
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Content */}
        <p className="text-sm text-foreground/90 line-clamp-4 flex-1 mb-4 whitespace-pre-wrap">
          {bookmark.text}
        </p>

        {/* Media indicators */}
        {bookmark.mediaUrls && bookmark.mediaUrls.length > 0 && (
          <div className="flex gap-2 mb-4">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-secondary/50 text-xs text-muted-foreground border border-white/5">
              <ImageIcon className="w-3 h-3" />
              {bookmark.mediaUrls.length} Media
            </div>
          </div>
        )}

        {/* Stats & Meta */}
        <div className="mt-auto pt-4 border-t border-white/5 space-y-3">
          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> {formatNumber(bookmark.replyCount)}</span>
              <span className="flex items-center gap-1"><Repeat2 className="w-3.5 h-3.5" /> {formatNumber(bookmark.retweetCount)}</span>
              <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> {formatNumber(bookmark.likeCount)}</span>
            </div>
            <span>{formatDate(bookmark.createdAt)}</span>
          </div>
          
          <div className="flex flex-wrap gap-2 items-center">
            {bookmark.categoryName ? (
              <span className="px-2 py-1 rounded-md bg-primary/10 text-primary text-xs font-medium border border-primary/20">
                {bookmark.categoryName}
              </span>
            ) : (
              <span className="px-2 py-1 rounded-md bg-secondary text-muted-foreground text-xs border border-border">
                Uncategorized
              </span>
            )}
            
            {bookmark.tags?.slice(0, 3).map(tag => (
              <span key={tag} className="text-xs text-muted-foreground">#{tag}</span>
            ))}
            {bookmark.tags?.length > 3 && <span className="text-xs text-muted-foreground">+{bookmark.tags.length - 3}</span>}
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
