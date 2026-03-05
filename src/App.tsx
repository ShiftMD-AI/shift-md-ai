import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import AppLayout from "@/components/AppLayout";
import Schedule from "@/pages/Schedule";
import MasterSchedule from "@/pages/MasterSchedule";
import Availability from "@/pages/Availability";
import StaffRoster from "@/pages/StaffRoster";
import ShiftSwaps from "@/pages/ShiftSwaps";
import ClinicSettings from "@/pages/ClinicSettings";
import StaffProfile from "@/pages/StaffProfile";
import AdminPanel from "@/pages/AdminPanel";
import AdminOnboarding from "@/pages/AdminOnboarding";
import ProviderOnboarding from "@/pages/ProviderOnboarding";
import Login from "@/pages/Login";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { session, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-background"><div className="animate-pulse text-muted-foreground">Loading...</div></div>;
  if (!session) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const wrap = (Page: React.ComponentType) => (
  <ProtectedRoute><AppLayout><Page /></AppLayout></ProtectedRoute>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={wrap(Schedule)} />
            <Route path="/team" element={wrap(MasterSchedule)} />
            <Route path="/availability" element={wrap(Availability)} />
            <Route path="/staff" element={wrap(StaffRoster)} />
            <Route path="/staff/:id" element={wrap(StaffProfile)} />
            <Route path="/swaps" element={wrap(ShiftSwaps)} />
            <Route path="/admin" element={wrap(AdminPanel)} />
            <Route path="/settings" element={wrap(ClinicSettings)} />
            <Route path="/onboarding/admin" element={<AdminOnboarding />} />
            <Route path="/onboarding/provider" element={<ProviderOnboarding />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
