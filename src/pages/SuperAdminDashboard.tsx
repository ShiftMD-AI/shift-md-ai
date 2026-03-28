import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import {
  useAllOrganizations,
  useAllStaffMembers,
  useAllProfiles,
  useAllAiUsage,
  useAllAddons,
  useAllScheduleAssignments,
  useAllSwaps,
  useSuperAdminList,
} from "@/hooks/useSuperAdminData";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Building2,
  Users,
  Brain,
  CreditCard,
  CalendarDays,
  ArrowLeftRight,
  Shield,
  Plus,
  Trash2,
  LogIn,
  BarChart3,
  RotateCcw,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Navigate } from "react-router-dom";

const SuperAdminDashboard = () => {
  const { isSuperAdmin, isLoading: saLoading } = useSuperAdmin();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: orgs = [] } = useAllOrganizations();
  const { data: staff = [] } = useAllStaffMembers();
  const { data: profiles = [] } = useAllProfiles();
  const { data: aiUsage = [] } = useAllAiUsage();
  const { data: addons = [] } = useAllAddons();
  const { data: assignmentCount = 0 } = useAllScheduleAssignments();
  const { data: swaps = [] } = useAllSwaps();
  const { data: superAdmins = [] } = useSuperAdminList();

  const [filterOrg, setFilterOrg] = useState<string>("all");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [tab, setTab] = useState<"overview" | "orgs" | "ai" | "billing" | "admins">("overview");

  if (saLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">Checking access...</div>
      </div>
    );
  }

  if (!isSuperAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  // Derived stats
  const filteredStaff = filterOrg === "all" ? staff : staff.filter((s) => s.organization_id === filterOrg);
  const filteredAiUsage = filterOrg === "all" ? aiUsage : aiUsage.filter((a) => a.organization_id === filterOrg);

  const totalAiCalls = filteredAiUsage.reduce((sum, a) => sum + a.count, 0);
  const activeOrgs = orgs.length;
  const totalProviders = staff.filter((s) => s.is_active).length;
  const activeSubscriptions = profiles.filter((p) => p.subscription_status === "active" || p.subscription_status === "trialing").length;

  const orgMap = Object.fromEntries(orgs.map((o) => [o.id, o.name]));

  const handleImpersonate = (orgId: string) => {
    // Store impersonation in sessionStorage (not localStorage to avoid persistence)
    sessionStorage.setItem("sa_impersonate_org", orgId);
    toast.success(`Impersonating ${orgMap[orgId] || orgId}`);
    navigate("/dashboard");
  };

  const handleAddSuperAdmin = async () => {
    if (!newAdminEmail.trim()) return;
    // Look up user by email in profiles
    const { data: profileData } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("display_name", newAdminEmail.trim())
      .limit(1);

    // Try matching by checking auth - we'll use a workaround via the profiles table
    // Since we can't query auth.users, we search profiles by looking at all and matching
    const { data: allProfiles } = await supabase.from("profiles").select("user_id, display_name");
    const match = allProfiles?.find(
      (p) => p.display_name?.toLowerCase() === newAdminEmail.trim().toLowerCase()
    );

    if (!match) {
      toast.error("User not found. They must sign up first. Enter their display name.");
      return;
    }

    const { error } = await supabase.from("super_admins").insert({
      user_id: match.user_id,
      email: newAdminEmail.trim(),
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Added ${newAdminEmail} as super admin`);
    setNewAdminEmail("");
    queryClient.invalidateQueries({ queryKey: ["super-admin-list"] });
  };

  const handleRemoveSuperAdmin = async (id: string) => {
    const { error } = await supabase.from("super_admins").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Super admin removed");
    queryClient.invalidateQueries({ queryKey: ["super-admin-list"] });
  };

  const [resettingDemo, setResettingDemo] = useState(false);

  const handleResetMyDemo = async () => {
    setResettingDemo(true);
    try {
      const { data, error } = await supabase.functions.invoke("seed-admin-user");
      if (error) throw error;
      toast.success("Demo data reset. Refreshing...");
      setTimeout(() => window.location.reload(), 1000);
    } catch (err: any) {
      toast.error(err?.message || "Reset failed");
    } finally {
      setResettingDemo(false);
    }
  };

  const handleAddSuperAdminByEmail = async () => {
    const email = newAdminEmail.trim().toLowerCase();
    if (!email) return;

    // Use service-level query to find user by email in profiles
    const { data: allProfiles } = await supabase.from("profiles").select("user_id, display_name");
    // Also check super_admins for existing
    const existing = superAdmins.find((sa: any) => sa.email?.toLowerCase() === email);
    if (existing) {
      toast.error("Already a super admin");
      return;
    }

    // Try to find the user - for now use display_name match or direct insert
    const { error } = await supabase.from("super_admins").insert({
      user_id: allProfiles?.find((p) => p.display_name?.toLowerCase() === email)?.user_id || null,
      email,
    });

    if (error) {
      toast.error(error.message);
      return;
    }

    toast.success(`Added ${email} as super admin`);
    setNewAdminEmail("");
    queryClient.invalidateQueries({ queryKey: ["super-admin-list"] });
  };

  const tabs = [
    { key: "overview" as const, label: "Overview", icon: BarChart3 },
    { key: "orgs" as const, label: "Organizations", icon: Building2 },
    { key: "ai" as const, label: "AI Usage", icon: Brain },
    { key: "billing" as const, label: "Billing", icon: CreditCard },
    { key: "admins" as const, label: "Super Admins", icon: Shield },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-sidebar border-b border-sidebar-border">
        <div className="max-w-7xl mx-auto px-4 md:px-6 flex items-center justify-between h-14">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-destructive">
              <Shield className="w-4 h-4 text-destructive-foreground" />
            </div>
            <div>
              <h1 className="text-base font-bold text-sidebar-primary-foreground tracking-tight leading-none">
                ShiftMD Super Admin
              </h1>
              <p className="text-[10px] text-sidebar-foreground/50 leading-none mt-0.5">
                Global Platform Dashboard
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={handleResetMyDemo}
              disabled={resettingDemo}
            >
              {resettingDemo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
              Reset Demo Data
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/dashboard")}>
              Back to App
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-6">
        {/* Tab nav */}
        <div className="flex gap-1 mb-6 overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === t.key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent"
              }`}
            >
              <t.icon className="w-4 h-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* Org filter */}
        {tab !== "admins" && (
          <div className="mb-6">
            <Select value={filterOrg} onValueChange={setFilterOrg}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Filter by organization" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Organizations</SelectItem>
                {orgs.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* OVERVIEW TAB */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Building2 className="w-4 h-4" /> Organizations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{activeOrgs}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Users className="w-4 h-4" /> Active Providers
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{totalProviders}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Brain className="w-4 h-4" /> AI Calls (Total)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{totalAiCalls}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <CreditCard className="w-4 h-4" /> Active Subs
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{activeSubscriptions}</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <CalendarDays className="w-4 h-4" /> Schedule Assignments
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{assignmentCount}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <ArrowLeftRight className="w-4 h-4" /> Shift Swaps
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{swaps.length}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                    <Shield className="w-4 h-4" /> Super Admins
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{superAdmins.length}</p>
                </CardContent>
              </Card>
            </div>

            {/* Subscription breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Subscription Status Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  {["active", "trialing", "past_due", "canceled", "none"].map((status) => {
                    const count = profiles.filter((p) => p.subscription_status === status).length;
                    return (
                      <Badge key={status} variant={status === "active" ? "default" : "secondary"}>
                        {status}: {count}
                      </Badge>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Plan tier breakdown */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Plan Tier Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-3">
                  {["small", "growing", "mid", "large", "enterprise", null].map((tier) => {
                    const count = profiles.filter((p) => p.plan_tier === tier).length;
                    return (
                      <Badge key={String(tier)} variant="outline">
                        {tier ?? "none"}: {count}
                      </Badge>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ORGS TAB */}
        {tab === "orgs" && (
          <Card>
            <CardHeader>
              <CardTitle>All Organizations</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Providers</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orgs.map((org) => {
                    const orgStaff = staff.filter((s) => s.organization_id === org.id);
                    return (
                      <TableRow key={org.id}>
                        <TableCell className="font-medium">{org.name}</TableCell>
                        <TableCell>{orgStaff.length}</TableCell>
                        <TableCell className="text-muted-foreground text-xs">
                          {new Date(org.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell>
                          <Button size="sm" variant="outline" onClick={() => handleImpersonate(org.id)}>
                            <LogIn className="w-3 h-3 mr-1" /> Enter
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {orgs.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        No organizations found
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* AI USAGE TAB */}
        {tab === "ai" && (
          <Card>
            <CardHeader>
              <CardTitle>AI Usage Logs</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Organization</TableHead>
                    <TableHead>Function</TableHead>
                    <TableHead>Count</TableHead>
                    <TableHead>Period</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAiUsage.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>{orgMap[a.organization_id] || a.organization_id}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{a.function_name}</Badge>
                      </TableCell>
                      <TableCell className="font-mono">{a.count}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {a.month}/{a.year}
                      </TableCell>
                    </TableRow>
                  ))}
                  {filteredAiUsage.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground">
                        No AI usage data
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {/* BILLING TAB */}
        {tab === "billing" && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Subscription Add-ons</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Organization</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Qty</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {addons.map((a) => (
                      <TableRow key={a.id}>
                        <TableCell>{orgMap[a.organization_id] || a.organization_id}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{a.addon_type}</Badge>
                        </TableCell>
                        <TableCell>{a.quantity}</TableCell>
                        <TableCell>
                          <Badge variant={a.status === "active" ? "default" : "secondary"}>
                            {a.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                    {addons.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground">
                          No add-ons
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ADMINS TAB */}
        {tab === "admins" && (
          <Card>
            <CardHeader>
              <CardTitle>Manage Super Admins</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Email address..."
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  className="max-w-sm"
                  onKeyDown={(e) => e.key === "Enter" && handleAddSuperAdminByEmail()}
                />
                <Button onClick={handleAddSuperAdminByEmail} size="sm">
                  <Plus className="w-4 h-4 mr-1" /> Add
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Add team members by email. They'll get super admin access after signing up.
              </p>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Added</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {superAdmins.map((sa: any) => (
                    <TableRow key={sa.id}>
                      <TableCell>{sa.email}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {new Date(sa.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleRemoveSuperAdmin(sa.id)}
                          disabled={sa.user_id === user?.id}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
