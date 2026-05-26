import { Layout } from "@/components/layout";
import { useGetSyncStatus } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, Database, FileText, Folder } from "lucide-react";

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString();
}

function relative(iso: string | null): string {
  if (!iso) return "";
  const ms = Date.now() - new Date(iso).getTime();
  const min = Math.round(ms / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  return `há ${days} d`;
}

export default function SyncStatus() {
  const { data, isLoading, error, refetch, isFetching } = useGetSyncStatus({
    query: { refetchInterval: 30_000 },
  });

  return (
    <Layout>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <div className="flex items-end justify-between mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold">Status do sync</h1>
            <p className="text-muted-foreground mt-1">
              Os bookmarks vêm do <code>fieldtheory</code> rodando em <code>aiquitude</code>, replicados via Syncthing.
            </p>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="px-4 py-2 rounded-xl bg-secondary text-foreground hover:bg-secondary/70 text-sm disabled:opacity-50"
          >
            {isFetching ? "Atualizando…" : "Atualizar"}
          </button>
        </div>

        {error ? (
          <div className="glass-panel rounded-2xl p-6 border border-destructive/40 bg-destructive/5 flex gap-3">
            <AlertTriangle className="w-5 h-5 text-destructive shrink-0" />
            <div>
              <p className="font-medium text-destructive">Backend indisponível</p>
              <p className="text-sm text-muted-foreground">{(error as Error).message}</p>
            </div>
          </div>
        ) : null}

        {data ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card
              icon={data.available ? CheckCircle2 : AlertTriangle}
              label="Estado"
              value={data.available ? "Operacional" : "Sem dados"}
              color={data.available ? "text-emerald-400" : "text-orange-400"}
            />
            <Card icon={Database} label="Total de bookmarks" value={data.totalBookmarks.toLocaleString()} color="text-blue-400" />
            <Card
              icon={FileText}
              label="Último ft sync"
              value={data.lastSyncedAt ? `${formatDate(data.lastSyncedAt)} (${relative(data.lastSyncedAt)})` : "—"}
              color="text-purple-400"
            />
          </div>
        ) : isLoading ? (
          <div className="h-32 bg-secondary/40 rounded-2xl animate-pulse" />
        ) : null}

        {data ? (
          <div className="glass-panel rounded-2xl p-6 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
              <Folder className="w-4 h-4" /> Volume montado
            </h2>
            <ul className="space-y-2 text-sm">
              <KV k="Diretório" v={data.dataDir} />
              <KV k="bookmarks.db (mtime)" v={data.dbMtime ? `${formatDate(data.dbMtime)} (${relative(data.dbMtime)})` : "—"} />
              <KV k="bookmarks.jsonl (mtime)" v={data.jsonlMtime ? `${formatDate(data.jsonlMtime)} (${relative(data.jsonlMtime)})` : "—"} />
            </ul>
          </div>
        ) : null}

        <div className="mt-8 glass-panel rounded-2xl p-6 space-y-3 text-sm text-muted-foreground">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Fluxo</h2>
          <ol className="space-y-2 list-decimal list-inside">
            <li>Em <code>aiquitude</code>, o systemd timer <code>ft-sync.timer</code> roda <code>ft sync</code> uma vez por dia.</li>
            <li>O JSONL e o índice SQLite caem em <code>~/.ft-bookmarks/</code>.</li>
            <li>Syncthing replica a pasta para <code>{data?.dataDir ?? "/data/ft-bookmarks"}</code> no talus.</li>
            <li>Este app lê o SQLite read-only e merge as anotações (notes/tags) gravadas no Postgres.</li>
          </ol>
          <p className="text-xs">
            Forçar manualmente: <code>ssh aiquitude "ft sync"</code> · classificar:{" "}
            <code>ft classify --llm</code> · domínios: <code>ft classify-domains --llm</code>
          </p>
        </div>
      </motion.div>
    </Layout>
  );
}

function Card({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="glass-panel rounded-2xl p-5 flex items-start gap-4">
      <div className={`p-2 rounded-xl bg-secondary/50 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="text-base font-semibold mt-1 break-words">{value}</p>
      </div>
    </div>
  );
}

function KV({ k, v }: { k: string; v: string }) {
  return (
    <li className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
      <span className="text-muted-foreground">{k}</span>
      <code className="text-foreground/90 break-all sm:text-right text-xs">{v}</code>
    </li>
  );
}
