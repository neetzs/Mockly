'use client';

import React, { useMemo, useSyncExternalStore } from 'react';
import type { UserSession } from '../types/auth.types';
import { AuthContext } from './authContextDef';

// shortcut: la sesión sigue en localStorage solo durante la fase 1 de la migración;
// en la fase 2 pasa a una cookie httpOnly y este provider recibe el usuario desde el servidor.
const STORAGE_KEY = 'mockly_auth_session';
const AUTH_CHANGE_EVENT = 'mockly-auth-change';

const readRaw = (): string | null => localStorage.getItem(STORAGE_KEY);

/** 'storage' = otra pestaña inició o cerró sesión; el evento propio = esta pestaña. */
const subscribe = (onChange: () => void) => {
  window.addEventListener('storage', onChange);
  window.addEventListener(AUTH_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(AUTH_CHANGE_EVENT, onChange);
  };
};

const parse = (raw: string | null): UserSession | null => {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserSession;
  } catch {
    return null;
  }
};

const write = (session: UserSession | null) => {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  else localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
};

/**
 * En el servidor no hay localStorage: el snapshot del servidor es `undefined` = "todavía no sabemos".
 * Así las rutas protegidas esperan (isReady = false) en vez de mandar a /login a alguien que sí tiene sesión.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const raw = useSyncExternalStore(subscribe, readRaw, () => undefined);
  const user = useMemo(() => parse(raw ?? null), [raw]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token: user?.token ?? null,
        isAuthenticated: !!user,
        isReady: raw !== undefined,
        login: write,
        logout: () => write(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
