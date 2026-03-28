import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { DemoEmailCaptureProvider } from "@/contexts/DemoEmailCaptureContext";
import { useSubscription } from "@/hooks/useSubscription";
import { useOrganization } from "@/hooks/useOrganization";
import AppLayout from "@/components/AppLayout";
import Landing from "@/pages/Landing";
import Schedule from "@/pages/Schedule";
import MasterSchedule from "@/pages/MasterSchedule";
import Availability from "@/pages/Availability";
import StaffRoster from "@/pages/StaffRoster";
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
import SuperAdminDashboard from "@/pages/SuperAdminDashboard";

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

  // Demo and active/trialing users pass through
  if (status === "demo" || status === "active" || status === "trialing") {
    // If real user has no organization, redirect to onboarding
    if (!isDemo && !org?.organizationId) {
      return <Navigate to="/onboarding/admin" replace />;
    }
    return <>{children}</>;
  }

  // Trial expired — redirect to plan selection with message
  if (status === "trial_expired") {
    return <Navigate to="/plans?expired=1" replace />;
  }

  // Past due — redirect to payment recovery
  if (status === "past_due") {
    return <Navigate to="/plans?past_due=1" replace />;
  }

  // Canceled — redirect to plan selection with message
  if (status === "canceled") {
    return <Navigate to="/plans?canceled=1" replace />;
  }

  // No subscription — redirect to plan selection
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

  // If they already have access, send them to dashboard
  if (status === "demo" || status === "active" || status === "trialing") {
    return <Navigate to="/dashboard" replace />;
  }

  const params = new URLSearchParams(window.location.search);
  const expired = params.get("expired") === "1";
  const pastDue = params.get("past_due") === "1";
  const canceled = params.get("canceled") === "1";
  return <PlanSelection trialExpired={expired} pastDue={pastDue} canceled={canceled} />;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <DemoEmailCaptureProvider>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/plans" element={<PlanGate />} />
            <Route path="/dashboard" element={wrap(Schedule)} />
            <Route path="/team" element={wrap(MasterSchedule)} />
            <Route path="/availability" element={wrap(Availability)} />
            <Route path="/staff" element={wrap(StaffRoster)} />
            <Route path="/staff/:id" element={wrap(StaffProfile)} />
            <Route path="/my-profile" element={wrap(MyProfile)} />
            <Route path="/swaps" element={wrap(ShiftSwaps)} />
            <Route path="/admin" element={<Navigate to="/settings" replace />} />
            <Route path="/settings" element={wrap(ClinicSettings)} />
            <Route path="/super-admin" element={<SuperAdminDashboard />} />
            <Route path="/onboarding/admin" element={<AdminOnboarding />} />
            <Route path="/onboarding/provider" element={<ProviderOnboarding />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </DemoEmailCaptureProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
