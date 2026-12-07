'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import { THEME_STORAGE_KEY, ThemeContext, type ResolvedTheme, type ThemePreference } from './themeContextDef';

const DARK_QUERY = '(prefers-color-scheme: dark)';
// Evento propio para avisarle a React que cambiamos la preferencia guardada.
const THEME_CHANGE_EVENT = 'mockly-theme-change';

const readStoredPreference = (): ThemePreference => {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system'; // localStorage bloqueado (modo privado estricto): seguimos el sistema
  }
};

const readSystemTheme = (): ResolvedTheme => (window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light');

const resolve = (preference: ThemePreference): ResolvedTheme =>
  preference === 'system' ? readSystemTheme() : preference;

/** Pone o saca la clase "dark" en <html> (Tailwind usa darkMode: "class"). */
const applyToDocument = (theme: ResolvedTheme) => {
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme; // scrollbars e inputs nativos del color correcto
};

/** Le dice a React cuándo volver a leer: cambió el tema del SO o cambiamos la preferencia nosotros. */
const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener('change', onChange);
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => {
    media.removeEventListener('change', onChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
  };
};

/**
 * Maneja el tema claro/oscuro de toda la app.
 *
 * Con Next el componente se renderiza primero en el SERVIDOR, donde no existen localStorage ni matchMedia.
 * useSyncExternalStore resuelve eso: en el servidor (y al hidratar) usa el tercer argumento (un valor fijo),
 * y después lee el valor real del navegador sin provocar errores de hidratación.
 *
 * La clase "dark" inicial la pone el script de app/layout.tsx antes de que cargue React (evita el "flash");
 * acá solo la cambiamos cuando el usuario elige otro tema o cambia el del sistema.
 */
export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const theme = useSyncExternalStore(subscribe, readStoredPreference, (): ThemePreference => 'system');
  const system = useSyncExternalStore(subscribe, readSystemTheme, (): ResolvedTheme => 'light');
  const resolvedTheme: ResolvedTheme = theme === 'system' ? system : theme;

  // Si el usuario eligió "Sistema", seguimos en vivo los cambios del sistema operativo.
  useEffect(() => {
    const media = window.matchMedia(DARK_QUERY);
    const onChange = () => {
      if (readStoredPreference() === 'system') applyToDocument(readSystemTheme());
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const setTheme = (next: ThemePreference) => {
    try {
      if (next === 'system') localStorage.removeItem(THEME_STORAGE_KEY);
      else localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Sin storage el tema igual cambia; solo no se recuerda para la próxima visita.
    }
    applyToDocument(resolve(next));
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  };

  return <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>{children}</ThemeContext.Provider>;
};
