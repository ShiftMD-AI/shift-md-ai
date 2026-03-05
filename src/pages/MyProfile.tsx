import { useState } from "react";
import { useViewRole } from "@/components/AppLayout";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSubscription";
import { motion } from "framer-motion";
import {
  User, Building2, Heart, Save, CreditCard, ArrowUpRight,
  Check, Crown, MapPin, Plus,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { openStripeCheckout } from "@/lib/stripePlans";
import CalendarSyncCard from "@/components/CalendarSyncCard";

interface PlanInfo {
  tier: string;
  name: string;
  price: string;
  perPerson: string;
  providers: string;
  features: string[];
}

const allPlans: PlanInfo[] = [
  {
    tier: "small",
    name: "Small Clinic",
    price: "$49",
    perPerson: "~$9.80 per person",
    providers: "1–5 providers",
    features: ["AI schedule generation", "Mobile app for all staff", "On-call management", "Leave bank tracking", "Push notifications"],
  },
  {
    tier: "growing",
    name: "Growing Clinic",
    price: "$79",
    perPerson: "~$7.90 per person",
    providers: "6–10 providers",
    features: ["Everything in Small", "Pay period reporting", "CSV payroll export", "Custom team rules (20)", "Rotation patterns"],
  },
  {
    tier: "mid",
    name: "Mid-Size",
    price: "$119",
    perPerson: "~$6-7 per person",
    providers: "11–20 providers",
    features: ["Everything in Growing", "Master schedule view", "Role-based coverage map", "Priority support", "Dedicated onboarding call"],
  },
  {
    tier: "large",
    name: "Large Group",
    price: "$169",
    perPerson: "~$4-8 per person",
    providers: "21–40 providers",
    features: ["Everything in Mid-Size", "Multi-location support", "Bulk availability entry", "Advanced analytics", "White-glove onboarding"],
  },
  {
    tier: "enterprise",
    name: "Enterprise",
    price: "$219",
    perPerson: "~$4-5 per person",
    providers: "41+ providers",
    features: ["Everything included", "Unlimited locations", "API access", "Custom integrations", "Dedicated account manager"],
  },
];

const tierLabel: Record<string, string> = {
  small: "Small Clinic",
  growing: "Growing Clinic",
  mid: "Mid-Size",
  large: "Large Group",
  enterprise: "Enterprise",
};

const MyProfile = () => {
  const { toast } = useToast();
  const { role: viewRole } = useViewRole();
  const { user } = useAuth();
  const { status } = useSubscription();
  const isAdmin = viewRole === "admin";

  // Profile state
  const [homeClinic, setHomeClinic] = useState("Valley Urgent Care — Main Campus");
  const [certifications, setCertifications] = useState("ACLS, BLS, PALS");
  const [hobbies, setHobbies] = useState("");
  const [bio, setBio] = useState("");

  // Mock current plan — in production this would come from the profile query
  const currentTier = "growing";
  const currentPlan = allPlans.find((p) => p.tier === currentTier);

  const handleSaveProfile = () => {
    toast({ title: "Profile Saved", description: "Your profile has been updated." });
  };

  const tierIndex = allPlans.findIndex((p) => p.tier === currentTier);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-sm font-bold">
          {(user?.email?.[0] || "U").toUpperCase()}
        </div>
        <div>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">
            {user?.user_metadata?.display_name || user?.email || "My Profile"}
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">{user?.email}</p>
        </div>
      </div>

      <Tabs defaultValue={isAdmin ? "billing" : "profile"} className="space-y-4">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          {isAdmin && <TabsTrigger value="billing">Billing & Plan</TabsTrigger>}
          {isAdmin && <TabsTrigger value="upgrade">Upgrade</TabsTrigger>}
        </TabsList>

        {/* Profile Tab — same for everyone */}
        <TabsContent value="profile" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <User className="w-4 h-4 text-secondary" />Account Info
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Email</Label>
                  <p className="text-sm font-medium mt-0.5">{user?.email}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Account Created</Label>
                  <p className="text-sm font-medium mt-0.5">
                    {user?.created_at ? new Date(user.created_at).toLocaleDateString() : "—"}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-secondary" />Clinic Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-xs">Home Clinic</Label>
                  <Input value={homeClinic} onChange={(e) => setHomeClinic(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Certifications</Label>
                  <Input value={certifications} onChange={(e) => setCertifications(e.target.value)} className="mt-1" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Heart className="w-4 h-4 text-secondary" />About
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs">Hobbies & Interests</Label>
                <Input value={hobbies} onChange={(e) => setHobbies(e.target.value)} placeholder="e.g. Trail running, cooking, photography" className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Bio</Label>
                <Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="A short bio for your teammates..." className="mt-1 min-h-[80px]" />
              </div>
              <Button onClick={handleSaveProfile} className="gap-2">
                <Save className="w-4 h-4" />Save Profile
              </Button>
            </CardContent>
          </Card>

          {/* Calendar Sync */}
          <CalendarSyncCard />
        </TabsContent>

        {/* Billing Tab — Admin only */}
        {isAdmin && (
          <TabsContent value="billing" className="space-y-4">
            {/* Current Plan */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Crown className="w-4 h-4 text-secondary" />Current Plan
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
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
                      <Check className="w-3.5 h-3.5 text-secondary mt-0.5 shrink-0" />
                      {f}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Billing details */}
            <div className="grid md:grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-secondary" />Payment Method
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    {status === "trialing"
                      ? "No payment method on file — add one before your trial ends."
                      : "•••• •••• •••• 4242"}
                  </p>
                  <Button variant="outline" size="sm" className="gap-2">
                    <CreditCard className="w-3.5 h-3.5" />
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
                    <Button variant="outline" size="sm" className="gap-1.5">
                      <Plus className="w-3.5 h-3.5" />Add
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        )}

        {/* Upgrade Tab — Admin only */}
        {isAdmin && (
          <TabsContent value="upgrade" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {allPlans.map((plan, i) => {
                const isCurrent = plan.tier === currentTier;
                const isDowngrade = i < tierIndex;
                return (
                  <Card
                    key={plan.tier}
                    className={
                      isCurrent
                        ? "border-secondary ring-1 ring-secondary/20 relative"
                        : "relative"
                    }
                  >
                    {isCurrent && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-secondary text-secondary-foreground text-[10px] font-bold uppercase tracking-wider">
                        Current Plan
                      </div>
                    )}
                    <CardHeader className="pb-2 pt-5">
                      <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                        {plan.name}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <span className="text-2xl font-bold tracking-tight">{plan.price}</span>
                        <span className="text-xs text-muted-foreground">/mo</span>
                      </div>
                      <p className="text-xs text-secondary font-medium line-through decoration-secondary/40">
                        {plan.perPerson}
                      </p>
                      <p className="text-xs text-muted-foreground">{plan.providers}</p>

                      <ul className="space-y-1.5 pt-2">
                        {plan.features.map((f) => (
                          <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                            <Check className="w-3.5 h-3.5 text-secondary mt-0.5 shrink-0" />
                            {f}
                          </li>
                        ))}
                      </ul>

                      <Button
                        className="w-full text-xs mt-2"
                        variant={isCurrent ? "outline" : "default"}
                        size="sm"
                        disabled={isCurrent}
                        onClick={() => openStripeCheckout(plan.tier)}
                      >
                        {isCurrent ? "Current" : isDowngrade ? "Downgrade" : (
                          <span className="flex items-center gap-1">Upgrade <ArrowUpRight className="w-3 h-3" /></span>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <Card>
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Need additional locations?</p>
                  <p className="text-xs text-muted-foreground">Add extra clinic locations for $99/mo each</p>
                </div>
                <Button variant="outline" size="sm" className="gap-1.5">
                  <Plus className="w-3.5 h-3.5" />Add Location
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </motion.div>
  );
};

export default MyProfile;
