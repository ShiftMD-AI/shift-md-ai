import { ReactNode, createContext, useContext, useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/hooks/useOrganization";
import { useSubscription } from "@/hooks/useSubscription";
import TrialWarningBanner from "@/components/TrialWarningBanner";
import DemoTimerBanner from "@/components/DemoTimerBanner";
import {
  Calendar,
  CalendarCheck,
  ArrowLeftRight,
  Settings,
  Stethoscope,
  ShieldCheck,
  LogOut,
  Rocket,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import NotificationBell from "@/components/NotificationBell";
import UnifiedChatPanel from "@/components/UnifiedChatPanel";
import SuperAdminBanner from "@/components/SuperAdminBanner";
import SuperAdminCommandPalette from "@/components/SuperAdminCommandPalette";
import OnboardingWalkthrough from "@/components/OnboardingWalkthrough";
import { useDemoCapture } from "@/contexts/DemoEmailCaptureContext";

type ViewRole = "admin" | "provider";

const ViewRoleContext = createContext<{ role: ViewRole; setRole: (r: ViewRole) => void }>({
  role: "admin",
  setRole: () => {},
});

export const useViewRole = () => useContext(ViewRoleContext);

interface NavTab {
  href: string;
  icon: typeof Calendar;
  label: string;
}

const adminTabs: NavTab[] = [
  { href: "/dashboard", icon: Calendar, label: "Schedule" },
  { href: "/availability", icon: CalendarCheck, label: "Availability" },
  { href: "/swaps", icon: ShieldCheck, label: "Approvals" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

const providerTabs: NavTab[] = [
  { href: "/dashboard", icon: Calendar, label: "My Schedule" },
  { href: "/availability", icon: CalendarCheck, label: "My Availability" },
  { href: "/swaps", icon: ArrowLeftRight, label: "Shift Trades" },
];

interface AppLayoutProps {
  children: ReactNode;
}

const AppLayout = ({ children }: AppLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user, isDemo } = useAuth();
  const { data: orgInfo } = useOrganization();
  const { showTrialWarning, daysRemaining } = useSubscription();
  const { triggerCapture, capturedEmail, trackDemoAction } = useDemoCapture();

  // For demo users: allow toggling. For real users: detect from DB.
  const detectedRole: ViewRole = orgInfo?.role ?? "admin";
  const [demoRoleOverride, setDemoRoleOverride] = useState<ViewRole>("admin");
  const effectiveRole = isDemo ? demoRoleOverride : detectedRole;

  const tabs = effectiveRole === "admin" ? adminTabs : providerTabs;

  // Track page visits for demo users (for email personalization)
  useEffect(() => {
    if (isDemo) {
      const page = location.pathname === "/" ? "schedule" : location.pathname.replace("/", "");
      trackDemoAction(`visited_${page}`);
    }
  }, [isDemo, location.pathname, trackDemoAction]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname.startsWith(href);
  };

  return (
    <ViewRoleContext.Provider value={{ role: effectiveRole, setRole: setDemoRoleOverride }}>
      <div className="min-h-screen flex flex-col">
        {/* Super Admin banner */}
        <SuperAdminBanner />
        <SuperAdminCommandPalette />
        {/* Onboarding walkthrough for new signups */}
        <OnboardingWalkthrough />
        {/* Demo timer banner */}
        {isDemo && <DemoTimerBanner />}
        {/* Demo-to-real conversion CTA */}
        {isDemo && (
          <div className="bg-secondary/10 border-b border-secondary/20 px-4 py-2">
            <div className="max-w-7xl mx-auto flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Rocket className="w-4 h-4 text-secondary" />
                <span className="text-sm font-medium">
                  {capturedEmail ? "Thanks! Check your email for next steps." : "Ready to set up your own clinic?"}
                </span>
              </div>
              {capturedEmail ? (
                <Link
                  to="/login"
                  onClick={() => { signOut(); }}
                  className="flex items-center gap-1 text-sm font-semibold text-secondary hover:text-secondary/80 transition-colors"
                >
                  Sign up now <ChevronRight className="w-4 h-4" />
                </Link>
              ) : (
                <button
                  onClick={() => triggerCapture("start_for_real")}
                  className="flex items-center gap-1 text-sm font-semibold text-secondary hover:text-secondary/80 transition-colors"
                >
                  Start for real <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
        {/* Trial warning banner */}
        {showTrialWarning && daysRemaining !== null && (
          <TrialWarningBanner daysRemaining={daysRemaining} />
        )}
        {/* Top Header — iOS translucent style */}
        <header
          className="sticky top-0 z-50 bg-sidebar/80 backdrop-blur-xl backdrop-saturate-150 border-b border-white/10"
          style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
        >
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            {/* Top row: Logo + actions */}
            <div className="flex items-center justify-between h-11 md:h-14">
              <div className="flex items-center gap-2.5">
                <div className="flex items-center justify-center w-7 h-7 md:w-8 md:h-8 rounded-lg bg-sidebar-primary">
                  <Stethoscope className="w-3.5 h-3.5 md:w-4 md:h-4 text-sidebar-primary-foreground" />
                </div>
                <h1 className="text-[15px] md:text-base font-semibold text-sidebar-primary-foreground tracking-tight leading-none">
                  ShiftMD
                </h1>
              </div>

              <div className="flex items-center gap-2">
                {/* Role Toggle — only for demo account */}
                {isDemo && (
                  <div className="flex rounded-lg bg-sidebar-accent/50 p-0.5">
                    <button
                      onClick={() => setDemoRoleOverride("admin")}
                      className={cn(
                        "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all",
                        demoRoleOverride === "admin"
                          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                          : "text-sidebar-foreground/60 hover:text-sidebar-foreground"
                      )}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      <span className="hidden sm:inline">Admin</span>
                    </button>
                    <button
                      onClick={() => setDemoRoleOverride("provider")}
                      className={cn(
                        "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all",
                        demoRoleOverride === "provider"
                          ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                          : "text-sidebar-foreground/60 hover:text-sidebar-foreground"
                      )}
                    >
                      <Stethoscope className="w-3 h-3" />
                      <span className="hidden sm:inline">Provider</span>
                    </button>
                  </div>
                )}

                {/* Notification bell */}
                <NotificationBell />
                {/* Mobile profile avatar — visible on all sizes */}
                <Link
                  to="/my-profile"
                  className="flex items-center gap-2 rounded-full min-w-[44px] min-h-[44px] justify-center"
                  aria-label="My profile"
                  title="My profile"
                >
                  <div className="w-7 h-7 rounded-full bg-sidebar-muted flex items-center justify-center text-[11px] font-bold text-sidebar-foreground">
                    {(user?.email?.[0] || "U").toUpperCase()}
                  </div>
                  <span className="text-xs text-sidebar-foreground/70 hidden md:block max-w-[120px] truncate">
                    {user?.user_metadata?.display_name || user?.email || "User"}
                  </span>
                </Link>
                <button onClick={handleSignOut} className="hidden sm:block text-sidebar-foreground/50 hover:text-sidebar-foreground transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center" title="Sign out">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Tab row */}
            <nav className="hidden md:flex gap-0.5 -mb-px overflow-x-auto scrollbar-none">
              {tabs.map((tab) => (
                <Link
                  key={tab.href}
                  to={tab.href}
                  className={cn(
                    "flex items-center gap-1.5 px-3 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                    isActive(tab.href)
                      ? "border-sidebar-primary text-sidebar-primary-foreground"
                      : "border-transparent text-sidebar-foreground/50 hover:text-sidebar-foreground/80 hover:border-sidebar-foreground/20"
                  )}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>

        {/* Mobile bottom tab bar — iOS style */}
        <div
          className="md:hidden fixed bottom-0 inset-x-0 z-50 border-t border-white/10 bg-sidebar/80 backdrop-blur-xl backdrop-saturate-150 flex items-start justify-around px-1"
          style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)', height: 'calc(49px + env(safe-area-inset-bottom, 0px))' }}
        >
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              to={tab.href}
              className={cn(
                "flex flex-col items-center gap-[2px] pt-1.5 min-w-[64px] min-h-[44px] transition-colors",
                isActive(tab.href) ? "text-sidebar-primary" : "text-sidebar-foreground/50"
              )}
            >
              <tab.icon className="w-[22px] h-[22px]" />
              <span className="text-[10px] leading-tight">{tab.label}</span>
            </Link>
          ))}
        </div>

        {/* Main content */}
        <main className="flex-1 md:mb-0 overflow-auto" style={{ marginBottom: 'calc(49px + env(safe-area-inset-bottom, 0px))' }}>
          <div className="p-4 md:p-8 max-w-7xl mx-auto">{children}</div>
        </main>

        {/* Unified Chat Panel */}
        <UnifiedChatPanel />
      </div>
    </ViewRoleContext.Provider>
  );
};

export default AppLayout;
