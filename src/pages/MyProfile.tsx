import { useState, useRef, useEffect } from "react";
import { useViewRole } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { usePlanLimits } from "@/hooks/usePlanLimits";
import { useProfile } from "@/hooks/useProfile";
import { motion } from "framer-motion";
import {
  User, Save, CreditCard, ArrowUpRight, Check, Crown, MapPin, Plus,
  Camera, Mail, Phone, MessageSquare, Loader2, Briefcase, UserPlus, Users,
  Settings, ExternalLink, Bell, BellRing, Sparkles, CalendarDays,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { openStripeCheckout, stripePaymentLinks } from "@/lib/stripePlans";
import CalendarSyncCard from "@/components/CalendarSyncCard";
import { cn } from "@/lib/utils";

interface PlanInfo {
  tier: string;
  name: string;
  price: string;
  perPerson: string;
  providers: string;
  features: string[];
}

const allPlans: PlanInfo[] = [
  { tier: "small", name: "Small Clinic", price: "$49", perPerson: "~$9.80 per person", providers: "1–5 providers", features: ["AI schedule generation", "Mobile app for all staff", "On-call management", "Leave bank tracking", "Push notifications"] },
  { tier: "growing", name: "Growing Clinic", price: "$79", perPerson: "~$7.90 per person", providers: "6–10 providers", features: ["Everything in Small", "Pay period reporting", "CSV payroll export", "Custom team rules (20)", "Rotation patterns"] },
  { tier: "mid", name: "Mid-Size", price: "$119", perPerson: "~$6-7 per person", providers: "11–20 providers", features: ["Everything in Growing", "Master schedule view", "Role-based coverage map", "Priority support", "Dedicated onboarding call"] },
  { tier: "large", name: "Large Group", price: "$169", perPerson: "~$4-8 per person", providers: "21–40 providers", features: ["Everything in Mid-Size", "Multi-location support", "Bulk availability entry", "Advanced analytics", "White-glove onboarding"] },
  { tier: "enterprise", name: "Enterprise", price: "$219", perPerson: "~$4-5 per person", providers: "41+ providers", features: ["Everything included", "Unlimited locations", "API access", "Custom integrations", "Dedicated account manager"] },
];

const currentTier = "growing";

const contactMethods = [
  { value: "email", label: "Email", icon: Mail },
  { value: "text", label: "Text", icon: MessageSquare },
  { value: "call", label: "Call", icon: Phone },
];

const MyProfile = () => {
  const { role: viewRole } = useViewRole();
  const { user, isDemo } = useAuth();
  const { status } = useSubscription();
  const { profile, loading, saving, updateProfile, uploadAvatar } = useProfile();
  const planLimits = usePlanLimits();
  const isAdmin = viewRole === "admin";
  const fileInputRef = useRef<HTMLInputElement>(null);

  // AI usage for current month
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const [aiUsage, setAiUsage] = useState({ scheduleUsed: 0, availabilityUsed: 0 });

  useEffect(() => {
    if (!user || isDemo || !isAdmin) return;
    (async () => {
      const { data } = await supabase
        .from("ai_usage_logs")
        .select("function_name, count")
        .eq("month", currentMonth)
        .eq("year", currentYear);
      if (data) {
        const schedule = data.find(r => r.function_name === "generate-schedule")?.count ?? 0;
        const availability = data.find(r => r.function_name === "suggest-availability")?.count ?? 0;
        setAiUsage({ scheduleUsed: schedule, availabilityUsed: availability });
      }
    })();
  }, [user, isDemo, isAdmin, currentMonth, currentYear]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Local form state
  const [form, setForm] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [showAddUserDialog, setShowAddUserDialog] = useState(false);
  const [showAddLocationDialog, setShowAddLocationDialog] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const { toast } = useToast();

  const handleManageSubscription = async () => {
    if (isDemo) {
      toast({
        title: "Demo Mode",
        description: "Billing management is not available in demo mode. Sign up for a real account to manage your subscription.",
      });
      return;
    }
    setPortalLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("customer-portal");
      if (error) {
        // Check if it's a "no customer" error
        const errorBody = typeof error === 'object' && 'message' in error ? error.message : String(error);
        if (errorBody.includes("non-2xx") || errorBody.includes("No Stripe customer")) {
          toast({
            title: "No active subscription",
            description: "You don't have an active subscription yet. Choose a plan to get started.",
          });
          return;
        }
        throw error;
      }
      if (data?.url) {
        window.open(data.url, "_blank");
      } else if (data?.error?.includes("No Stripe customer")) {
        toast({
          title: "No active subscription",
          description: "You don't have an active subscription yet. Choose a plan to get started.",
        });
      } else {
        throw new Error("No portal URL returned");
      }
    } catch (err: any) {
      toast({
        title: "Unable to open billing portal",
        description: err?.message || "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setPortalLoading(false);
    }
  };

  const getValue = (key: string) => form[key] ?? (profile as any)[key] ?? "";

  const setField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const handleSave = async () => {
    await updateProfile(form as any);
    setForm({});
    setDirty(false);
  };

  const handleAvatarClick = () => fileInputRef.current?.click();
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadAvatar(file);
  };

  const initials = (getValue("display_name") || user?.email || "U")
    .split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();

  const currentPlan = allPlans.find((p) => p.tier === currentTier);
  const tierIndex = allPlans.findIndex((p) => p.tier === currentTier);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header with Avatar */}
      <div className="flex items-center gap-4">
        <div className="relative group cursor-pointer" onClick={handleAvatarClick}>
          <Avatar className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-border">
            <AvatarImage src={profile.avatar_url} alt="Profile" />
            <AvatarFallback className="text-lg font-bold bg-primary/10 text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="absolute inset-0 rounded-full bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Camera className="w-5 h-5 text-white" />
          </div>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight truncate">
            {getValue("display_name") || user?.email || "My Profile"}
          </h1>
          <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
          {getValue("position") && (
            <Badge variant="outline" className="text-[10px] mt-1 gap-1">
              <Briefcase className="w-2.5 h-2.5" />{getValue("position")}
            </Badge>
          )}
        </div>
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="flex-wrap h-auto gap-1">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          {isAdmin && <TabsTrigger value="billing">Billing & Plan</TabsTrigger>}
          {isAdmin && <TabsTrigger value="upgrade">Upgrade</TabsTrigger>}
        </TabsList>

        {/* ── Profile Tab ── */}
        <TabsContent value="profile" className="space-y-4">
          {/* Personal Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <User className="w-4 h-4 text-secondary" />Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Full Name</Label>
                  <Input
                    value={getValue("display_name")}
                    onChange={(e) => setField("display_name", e.target.value)}
                    placeholder="Your full name"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Position / Title</Label>
                  <Input
                    value={getValue("position")}
                    onChange={(e) => setField("position", e.target.value)}
                    placeholder="e.g. Attending Physician, PA-C"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs">Employment Type</Label>
                  <Select value={getValue("employment_type")} onValueChange={(v) => setField("employment_type", v)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Full-Time">Full-Time</SelectItem>
                      <SelectItem value="Part-Time">Part-Time</SelectItem>
                      <SelectItem value="Per Diem">Per Diem</SelectItem>
                      <SelectItem value="Contract">Contract</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input value={user?.email || ""} disabled className="mt-1 bg-muted/50" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Contact Preferences */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Phone className="w-4 h-4 text-secondary" />Contact Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Phone Number</Label>
                  <Input
                    value={getValue("phone_number")}
                    onChange={(e) => setField("phone_number", e.target.value)}
                    placeholder="(555) 123-4567"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label className="text-xs mb-1 block">Preferred Contact Method</Label>
                  <div className="flex gap-2 mt-1">
                    {contactMethods.map((cm) => {
                      const isActive = getValue("preferred_contact") === cm.value;
                      return (
                        <Button
                          key={cm.value}
                          type="button"
                          variant={isActive ? "default" : "outline"}
                          size="sm"
                          className="flex-1 gap-1.5 h-9 text-xs"
                          onClick={() => setField("preferred_contact", cm.value)}
                        >
                          <cm.icon className="w-3.5 h-3.5" />
                          {cm.label}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* About Me */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                ✨ About Me
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs">Hobbies & Interests</Label>
                <Textarea
                  value={getValue("hobbies")}
                  onChange={(e) => setField("hobbies", e.target.value)}
                  placeholder="Share a bit about yourself — hobbies, interests, fun facts. This helps your team get to know you!"
                  className="mt-1 min-h-[100px] resize-none"
                />
              </div>
              <Button onClick={handleSave} disabled={!dirty || saving} className="gap-2">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Profile
              </Button>
            </CardContent>
          </Card>

          {/* Notification Preferences */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <BellRing className="w-4 h-4 text-secondary" />Notification Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground">Choose how you'd like to be notified when you receive a direct message or schedule update.</p>
              {[
                { key: "notification_in_app" as const, icon: Bell, label: "In-App Notifications", desc: "See alerts in your notification bell" },
                { key: "notification_email" as const, icon: Mail, label: "Email Notifications", desc: "Receive an email for new messages" },
                { key: "notification_sms" as const, icon: MessageSquare, label: "SMS / Text Notifications", desc: "Get a text message for urgent updates" },
              ].map((n) => (
                <div key={n.key} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                  <div className="flex items-center gap-3">
                    <n.icon className="w-4 h-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">{n.label}</p>
                      <p className="text-[11px] text-muted-foreground">{n.desc}</p>
                    </div>
                  </div>
                  <Switch
                    checked={profile[n.key] as boolean}
                    onCheckedChange={(v) => {
                      updateProfile({ [n.key]: v } as any);
                    }}
                  />
                </div>
              ))}
            </CardContent>
          </Card>

          <CalendarSyncCard />
        </TabsContent>

        {/* ── Billing Tab — Admin only ── */}
        {isAdmin && (
          <TabsContent value="billing" className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Crown className="w-4 h-4 text-secondary" />Current Plan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold">{currentPlan?.name}</h3>
                      <Badge variant="default" className="text-[10px]">
                        {status === "trialing" ? "Trial" : status === "active" ? "Active" : status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      {currentPlan?.price}/mo · {currentPlan?.providers}
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {currentPlan?.features.map((f) => (
                    <div key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <Check className="w-3.5 h-3.5 text-secondary mt-0.5 shrink-0" />{f}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Usage Reporting */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="w-4 h-4 text-secondary" />Usage & Limits
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Licenses */}
                  <div className="rounded-lg border p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-secondary" />Licenses
                      </span>
                      <span className="text-xs font-semibold">
                        {planLimits.usedLicenses} / {planLimits.planLicenses >= 999 ? "∞" : planLimits.planLicenses}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          planLimits.availableLicenses <= 1 ? "bg-destructive" : "bg-secondary"
                        )}
                        style={{ width: `${Math.min(100, (planLimits.usedLicenses / Math.max(1, planLimits.planLicenses)) * 100)}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {planLimits.availableLicenses} seat{planLimits.availableLicenses !== 1 ? "s" : ""} remaining · $12/mo per additional
                    </p>
                  </div>
                  {/* Locations */}
                  <div className="rounded-lg border p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-secondary" />Locations
                      </span>
                      <span className="text-xs font-semibold">
                        {planLimits.usedLocations} / {planLimits.planLocations >= 999 ? "∞" : planLimits.planLocations}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          planLimits.availableLocations <= 0 ? "bg-destructive" : "bg-secondary"
                        )}
                        style={{ width: `${Math.min(100, (planLimits.usedLocations / Math.max(1, planLimits.planLocations)) * 100)}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {planLimits.availableLocations} location{planLimits.availableLocations !== 1 ? "s" : ""} remaining · $99/mo per additional
                    </p>
                  </div>
                  {/* AI Schedule Generations */}
                  <div className="rounded-lg border p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-secondary" />AI Schedule Generations
                      </span>
                      <span className="text-xs font-semibold">
                        {aiUsage.scheduleUsed} / {planLimits.maxScheduleGenerations >= 999 ? "∞" : planLimits.maxScheduleGenerations}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          aiUsage.scheduleUsed >= planLimits.maxScheduleGenerations ? "bg-destructive" : "bg-secondary"
                        )}
                        style={{ width: `${Math.min(100, (aiUsage.scheduleUsed / Math.max(1, planLimits.maxScheduleGenerations)) * 100)}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {Math.max(0, planLimits.maxScheduleGenerations - aiUsage.scheduleUsed)} remaining this month
                    </p>
                  </div>
                  {/* AI Availability Suggestions */}
                  <div className="rounded-lg border p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5 text-secondary" />AI Availability Suggestions
                      </span>
                      <span className="text-xs font-semibold">
                        {aiUsage.availabilityUsed} / {planLimits.maxAvailabilitySuggestions >= 999 ? "∞" : planLimits.maxAvailabilitySuggestions}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          aiUsage.availabilityUsed >= planLimits.maxAvailabilitySuggestions ? "bg-destructive" : "bg-secondary"
                        )}
                        style={{ width: `${Math.min(100, (aiUsage.availabilityUsed / Math.max(1, planLimits.maxAvailabilitySuggestions)) * 100)}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {Math.max(0, planLimits.maxAvailabilitySuggestions - aiUsage.availabilityUsed)} remaining this month
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-secondary" />Payment Method
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {status === "trialing" ? "No payment method on file — add one before your trial ends." : "•••• •••• •••• 4242"}
                  </p>
                  <Button variant="outline" size="sm" className="gap-2" onClick={handleManageSubscription} disabled={portalLoading}>
                    {portalLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                    {status === "trialing" ? "Add Payment Method" : "Update Card"}
                  </Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-secondary" />Add-Ons
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                    <div>
                      <p className="text-sm font-medium">Additional Location</p>
                      <p className="text-xs text-muted-foreground">$99/mo per extra location</p>
                    </div>
                    <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowAddLocationDialog(true)}><Plus className="w-3.5 h-3.5" />Add</Button>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/30">
                    <div>
                      <p className="text-sm font-medium">Additional User</p>
                      <p className="text-xs text-muted-foreground">$12/mo per extra seat</p>
                    </div>
                    <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowAddUserDialog(true)}>
                      <UserPlus className="w-3.5 h-3.5" />Add
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Manage Subscription */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Settings className="w-4 h-4 text-secondary" />Manage Subscription
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  View invoices, update payment methods, change plans, or cancel your subscription.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" className="gap-2" onClick={handleManageSubscription} disabled={portalLoading}>
                    {portalLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
                    Manage Billing
                  </Button>
                  <Button variant="ghost" size="sm" className="gap-2 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleManageSubscription} disabled={portalLoading}>
                    Cancel Subscription
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* ── Upgrade Tab — Admin only ── */}
        {isAdmin && (
          <TabsContent value="upgrade" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {allPlans.map((plan, i) => {
                const isCurrent = plan.tier === currentTier;
                const isDowngrade = i < tierIndex;
                return (
                  <Card key={plan.tier} className={cn(isCurrent ? "border-secondary ring-1 ring-secondary/20 relative" : "relative")}>
                    {isCurrent && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-secondary text-secondary-foreground text-[10px] font-bold uppercase tracking-wider">Current Plan</div>
                    )}
                    <CardHeader className="pb-2 pt-5">
                      <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{plan.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div><span className="text-2xl font-bold tracking-tight">{plan.price}</span><span className="text-xs text-muted-foreground">/mo</span></div>
                      <p className="text-xs text-muted-foreground">{plan.providers}</p>
                      <ul className="space-y-1.5 pt-2">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                            <Check className="w-3.5 h-3.5 text-secondary mt-0.5 shrink-0" />{f}
                          </li>
                        ))}
                      </ul>
                      <Button className="w-full text-xs mt-2" variant={isCurrent ? "outline" : "default"} size="sm" disabled={isCurrent} onClick={() => openStripeCheckout(plan.tier)}>
                        {isCurrent ? "Current" : isDowngrade ? "Downgrade" : <span className="flex items-center gap-1">Upgrade <ArrowUpRight className="w-3 h-3" /></span>}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
            <Card>
              <CardContent className="p-4 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-sm font-medium">Need additional locations?</p>
                  <p className="text-xs text-muted-foreground">Add extra clinic locations for $99/mo each</p>
                </div>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowAddLocationDialog(true)}>
                  <MapPin className="w-3.5 h-3.5" />Add Location
                </Button>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex items-center justify-between flex-wrap gap-2">
                <div>
                  <p className="text-sm font-medium">Need additional users?</p>
                  <p className="text-xs text-muted-foreground">Add extra team members for $12/mo each</p>
                </div>
                <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowAddUserDialog(true)}>
                  <UserPlus className="w-3.5 h-3.5" />Add User
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* Add User Confirmation Dialog */}
      <Dialog open={showAddUserDialog} onOpenChange={setShowAddUserDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-secondary" />Add User — $12/mo
            </DialogTitle>
            <DialogDescription>
              Each additional user seat includes:
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 py-2">
            {[
              "Full mobile & web app access",
              "AI-powered schedule generation",
              "Shift swap & availability tools",
              "Push notifications & calendar sync",
              "Billed monthly — cancel anytime",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                <Check className="w-4 h-4 text-secondary mt-0.5 shrink-0" />{item}
              </li>
            ))}
          </ul>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowAddUserDialog(false)}>Cancel</Button>
            <Button onClick={() => { setShowAddUserDialog(false); window.open(stripePaymentLinks.add_user, "_blank"); }} className="gap-1.5">
              Continue to Checkout <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Location Confirmation Dialog */}
      <Dialog open={showAddLocationDialog} onOpenChange={setShowAddLocationDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-secondary" />Add Location — $99/mo
            </DialogTitle>
            <DialogDescription>
              Each additional clinic location includes:
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 py-2">
            {[
              "Separate schedule & coverage tracking",
              "Location-specific shift rules",
              "Independent staff assignments",
              "Cross-location reporting",
              "Billed monthly — cancel anytime",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                <Check className="w-4 h-4 text-secondary mt-0.5 shrink-0" />{item}
              </li>
            ))}
          </ul>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowAddLocationDialog(false)}>Cancel</Button>
            <Button onClick={() => { setShowAddLocationDialog(false); window.open(stripePaymentLinks.add_location, "_blank"); }} className="gap-1.5">
              Continue to Checkout <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default MyProfile;
