import { useState } from "react";
import { Layout } from "@/components/layout";
import { useCreateBookmarks } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetBookmarksQueryKey, getGetStatsQueryKey } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { Copy, Check, Upload, Terminal } from "lucide-react";

const SCRIPT_SNIPPET = `// 1. Go to twitter.com/i/bookmarks
// 2. Scroll down to load as many bookmarks as you want to export
// 3. Paste this script in the DevTools Console (F12 -> Console)

let b = Array.from(document.querySelectorAll('[data-testid="tweet"]')).map(t => {
   const urlMatch = t.querySelector('a[href*="/status/"]')?.href;
   return {
     tweetId: urlMatch?.match(/\\/status\\/(\\d+)/)?.[1] || "",
     text: t.querySelector('[data-testid="tweetText"]')?.innerText || "",
     authorName: t.querySelector('[data-testid="User-Name"] a span')?.innerText || "",
     authorHandle: t.querySelector('[data-testid="User-Name"] a[tabindex="-1"]')?.innerText || "",
     tweetUrl: urlMatch || ""
   };
}).filter(i => i.tweetId);

// Copy the output JSON
copy(JSON.stringify(b, null, 2));
console.log("Copied " + b.length + " bookmarks to clipboard!");`;

export default function Import() {
  const [jsonInput, setJsonInput] = useState("");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const createBookmarks = useCreateBookmarks({
    mutation: {
      onSuccess: (data) => {
        toast({ 
          title: "Import Successful", 
          description: `Imported ${data.imported} items. (Skipped ${data.skipped} duplicates)`
        });
        setJsonInput("");
        queryClient.invalidateQueries({ queryKey: getGetBookmarksQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetStatsQueryKey() });
      },
      onError: (err) => {
        toast({ 
          title: "Import Failed", 
          description: err.response?.error || "Invalid JSON format or server error.", 
          variant: "destructive" 
        });
      }
    }
  });

  const handleCopy = () => {
    navigator.clipboard.writeText(SCRIPT_SNIPPET);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Script copied to clipboard!" });
  };

  const handleImport = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (!Array.isArray(parsed)) {
        throw new Error("JSON must be an array of bookmarks");
      }
      createBookmarks.mutate({ data: { bookmarks: parsed } });
    } catch (e: any) {
      toast({ title: "Invalid JSON", description: e.message, variant: "destructive" });
    }
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-10">
          <h1 className="text-4xl font-display font-bold text-foreground">Import Bookmarks</h1>
          <p className="text-muted-foreground mt-2 text-lg">Export data from Twitter/X using our collector script and import it here.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Step 1: Script */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-panel p-8 rounded-3xl flex flex-col"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">1</div>
              <h2 className="text-xl font-bold">Run Collector Script</h2>
            </div>
            
            <p className="text-muted-foreground mb-6">
              Because X/Twitter doesn't provide an API for bookmarks, you need to run this safe script in your browser console while on your bookmarks page.
            </p>

            <div className="relative group flex-1">
              <div className="absolute right-4 top-4 z-10">
                <button 
                  onClick={handleCopy}
                  className="p-2 bg-white/10 hover:bg-white/20 rounded-lg backdrop-blur text-white transition-all"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
              <pre className="bg-[#0D1117] text-[#C9D1D9] p-6 rounded-2xl overflow-x-auto h-full text-xs font-mono border border-white/5 shadow-inner">
                <code>{SCRIPT_SNIPPET}</code>
              </pre>
            </div>
          </motion.div>

          {/* Step 2: Import */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="glass-panel p-8 rounded-3xl flex flex-col"
          >
            <div className="flex items-center gap-4 mb-6">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold">2</div>
              <h2 className="text-xl font-bold">Paste & Import</h2>
            </div>
            
            <p className="text-muted-foreground mb-6">
              Once you run the script, it will automatically copy the JSON data to your clipboard. Paste it below.
            </p>

            <textarea
              className="flex-1 w-full bg-secondary/50 border border-border rounded-2xl p-6 focus:ring-2 focus:ring-primary outline-none resize-none font-mono text-xs text-foreground placeholder:text-muted-foreground/50 mb-6"
              placeholder={`[\n  {\n    "tweetId": "123456...",\n    "text": "..."\n  }\n]`}
              value={jsonInput}
              onChange={e => setJsonInput(e.target.value)}
            />

            <button
              onClick={handleImport}
              disabled={!jsonInput.trim() || createBookmarks.isPending}
              className="w-full py-4 bg-primary text-primary-foreground rounded-2xl font-bold shadow-lg shadow-primary/25 hover:shadow-primary/40 hover:-translate-y-1 transition-all disabled:opacity-50 disabled:transform-none flex justify-center items-center gap-2"
            >
              {createBookmarks.isPending ? (
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
              ) : (
                <Upload className="w-5 h-5" />
              )}
              {createBookmarks.isPending ? "Importing Data..." : "Import Bookmarks"}
            </button>
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}
