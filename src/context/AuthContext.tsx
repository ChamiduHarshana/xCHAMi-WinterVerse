import React, { createContext, useContext, useState } from 'react';

export interface AppUser {
  uid: string;
  displayName: string;
  photoURL: string | null;
  email: string | null;
  isDemo: boolean;
}

interface AuthContextValue {
  user: AppUser | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<void>;
  enterDemoMode: () => void;
  signOut: () => Promise<void>;
}

const LOCAL_USER_STORAGE_KEY = 'christmas_ar_demo_user_active';

const LOCAL_CREATOR_USER: AppUser = {
  uid: 'demo-local-creator',
  displayName: 'Guest Creator',
  photoURL: null,
  email: null,
  isDemo: true,
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readLocalUserSession(): AppUser | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LOCAL_USER_STORAGE_KEY) === 'true'
      ? LOCAL_CREATOR_USER
      : null;
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AppUser | null>(() => readLocalUserSession());
  const [authError, setAuthError] = useState<string | null>(null);

  const enterDemoMode = () => {
    try {
      window.localStorage.setItem(LOCAL_USER_STORAGE_KEY, 'true');
    } catch {
      // Ignore private browsing or storage quota restrictions
    }
    setUser(LOCAL_CREATOR_USER);
    setAuthError(null);
  };

  const signInWithGoogle = async () => {
    enterDemoMode();
  };

  const signOut = async () => {
    try {
      window.localStorage.removeItem(LOCAL_USER_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady: true,
        signingIn: false,
        authError,
        clearAuthError: () => setAuthError(null),
        signInWithGoogle,
        enterDemoMode,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
