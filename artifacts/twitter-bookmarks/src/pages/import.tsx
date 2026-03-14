import { useState, useRef } from "react";
import { Layout } from "@/components/layout";
import { useCreateBookmarks } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetBookmarksQueryKey, getGetStatsQueryKey } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { Copy, Check, Upload, FileJson, MousePointerClick, ScrollText, Download } from "lucide-react";

const SCRIPT_SNIPPET = `(async function () {
  const SCROLL_DELAY = 1800;
  const END_RETRIES = 5;
  const SCROLL_AMOUNT = 1200;
  const collected = new Map();
  let endRetries = 0, lastCount = 0, running = true;

  function log(msg) {
    console.log(\`%c[Collector] \${msg}\`, 'color:#1d9bf0;font-weight:bold');
  }

  function extractTweets() {
    document.querySelectorAll('article[data-testid="tweet"]').forEach(article => {
      try {
        const href = article.querySelector('a[href*="/status/"]')?.getAttribute('href') || '';
        const tweetId = href.match(/\\/status\\/(\\d+)/)?.[1];
        if (!tweetId || collected.has(tweetId)) return;
        let authorName = '', authorHandle = '';
        const nameEl = article.querySelector('[data-testid="User-Name"]');
        if (nameEl) {
          nameEl.querySelectorAll('span').forEach(s => {
            const t = s.textContent.trim();
            if (t && !t.startsWith('@') && !authorName) authorName = t;
            if (t.startsWith('@') && !authorHandle) authorHandle = t;
          });
          if (!authorHandle) {
            const l = nameEl.querySelector('a[href^="/"]');
            if (l) authorHandle = '@' + l.getAttribute('href').replace('/', '');
          }
        }
        const authorSlug = authorHandle.replace('@', '') || 'i';
        function parseCount(str) {
          if (!str) return null;
          str = str.trim().replace(/,/g,'');
          if (str.endsWith('K')) return Math.round(parseFloat(str)*1000);
          if (str.endsWith('M')) return Math.round(parseFloat(str)*1e6);
          const n = parseInt(str); return isNaN(n) ? null : n;
        }
        collected.set(tweetId, {
          tweetId,
          text: article.querySelector('[data-testid="tweetText"]')?.innerText.trim() || '',
          authorName, authorHandle,
          authorAvatar: article.querySelector('[data-testid="Tweet-User-Avatar"] img')?.src || null,
          tweetUrl: \`https://x.com/\${authorSlug}/status/\${tweetId}\`,
          bookmarkedAt: article.querySelector('time')?.getAttribute('datetime') || null,
          mediaUrls: [...article.querySelectorAll('[data-testid="tweetPhoto"] img, video[poster]')]
            .map(e => e.src || e.getAttribute('poster') || '').filter(Boolean),
          likeCount: parseCount(article.querySelector('[data-testid="like"] [data-testid="app-text-transition-container"] span')?.textContent),
          retweetCount: parseCount(article.querySelector('[data-testid="retweet"] [data-testid="app-text-transition-container"] span')?.textContent),
          replyCount: parseCount(article.querySelector('[data-testid="reply"] [data-testid="app-text-transition-container"] span')?.textContent),
        });
      } catch(e) {}
    });
  }

  function download() {
    const bookmarks = [...collected.values()];
    const blob = new Blob([JSON.stringify({bookmarks}, null, 2)], {type:'application/json'});
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob),
      download: \`x-bookmarks-\${new Date().toISOString().split('T')[0]}.json\`
    });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    log(\`✅ Done! Downloaded \${bookmarks.length} bookmarks.\`);
  }

  window.stopCollector = () => { running = false; log('Stopped. Downloading...'); download(); };
  log('🚀 Started auto-scroll. Type stopCollector() to stop early.');
  extractTweets();

  while (running) {
    await new Promise(r => setTimeout(r, SCROLL_DELAY));
    window.scrollBy({ top: SCROLL_AMOUNT, behavior: 'smooth' });
    await new Promise(r => setTimeout(r, SCROLL_DELAY));
    extractTweets();
    log(\`📚 \${collected.size} bookmarks collected...\`);
    const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 200;
    if (collected.size === lastCount && atBottom) {
      if (++endRetries >= END_RETRIES) { running = false; log('🏁 End of list reached!'); }
      else log(\`⏳ Retrying... (\${endRetries}/\${END_RETRIES})\`);
    } else { endRetries = 0; }
    lastCount = collected.size;
  }
  download();
})();`;

const steps = [
  {
    icon: MousePointerClick,
    label: "Abra seus salvos",
    desc: 'Vá para x.com/i/bookmarks no navegador.',
  },
  {
    icon: ScrollText,
    label: "Abra o Console",
    desc: "Pressione F12 → aba Console (ou Ctrl+Shift+J no Chrome).",
  },
  {
    icon: Copy,
    label: "Cole o script",
    desc: "Copie o script abaixo, cole no console e pressione Enter.",
  },
  {
    icon: Download,
    label: "Aguarde o download",
    desc: "O script fará scroll automático e baixará o arquivo JSON quando terminar.",
  },
];

export default function Import() {
  const [jsonInput, setJsonInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createBookmarks = useCreateBookmarks({
    mutation: {
      onSuccess: (data) => {
        toast({
          title: "Importação concluída!",
          description: `${data.imported} salvos importados. (${data.skipped} duplicatas ignoradas)`,
        });
        setJsonInput("");
        setFileName(null);
        queryClient.invalidateQueries({ queryKey: getGetBookmarksQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
      },
      onError: (err) => {
        toast({
          title: "Falha na importação",
          description: (err as any)?.response?.error || "JSON inválido ou erro no servidor.",
          variant: "destructive",
        });
      },
    },
  });

  const handleCopy = () => {
    navigator.clipboard.writeText(SCRIPT_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
    toast({ title: "Script copiado!" });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      setJsonInput(ev.target?.result as string);
    };
    reader.readAsText(file);
  };

  const handleImport = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      // Accept both { bookmarks: [...] } and plain array
      const bookmarks = Array.isArray(parsed) ? parsed : parsed.bookmarks;
      if (!Array.isArray(bookmarks)) throw new Error("JSON deve ser um array de bookmarks");
      createBookmarks.mutate({ data: { bookmarks } });
    } catch (e: any) {
      toast({ title: "JSON inválido", description: e.message, variant: "destructive" });
    }
  };

  const ready = jsonInput.trim().length > 0;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto">
        <div className="mb-10">
          <h1 className="text-4xl font-display font-bold text-foreground">Importar Salvos</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Use o script abaixo para coletar automaticamente todos os seus salvos do X/Twitter e importar aqui.
          </p>
        </div>

        {/* Steps */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {steps.map((step, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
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
          {/* Script panel */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-card border border-border rounded-3xl p-6 flex flex-col"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-lg flex items-center gap-2">
                <ScrollText className="w-5 h-5 text-primary" />
                Script para o Console
              </h2>
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium transition-all hover:opacity-90"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copiado!" : "Copiar"}
              </button>
            </div>

            <div className="flex-1 relative min-h-0">
              <pre className="bg-[#0d1117] text-[#c9d1d9] p-5 rounded-2xl overflow-auto h-full text-[11px] leading-relaxed font-mono border border-white/5">
                <code>{SCRIPT_SNIPPET}</code>
              </pre>
            </div>

            <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-400">
              <strong>Dica:</strong> O script faz scroll automático e para sozinho quando chega ao fim da lista. Não feche o console enquanto roda. Você pode digitar <code className="bg-amber-500/20 px-1 rounded">stopCollector()</code> para parar antes do fim.
            </div>
          </motion.div>

          {/* Import panel */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-card border border-border rounded-3xl p-6 flex flex-col gap-4"
          >
            <h2 className="font-bold text-lg flex items-center gap-2">
              <FileJson className="w-5 h-5 text-primary" />
              Importar arquivo JSON
            </h2>

            {/* File upload zone */}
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
                  <p className="font-medium text-sm text-foreground">Arraste o arquivo JSON aqui</p>
                  <p className="text-xs text-muted-foreground">ou clique para selecionar</p>
                </>
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileChange}
            />

            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">ou cole o JSON</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <textarea
              className="flex-1 min-h-[140px] w-full bg-secondary/40 border border-border rounded-xl p-4 focus:ring-2 focus:ring-primary outline-none resize-none font-mono text-xs text-foreground placeholder:text-muted-foreground/40"
              placeholder={`{ "bookmarks": [ { "tweetId": "...", "text": "..." } ] }`}
              value={jsonInput}
              onChange={(e) => {
                setJsonInput(e.target.value);
                setFileName(null);
              }}
            />

            <button
              onClick={handleImport}
              disabled={!ready || createBookmarks.isPending}
              className="w-full py-4 bg-primary text-primary-foreground rounded-2xl font-bold shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-0.5 transition-all disabled:opacity-40 disabled:pointer-events-none flex justify-center items-center gap-2"
            >
              {createBookmarks.isPending ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              {createBookmarks.isPending ? "Importando..." : "Importar Bookmarks"}
            </button>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
