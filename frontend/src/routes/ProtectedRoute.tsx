'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/features/auth/context';
import type { UserRole } from '@/features/auth/types/auth.types';
import { homePathFor } from './paths';

/**
 * Guardia de rutas por rol. Se usa en los layouts de app/(app)/(candidate) y app/(app)/(recruiter).
 * - Sin sesión → /login?from=<ruta>, para volver después del login.
 * - Con otro rol → a su propio inicio (un candidato que entra a /dashboard vuelve a /interviews).
 *
 * Ojo: esto es comodidad de UX. La seguridad real la hace el backend con RequireRole:
 * aunque alguien saltee esta guardia, la API responde 403.
 */
export const ProtectedRoute: React.FC<{ allowedRoles: UserRole[]; children: React.ReactNode }> = ({
  allowedRoles,
  children,
}) => {
  const { user, isReady } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = !!user && allowedRoles.includes(user.role);

  useEffect(() => {
    if (!isReady || allowed) return;
    router.replace(user ? homePathFor(user.role) : `/login?from=${encodeURIComponent(pathname)}`);
  }, [isReady, allowed, user, router, pathname]);

  return allowed ? children : null;
};
