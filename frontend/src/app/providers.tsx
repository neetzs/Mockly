'use client';

import { AuthProvider } from '@/features/auth/context';
import { ThemeProvider } from '@/features/theme';

/** Los contextos usan hooks, así que viven en un Client Component aparte (el layout raíz es de servidor). */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}
