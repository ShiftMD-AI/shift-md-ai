import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const wrap = (Page: React.ComponentType) => (
  <AppLayout><Page /></AppLayout>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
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
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
