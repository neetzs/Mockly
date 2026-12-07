import { Navbar } from '@/components/layout/Navbar';

/** Layout de la app logueada: navbar + contenedor. "(app)" es un route group: no aparece en la URL. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col selection:bg-indigo-500 selection:text-white">
      <Navbar />
      <main className="flex-1 w-full max-w-7xl mx-auto p-6 md:p-8 flex flex-col">{children}</main>
    </div>
  );
}
