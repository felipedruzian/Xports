import { Layout } from "@/components/layout";
import { useGetCategories } from "@workspace/api-client-react";
import { ProfileEmptyState } from "@/components/profile-empty-state";
import { useActiveProfile } from "@/hooks/use-active-profile";
import { useState } from "react";
import { motion } from "framer-motion";
import { Download, FileJson, FileSpreadsheet } from "lucide-react";

export default function Export() {
  const { activeProfile, activeProfileId } = useActiveProfile();
  const { data: categories } = useGetCategories(activeProfileId, {
    query: {
      enabled: Boolean(activeProfileId),
    },
  });
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  const handleExport = (format: 'json' | 'csv') => {
    if (!activeProfileId) {
      return;
    }

    const params = new URLSearchParams();
    params.set('format', format);
    params.set('profileId', String(activeProfileId));
    if (selectedCategory) {
      params.set('category', selectedCategory);
    }
    
    // Use native browser navigation to trigger the download directly from API
    window.open(`/api/bookmarks/export?${params.toString()}`, '_blank');
  };

  if (!activeProfile) {
    return (
      <Layout>
        <ProfileEmptyState
          title="Nenhum perfil para exportar"
          description="Conecte ou importe um perfil primeiro para exportar bookmarks separados por conta."
        />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-3xl mx-auto">
        <div className="mb-10">
          <h1 className="text-4xl font-display font-bold text-foreground">Export Data</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Exporte os bookmarks organizados de @{activeProfile.handle}.
          </p>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-8 md:p-12 rounded-3xl"
        >
          <div className="mb-8">
            <label className="block text-sm font-medium text-foreground mb-3">Filter by Category (Optional)</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full md:w-96 px-4 py-3 bg-secondary border border-border rounded-xl focus:ring-2 focus:ring-primary outline-none"
            >
              <option value="">All Bookmarks</option>
              <option value="uncategorized">Uncategorized Only</option>
              {categories?.map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl border border-border bg-secondary/20 hover:bg-secondary/40 transition-colors flex flex-col">
              <div className="w-12 h-12 bg-blue-500/20 text-blue-400 rounded-xl flex items-center justify-center mb-4">
                <FileJson className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-2">JSON Format</h3>
              <p className="text-sm text-muted-foreground mb-6 flex-1">
                Raw structured data, perfect for developers or migrating to other tools like Notion or Obsidian.
              </p>
              <button 
                onClick={() => handleExport('json')}
                className="w-full py-3 bg-secondary text-foreground hover:bg-blue-500/20 hover:text-blue-400 rounded-xl font-medium transition-all flex justify-center items-center gap-2 border border-border"
              >
                <Download className="w-4 h-4" /> Download JSON
              </button>
            </div>

            <div className="p-6 rounded-2xl border border-border bg-secondary/20 hover:bg-secondary/40 transition-colors flex flex-col">
              <div className="w-12 h-12 bg-emerald-500/20 text-emerald-400 rounded-xl flex items-center justify-center mb-4">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold mb-2">CSV Format</h3>
              <p className="text-sm text-muted-foreground mb-6 flex-1">
                Spreadsheet format, ideal for viewing in Excel, Google Sheets, or Airtable.
              </p>
              <button 
                onClick={() => handleExport('csv')}
                className="w-full py-3 bg-secondary text-foreground hover:bg-emerald-500/20 hover:text-emerald-400 rounded-xl font-medium transition-all flex justify-center items-center gap-2 border border-border"
              >
                <Download className="w-4 h-4" /> Download CSV
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}
