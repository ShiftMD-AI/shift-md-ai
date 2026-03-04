import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import Dashboard from "@/pages/Dashboard";
import StaffRoster from "@/pages/StaffRoster";
import Schedule from "@/pages/Schedule";
import MasterSchedule from "@/pages/MasterSchedule";
import Availability from "@/pages/Availability";
import ShiftSwaps from "@/pages/ShiftSwaps";
import ClinicSettings from "@/pages/ClinicSettings";
import StaffProfile from "@/pages/StaffProfile";
import AdminPanel from "@/pages/AdminPanel";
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
          <Route path="/" element={wrap(Dashboard)} />
          <Route path="/staff" element={wrap(StaffRoster)} />
          <Route path="/schedule" element={wrap(Schedule)} />
          <Route path="/team" element={wrap(MasterSchedule)} />
          <Route path="/availability" element={wrap(Availability)} />
          <Route path="/staff/:id" element={wrap(StaffProfile)} />
          <Route path="/admin" element={wrap(AdminPanel)} />
          <Route path="/swaps" element={wrap(ShiftSwaps)} />
          <Route path="/settings" element={wrap(ClinicSettings)} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
