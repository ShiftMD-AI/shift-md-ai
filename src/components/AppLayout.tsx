import { ReactNode, createContext, useContext, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Calendar,
  CalendarCheck,
  ArrowLeftRight,
  Settings,
  Stethoscope,
  ShieldCheck,
  User,
  UsersRound,
} from "lucide-react";
import { cn } from "@/lib/utils";

type ViewRole = "admin" | "provider";

const ViewRoleContext = createContext<{ role: ViewRole; setRole: (r: ViewRole) => void }>({
  role: "admin",
  setRole: () => {},
});

export const useViewRole = () => useContext(ViewRoleContext);

const adminNav = [
  { href: "/", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/staff", icon: Users, label: "Staff Roster" },
  { href: "/availability", icon: CalendarCheck, label: "Availability" },
  { href: "/schedule", icon: Calendar, label: "Schedule" },
  { href: "/team", icon: UsersRound, label: "Team View" },
  { href: "/swaps", icon: ArrowLeftRight, label: "Shift Swaps" },
  { href: "/admin", icon: ShieldCheck, label: "Admin" },
  { href: "/settings", icon: Settings, label: "Settings" },
];

const providerNav = [
  { href: "/", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/staff/1", icon: User, label: "My Profile" },
  { href: "/schedule", icon: Calendar, label: "My Schedule" },
  { href: "/team", icon: UsersRound, label: "Team View" },
  { href: "/swaps", icon: ArrowLeftRight, label: "Shift Swaps" },
];

interface AppLayoutProps {
  children: ReactNode;
}

const AppLayout = ({ children }: AppLayoutProps) => {
  const location = useLocation();
  const [role, setRole] = useState<ViewRole>("admin");
  const navItems = role === "admin" ? adminNav : providerNav;

  return (
    <ViewRoleContext.Provider value={{ role, setRole }}>
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden md:flex w-64 flex-col bg-sidebar border-r border-sidebar-border">
          {/* Logo */}
          <div className="flex items-center gap-3 px-6 py-5 border-b border-sidebar-border">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-sidebar-primary">
              <Stethoscope className="w-5 h-5 text-sidebar-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-sidebar-primary-foreground tracking-tight">
                ShiftMD
              </h1>
              <p className="text-xs text-sidebar-foreground/60">AI Scheduling</p>
            </div>
          </div>

          {/* Role Toggle */}
          <div className="px-3 pt-4 pb-2">
            <div className="flex rounded-lg bg-sidebar-accent/50 p-1">
              <button
                onClick={() => setRole("admin")}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-semibold transition-all",
                  role === "admin"
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                    : "text-sidebar-foreground/60 hover:text-sidebar-foreground"
                )}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </button>
              <button
                onClick={() => setRole("provider")}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-semibold transition-all",
                  role === "provider"
                    ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                    : "text-sidebar-foreground/60 hover:text-sidebar-foreground"
                )}
              >
                <Stethoscope className="w-3.5 h-3.5" />
                Provider
              </button>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 px-3 py-2 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.href}
                  to={item.href}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-primary"
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon className="w-4.5 h-4.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="px-4 py-4 border-t border-sidebar-border">
            <div className="flex items-center gap-3 px-2">
              <div className="w-8 h-8 rounded-full bg-sidebar-muted flex items-center justify-center text-xs font-semibold text-sidebar-foreground">
                {role === "admin" ? "AM" : "DR"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-sidebar-accent-foreground truncate">
                  {role === "admin" ? "Admin Manager" : "Dr. Sarah Chen"}
                </p>
                <p className="text-xs text-sidebar-foreground/60 truncate">
                  {role === "admin" ? "admin@clinic.com" : "s.chen@clinic.com"}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Mobile header */}
        <div className="md:hidden fixed top-0 inset-x-0 z-50 h-14 bg-sidebar border-b border-sidebar-border flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-sidebar-primary">
              <Stethoscope className="w-4 h-4 text-sidebar-primary-foreground" />
            </div>
            <span className="text-base font-bold text-sidebar-primary-foreground">ShiftMD</span>
          </div>
          <div className="flex rounded-lg bg-sidebar-accent/50 p-0.5">
            <button
              onClick={() => setRole("admin")}
              className={cn(
                "px-2.5 py-1.5 rounded-md text-[10px] font-semibold transition-all",
                role === "admin"
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                  : "text-sidebar-foreground/60"
              )}
            >
              Admin
            </button>
            <button
              onClick={() => setRole("provider")}
              className={cn(
                "px-2.5 py-1.5 rounded-md text-[10px] font-semibold transition-all",
                role === "provider"
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                  : "text-sidebar-foreground/60"
              )}
            >
              Provider
            </button>
          </div>
        </div>

        {/* Mobile bottom nav */}
        <div className="md:hidden fixed bottom-0 inset-x-0 z-50 h-16 bg-sidebar border-t border-sidebar-border flex items-center justify-around px-2">
          {navItems.slice(0, 5).map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 px-2 py-1 rounded-lg text-xs transition-colors",
                  isActive ? "text-sidebar-primary" : "text-sidebar-foreground/60"
                )}
              >
                <item.icon className="w-5 h-5" />
                <span>{item.label.split(" ")[0]}</span>
              </Link>
            );
          })}
        </div>

        {/* Main content */}
        <main className="flex-1 md:ml-0 mt-14 md:mt-0 mb-16 md:mb-0 overflow-auto">
          <div className="p-4 md:p-8 max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </ViewRoleContext.Provider>
  );
};

export default AppLayout;
