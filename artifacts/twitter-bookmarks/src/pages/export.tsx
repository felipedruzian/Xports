import { Layout } from "@/components/layout";
import { useGetStats } from "@workspace/api-client-react";
import { useState } from "react";
import { motion } from "framer-motion";
import { Download, FileJson, FileSpreadsheet } from "lucide-react";

export default function Export() {
  const { data: stats } = useGetStats();
  const [category, setCategory] = useState<string>("");
  const [domain, setDomain] = useState<string>("");
  const [language, setLanguage] = useState<string>("");
  const [folder, setFolder] = useState<string>("");

  const handleExport = (format: "json" | "csv") => {
    const params = new URLSearchParams();
    params.set("format", format);
    if (category) params.set("category", category);
    if (domain) params.set("domain", domain);
    if (language) params.set("language", language);
    if (folder) params.set("folder", folder);

    const token = localStorage.getItem("xport.sessionToken");
    if (!token) return;
    fetch(`/api/bookmarks/export?${params.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `bookmarks-${Date.now()}.${format}`;
        a.click();
        URL.revokeObjectURL(url);
      });
  };

  const facets = stats?.facets ?? { categories: [], domains: [], languages: [], folders: [] };

  return (
    <Layout>
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold">Exportar</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Exporte um snapshot dos bookmarks lidos do fieldtheory.
          </p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-6 rounded-2xl"
        >
          <div className="grid grid-cols-2 gap-3 mb-6">
            <Filter label="Categoria" value={category} options={facets.categories} onChange={setCategory} />
            <Filter label="Domínio" value={domain} options={facets.domains} onChange={setDomain} />
            <Filter label="Língua" value={language} options={facets.languages} onChange={setLanguage} />
            <Filter label="Folder" value={folder} options={facets.folders} onChange={setFolder} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ExportCard
              icon={FileJson}
              title="JSON"
              description="Snapshot completo dos bookmarks (campos do fieldtheory + anotações)."
              onClick={() => handleExport("json")}
              tone="blue"
            />
            <ExportCard
              icon={FileSpreadsheet}
              title="CSV"
              description="Tabela simplificada — ideal pra Excel/Sheets/Airtable."
              onClick={() => handleExport("csv")}
              tone="emerald"
            />
          </div>
        </motion.div>
      </div>
    </Layout>
  );
}

function Filter({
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
    <label className="text-sm">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-3 py-2 bg-background/80 border border-border rounded-xl text-sm"
      >
        <option value="">Todos</option>
        {options.slice(0, 50).map((o) => (
          <option key={o.value} value={o.value}>
            {o.value} ({o.count})
          </option>
        ))}
      </select>
    </label>
  );
}

function ExportCard({
  icon: Icon,
  title,
  description,
  onClick,
  tone,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  onClick: () => void;
  tone: "blue" | "emerald";
}) {
  const toneClass =
    tone === "blue"
      ? "bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"
      : "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30";

  return (
    <div className="p-5 rounded-2xl border border-border bg-secondary/20 flex flex-col">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${toneClass}`}>
        <Icon className="w-5 h-5" />
      </div>
      <h3 className="text-lg font-bold mb-1">{title}</h3>
      <p className="text-xs text-muted-foreground mb-4 flex-1">{description}</p>
      <button
        onClick={onClick}
        className="w-full py-2.5 bg-secondary hover:bg-primary/10 text-foreground rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2"
      >
        <Download className="w-4 h-4" /> Baixar {title}
      </button>
    </div>
  );
}
