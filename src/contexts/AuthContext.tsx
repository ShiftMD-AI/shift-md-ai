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
        // Only auto-login as demo on protected routes, not the landing page
        const isPublicRoute = ["/", "/login", "/reset-password", "/plans"].includes(window.location.pathname);
        if (isPublicRoute) {
          setLoading(false);
        } else {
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
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Periodic demo reset every 15 minutes
  useEffect(() => {
    if (!isDemo) return;

    const RESET_INTERVAL = 15 * 60 * 1000;
    const STORAGE_KEY = "shiftmd_demo_last_reset";

    const maybeReset = async () => {
      const lastReset = localStorage.getItem(STORAGE_KEY);
      const now = Date.now();
      if (!lastReset || now - parseInt(lastReset, 10) >= RESET_INTERVAL) {
        localStorage.setItem(STORAGE_KEY, now.toString());
        try {
          await supabase.functions.invoke("reset-demo");
          console.log("Demo data reset");
        } catch (err) {
          console.warn("Demo reset failed:", err);
        }
      }
    };

    maybeReset();
    const interval = setInterval(maybeReset, 60 * 1000); // check every minute
    return () => clearInterval(interval);
  }, [isDemo]);

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ session, user, isDemo, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
