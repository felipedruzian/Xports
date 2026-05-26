import { Layout } from "@/components/layout";
import { useGetStats, useGetSyncStatus } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  Database,
  Globe,
  Tag,
} from "lucide-react";
import { Link } from "wouter";

function formatRelative(iso: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  const now = Date.now();
  const diffMs = now - date.getTime();
  const min = Math.round(diffMs / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `há ${days} d`;
  return date.toLocaleDateString();
}

export default function Dashboard() {
  const { data: stats, isLoading, error } = useGetStats();
  const { data: sync } = useGetSyncStatus();

  if (isLoading) {
    return (
      <Layout>
        <div className="space-y-6 animate-pulse">
          <div className="h-10 bg-secondary/50 rounded w-64" />
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-secondary/50 rounded-2xl" />
            ))}
          </div>
          <div className="h-96 bg-secondary/50 rounded-2xl" />
        </div>
      </Layout>
    );
  }

  if (error || !stats) {
    return (
      <Layout>
        <div className="text-center py-20">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-bold">Erro ao carregar estatísticas</h2>
          <p className="text-muted-foreground mt-2">
            Verifique se o backend está rodando e o volume <code>FT_DATA_DIR</code> está montado.
          </p>
        </div>
      </Layout>
    );
  }

  const cats = stats.facets.categories
    .filter((c) => c.value !== "unclassified")
    .slice(0, 8);
  const domains = stats.facets.domains.slice(0, 8);
  const langs = stats.facets.languages.slice(0, 6);

  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-end justify-between mb-8">
          <div>
            <h1 className="text-4xl font-display font-bold">Dashboard</h1>
            <p className="text-muted-foreground mt-2">
              {sync?.totalBookmarks ?? stats.total} bookmarks · último sync{" "}
              {formatRelative(sync?.lastSyncedAt ?? null)}
            </p>
          </div>
          <Link
            href="/sync"
            className="text-sm text-primary hover:underline"
          >
            Ver detalhes do sync →
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard title="Total" value={stats.total} icon={Bookmark} color="text-blue-400" delay={0.05} />
          <StatCard title="Classificados" value={stats.classified} icon={CheckCircle2} color="text-emerald-400" delay={0.1} />
          <StatCard title="Sem categoria" value={stats.unclassified} icon={AlertCircle} color="text-orange-400" delay={0.15} />
          <StatCard title="Línguas" value={stats.facets.languages.length} icon={Globe} color="text-purple-400" delay={0.2} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.25 }}
            className="lg:col-span-3 glass-panel rounded-2xl p-5"
          >
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4 flex items-center gap-2">
              <Tag className="w-4 h-4" /> Categorias do fieldtheory
            </h3>
            {cats.length > 0 ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={cats} margin={{ top: 0, right: 0, left: -24, bottom: 0 }}>
                    <XAxis dataKey="value" axisLine={false} tickLine={false}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} dy={8} />
                    <YAxis axisLine={false} tickLine={false}
                      tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <Tooltip cursor={{ fill: "hsl(var(--secondary))" }}
                      contentStyle={{ backgroundColor: "hsl(var(--card))", borderRadius: 10,
                        border: "1px solid hsl(var(--border))", fontSize: 12 }} />
                    <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                      {cats.map((_, i) => (
                        <Cell key={i} fill={`hsl(217, 91%, ${60 - i * 4}%)`} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyChart hint="Nenhuma categoria ainda. Rode `ft classify --regex` ou `ft classify --llm` em aiquitude." />
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.3 }}
            className="lg:col-span-2 glass-panel rounded-2xl p-5 flex flex-col"
          >
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Cobertura de classificação
            </h3>
            <div className="h-44 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: "Classificados", value: stats.classified, fill: "hsl(var(--primary))" },
                      { name: "Sem categoria", value: stats.unclassified, fill: "hsl(var(--muted))" },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={60}
                    paddingAngle={4}
                    dataKey="value"
                    stroke="none"
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: "hsl(var(--card))", borderRadius: 10, border: "none", fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-bold">
                  {Math.round((stats.classified / (stats.total || 1)) * 100)}%
                </span>
                <span className="text-xs text-muted-foreground">com categoria</span>
              </div>
            </div>
            {stats.unclassified > 0 && (
              <p className="mt-auto text-xs text-muted-foreground">
                {stats.unclassified} bookmarks sem categoria. Rode <code>ft classify --llm</code> para enriquecer.
              </p>
            )}
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.35 }}
            className="glass-panel rounded-2xl p-5"
          >
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4 flex items-center gap-2">
              <Database className="w-4 h-4" /> Domínios
            </h3>
            {domains.length > 0 ? (
              <ul className="space-y-1.5">
                {domains.map((d) => (
                  <li key={d.value} className="flex items-center justify-between text-sm">
                    <Link href={`/bookmarks?domain=${encodeURIComponent(d.value)}`}
                      className="text-foreground hover:underline">
                      {d.value}
                    </Link>
                    <span className="text-muted-foreground tabular-nums">{d.count}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyChart hint="Sem domínios populados. Rode `ft classify-domains --llm`." />
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.4 }}
            className="glass-panel rounded-2xl p-5"
          >
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4 flex items-center gap-2">
              <Globe className="w-4 h-4" /> Línguas
            </h3>
            {langs.length > 0 ? (
              <ul className="space-y-1.5">
                {langs.map((l) => (
                  <li key={l.value} className="flex items-center justify-between text-sm">
                    <Link href={`/bookmarks?language=${encodeURIComponent(l.value)}`}
                      className="text-foreground hover:underline">
                      {l.value}
                    </Link>
                    <span className="text-muted-foreground tabular-nums">{l.count}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyChart hint="Sem línguas detectadas." />
            )}
          </motion.div>
        </div>
      </motion.div>
    </Layout>
  );
}

function EmptyChart({ hint }: { hint: string }) {
  return (
    <div className="h-40 flex items-center justify-center text-xs text-muted-foreground border border-dashed border-border rounded-xl px-4 text-center">
      {hint}
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  color,
  delay,
}: {
  title: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className="glass-panel rounded-2xl p-5 relative overflow-hidden"
    >
      <div className="flex justify-between items-start relative z-10">
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wider">{title}</p>
          <h2 className="text-3xl font-bold font-display">{value.toLocaleString()}</h2>
        </div>
        <div className={`p-2 rounded-xl bg-secondary/50 ${color}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
    </motion.div>
  );
}
