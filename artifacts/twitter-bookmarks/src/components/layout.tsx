import { type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  Bookmark,
  Download,
  LayoutDashboard,
  LogOut,
  Tags,
  UploadCloud,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useActiveProfile } from "@/hooks/use-active-profile";
import { useAuth } from "@/hooks/use-auth";

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Bookmarks", href: "/bookmarks", icon: Bookmark },
  { name: "Categorias", href: "/categories", icon: Tags },
  { name: "Importar", href: "/import", icon: UploadCloud },
  { name: "Exportar", href: "/export", icon: Download },
];

function ProfileBadge({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary to-blue-400 flex items-center justify-center text-white font-bold text-sm shadow-lg">
      {initials || "XP"}
    </div>
  );
}

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();
  const {
    activeProfile,
    activeProfileId,
    isLoading,
    profiles,
    setActiveProfileId,
  } = useActiveProfile();
  const { logout } = useAuth();

  return (
    <div className="flex h-screen bg-background overflow-hidden selection:bg-primary/30">
      <aside className="w-72 border-r border-border bg-card/30 backdrop-blur flex-col justify-between hidden md:flex z-10">
        <div>
          <div className="p-6">
            <h1 className="text-2xl font-bold font-display text-gradient-primary flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="w-6 h-6 fill-primary" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.008 5.96H5.078z" />
              </svg>
              Xport
            </h1>
            <p className="text-xs text-muted-foreground mt-1 ml-8">
              Bookmarks multi-perfil na sua LAN
            </p>
          </div>

          <nav className="px-4 mt-6 space-y-1">
            {navItems.map((item) => {
              const isActive =
                location === item.href ||
                (item.href !== "/" && location.startsWith(item.href));

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden",
                    isActive
                      ? "text-primary font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/50",
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="active-nav"
                      className="absolute inset-0 bg-primary/10 border border-primary/20 rounded-xl"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <item.icon
                    className={cn(
                      "w-5 h-5 relative z-10 transition-transform duration-300",
                      isActive ? "scale-110" : "group-hover:scale-110",
                    )}
                  />
                  <span className="relative z-10">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-6">
          <div className="px-4 py-4 rounded-2xl bg-secondary/30 border border-white/5 space-y-4">
            <div className="flex items-center gap-3">
              <ProfileBadge name={activeProfile?.displayName ?? "Xport"} />
              <div className="flex-1 overflow-hidden">
                <p className="text-sm font-medium truncate">
                  {activeProfile?.displayName ?? "Nenhum perfil ativo"}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {activeProfile
                    ? `@${activeProfile.handle} · ${activeProfile.bookmarkCount} bookmarks`
                    : isLoading
                      ? "Carregando perfis..."
                      : "Importe um JSON para começar"}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                Perfil ativo
              </label>
              <select
                value={activeProfileId ?? ""}
                onChange={(event) =>
                  setActiveProfileId(
                    event.target.value ? Number(event.target.value) : null,
                  )
                }
                className="w-full px-3 py-2 bg-background/80 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary outline-none"
                disabled={profiles.length === 0}
              >
                {profiles.length === 0 ? (
                  <option value="">Nenhum perfil conectado</option>
                ) : (
                  profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.displayName} (@{profile.handle})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="flex gap-2">
              <Link
                href="/import"
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                Importar
              </Link>
              <button
                onClick={logout}
                title="Encerrar sessão"
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-secondary text-muted-foreground text-sm font-medium hover:text-destructive hover:bg-destructive/10 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 relative overflow-y-auto overflow-x-hidden pb-12">
        <div className="md:hidden p-4 flex items-center justify-between border-b border-border bg-background/80 backdrop-blur sticky top-0 z-50">
          <div className="min-w-0 flex-1 pr-4">
            <h1 className="text-xl font-bold font-display text-gradient-primary">Xport</h1>
            <p className="text-[11px] text-muted-foreground">
              {activeProfile ? `@${activeProfile.handle}` : "Sem perfil ativo"}
            </p>
            {profiles.length > 0 && (
              <select
                value={activeProfileId ?? ""}
                onChange={(event) =>
                  setActiveProfileId(
                    event.target.value ? Number(event.target.value) : null,
                  )
                }
                className="mt-2 w-full max-w-[220px] px-3 py-2 bg-card border border-border rounded-xl text-sm"
              >
                {profiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    @{profile.handle}
                  </option>
                ))}
              </select>
            )}
          </div>
          <div className="flex gap-4">
            <Link href="/" className="text-muted-foreground">
              <LayoutDashboard className="w-5 h-5" />
            </Link>
            <Link href="/bookmarks" className="text-muted-foreground">
              <Bookmark className="w-5 h-5" />
            </Link>
            <Link href="/import" className="text-muted-foreground">
              <UploadCloud className="w-5 h-5" />
            </Link>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          {children}
        </div>
      </main>
    </div>
  );
}
