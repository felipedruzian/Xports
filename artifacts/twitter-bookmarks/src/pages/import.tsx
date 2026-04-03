import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Bookmark,
  Check,
  Copy,
  FileJson,
  MousePointerClick,
  ScrollText,
  Upload,
  UserPlus,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetBookmarksQueryKey,
  getGetCategoriesQueryKey,
  getGetProfilesQueryKey,
  getGetStatsQueryKey,
  useCreateBookmarks,
  useCreateProfile,
} from "@workspace/api-client-react";
import { Layout } from "@/components/layout";
import { useToast } from "@/hooks/use-toast";
import { useActiveProfile } from "@/hooks/use-active-profile";
import { BOOKMARKS_SCRIPT } from "@/lib/bookmarks-collector-script";

const steps = [
  { icon: MousePointerClick, label: "Abra seus salvos", desc: "Use x.com/i/bookmarks na conta certa." },
  { icon: ScrollText, label: "Abra o Console", desc: "F12 → Console (ou Ctrl+Shift+J)." },
  { icon: Copy, label: "Cole o script", desc: "O arquivo já sai com o perfil logado embutido." },
  { icon: Upload, label: "Importe no Xport", desc: "O perfil é criado ou atualizado automaticamente." },
];

type ParsedImportPayload = {
  profile?: {
    twitterUserId?: string | null;
    handle: string;
    displayName: string;
    avatarUrl?: string | null;
  };
  bookmarks: unknown[];
};

function parseImportPayload(raw: string): ParsedImportPayload {
  const parsed = JSON.parse(raw) as Record<string, unknown> | unknown[];
  const bookmarks = Array.isArray(parsed) ? parsed : parsed.bookmarks;
  const profile =
    !Array.isArray(parsed) && parsed.profile && typeof parsed.profile === "object"
      ? (parsed.profile as ParsedImportPayload["profile"])
      : undefined;

  if (!Array.isArray(bookmarks)) {
    throw new Error("O JSON precisa conter um array de bookmarks.");
  }

  return { profile, bookmarks };
}

export default function Import() {
  const [jsonInput, setJsonInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [manualProfile, setManualProfile] = useState({
    displayName: "",
    handle: "",
    twitterUserId: "",
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { activeProfile, activeProfileId, setActiveProfileId } = useActiveProfile();

  const createBookmarks = useCreateBookmarks({
    mutation: {
      onSuccess: (data) => {
        setActiveProfileId(data.profile.id);
        queryClient.invalidateQueries({ queryKey: getGetProfilesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetBookmarksQueryKey(data.profile.id) });
        queryClient.invalidateQueries({ queryKey: getGetCategoriesQueryKey(data.profile.id) });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey(data.profile.id) });
        setJsonInput("");
        setFileName(null);
        toast({
          title: "Importação concluída",
          description: `${data.imported} tweets importados para @${data.profile.handle}. ${data.skipped} duplicatas ignoradas.`,
        });
      },
      onError: (error) => {
        toast({
          title: "Falha na importação",
          description: error.message,
          variant: "destructive",
        });
      },
    },
  });

  const createProfile = useCreateProfile({
    mutation: {
      onSuccess: (profile) => {
        setActiveProfileId(profile.id);
        setManualProfile({ displayName: "", handle: "", twitterUserId: "" });
        queryClient.invalidateQueries({ queryKey: getGetProfilesQueryKey() });
        toast({
          title: "Perfil criado",
          description: `@${profile.handle} agora está ativo no Xport.`,
        });
      },
      onError: (error) => {
        toast({
          title: "Falha ao criar perfil",
          description: error.message,
          variant: "destructive",
        });
      },
    },
  });

  const ready = jsonInput.trim().length > 0;

  return (
    <Layout>
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-display font-bold text-foreground">Importar bookmarks</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            O Xport agora separa tudo por perfil. O script exporta os bookmarks junto com a conta logada no X.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 mb-8">
          <div className="glass-panel rounded-3xl p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary/80 mb-4">
              Perfil ativo
            </p>
            {activeProfile ? (
              <div className="space-y-2">
                <h2 className="text-2xl font-display font-bold">{activeProfile.displayName}</h2>
                <p className="text-muted-foreground">
                  @{activeProfile.handle} · {activeProfile.bookmarkCount} bookmarks
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <h2 className="text-2xl font-display font-bold">Nenhum perfil ativo</h2>
                <p className="text-muted-foreground">
                  Crie um perfil manualmente ou importe um JSON com o objeto <code>profile</code>.
                </p>
              </div>
            )}
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <UserPlus className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold">Criar perfil manualmente</h2>
            </div>
            <div className="space-y-3">
              <input
                type="text"
                placeholder="Nome exibido"
                value={manualProfile.displayName}
                onChange={(event) =>
                  setManualProfile((current) => ({
                    ...current,
                    displayName: event.target.value,
                  }))
                }
                className="w-full px-4 py-3 bg-secondary border border-border rounded-xl focus:ring-2 focus:ring-primary outline-none"
              />
              <input
                type="text"
                placeholder="@handle"
                value={manualProfile.handle}
                onChange={(event) =>
                  setManualProfile((current) => ({
                    ...current,
                    handle: event.target.value,
                  }))
                }
                className="w-full px-4 py-3 bg-secondary border border-border rounded-xl focus:ring-2 focus:ring-primary outline-none"
              />
              <input
                type="text"
                placeholder="Twitter user id (opcional)"
                value={manualProfile.twitterUserId}
                onChange={(event) =>
                  setManualProfile((current) => ({
                    ...current,
                    twitterUserId: event.target.value,
                  }))
                }
                className="w-full px-4 py-3 bg-secondary border border-border rounded-xl focus:ring-2 focus:ring-primary outline-none"
              />
              <button
                onClick={() =>
                  createProfile.mutate({
                    data: {
                      displayName: manualProfile.displayName,
                      handle: manualProfile.handle,
                      twitterUserId: manualProfile.twitterUserId || undefined,
                    },
                  })
                }
                disabled={
                  createProfile.isPending ||
                  !manualProfile.displayName.trim() ||
                  !manualProfile.handle.trim()
                }
                className="w-full py-3 bg-primary text-primary-foreground rounded-xl font-medium disabled:opacity-40"
              >
                {createProfile.isPending ? "Criando..." : "Criar e selecionar perfil"}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {steps.map((step, index) => (
            <motion.div
              key={step.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.07 }}
              className="bg-card border border-border rounded-2xl p-5 flex flex-col gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-primary/15 flex items-center justify-center">
                <step.icon className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">{step.label}</p>
                <p className="text-xs text-muted-foreground mt-1">{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-card border border-border rounded-3xl p-6 flex flex-col"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <ScrollText className="w-5 h-5 text-primary" />
                Script para o Console
              </h2>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(BOOKMARKS_SCRIPT);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2500);
                  toast({ title: "Script copiado" });
                }}
                className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium transition-all hover:opacity-90"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copiado!" : "Copiar"}
              </button>
            </div>

            <pre className="bg-[#0d1117] text-[#c9d1d9] p-5 rounded-2xl overflow-auto max-h-96 text-[11px] leading-relaxed font-mono border border-white/5">
              <code>{BOOKMARKS_SCRIPT}</code>
            </pre>

            <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-400">
              <strong>Dica:</strong> O arquivo baixado já inclui o perfil logado no X. Assim o Xport
              consegue separar os bookmarks por conta mesmo sem tela de login.
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-card border border-border rounded-3xl p-6 flex flex-col gap-4"
          >
            <h2 className="font-bold text-lg flex items-center gap-2">
              <FileJson className="w-5 h-5 text-primary" />
              Importar arquivo JSON
            </h2>

            <button
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border hover:border-primary/50 rounded-2xl p-8 flex flex-col items-center gap-3 text-center transition-colors group cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors">
                <Upload className="w-5 h-5 text-primary" />
              </div>
              {fileName ? (
                <>
                  <p className="font-medium text-sm text-foreground">{fileName}</p>
                  <p className="text-xs text-muted-foreground">Clique para trocar o arquivo</p>
                </>
              ) : (
                <>
                  <p className="font-medium text-sm text-foreground">Clique para selecionar um JSON</p>
                  <p className="text-xs text-muted-foreground">
                    Exportado pelo script ou arquivo antigo para o perfil ativo
                  </p>
                </>
              )}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setFileName(file.name);
                const reader = new FileReader();
                reader.onload = (loadEvent) => setJsonInput(String(loadEvent.target?.result ?? ""));
                reader.readAsText(file);
              }}
            />

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">ou cole o JSON</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <textarea
              className="flex-1 min-h-[160px] w-full bg-secondary/40 border border-border rounded-xl p-4 focus:ring-2 focus:ring-primary outline-none resize-none font-mono text-xs text-foreground placeholder:text-muted-foreground/40"
              placeholder={`{ "profile": { "handle": "felip", "displayName": "Felip" }, "bookmarks": [ ... ] }`}
              value={jsonInput}
              onChange={(event) => {
                setJsonInput(event.target.value);
                setFileName(null);
              }}
            />

            <div className="rounded-2xl border border-border bg-secondary/20 p-4 text-sm text-muted-foreground">
              {activeProfile ? (
                <p>
                  Sem <code>profile</code> no JSON, a importação cai no perfil ativo:{" "}
                  <strong>@{activeProfile.handle}</strong>.
                </p>
              ) : (
                <p>
                  Sem perfil ativo. Nesse caso o JSON precisa conter <code>profile</code> ou você
                  deve criar um perfil manualmente acima.
                </p>
              )}
            </div>

            <button
              onClick={() => {
                try {
                  const payload = parseImportPayload(jsonInput);
                  if (!payload.profile && !activeProfileId) {
                    throw new Error(
                      "Crie ou selecione um perfil antes de importar um JSON sem metadados de profile.",
                    );
                  }

                  createBookmarks.mutate({
                    data: {
                      bookmarks: payload.bookmarks as never[],
                      profile: payload.profile,
                    },
                  });
                } catch (error) {
                  toast({
                    title: "JSON inválido",
                    description:
                      error instanceof Error
                        ? error.message
                        : "Não foi possível ler o conteúdo informado.",
                    variant: "destructive",
                  });
                }
              }}
              disabled={!ready || createBookmarks.isPending}
              className="w-full py-4 bg-primary text-primary-foreground rounded-2xl font-bold shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all disabled:opacity-40 disabled:pointer-events-none flex justify-center items-center gap-2"
            >
              {createBookmarks.isPending ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
              {createBookmarks.isPending ? "Importando..." : "Importar bookmarks"}
            </button>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
