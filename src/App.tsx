import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import AppLayout from "@/components/AppLayout";
import Dashboard from "@/pages/Dashboard";
import StaffRoster from "@/pages/StaffRoster";
import Schedule from "@/pages/Schedule";
import Availability from "@/pages/Availability";
import ShiftSwaps from "@/pages/ShiftSwaps";
import ClinicSettings from "@/pages/ClinicSettings";
import StaffProfile from "@/pages/StaffProfile";
import AdminPanel from "@/pages/AdminPanel";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={
              <AppLayout>
                <Dashboard />
              </AppLayout>
            }
          />
          <Route
            path="/staff"
            element={
              <AppLayout>
                <StaffRoster />
              </AppLayout>
            }
          />
          <Route
            path="/schedule"
            element={
              <AppLayout>
                <Schedule />
              </AppLayout>
            }
          />
          <Route
            path="/availability"
            element={
              <AppLayout>
                <Availability />
              </AppLayout>
            }
          />
          <Route
            path="/staff/:id"
            element={
              <AppLayout>
                <StaffProfile />
              </AppLayout>
            }
          />
          <Route
            path="/admin"
            element={
              <AppLayout>
                <AdminPanel />
              </AppLayout>
            }
          />
          <Route
            path="/swaps"
            element={
              <AppLayout>
                <ShiftSwaps />
              </AppLayout>
            }
          />
          <Route
            path="/settings"
            element={
              <AppLayout>
                <ClinicSettings />
              </AppLayout>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
