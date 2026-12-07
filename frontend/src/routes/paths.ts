import type { UserRole } from '@/features/auth/types/auth.types';

/** Pantalla de inicio de cada rol después del login. */
export const homePathFor = (role: UserRole): string => (role === 'Recruiter' ? '/dashboard' : '/interviews');

/**
 * Valida el ?from= del login antes de redirigir: solo rutas internas ("/algo").
 * "//evil.com" o "https://..." se descartan para evitar un open redirect.
 */
export const safeRedirectPath = (from: string | string[] | undefined): string | undefined =>
  typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') && !from.startsWith('/\\') ? from : undefined;
