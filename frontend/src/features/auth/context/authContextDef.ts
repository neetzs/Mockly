import { createContext } from 'react';
import type { UserSession } from '../types/auth.types';

    export interface AuthContextType {
    user: UserSession | null;
    token: string | null;
    isAuthenticated: boolean;
    /** false mientras no se leyó la sesión (en el servidor y durante la hidratación). */
    isReady: boolean;
    login: (session: UserSession) => void;
    logout: () => void;
    }

export const AuthContext = createContext<AuthContextType | undefined>(undefined);