import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

interface AuthContextType {
  session: Session | null;
  user: User | null;
  isDemo: boolean;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  session: null,
  user: null,
  isDemo: false,
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

const DEMO_EMAIL = "demo@shifmd.com";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsDemo(session?.user?.email === DEMO_EMAIL);
      setLoading(false);
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSession(session);
        setUser(session?.user ?? null);
        setIsDemo(session?.user?.email === DEMO_EMAIL);
        setLoading(false);
      } else {
        // Auto-login as demo user when no session exists (for preview)
        supabase.auth.signInWithPassword({
          email: DEMO_EMAIL,
          password: "demo1234",
        }).then(({ data, error }) => {
          if (error) {
            console.warn("Demo auto-login failed:", error.message);
            setLoading(false);
          }
          // onAuthStateChange will handle setting state on success
        });
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user, isDemo, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
