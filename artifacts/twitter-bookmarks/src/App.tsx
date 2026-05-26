import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { ActiveProfileProvider } from "@/hooks/use-active-profile";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Bookmarks from "@/pages/bookmarks";
import SyncStatus from "@/pages/sync-status";
import Export from "@/pages/export";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/bookmarks" component={Bookmarks} />
      <Route path="/sync" component={SyncStatus} />
      <Route path="/export" component={Export} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { isAuthenticated, isStarting, error } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="max-w-md text-center space-y-3 p-6">
          <h1 className="text-2xl font-semibold">Xports</h1>
          {error ? (
            <>
              <p className="text-sm text-destructive">
                Falha ao iniciar sessão: {error.message}
              </p>
              <p className="text-xs text-muted-foreground">
                Verifique se o backend está rodando e o volume <code>FT_DATA_DIR</code> está montado.
              </p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              {isStarting ? "Iniciando sessão…" : "Conectando ao backend…"}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <ActiveProfileProvider>
        <Router />
      </ActiveProfileProvider>
    </WouterRouter>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
