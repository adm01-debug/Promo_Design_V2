import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signOut: () => Promise<void>;
  isMfaAuthenticated: boolean;
  aal: string;
  isMfaStrong: boolean;
  /** false enquanto o nível real do segundo fator ainda não foi lido do JWT. */
  aalResolved: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [aal, setAal] = useState<string | null>(null);

  // O nível do segundo fator vive no JWT (claim `aal`), nunca em
  // `user.app_metadata` — ler de lá deixava `isMfaStrong` sempre false e
  // trancava quem tinha fator verificado num loop entre / e /auth.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (!cancelled) setAal(data?.currentLevel ?? "aal1");
      } catch {
        // Token fora do formato JWT (o SDK lança AuthInvalidJwtError em vez de
        // devolver erro): sem nível legível, segue como AAL1. Sem isto o
        // ProtectedRoute esperava o nível para sempre e a tela ficava carregando.
        if (!cancelled) setAal("aal1");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session?.access_token]);

  useEffect(() => {
    // Check active sessions and sets the user
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for changes on auth state (sign in, sign out, etc.)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const isMfaAuthenticated = session?.user?.factors?.some((f) => f.status === "verified") ?? false;
  const aalResolved = !!session && aal !== null;
  const effectiveAal = session ? (aal ?? "aal1") : "aal1";

  const value = {
    user,
    session,
    loading,
    signOut,
    isMfaAuthenticated,
    aal: effectiveAal,
    isMfaStrong: effectiveAal === "aal2",
    aalResolved,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuthContext must be used within an AuthProvider");
  }
  return context;
}
