import { Layout } from "@/components/layout";
import { useGetStats } from "@workspace/api-client-react";
import { ProfileEmptyState } from "@/components/profile-empty-state";
import { useActiveProfile } from "@/hooks/use-active-profile";
import { motion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie
} from "recharts";
import { Bookmark, FolderOpen, AlertCircle, LogOut } from "lucide-react";
import { Link } from "wouter";

export default function Dashboard() {
  const { activeProfile, activeProfileId, setActiveProfileId } = useActiveProfile();
  const { data: stats, isLoading, error } = useGetStats(activeProfileId, {
    query: {
      enabled: Boolean(activeProfileId),
    },
  });

  if (!activeProfile) {
    return (
      <Layout>
        <ProfileEmptyState
          title="Nenhum perfil conectado"
          description="Importe um JSON gerado no X/Twitter para criar o primeiro perfil e separar os bookmarks por conta."
        />
      </Layout>
    );
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="space-y-6 animate-pulse">
          <div className="h-10 bg-secondary/50 rounded w-64"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <div key={i} className="h-32 bg-secondary/50 rounded-2xl"></div>)}
          </div>
          <div className="h-96 bg-secondary/50 rounded-2xl"></div>
        </div>
      </Layout>
    );
  }

  if (error || !stats) {
    return (
      <Layout>
        <div className="text-center py-20">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-2xl font-bold">Failed to load statistics</h2>
          <p className="text-muted-foreground mt-2">Make sure your API server is running.</p>
        </div>
      </Layout>
    );
  }

  const chartData = stats.byCategory.map(c => ({
    name: c.categoryName,
    count: c.count,
  })).sort((a, b) => b.count - a.count);

  return (
    <Layout>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-4xl font-display font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground mt-2 text-lg">
              {activeProfile.displayName} (@{activeProfile.handle}) em resumo.
            </p>
          </div>
          <button
            onClick={() => setActiveProfileId(null)}
            className="flex items-center gap-2 px-4 py-2.5 bg-secondary text-muted-foreground rounded-xl font-medium hover:text-destructive hover:bg-destructive/10 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Deslogar
          </button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard 
            title="Total Bookmarks" 
            value={stats.total} 
            icon={Bookmark} 
            color="text-blue-400"
            delay={0.1}
          />
          <StatCard 
            title="Categorized" 
            value={stats.categorized} 
            icon={FolderOpen} 
            color="text-emerald-400"
            delay={0.2}
          />
          <StatCard 
            title="Uncategorized" 
            value={stats.uncategorized} 
            icon={AlertCircle} 
            color="text-orange-400"
            delay={0.3}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="lg:col-span-2 glass-panel rounded-3xl p-6 md:p-8"
          >
            <h3 className="text-xl font-bold font-display mb-6">Bookmarks by Category</h3>
            {chartData.length > 0 ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                    />
                    <Tooltip 
                      cursor={{ fill: 'hsl(var(--secondary))' }}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: '1px solid hsl(var(--border))' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={`hsl(217, 91%, ${60 - (index * 5)}%)`} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-72 flex items-center justify-center text-muted-foreground border border-dashed border-border rounded-xl">
                No categories found yet.
              </div>
            )}
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="glass-panel rounded-3xl p-6 md:p-8 flex flex-col items-center justify-center"
          >
            <h3 className="text-xl font-bold font-display w-full text-left mb-2">Categorization</h3>
            
            <div className="h-56 w-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: "Categorized", value: stats.categorized, fill: "hsl(var(--primary))" },
                      { name: "Uncategorized", value: stats.uncategorized, fill: "hsl(var(--muted))" }
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    stroke="none"
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: 'none' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-bold">{Math.round((stats.categorized / (stats.total || 1)) * 100)}%</span>
                <span className="text-xs text-muted-foreground">Done</span>
              </div>
            </div>
            
            {stats.uncategorized > 0 && (
              <Link 
                href="/bookmarks"
                className="mt-4 text-sm text-primary hover:text-blue-400 hover:underline transition-all"
              >
                Categorize {stats.uncategorized} items →
              </Link>
            )}
          </motion.div>
        </div>
      </motion.div>
    </Layout>
  );
}

function StatCard({ title, value, icon: Icon, color, delay }: { title: string, value: number, icon: any, color: string, delay: number }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="glass-panel rounded-3xl p-6 relative overflow-hidden group hover:border-primary/30 transition-colors"
    >
      <div className="absolute -right-6 -top-6 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-all"></div>
      <div className="flex justify-between items-start relative z-10">
        <div>
          <p className="text-sm font-medium text-muted-foreground mb-1">{title}</p>
          <h2 className="text-4xl font-bold font-display">{value.toLocaleString()}</h2>
        </div>
        <div className={`p-3 rounded-2xl bg-secondary/50 border border-white/5 ${color}`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
    </motion.div>
  );
}
