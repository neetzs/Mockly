import type { Metadata } from 'next';
import '@fontsource-variable/geist';
import '../index.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Mockly',
  description: 'Entrevistas técnicas con evaluación por IA',
  icons: { icon: '/favicon.svg' },
};

/*
 * Aplica el tema ANTES de que cargue React: si esperáramos al ThemeProvider,
 * la página se vería un instante con el tema equivocado (el "flash").
 * Usa la misma clave de localStorage que src/features/theme/themeContextDef.ts.
 */
const themeScript = `(function () {
  var stored = null;
  try { stored = localStorage.getItem('mockly_theme'); } catch (e) {}
  var dark = stored ? stored === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
  document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
})();`;

/** Layout raíz: reemplaza a index.html + main.tsx de Vite. Envuelve TODAS las páginas. */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: el script de arriba cambia la clase de <html> antes de hidratar, a propósito.
    <html lang="es" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
