import { ReactNode, createContext, useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import TrialWarningBanner from "@/components/TrialWarningBanner";
import {
  Calendar,
  CalendarCheck,
  ArrowLeftRight,
  Settings,
  Stethoscope,
  ShieldCheck,
  LogOut,
  User,
  UsersRound,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import BetaBadge from "@/components/BetaBadge";
import NotificationBell from "@/components/NotificationBell";
import ShiftBuddyChat from "@/components/ShiftBuddyChat";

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
  beta?: boolean;
}

const adminTabs: NavTab[] = [
  { href: "/", icon: Calendar, label: "Schedule" },
  { href: "/team", icon: UsersRound, label: "Team" },
  { href: "/availability", icon: CalendarCheck, label: "Availability" },
  { href: "/staff", icon: Users, label: "Staff", beta: true },
  { href: "/swaps", icon: ArrowLeftRight, label: "Swaps", beta: true },
  { href: "/admin", icon: ShieldCheck, label: "Admin", beta: true },
  { href: "/settings", icon: Settings, label: "Settings", beta: true },
];

const providerTabs: NavTab[] = [
  { href: "/", icon: Calendar, label: "Schedule" },
  { href: "/availability", icon: CalendarCheck, label: "Availability" },
  { href: "/staff/1", icon: User, label: "My Profile" },
  { href: "/swaps", icon: ArrowLeftRight, label: "Swaps", beta: true },
];

interface AppLayoutProps {
  children: ReactNode;
}

const AppLayout = ({ children }: AppLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const { showTrialWarning, daysRemaining } = useSubscription();
  const [role, setRole] = useState<ViewRole>("admin");
  const tabs = role === "admin" ? adminTabs : providerTabs;

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  const isActive = (href: string) => {
    if (href === "/") return location.pathname === "/";
    return location.pathname.startsWith(href);
  };

  return (
    <ViewRoleContext.Provider value={{ role, setRole }}>
      <div className="min-h-screen flex flex-col">
        {/* Trial warning banner */}
        {showTrialWarning && daysRemaining !== null && (
          <TrialWarningBanner daysRemaining={daysRemaining} />
        )}
        {/* Top Header */}
        <header className="sticky top-0 z-50 bg-sidebar border-b border-sidebar-border">
          <div className="max-w-7xl mx-auto px-4 md:px-6">
            {/* Top row: Logo + Role toggle */}
            <div className="flex items-center justify-between h-14">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-sidebar-primary">
                  <Stethoscope className="w-4 h-4 text-sidebar-primary-foreground" />
                </div>
                <div>
                  <h1 className="text-base font-bold text-sidebar-primary-foreground tracking-tight leading-none">
                    ShiftMD
                  </h1>
                  <p className="text-[10px] text-sidebar-foreground/50 leading-none mt-0.5">AI Scheduling</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Role Toggle */}
                <div className="flex rounded-lg bg-sidebar-accent/50 p-0.5">
                  <button
                    onClick={() => setRole("admin")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all",
                      role === "admin"
                        ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                        : "text-sidebar-foreground/60 hover:text-sidebar-foreground"
                    )}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    Admin
                  </button>
                  <button
                    onClick={() => setRole("provider")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all",
                      role === "provider"
                        ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                        : "text-sidebar-foreground/60 hover:text-sidebar-foreground"
                    )}
                  >
                    <Stethoscope className="w-3 h-3" />
                    Provider
                  </button>
                </div>

                {/* Notification bell + User avatar & sign out */}
                <NotificationBell />
                <div className="hidden sm:flex items-center gap-2">
                  <Link to="/my-profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                    <div className="w-7 h-7 rounded-full bg-sidebar-muted flex items-center justify-center text-[10px] font-bold text-sidebar-foreground">
                      {(user?.email?.[0] || "U").toUpperCase()}
                    </div>
                    <span className="text-xs text-sidebar-foreground/70 hidden md:block max-w-[120px] truncate">
                      {user?.email || "User"}
                    </span>
                  </Link>
                  <button onClick={handleSignOut} className="text-sidebar-foreground/50 hover:text-sidebar-foreground transition-colors" title="Sign out">
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Tab row */}
            <nav className="flex gap-0.5 -mb-px overflow-x-auto scrollbar-none">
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
                  {tab.beta && <BetaBadge />}
                </Link>
              ))}
            </nav>
          </div>
        </header>

        {/* Mobile bottom nav */}
        <div className="md:hidden fixed bottom-0 inset-x-0 z-50 h-14 bg-sidebar border-t border-sidebar-border flex items-center justify-around px-1">
          {tabs.slice(0, 5).map((tab) => (
            <Link
              key={tab.href}
              to={tab.href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] transition-colors",
                isActive(tab.href) ? "text-sidebar-primary" : "text-sidebar-foreground/50"
              )}
            >
              <tab.icon className="w-4.5 h-4.5" />
              <span>{tab.label.split(" ")[0]}</span>
            </Link>
          ))}
        </div>

        {/* Main content */}
        <main className="flex-1 mb-14 md:mb-0 overflow-auto">
          <div className="p-4 md:p-8 max-w-7xl mx-auto">{children}</div>
        </main>

        {/* Shift Buddy Chat */}
        <ShiftBuddyChat />
      </div>
    </ViewRoleContext.Provider>
  );
};

export default AppLayout;
