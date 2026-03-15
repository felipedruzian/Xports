import { useState, useRef } from "react";
import { Layout } from "@/components/layout";
import { useCreateBookmarks } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetBookmarksQueryKey, getGetStatsQueryKey } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { Copy, Check, Upload, FileJson, MousePointerClick, ScrollText, Download, Bookmark, User } from "lucide-react";

const BOOKMARKS_SCRIPT = `(async function () {
  const SCROLL_DELAY = 1800;
  const END_RETRIES = 5;
  const SCROLL_AMOUNT = 1200;
  const collected = new Map();
  let endRetries = 0, lastCount = 0, running = true;

  function log(msg) {
    console.log(\`%c[Xport] \${msg}\`, 'color:#1d9bf0;font-weight:bold');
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
        const isQuote = !!article.querySelector('article[data-testid="tweet"] article[data-testid="tweet"]');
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
          tags: isQuote ? ['quote'] : [],
        });
      } catch(e) {}
    });
  }

  function download() {
    const bookmarks = [...collected.values()];
    const blob = new Blob([JSON.stringify({bookmarks}, null, 2)], {type:'application/json'});
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob),
      download: \`xport-bookmarks-\${new Date().toISOString().split('T')[0]}.json\`
    });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    log(\`✅ Done! Downloaded \${bookmarks.length} bookmarks.\`);
  }

  window.stopCollector = () => { running = false; log('Stopped. Downloading...'); download(); };
  log('🚀 Started. Type stopCollector() to stop early.');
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

const PROFILE_SCRIPT = `(async function () {
  const SCROLL_DELAY = 1800;
  const END_RETRIES = 6;
  const SCROLL_AMOUNT = 1200;
  const collected = new Map();
  let endRetries = 0, lastCount = 0, running = true;

  const profileHandle = '@' + (location.pathname.replace(/^\\//,'').split('/')[0] || 'unknown');
  function log(msg) {
    console.log(\`%c[Xport] \${msg}\`, 'color:#1d9bf0;font-weight:bold');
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
        const isQuote = !!article.querySelector('article[data-testid="tweet"] article[data-testid="tweet"]');
        const timeEl = article.querySelector('time');
        collected.set(tweetId, {
          tweetId,
          text: article.querySelector('[data-testid="tweetText"]')?.innerText.trim() || '',
          authorName, authorHandle,
          authorAvatar: article.querySelector('[data-testid="Tweet-User-Avatar"] img')?.src || null,
          tweetUrl: \`https://x.com/\${authorSlug}/status/\${tweetId}\`,
          bookmarkedAt: timeEl?.getAttribute('datetime') || null,
          mediaUrls: [...article.querySelectorAll('[data-testid="tweetPhoto"] img, video[poster]')]
            .map(e => e.src || e.getAttribute('poster') || '').filter(Boolean),
          likeCount: parseCount(article.querySelector('[data-testid="like"] [data-testid="app-text-transition-container"] span')?.textContent),
          retweetCount: parseCount(article.querySelector('[data-testid="retweet"] [data-testid="app-text-transition-container"] span')?.textContent),
          replyCount: parseCount(article.querySelector('[data-testid="reply"] [data-testid="app-text-transition-container"] span')?.textContent),
          tags: isQuote ? ['quote'] : [],
        });
      } catch(e) {}
    });
  }

  function download() {
    const bookmarks = [...collected.values()];
    const slug = profileHandle.replace('@','');
    const blob = new Blob([JSON.stringify({bookmarks}, null, 2)], {type:'application/json'});
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(blob),
      download: \`xport-\${slug}-\${new Date().toISOString().split('T')[0]}.json\`
    });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    log(\`✅ Done! Downloaded \${bookmarks.length} tweets from \${profileHandle}.\`);
  }

  window.stopCollector = () => { running = false; log('Stopped. Downloading...'); download(); };
  log(\`🚀 Collecting tweets from \${profileHandle}. Type stopCollector() to stop.\`);
  extractTweets();

  while (running) {
    await new Promise(r => setTimeout(r, SCROLL_DELAY));
    window.scrollBy({ top: SCROLL_AMOUNT, behavior: 'smooth' });
    await new Promise(r => setTimeout(r, SCROLL_DELAY));
    extractTweets();
    log(\`🐦 \${collected.size} tweets from \${profileHandle}...\`);
    const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 200;
    if (collected.size === lastCount && atBottom) {
      if (++endRetries >= END_RETRIES) { running = false; log('🏁 End reached!'); }
      else log(\`⏳ Retrying... (\${endRetries}/\${END_RETRIES})\`);
    } else { endRetries = 0; }
    lastCount = collected.size;
  }
  download();
})();`;

const bookmarkSteps = [
  { icon: MousePointerClick, label: "Abra seus salvos", desc: "Vá para x.com/i/bookmarks no navegador." },
  { icon: ScrollText, label: "Abra o Console", desc: "F12 → Console (ou Ctrl+Shift+J)." },
  { icon: Copy, label: "Cole o script", desc: "Copie o script abaixo, cole e pressione Enter." },
  { icon: Download, label: "Aguarde", desc: "O script rola e baixa o JSON automaticamente." },
];

const profileSteps = [
  { icon: MousePointerClick, label: "Abra o perfil", desc: "Vá para x.com/USERNAME (seu ou qualquer outro)." },
  { icon: ScrollText, label: "Abra o Console", desc: "F12 → Console (ou Ctrl+Shift+J)." },
  { icon: Copy, label: "Cole o script", desc: "Copie o script, cole e pressione Enter." },
  { icon: Download, label: "Aguarde", desc: "Baixa um JSON com todos os tweets visíveis." },
];

type Tab = "bookmarks" | "profile";

export default function Import() {
  const [tab, setTab] = useState<Tab>("bookmarks");
  const [jsonInput, setJsonInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const activeScript = tab === "bookmarks" ? BOOKMARKS_SCRIPT : PROFILE_SCRIPT;
  const steps = tab === "bookmarks" ? bookmarkSteps : profileSteps;

  const createBookmarks = useCreateBookmarks({
    mutation: {
      onSuccess: (data) => {
        toast({
          title: "Importação concluída!",
          description: `${data.imported} tweets importados. (${data.skipped} duplicatas ignoradas)`,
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
    navigator.clipboard.writeText(activeScript);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
    toast({ title: "Script copiado!" });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => setJsonInput(ev.target?.result as string);
    reader.readAsText(file);
  };

  const handleImport = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      const bookmarks = Array.isArray(parsed) ? parsed : parsed.bookmarks;
      if (!Array.isArray(bookmarks)) throw new Error("JSON deve ser um array de tweets");
      createBookmarks.mutate({ data: { bookmarks } });
    } catch (e: any) {
      toast({ title: "JSON inválido", description: e.message, variant: "destructive" });
    }
  };

  const ready = jsonInput.trim().length > 0;

  return (
    <Layout>
      <div className="max-w-5xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-display font-bold text-foreground">Importar</h1>
          <p className="text-muted-foreground mt-2 text-lg">
            Cole o script no console do navegador para coletar e importar tweets.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-2 mb-8 p-1 bg-secondary/40 rounded-xl w-fit border border-border">
          <button
            onClick={() => { setTab("bookmarks"); setCopied(false); }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
              tab === "bookmarks"
                ? "bg-card text-foreground shadow border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Bookmark className="w-4 h-4" />
            Bookmarks Salvos
          </button>
          <button
            onClick={() => { setTab("profile"); setCopied(false); }}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
              tab === "profile"
                ? "bg-card text-foreground shadow border border-border"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <User className="w-4 h-4" />
            Tweets de Perfil
          </button>
        </div>

        {tab === "profile" && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl text-sm text-blue-300"
          >
            <strong>Nota:</strong> Funciona para qualquer perfil público — o seu próprio ou o de qualquer outro @. Navegue até{" "}
            <code className="bg-blue-500/20 px-1 rounded">x.com/USERNAME</code> antes de rodar o script.
            Você também pode usar a aba <em>Com Respostas</em> ou <em>Mídia</em> para coletar subconjuntos específicos.
          </motion.div>
        )}

        {/* Steps */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {steps.map((step, i) => (
            <motion.div
              key={`${tab}-${i}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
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
            key={tab}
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
                onClick={handleCopy}
                className="flex items-center gap-2 px-3 py-1.5 bg-primary text-primary-foreground rounded-lg text-sm font-medium transition-all hover:opacity-90"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? "Copiado!" : "Copiar"}
              </button>
            </div>

            <div className="flex-1 relative min-h-0">
              <pre className="bg-[#0d1117] text-[#c9d1d9] p-5 rounded-2xl overflow-auto max-h-80 text-[11px] leading-relaxed font-mono border border-white/5">
                <code>{activeScript}</code>
              </pre>
            </div>

            <div className="mt-4 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-400">
              <strong>Dica:</strong> O script para sozinho ao chegar no fim. Digite{" "}
              <code className="bg-amber-500/20 px-1 rounded">stopCollector()</code> para parar antes. Não feche o console enquanto roda.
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
              className="flex-1 min-h-[120px] w-full bg-secondary/40 border border-border rounded-xl p-4 focus:ring-2 focus:ring-primary outline-none resize-none font-mono text-xs text-foreground placeholder:text-muted-foreground/40"
              placeholder={`{ "bookmarks": [ { "tweetId": "...", "text": "..." } ] }`}
              value={jsonInput}
              onChange={(e) => { setJsonInput(e.target.value); setFileName(null); }}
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
              {createBookmarks.isPending ? "Importando..." : "Importar"}
            </button>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
