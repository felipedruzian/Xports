import { useState } from "react";
import { Layout } from "@/components/layout";
import { useGetCategories } from "@workspace/api-client-react";
import { ProfileEmptyState } from "@/components/profile-empty-state";
import { useBookmarkActions } from "@/hooks/use-bookmark-actions";
import { useActiveProfile } from "@/hooks/use-active-profile";
import { Category } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { Plus, Edit2, Trash2, Folder, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

export default function Categories() {
  const { activeProfile, activeProfileId } = useActiveProfile();
  const { data: categories, isLoading } = useGetCategories(activeProfileId, {
    query: {
      enabled: Boolean(activeProfileId),
    },
  });
  const { createCategory, updateCategory, deleteCategory } = useBookmarkActions();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    color: "#3b82f6"
  });

  const openCreate = () => {
    setEditingCategory(null);
    setFormData({ name: "", description: "", color: "#3b82f6" });
    setIsDialogOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name,
      description: cat.description || "",
      color: cat.color || "#3b82f6"
    });
    setIsDialogOpen(true);
  };

  const handleSave = () => {
    if (editingCategory) {
      updateCategory.mutate({
        id: editingCategory.id,
        data: { ...formData }
      }, { onSuccess: () => setIsDialogOpen(false) });
    } else {
      createCategory.mutate({
        data: { ...formData }
      }, { onSuccess: () => setIsDialogOpen(false) });
    }
  };

  const handleDelete = (id: number) => {
    if(confirm("Are you sure? Bookmarks in this category will become uncategorized.")) {
      deleteCategory.mutate({ id });
    }
  };

  if (!activeProfile) {
    return (
      <Layout>
        <ProfileEmptyState
          title="Nenhum perfil ativo para categorias"
          description="Conecte ou importe um perfil primeiro. As categorias agora são separadas por conta."
        />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-4xl font-display font-bold text-foreground">Categories</h1>
          <p className="text-muted-foreground mt-2">
            Tópicos personalizados para @{activeProfile.handle}.
          </p>
        </div>
        <button 
          onClick={openCreate}
          className="flex items-center gap-2 px-6 py-2.5 bg-primary text-primary-foreground rounded-xl font-medium shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all"
        >
          <Plus className="w-5 h-5" /> New Category
        </button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1,2,3].map(i => <div key={i} className="h-40 bg-secondary/50 rounded-2xl animate-pulse"></div>)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories?.map((cat, i) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-panel p-6 rounded-3xl group relative overflow-hidden"
              style={{ borderTop: `4px solid ${cat.color || 'var(--primary)'}` }}
            >
              <div className="flex justify-between items-start mb-4">
                <div 
                  className="w-12 h-12 rounded-xl flex items-center justify-center bg-secondary/50"
                  style={{ color: cat.color || 'var(--primary)' }}
                >
                  <Folder className="w-6 h-6" />
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(cat)} className="p-2 bg-secondary rounded-lg text-muted-foreground hover:text-white">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(cat.id)} className="p-2 bg-secondary rounded-lg text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <h3 className="text-xl font-bold font-display">{cat.name}</h3>
              <p className="text-sm text-muted-foreground mt-1 mb-4 h-10 line-clamp-2">
                {cat.description || "No description provided."}
              </p>
              
              <div className="flex items-center justify-between pt-4 border-t border-border">
                <span className="px-3 py-1 bg-secondary rounded-lg text-sm font-medium">
                  {cat.count} {cat.count === 1 ? "item" : "itens"}
                </span>
                <Link
                  href={`/bookmarks?category=${encodeURIComponent(cat.name)}`}
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                >
                  Ver bookmarks <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="bg-card border-border">
          <DialogHeader>
            <DialogTitle>{editingCategory ? "Edit Category" : "Create Category"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Name</label>
              <input 
                className="w-full px-4 py-3 bg-secondary border border-border rounded-xl focus:ring-2 focus:ring-primary outline-none"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Frontend Architecture"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <textarea 
                className="w-full px-4 py-3 bg-secondary border border-border rounded-xl focus:ring-2 focus:ring-primary outline-none resize-none h-24"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
                placeholder="What belongs in this category?"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Color Label</label>
              <div className="flex gap-4 items-center">
                <input 
                  type="color" 
                  value={formData.color}
                  onChange={e => setFormData({ ...formData, color: e.target.value })}
                  className="w-12 h-12 p-1 bg-secondary rounded-xl cursor-pointer"
                />
                <span className="text-muted-foreground uppercase text-sm font-mono">{formData.color}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <button 
              onClick={() => setIsDialogOpen(false)}
              className="px-4 py-2 rounded-xl bg-secondary text-foreground font-medium"
            >
              Cancel
            </button>
            <button 
              onClick={handleSave}
              disabled={createCategory.isPending || updateCategory.isPending || !formData.name}
              className="px-6 py-2 rounded-xl bg-primary text-primary-foreground font-medium disabled:opacity-50"
            >
              {createCategory.isPending || updateCategory.isPending ? "Saving..." : "Save Category"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
