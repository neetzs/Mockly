'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Code2, LogOut, User } from 'lucide-react';
import { useAuth } from '@/features/auth/context';
import { homePathFor } from '@/routes/paths';
import { ThemeToggle } from '@/features/theme';

export const Logo: React.FC = () => (
  <Link href="/" aria-label="Mockly, ir al inicio" className="flex shrink-0 items-center gap-2.5 rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-400">
    <span className="p-1.5 bg-indigo-600/20 border border-indigo-500/30 rounded-lg">
      <Code2 className="h-5 w-5 text-brand" />
    </span>
    {/* En pantallas muy angostas queda solo el ícono para que entren los links */}
    <span className="hidden min-[400px]:inline text-lg font-semibold tracking-tight text-foreground">Mockly</span>
  </Link>
);

/** Link de la navbar resaltado cuando estamos en esa sección (o en una subruta, como /interviews/123). */
const NavItem: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-sm transition-colors sm:px-3 ${isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
    >
      {children}
    </Link>
  );
};

/** Barra superior compartida: links públicos para visitantes; panel y cuenta para usuarios logueados. */
export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/80 backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <Logo />

        {user ? (
          <div className="flex items-center gap-1 sm:gap-3">
            <ThemeToggle />
            <NavItem href={homePathFor(user.role)}>
              {user.role === 'Recruiter' ? 'Dashboard' : (
                <>
                  {/* En mobile no entran los dos textos largos */}
                  <span className="sm:hidden">Entrevistas</span>
                  <span className="hidden sm:inline">Mis entrevistas</span>
                </>
              )}
            </NavItem>
            {user.role === 'Candidate' && (
              <NavItem href="/practice">
                Practicar
              </NavItem>
            )}
            <span className="hidden sm:flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-xs">
              <User className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="font-medium text-foreground">{user.fullName}</span>
            </span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface/50 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-red-500/40 hover:text-danger"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Cerrar sesión</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 sm:gap-2">
            <Link href="/#como-funciona" className="hidden md:block rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground">
              Cómo funciona
            </Link>
            <Link href="/#planes" className="hidden md:block rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground">
              Planes
            </Link>
            <ThemeToggle />
            <Link href="/login" className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm text-soft hover:text-foreground sm:px-3">
              {/* En pantallas chicas no entran los tres botones con el texto largo */}
              <span className="sm:hidden">Entrar</span>
              <span className="hidden sm:inline">Iniciar sesión</span>
            </Link>
            <Link
              href="/register"
              className="whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 sm:px-3.5"
            >
              Crear cuenta
            </Link>
          </div>
        )}
      </nav>
    </header>
  );
};
