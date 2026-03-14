import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { 
  LayoutDashboard, 
  Bookmark, 
  Tags, 
  Download, 
  UploadCloud,
  Settings
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Bookmarks", href: "/bookmarks", icon: Bookmark },
  { name: "Categories", href: "/categories", icon: Tags },
  { name: "Import", href: "/import", icon: UploadCloud },
  { name: "Export", href: "/export", icon: Download },
];

export function Layout({ children }: LayoutProps) {
  const [location] = useLocation();

  return (
    <div className="flex h-screen bg-background overflow-hidden selection:bg-primary/30">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border bg-card/30 backdrop-blur flex flex-col justify-between hidden md:flex z-10">
        <div>
          <div className="p-6">
            <h1 className="text-2xl font-bold font-display text-gradient-primary flex items-center gap-2">
              <svg viewBox="0 0 24 24" className="w-6 h-6 fill-primary" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.008 5.96H5.078z"></path>
              </svg>
              Saves
            </h1>
            <p className="text-xs text-muted-foreground mt-1 ml-8">Bookmark Manager</p>
          </div>
          
          <nav className="px-4 mt-6 space-y-1">
            {navItems.map((item) => {
              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
              
              return (
                <Link 
                  key={item.name} 
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden",
                    isActive 
                      ? "text-primary font-medium" 
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                  )}
                >
                  {isActive && (
                    <motion.div 
                      layoutId="active-nav"
                      className="absolute inset-0 bg-primary/10 border border-primary/20 rounded-xl"
                      transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                    />
                  )}
                  <item.icon className={cn("w-5 h-5 relative z-10 transition-transform duration-300", isActive ? "scale-110" : "group-hover:scale-110")} />
                  <span className="relative z-10">{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>
        
        <div className="p-6">
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-secondary/30 border border-white/5">
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-primary to-blue-400 flex items-center justify-center text-white font-bold text-sm shadow-lg">
              ME
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-medium truncate">My Workspace</p>
              <p className="text-xs text-muted-foreground truncate">Local Database</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 relative overflow-y-auto overflow-x-hidden pb-12">
        {/* Mobile Header */}
        <div className="md:hidden p-4 flex items-center justify-between border-b border-border bg-background/80 backdrop-blur sticky top-0 z-50">
           <h1 className="text-xl font-bold font-display text-gradient-primary">X Saves</h1>
           {/* Simple mobile nav dots just for core flows */}
           <div className="flex gap-4">
              <Link href="/" className="text-muted-foreground"><LayoutDashboard className="w-5 h-5" /></Link>
              <Link href="/bookmarks" className="text-muted-foreground"><Bookmark className="w-5 h-5" /></Link>
           </div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
          {children}
        </div>
      </main>
    </div>
  );
}
