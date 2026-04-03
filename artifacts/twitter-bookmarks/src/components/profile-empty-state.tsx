import { Link } from "wouter";

type ProfileEmptyStateProps = {
  title: string;
  description: string;
};

export function ProfileEmptyState({
  title,
  description,
}: ProfileEmptyStateProps) {
  return (
    <div className="glass-panel rounded-3xl p-8 md:p-10 text-center max-w-2xl mx-auto">
      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary/80 mb-4">
        Multi-perfil
      </p>
      <h2 className="text-3xl font-display font-bold text-foreground">{title}</h2>
      <p className="text-muted-foreground mt-3 text-lg">{description}</p>
      <Link
        href="/import"
        className="inline-flex items-center justify-center mt-6 px-6 py-3 rounded-2xl bg-primary text-primary-foreground font-medium shadow-lg shadow-primary/20 hover:opacity-90"
      >
        Importar ou conectar perfil
      </Link>
    </div>
  );
}
