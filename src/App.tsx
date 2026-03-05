import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useOrganization } from "@/hooks/useOrganization";
import AppLayout from "@/components/AppLayout";
import Schedule from "@/pages/Schedule";
import Availability from "@/pages/Availability";
import ShiftSwaps from "@/pages/ShiftSwaps";
import ClinicSettings from "@/pages/ClinicSettings";
import StaffProfile from "@/pages/StaffProfile";
import MyProfile from "@/pages/MyProfile";
import AdminOnboarding from "@/pages/AdminOnboarding";
import ProviderOnboarding from "@/pages/ProviderOnboarding";
import Login from "@/pages/Login";
import ResetPassword from "@/pages/ResetPassword";
import PlanSelection from "@/pages/PlanSelection";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { session, loading, isDemo } = useAuth();
  const { status } = useSubscription();
  const { data: org, isLoading: orgLoading } = useOrganization();

  if (loading || status === "loading" || orgLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;

  if (status === "demo" || status === "active" || status === "trialing") {
    if (!isDemo && !org?.organizationId) {
      return <Navigate to="/onboarding/admin" replace />;
    }
    return <>{children}</>;
  }

  if (status === "trial_expired") {
    return <Navigate to="/plans?expired=1" replace />;
  }

  return <Navigate to="/plans" replace />;
};

const wrap = (Page: React.ComponentType) => (
  <ProtectedRoute><AppLayout><Page /></AppLayout></ProtectedRoute>
);

const PlanGate = () => {
  const { session, loading } = useAuth();
  const { status } = useSubscription();

  if (loading || status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;

  if (status === "demo" || status === "active" || status === "trialing") {
    return <Navigate to="/" replace />;
  }

  const expired = new URLSearchParams(window.location.search).get("expired") === "1";
  return <PlanSelection trialExpired={expired} />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/plans" element={<PlanGate />} />
            <Route path="/" element={wrap(Schedule)} />
            <Route path="/availability" element={wrap(Availability)} />
            <Route path="/staff/:id" element={wrap(StaffProfile)} />
            <Route path="/my-profile" element={wrap(MyProfile)} />
            <Route path="/swaps" element={wrap(ShiftSwaps)} />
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
