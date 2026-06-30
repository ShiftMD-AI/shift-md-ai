import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import GettingStartedChecklist from "@/components/GettingStartedChecklist";
import { stripePaymentLinks } from "@/lib/stripePlans";
import { defaultTeamRules as mockTeamRules } from "@/lib/mockData";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Save, Globe, MapPin, Clock, Users, Stethoscope, ShieldCheck, DollarSign, TrendingUp, Percent, ScrollText, Plus, Trash2, GripVertical, Sparkles, Eye, EyeOff, UserPlus, X, Check, Loader2 } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useTeamRules, useCreateTeamRule, useUpdateTeamRule, useDeleteTeamRule } from "@/hooks/useTeamRules";
import { useCoverageConfig, useSaveClinicConfig, useShiftRulesConfig, useAvailPriorityConfig } from "@/hooks/useClinicConfig";
import type { TeamRule } from "@/hooks/useTeamRules";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useStaffMembers } from "@/hooks/useStaffMembers";
import { usePlanLimits } from "@/hooks/usePlanLimits";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useStaffProfiles } from "@/hooks/useStaffProfiles";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";

const locationOptions = [
  { id: "global", name: "Global (All Locations)" },
  { id: "loc-1", name: "Chandler Urgent Care" },
  { id: "loc-2", name: "Gilbert Urgent Care" },
  { id: "loc-3", name: "Scottsdale Urgent Care" },
  { id: "loc-4", name: "Mesa Urgent Care" },
];

type RuleSet = {
  minHoursPerWeek: number;
  maxHoursPerWeek: number;
  maxShiftsPerWeek: number;
  maxConsecutiveDays: number;
  minRestHoursBetween: number;
  weekendShiftsPerMonth: number;
  noBackToBackCloseOpen: boolean;
};

type ProviderRuleSet = {
  minPatientsPerShift: number;
  maxPatientsPerShift: number;
  supervisionRequired: boolean;
  independentPractice: boolean;
  minOnSiteHoursPerWeek: number;
};

const defaultFullTime: RuleSet = {
  minHoursPerWeek: 36,
  maxHoursPerWeek: 44,
  maxShiftsPerWeek: 5,
  maxConsecutiveDays: 5,
  minRestHoursBetween: 10,
  weekendShiftsPerMonth: 2,
  noBackToBackCloseOpen: true,
};

const defaultPartTime: RuleSet = {
  minHoursPerWeek: 16,
  maxHoursPerWeek: 28,
  maxShiftsPerWeek: 3,
  maxConsecutiveDays: 3,
  minRestHoursBetween: 10,
  weekendShiftsPerMonth: 1,
  noBackToBackCloseOpen: true,
};

const defaultMD: ProviderRuleSet = {
  minPatientsPerShift: 12,
  maxPatientsPerShift: 24,
  supervisionRequired: false,
  independentPractice: true,
  minOnSiteHoursPerWeek: 32,
};

const defaultPANP: ProviderRuleSet = {
  minPatientsPerShift: 10,
  maxPatientsPerShift: 20,
  supervisionRequired: true,
  independentPractice: false,
  minOnSiteHoursPerWeek: 24,
};

type AllRules = {
  fullTime: RuleSet;
  partTime: RuleSet;
  md: ProviderRuleSet;
  paNp: ProviderRuleSet;
};

const RuleField = ({
  label,
  value,
  onChange,
  suffix,
  type = "number",
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
  type?: string;
}) => (
  <div className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/30 transition-colors">
    <Label className="text-sm">{label}</Label>
    <div className="flex items-center gap-2">
      <Input
        type={type}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-20 text-center h-9"
        min={0}
      />
      {suffix && <span className="text-xs text-muted-foreground w-8">{suffix}</span>}
    </div>
  </div>
);

const ToggleField = ({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) => (
  <div className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/30 transition-colors">
    <div>
      <Label className="text-sm">{label}</Label>
      {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
    </div>
    <Switch checked={checked} onCheckedChange={onChange} />
  </div>
);

const ShiftRulesCard = ({
  title,
  icon,
  badge,
  rules,
  onChange,
}: {
  title: string;
  icon: React.ReactNode;
  badge: string;
  rules: RuleSet;
  onChange: (r: RuleSet) => void;
}) => (
  <Card>
    <CardHeader className="pb-3">
      <div className="flex items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
        <Badge variant="outline" className="text-xs">{badge}</Badge>
      </div>
    </CardHeader>
    <CardContent className="space-y-1">
      <RuleField label="Min Hours / Week" value={rules.minHoursPerWeek} onChange={(v) => onChange({ ...rules, minHoursPerWeek: v })} suffix="hrs" />
      <RuleField label="Max Hours / Week" value={rules.maxHoursPerWeek} onChange={(v) => onChange({ ...rules, maxHoursPerWeek: v })} suffix="hrs" />
      <RuleField label="Max Shifts / Week" value={rules.maxShiftsPerWeek} onChange={(v) => onChange({ ...rules, maxShiftsPerWeek: v })} />
      <RuleField label="Max Consecutive Days" value={rules.maxConsecutiveDays} onChange={(v) => onChange({ ...rules, maxConsecutiveDays: v })} suffix="days" />
      <RuleField label="Min Rest Between Shifts" value={rules.minRestHoursBetween} onChange={(v) => onChange({ ...rules, minRestHoursBetween: v })} suffix="hrs" />
      <RuleField label="Weekend Shifts / Month" value={rules.weekendShiftsPerMonth} onChange={(v) => onChange({ ...rules, weekendShiftsPerMonth: v })} />
      <ToggleField label="No Back-to-Back Close→Open" description="Prevent closing then opening next day" checked={rules.noBackToBackCloseOpen} onChange={(v) => onChange({ ...rules, noBackToBackCloseOpen: v })} />
    </CardContent>
  </Card>
);

const ProviderRulesCard = ({
  title,
  icon,
  badge,
  rules,
  onChange,
}: {
  title: string;
  icon: React.ReactNode;
  badge: string;
  rules: ProviderRuleSet;
  onChange: (r: ProviderRuleSet) => void;
}) => (
  <Card>
    <CardHeader className="pb-3">
      <div className="flex items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          {icon}
          {title}
        </CardTitle>
        <Badge variant="outline" className="text-xs">{badge}</Badge>
      </div>
    </CardHeader>
    <CardContent className="space-y-1">
      <RuleField label="Min Patients / Shift" value={rules.minPatientsPerShift} onChange={(v) => onChange({ ...rules, minPatientsPerShift: v })} suffix="pts" />
      <RuleField label="Max Patients / Shift" value={rules.maxPatientsPerShift} onChange={(v) => onChange({ ...rules, maxPatientsPerShift: v })} suffix="pts" />
      <RuleField label="Min On-Site Hours / Week" value={rules.minOnSiteHoursPerWeek} onChange={(v) => onChange({ ...rules, minOnSiteHoursPerWeek: v })} suffix="hrs" />
      <ToggleField label="Supervision Required" description="Must have supervising MD on-site" checked={rules.supervisionRequired} onChange={(v) => onChange({ ...rules, supervisionRequired: v })} />
      <ToggleField label="Independent Practice" description="Can see patients without oversight" checked={rules.independentPractice} onChange={(v) => onChange({ ...rules, independentPractice: v })} />
    </CardContent>
  </Card>
);

const ClinicSettings = () => {
  const { toast } = useToast();
  const [selectedLocation, setSelectedLocation] = useState("global");

  // Auth for demo detection
  const { isDemo } = useAuth();

  // DB persistence hooks
  const { data: savedShiftRules } = useShiftRulesConfig();
  const { data: savedAvailPriority } = useAvailPriorityConfig();
  const saveMutation = useSaveClinicConfig();

  // Store rules per location; "global" is the default
  const [rulesMap, setRulesMap] = useState<Record<string, AllRules>>({
    global: { fullTime: { ...defaultFullTime }, partTime: { ...defaultPartTime }, md: { ...defaultMD }, paNp: { ...defaultPANP } },
  });
  const [rulesSeeded, setRulesSeeded] = useState(false);

  useEffect(() => {
    if (savedShiftRules && Object.keys(savedShiftRules).length > 0 && !rulesSeeded) {
      setRulesMap(savedShiftRules as Record<string, AllRules>);
      setRulesSeeded(true);
    }
  }, [savedShiftRules, rulesSeeded]);

  const currentRules = rulesMap[selectedLocation] || rulesMap["global"];

  const updateRules = (key: keyof AllRules, value: any) => {
    setRulesMap((prev) => ({
      ...prev,
      [selectedLocation]: {
        ...(prev[selectedLocation] || prev["global"]),
        [key]: value,
      },
    }));
  };

  type ShiftPremium = { shiftName: string; premium: number; enabled: boolean };

  const [premiums, setPremiums] = useState<ShiftPremium[]>([
    { shiftName: "Morning", premium: 0, enabled: false },
    { shiftName: "Mid", premium: 10, enabled: false },
    { shiftName: "Evening", premium: 15, enabled: true },
    { shiftName: "Weekend (any)", premium: 25, enabled: true },
    { shiftName: "Holiday", premium: 50, enabled: true },
  ]);

  const [globalPremium, setGlobalPremium] = useState(0);
  const [globalPremiumEnabled, setGlobalPremiumEnabled] = useState(false);

  // Availability priority settings
  const [availPriorityMode, setAvailPriorityMode] = useState<"open" | "seniority" | "ft-then-pt" | "custom" | "turns">("open");
  const [turnOrderBasis, setTurnOrderBasis] = useState<"seniority" | "ft-then-pt" | "custom">("seniority");
  const [rotateTurns, setRotateTurns] = useState(true);
  const [availSeeded, setAvailSeeded] = useState(false);

  useEffect(() => {
    if (savedAvailPriority && Object.keys(savedAvailPriority).length > 0 && !availSeeded) {
      if (savedAvailPriority.mode) setAvailPriorityMode(savedAvailPriority.mode);
      if (savedAvailPriority.turnOrderBasis) setTurnOrderBasis(savedAvailPriority.turnOrderBasis);
      if (savedAvailPriority.rotateTurns !== undefined) setRotateTurns(savedAvailPriority.rotateTurns);
      setAvailSeeded(true);
    }
  }, [savedAvailPriority, availSeeded]);

  // Team Rules — load from DB (real users) or mock data (demo)
  const { data: dbTeamRules = [], isLoading: loadingRules } = useTeamRules();
  const createRuleMutation = useCreateTeamRule();
  const updateRuleMutation = useUpdateTeamRule();
  const deleteRuleMutation = useDeleteTeamRule();

  // Local state for team rules (synced from DB or seeded for demo)
  const [teamRules, setTeamRules] = useState<TeamRule[]>([]);
  const [demoSeeded, setDemoSeeded] = useState(false);
  useEffect(() => {
    if (isDemo && !demoSeeded) {
      setTeamRules(mockTeamRules.map((r: any, i: number) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        active: r.active,
        badgeLabel: r.badgeLabel ?? null,
        badgeColor: r.badgeColor ?? null,
        appliesToSchedule: r.appliesToSchedule ?? false,
        sortOrder: i,
      })));
      setDemoSeeded(true);
    } else if (!isDemo && dbTeamRules.length > 0) {
      setTeamRules(dbTeamRules);
    }
  }, [dbTeamRules, isDemo, demoSeeded]);

  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [newRuleName, setNewRuleName] = useState("");
  const [newRuleDesc, setNewRuleDesc] = useState("");
  const [newRuleBadge, setNewRuleBadge] = useState("");
  const [newRuleBadgeColor, setNewRuleBadgeColor] = useState<string>("amber");
  const [newRuleSchedule, setNewRuleSchedule] = useState(false);
  const [showAddRule, setShowAddRule] = useState(false);

  const addRule = async () => {
    if (!newRuleName.trim() || !newRuleDesc.trim()) return;
    if (teamRules.length >= 20) {
      toast({ title: "Limit Reached", description: "Maximum 20 rules allowed.", variant: "destructive" });
      return;
    }
    const newRule: TeamRule = {
      id: `tr-local-${Date.now()}`,
      name: newRuleName.trim(),
      description: newRuleDesc.trim(),
      active: true,
      badgeLabel: newRuleBadge.trim() || null,
      badgeColor: newRuleBadge.trim() ? newRuleBadgeColor : null,
      appliesToSchedule: newRuleSchedule,
      sortOrder: teamRules.length,
    };
    if (isDemo) {
      setTeamRules((prev) => [...prev, newRule]);
      toast({ title: "Rule Added" });
    } else {
      try {
        await createRuleMutation.mutateAsync({
          name: newRule.name,
          description: newRule.description,
          active: newRule.active,
          badgeLabel: newRule.badgeLabel,
          badgeColor: newRule.badgeColor,
          appliesToSchedule: newRule.appliesToSchedule,
        });
        toast({ title: "Rule Added" });
      } catch (err: any) {
        toast({ title: "Error", description: err?.message, variant: "destructive" });
        return;
      }
    }
    setNewRuleName("");
    setNewRuleDesc("");
    setNewRuleBadge("");
    setNewRuleSchedule(false);
    setShowAddRule(false);
  };

  const deleteRule = async (id: string) => {
    if (isDemo) {
      setTeamRules((prev) => prev.filter((r) => r.id !== id));
      toast({ title: "Rule Deleted" });
      return;
    }
    try {
      await deleteRuleMutation.mutateAsync(id);
      toast({ title: "Rule Deleted" });
    } catch (err: any) {
      toast({ title: "Error", description: err?.message, variant: "destructive" });
    }
  };

  const toggleRule = async (id: string) => {
    const rule = teamRules.find((r) => r.id === id);
    if (!rule) return;
    if (isDemo) {
      setTeamRules((prev) => prev.map((r) => r.id === id ? { ...r, active: !r.active } : r));
      return;
    }
    try {
      await updateRuleMutation.mutateAsync({ id, active: !rule.active });
    } catch (err: any) {
      toast({ title: "Error", description: err?.message, variant: "destructive" });
    }
  };

  const handleSaveRules = () => {
    toast({ title: "Team Rules Saved", description: `${teamRules.filter((r) => r.active).length} active rules will be applied to AI scheduling.` });
  };

  const updatePremium = (index: number, field: keyof ShiftPremium, value: any) => {
    setPremiums((prev) => prev.map((p, i) => (i === index ? { ...p, [field]: value } : p)));
  };

  const handleSavePremiums = () => {
    toast({ title: "Premiums Saved", description: "Shift rate premiums have been updated." });
  };

  const isLocationOverride = selectedLocation !== "global" && rulesMap[selectedLocation] !== undefined;

  const handleSave = async () => {
    const locName = locationOptions.find((l) => l.id === selectedLocation)?.name || selectedLocation;
    if (isDemo) {
      toast({ title: "Rules Saved", description: `Shift rules for ${locName} have been saved.` });
      return;
    }
    try {
      await saveMutation.mutateAsync({ configType: "shift_rules", config: rulesMap });
      toast({ title: "Rules Saved", description: `Shift rules for ${locName} have been saved.` });
    } catch (err: any) {
      toast({ title: "Error", description: err?.message || "Failed to save.", variant: "destructive" });
    }
  };

  const handleResetToGlobal = () => {
    if (selectedLocation === "global") return;
    setRulesMap((prev) => {
      const next = { ...prev };
      delete next[selectedLocation];
      return next;
    });
    toast({ title: "Reset to Global", description: "Location-specific overrides have been removed." });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
        <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight">Settings</h1>
        <div className="flex items-center gap-2">
          <Select value={selectedLocation} onValueChange={setSelectedLocation}>
            <SelectTrigger className="w-full sm:w-60 h-9">
              <div className="flex items-center gap-2 text-sm">
                {selectedLocation === "global" ? (
                  <Globe className="w-3.5 h-3.5 text-muted-foreground" />
                ) : (
                  <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                )}
                <SelectValue />
              </div>
            </SelectTrigger>
            <SelectContent>
              {locationOptions.map((loc) => (
                <SelectItem key={loc.id} value={loc.id}>
                  <span className="flex items-center gap-2">
                    {loc.id === "global" ? <Globe className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                    {loc.name}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {isLocationOverride && (
            <Button size="sm" variant="outline" onClick={handleResetToGlobal} className="text-xs whitespace-nowrap">
              Reset to Global
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="general" className="space-y-4">
        <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
          <TabsList className="w-max sm:w-auto">
            <TabsTrigger value="general" className="text-xs sm:text-sm">General</TabsTrigger>
            <TabsTrigger value="shift-rules" className="text-xs sm:text-sm">Shifts</TabsTrigger>
            <TabsTrigger value="team-rules" className="text-xs sm:text-sm">Rules</TabsTrigger>
            <TabsTrigger value="availability-priority" className="text-xs sm:text-sm">Availability</TabsTrigger>
            <TabsTrigger value="staff-roster" className="text-xs sm:text-sm">Roster</TabsTrigger>
            <TabsTrigger value="coverage" className="text-xs sm:text-sm">Coverage</TabsTrigger>
          </TabsList>
        </div>

        {/* General Settings */}
        <TabsContent value="general" className="space-y-4">
          <GeneralSettingsTab />
        </TabsContent>

        {/* Availability Priority Configuration */}
        <TabsContent value="availability-priority" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="w-4 h-4 text-secondary" />
                Availability Acceptance Priority
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-xs text-muted-foreground">
                Control the order in which providers can view and submit availability for each month.
              </p>

              <div>
                <Label className="text-sm font-medium mb-2 block">Priority Mode</Label>
                <Select value={availPriorityMode} onValueChange={(v) => setAvailPriorityMode(v as any)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">Open (Everyone at once)</SelectItem>
                    <SelectItem value="seniority">By Seniority (most senior first)</SelectItem>
                    <SelectItem value="ft-then-pt">Full-Time first, then Part-Time</SelectItem>
                    <SelectItem value="custom">Custom Order (admin sets)</SelectItem>
                    <SelectItem value="turns">Turns (round-robin)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {availPriorityMode === "seniority" && (
                <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground mb-1">Seniority-Based</p>
                  <p className="text-xs">Providers pick in order of seniority (highest first). Each provider's availability window opens after the previous provider submits.</p>
                </div>
              )}

              {availPriorityMode === "ft-then-pt" && (
                <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground mb-1">Full-Time → Part-Time</p>
                  <p className="text-xs">All full-time providers submit first. Once all FT submissions are in, part-time providers are notified to submit.</p>
                </div>
              )}

              {availPriorityMode === "turns" && (
                <div className="space-y-3">
                  <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                    <p className="font-medium text-foreground mb-1">Turn-Based Scheduling</p>
                    <p className="text-xs">Providers take turns picking availability in a round-robin order. No one can pick until it's their turn. Order rotates each month.</p>
                  </div>
                  <div>
                    <Label className="text-sm mb-1.5 block">Turn Order Basis</Label>
                    <Select value={turnOrderBasis} onValueChange={(v) => setTurnOrderBasis(v as any)}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="seniority">By Seniority</SelectItem>
                        <SelectItem value="ft-then-pt">FT first, then PT</SelectItem>
                        <SelectItem value="custom">Admin-set custom order</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <ToggleField
                    label="Rotate Starting Position"
                    description="Shift who picks first each month so it stays fair"
                    checked={rotateTurns}
                    onChange={setRotateTurns}
                  />
                </div>
              )}

              {availPriorityMode === "custom" && (
                <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground mb-1">Custom Order</p>
                  <p className="text-xs">Drag providers into your preferred order in the Staff Roster tab. The order there will determine availability submission priority.</p>
                </div>
              )}

              {availPriorityMode === "open" && (
                <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
                  <p className="font-medium text-foreground mb-1">Open Access</p>
                  <p className="text-xs">All providers can submit availability simultaneously. No priority ordering applied.</p>
                </div>
              )}

              <div className="pt-2">
                <Button onClick={async () => {
                  if (isDemo) {
                    toast({ title: "Availability Settings Saved", description: `Priority mode: ${availPriorityMode}` });
                    return;
                  }
                  try {
                    await saveMutation.mutateAsync({
                      configType: "avail_priority",
                      config: { mode: availPriorityMode, turnOrderBasis, rotateTurns },
                    });
                    toast({ title: "Availability Settings Saved", description: `Priority mode: ${availPriorityMode}` });
                  } catch (err: any) {
                    toast({ title: "Error", description: err?.message || "Failed to save.", variant: "destructive" });
                  }
                }} className="gap-2">
                  <Save className="w-4 h-4" />Save Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>


        {/* Shift Rules — the new main content */}
        <TabsContent value="shift-rules" className="space-y-5">

          {/* Employment Type Rules */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4" />
              By Employment Type
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <ShiftRulesCard
                title="Full-Time Rules"
                icon={<Users className="w-4 h-4 text-primary" />}
                badge="≥36 hrs/wk"
                rules={currentRules.fullTime}
                onChange={(r) => updateRules("fullTime", r)}
              />
              <ShiftRulesCard
                title="Part-Time Rules"
                icon={<Users className="w-4 h-4 text-secondary" />}
                badge="<36 hrs/wk"
                rules={currentRules.partTime}
                onChange={(r) => updateRules("partTime", r)}
              />
            </div>
          </div>

          {/* Provider Type Rules */}
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
              <Stethoscope className="w-4 h-4" />
              By Provider Type
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <ProviderRulesCard
                title="MD Rules"
                icon={<ShieldCheck className="w-4 h-4 text-primary" />}
                badge="Physicians"
                rules={currentRules.md}
                onChange={(r) => updateRules("md", r)}
              />
              <ProviderRulesCard
                title="PA / NP Rules"
                icon={<Stethoscope className="w-4 h-4 text-secondary" />}
                badge="Mid-Levels"
                rules={currentRules.paNp}
                onChange={(r) => updateRules("paNp", r)}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSave} className="gap-2">
              <Save className="w-4 h-4" />
              Save Rules
            </Button>
          </div>
        </TabsContent>

        {/* Team Rules */}
        <TabsContent value="team-rules" className="space-y-5">
          <Card>
            <CardContent className="pt-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <ScrollText className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Custom Team Rules</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Define the unwritten rules your team follows. Active rules are automatically injected into the AI scheduling prompt and can display as badges on the schedule.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Prompt Preview */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                AI Prompt Preview
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/50 rounded-lg border border-border p-3 font-mono text-xs text-muted-foreground whitespace-pre-wrap">
                {teamRules.filter((r) => r.active).length === 0 ? (
                  <span className="italic">No active rules — the AI will use default scheduling logic</span>
                ) : (
                  <>
                    <span className="text-foreground font-semibold">CUSTOM TEAM RULES (enforce these when generating the schedule):</span>
                    {"\n"}
                    {teamRules
                      .filter((r) => r.active)
                      .map((r) => `- ${r.name}: ${r.description}`)
                      .join("\n")}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Rule List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <ScrollText className="w-4 h-4" />
                Rules ({teamRules.length}/20)
              </h2>
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 text-xs"
                onClick={() => setShowAddRule(!showAddRule)}
                disabled={teamRules.length >= 20}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Rule
              </Button>
            </div>

            {/* Add Rule Form */}
            {showAddRule && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}>
                <Card className="border-primary/30 bg-primary/5">
                  <CardContent className="pt-5 space-y-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Rule Name</Label>
                      <Input
                        placeholder="e.g. First Out — Pre-Call Day"
                        value={newRuleName}
                        onChange={(e) => setNewRuleName(e.target.value)}
                        maxLength={80}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Description (plain language)</Label>
                      <Textarea
                        placeholder="Describe the rule so the AI knows exactly what to do…"
                        value={newRuleDesc}
                        onChange={(e) => setNewRuleDesc(e.target.value)}
                        className="min-h-[80px] resize-none"
                        maxLength={500}
                      />
                    </div>
                    <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/30">
                      <div>
                        <Label className="text-sm">Show Badge on Schedule</Label>
                        <p className="text-[11px] text-muted-foreground">Display a visible annotation on affected provider cells</p>
                      </div>
                      <Switch checked={newRuleSchedule} onCheckedChange={setNewRuleSchedule} />
                    </div>
                    {newRuleSchedule && (
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Badge Label</Label>
                          <Input
                            placeholder="e.g. First Out"
                            value={newRuleBadge}
                            onChange={(e) => setNewRuleBadge(e.target.value)}
                            maxLength={20}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Badge Color</Label>
                          <Select value={newRuleBadgeColor} onValueChange={(v) => setNewRuleBadgeColor(v as TeamRule["badgeColor"])}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="amber">🟡 Amber</SelectItem>
                              <SelectItem value="sky">🔵 Sky</SelectItem>
                              <SelectItem value="rose">🔴 Rose</SelectItem>
                              <SelectItem value="emerald">🟢 Emerald</SelectItem>
                              <SelectItem value="violet">🟣 Violet</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => setShowAddRule(false)}>Cancel</Button>
                      <Button size="sm" onClick={addRule} disabled={!newRuleName.trim() || !newRuleDesc.trim()}>Add Rule</Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* Existing Rules */}
            {teamRules.map((rule) => (
              <Card
                key={rule.id}
                className={cn(
                  "transition-colors",
                  rule.active ? "border-border" : "border-border/50 opacity-60"
                )}
              >
                <CardContent className="pt-4 pb-3">
                  <div className="flex items-start gap-3">
                    <Switch
                      checked={rule.active}
                      onCheckedChange={() => toggleRule(rule.id)}
                      className="mt-0.5 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold">{rule.name}</span>
                        {rule.active && rule.appliesToSchedule && rule.badgeLabel && (
                          <span className={cn(
                            "text-[10px] font-bold px-1.5 py-0.5 rounded-full",
                            rule.badgeColor === "amber" && "bg-amber-500/15 text-amber-700 dark:text-amber-400",
                            rule.badgeColor === "sky" && "bg-sky-500/15 text-sky-700 dark:text-sky-400",
                            rule.badgeColor === "rose" && "bg-rose-500/15 text-rose-700 dark:text-rose-400",
                            rule.badgeColor === "emerald" && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
                            rule.badgeColor === "violet" && "bg-violet-500/15 text-violet-700 dark:text-violet-400",
                          )}>
                            {rule.badgeLabel}
                          </span>
                        )}
                        {rule.appliesToSchedule && (
                          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                            {rule.active ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                            Visible on schedule
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{rule.description}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                      onClick={() => deleteRule(rule.id)}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex justify-end">
            <Button onClick={handleSaveRules} className="gap-2">
              <Save className="w-4 h-4" />
              Save Team Rules
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="incentives" className="space-y-4">
          {/* Global Premium Override */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-primary" />
                  Global Rate Premium
                </CardTitle>
                <Switch checked={globalPremiumEnabled} onCheckedChange={setGlobalPremiumEnabled} />
              </div>
            </CardHeader>
            {globalPremiumEnabled && (
              <CardContent>
                <p className="text-xs text-muted-foreground mb-4">
                  Apply a blanket premium across all open shifts to boost pickup rates
                </p>
                <div className="flex items-center gap-4">
                  <Slider
                    value={[globalPremium]}
                    onValueChange={([v]) => setGlobalPremium(v)}
                    max={100}
                    step={5}
                    className="flex-1"
                  />
                  <div className="flex items-center gap-1 min-w-[4rem] justify-end">
                    <span className="text-lg font-bold text-primary">+{globalPremium}%</span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {globalPremium === 0
                    ? "No global premium applied"
                    : `All open shifts pay ${globalPremium}% above base rate`}
                </p>
              </CardContent>
            )}
          </Card>

          {/* Per-Shift Premiums */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-secondary" />
                  Per-Shift Premiums
                </CardTitle>
                <Badge variant="outline" className="text-xs">
                  {premiums.filter((p) => p.enabled).length} active
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground mb-2">
                Set percentage-based rate premiums for specific shift types to incentivize coverage
              </p>
              {premiums.map((p, i) => (
                <div
                  key={p.shiftName}
                  className={cn(
                    "p-4 rounded-lg border transition-colors",
                    p.enabled ? "border-primary/30 bg-primary/5" : "border-border/50 bg-muted/20"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={p.enabled}
                        onCheckedChange={(v) => updatePremium(i, "enabled", v)}
                      />
                      <span className="text-sm font-semibold">{p.shiftName}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Percent className="w-3.5 h-3.5 text-muted-foreground" />
                      <span className={cn("text-sm font-bold", p.enabled ? "text-primary" : "text-muted-foreground")}>
                        +{p.premium}%
                      </span>
                    </div>
                  </div>
                  {p.enabled && (
                    <div className="flex items-center gap-4 mt-3">
                      <Slider
                        value={[p.premium]}
                        onValueChange={([v]) => updatePremium(i, "premium", v)}
                        max={100}
                        step={5}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        value={p.premium}
                        onChange={(e) => updatePremium(i, "premium", Math.min(100, Math.max(0, Number(e.target.value))))}
                        className="w-20 text-center h-9"
                        min={0}
                        max={100}
                      />
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Summary */}
          <Card>
            <CardContent className="pt-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent/50 flex items-center justify-center shrink-0">
                  <DollarSign className="w-5 h-5 text-accent-foreground" />
                </div>
                <div className="text-sm">
                  <p className="font-semibold mb-1">Premium Stacking</p>
                  <p className="text-muted-foreground text-xs">
                    Per-shift premiums stack with the global premium. For example, a Weekend shift with +25% and a global +10% would pay +35% above base rate.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button onClick={handleSavePremiums} className="gap-2">
              <Save className="w-4 h-4" />
              Save Premiums
            </Button>
          </div>
        </TabsContent>

        {/* Clinic Info */}
        <TabsContent value="clinic-info">
          <ClinicInfoTab />
        </TabsContent>

        {/* Shift Definitions */}
        <TabsContent value="shift-defs">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Shift Definitions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  { name: "Morning", time: "8:00 AM – 4:00 PM", hours: 8 },
                  { name: "Mid", time: "12:00 PM – 12:00 AM", hours: 12 },
                  { name: "Evening", time: "4:00 PM – 12:00 AM", hours: 8 },
                ].map((shift) => (
                  <div key={shift.name} className="flex items-center justify-between py-3 border-b border-border/50 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{shift.name}</p>
                      <p className="text-xs text-muted-foreground">{shift.time}</p>
                    </div>
                    <Badge variant="outline" className="text-xs">{shift.hours}h</Badge>
                  </div>
                ))}
              </div>
              <Button variant="outline" className="w-full mt-4">Edit Shifts</Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Coverage */}
        <TabsContent value="coverage">
          <CoverageTab selectedLocation={selectedLocation} />
        </TabsContent>

        {/* Staff Roster Tab */}
        <TabsContent value="staff-roster" className="space-y-4">
          <StaffRosterSettingsTab />
        </TabsContent>
      </Tabs>
    </motion.div>
  );
};

/** Staff Roster sub-tab inside Settings — shows staff with location tagging */
const StaffRosterSettingsTab = () => {
  const { toast } = useToast();
  const { data: staffMembers = [], isLoading } = useStaffMembers();
  const planLimits = usePlanLimits();
  const queryClient = useQueryClient();
  const userIds = staffMembers.map((m) => m.userId ?? null);
  const { data: profileMap } = useStaffProfiles(userIds);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLocations, setEditLocations] = useState<string[]>([]);
  const [newLoc, setNewLoc] = useState("");
  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [editRate, setEditRate] = useState("");

  const filtered = staffMembers.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase())
  );

  const startEditing = (member: any) => {
    setEditingId(member.id);
    setEditLocations(member.locations || []);
    setNewLoc("");
  };

  const addLocation = () => {
    const loc = newLoc.trim();
    if (!loc || editLocations.includes(loc)) return;

    // Check location limit
    const allLocations = new Set<string>();
    staffMembers.forEach((m) => {
      (m.locations || []).forEach((l) => allLocations.add(l));
    });
    allLocations.add(loc);
    if (allLocations.size > planLimits.planLocations) {
      toast({
        title: "Location limit reached",
        description: `Your ${planLimits.tier} plan includes ${planLimits.planLocations} location(s). Upgrade or purchase an add-on to use more.`,
        variant: "destructive",
      });
      return;
    }

    setEditLocations([...editLocations, loc]);
    setNewLoc("");
  };

  const removeLocation = (loc: string) => {
    setEditLocations(editLocations.filter((l) => l !== loc));
  };

  const saveLocations = async (memberId: string) => {
    const { error } = await supabase
      .from("staff_members")
      .update({ locations: editLocations } as any)
      .eq("id", memberId);

    if (error) {
      toast({ title: "Error", description: "Failed to save locations.", variant: "destructive" });
    } else {
      toast({ title: "Locations Updated" });
      queryClient.invalidateQueries({ queryKey: ["staff-members"] });
    }
    setEditingId(null);
  };

  const startEditingRate = (member: any) => {
    setEditingRateId(member.id);
    setEditRate(member.hourly_rate?.toString() || "");
  };

  const saveRate = async (memberId: string) => {
    const rate = parseFloat(editRate);
    if (isNaN(rate) || rate < 0) {
      toast({ title: "Invalid rate", description: "Please enter a valid hourly rate.", variant: "destructive" });
      return;
    }
    const { error } = await supabase
      .from("staff_members")
      .update({ hourly_rate: rate } as any)
      .eq("id", memberId);
    if (error) {
      toast({ title: "Error", description: "Failed to save hourly rate.", variant: "destructive" });
    } else {
      toast({ title: "Hourly Rate Updated" });
      queryClient.invalidateQueries({ queryKey: ["staff-members"] });
    }
    setEditingRateId(null);
  };

  // Collect all known locations for suggestions
  const allKnownLocations = Array.from(
    new Set(staffMembers.flatMap((m) => m.locations || []))
  ).concat(locationOptions.filter((l) => l.id !== "global").map((l) => l.name));
  const uniqueKnown = Array.from(new Set(allKnownLocations));

  return (
    <div className="space-y-4">
      {/* Usage summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-secondary" />
                <span className="text-sm font-medium">Licenses</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {planLimits.usedLicenses} / {planLimits.planLicenses >= 999 ? "∞" : planLimits.planLicenses}
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  planLimits.availableLicenses <= 1 ? "bg-destructive" : "bg-secondary"
                )}
                style={{ width: `${Math.min(100, (planLimits.usedLicenses / planLimits.planLicenses) * 100)}%` }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              {planLimits.availableLicenses} seat{planLimits.availableLicenses !== 1 ? "s" : ""} available
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-secondary" />
                <span className="text-sm font-medium">Locations</span>
              </div>
              <span className="text-xs text-muted-foreground">
                {planLimits.usedLocations} / {planLimits.planLocations >= 999 ? "∞" : planLimits.planLocations}
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  planLimits.availableLocations <= 0 ? "bg-destructive" : "bg-secondary"
                )}
                style={{ width: `${Math.min(100, (planLimits.usedLocations / planLimits.planLocations) * 100)}%` }}
              />
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">
              {planLimits.availableLocations} location{planLimits.availableLocations !== 1 ? "s" : ""} available
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search staff..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {/* Staff list */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading staff...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">No staff found.</div>
          ) : (
            <div className="divide-y divide-border/50">
              {filtered.map((member) => {
                const profile = member.userId ? profileMap?.get(member.userId) : null;
                const isEditing = editingId === member.id;

                return (
                  <div key={member.id} className="p-4 space-y-2">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8 shrink-0">
                        {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={member.name} />}
                        <AvatarFallback className="text-xs font-semibold bg-muted">{member.initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium truncate">{member.name}</span>
                          <Badge variant="outline" className="text-[10px]">{member.role}</Badge>
                          <Badge variant="secondary" className="text-[10px]">{member.type}</Badge>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                          {(member.locations || []).length > 0 ? (
                            (member.locations || []).map((loc) => (
                              <Badge key={loc} variant="outline" className="text-[10px] gap-1">
                                <MapPin className="w-2.5 h-2.5" />{loc}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-[10px] text-muted-foreground italic">No locations assigned</span>
                          )}
                        </div>
                      </div>
                      {/* Hourly rate */}
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {editingRateId === member.id ? (
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-muted-foreground">$</span>
                            <Input
                              type="number"
                              value={editRate}
                              onChange={(e) => setEditRate(e.target.value)}
                              onKeyDown={(e) => e.key === "Enter" && saveRate(member.id)}
                              className="h-7 w-16 text-xs text-right"
                              min={0}
                              step={0.5}
                              autoFocus
                            />
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => saveRate(member.id)}>
                              <Check className="w-3 h-3 text-secondary" />
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0" onClick={() => setEditingRateId(null)}>
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        ) : (
                          <button
                            onClick={() => startEditingRate(member)}
                            className={cn(
                              "text-xs font-semibold px-2 py-1 rounded-md border transition-colors",
                              (member as any).hourly_rate
                                ? "text-foreground border-border hover:border-secondary"
                                : "text-muted-foreground border-dashed border-border hover:border-secondary italic"
                            )}
                          >
                            {(member as any).hourly_rate ? `$${(member as any).hourly_rate}/hr` : "Set rate"}
                          </button>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant={isEditing ? "secondary" : "outline"}
                        className="text-xs gap-1 shrink-0"
                        onClick={() => isEditing ? setEditingId(null) : startEditing(member)}
                      >
                        <MapPin className="w-3 h-3" />
                        {isEditing ? "Cancel" : "Edit Locations"}
                      </Button>
                    </div>

                    {/* Inline location editor */}
                    <AnimatePresence>
                      {isEditing && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="rounded-lg border bg-muted/20 p-3 space-y-2">
                            <div className="flex flex-wrap gap-1.5">
                              {editLocations.map((loc) => (
                                <Badge key={loc} variant="default" className="gap-1 text-xs">
                                  <MapPin className="w-2.5 h-2.5" />{loc}
                                  <button onClick={() => removeLocation(loc)} className="ml-0.5 hover:text-destructive">
                                    <X className="w-3 h-3" />
                                  </button>
                                </Badge>
                              ))}
                              {editLocations.length === 0 && (
                                <span className="text-xs text-muted-foreground">No locations — add one below</span>
                              )}
                            </div>
                            <div className="flex gap-2">
                              <Input
                                value={newLoc}
                                onChange={(e) => setNewLoc(e.target.value)}
                                onKeyDown={(e) => e.key === "Enter" && addLocation()}
                                placeholder="Type location name..."
                                className="h-8 text-xs flex-1"
                                list={`loc-suggestions-${member.id}`}
                              />
                              <datalist id={`loc-suggestions-${member.id}`}>
                                {uniqueKnown.filter((l) => !editLocations.includes(l)).map((l) => (
                                  <option key={l} value={l} />
                                ))}
                              </datalist>
                              <Button size="sm" variant="outline" className="h-8 text-xs gap-1" onClick={addLocation}>
                                <Plus className="w-3 h-3" />Add
                              </Button>
                            </div>
                            <div className="flex justify-end">
                              <Button size="sm" className="h-8 text-xs gap-1" onClick={() => saveLocations(member.id)}>
                                <Check className="w-3 h-3" />Save
                              </Button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

/** Clinic Info tab with location management + PLG gate */
const ClinicInfoTab = () => {
  const { toast } = useToast();
  const planLimits = usePlanLimits();
  const { data: staffMembers = [] } = useStaffMembers();
  const [showUpgrade, setShowUpgrade] = useState(false);

  // Derive current locations from staff
  const allLocations = new Set<string>();
  staffMembers.forEach((m) => {
    (m.locations || []).forEach((l: string) => allLocations.add(l));
  });
  const locationList = Array.from(allLocations);

  const handleAddLocation = () => {
    if (!planLimits.canAddLocation) {
      setShowUpgrade(true);
      return;
    }
    toast({ title: "Add Location", description: "Tag a staff member with a new location name in the Staff Roster tab to register it." });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Clinic Info</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="clinic-name">Clinic Name</Label>
            <Input id="clinic-name" defaultValue="Chandler Urgent Care" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <Input id="address" defaultValue="3000 S Alma School Rd, Chandler, AZ 85248" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="timezone">Timezone</Label>
            <Input id="timezone" defaultValue="America/Phoenix" disabled />
          </div>
          <Button>Save Changes</Button>
        </CardContent>
      </Card>

      {/* Locations Card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <MapPin className="w-5 h-5 text-secondary" />
              Locations
            </CardTitle>
            <Badge variant="outline" className="text-xs">
              {locationList.length} / {planLimits.planLocations} used
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {locationList.length === 0 ? (
            <p className="text-sm text-muted-foreground">No locations tagged yet. Add locations by tagging staff in the Staff Roster tab.</p>
          ) : (
            <div className="space-y-2">
              {locationList.map((loc) => (
                <div key={loc} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{loc}</span>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {staffMembers.filter((m) => (m.locations || []).includes(loc)).length} staff
                  </Badge>
                </div>
              ))}
            </div>
          )}

          {/* Usage bar */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Location usage</span>
              <span>{locationList.length} of {planLimits.planLocations}</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  locationList.length >= planLimits.planLocations ? "bg-destructive" : "bg-primary"
                )}
                style={{ width: `${Math.min(100, (locationList.length / planLimits.planLocations) * 100)}%` }}
              />
            </div>
          </div>

          <Button
            variant={planLimits.canAddLocation ? "default" : "outline"}
            className="w-full gap-2"
            onClick={handleAddLocation}
          >
            {planLimits.canAddLocation ? (
              <>
                <Plus className="w-4 h-4" />
                Add Location
              </>
            ) : (
              <>
                <MapPin className="w-4 h-4" />
                Add Location — Upgrade Required
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Upgrade Dialog */}
      {showUpgrade && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-destructive" />
              <h3 className="font-semibold">Location Limit Reached</h3>
            </div>
            <p className="text-sm text-muted-foreground">
              Your <span className="font-medium capitalize">{planLimits.tier}</span> plan includes {planLimits.planLocations} location(s). Add more for $198/mo each.
            </p>
            <ul className="text-xs text-muted-foreground space-y-1.5 ml-1">
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-primary" /> Separate scheduling per site</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-primary" /> Location-specific shift rules</li>
              <li className="flex items-center gap-2"><Check className="w-3.5 h-3.5 text-primary" /> Per-location analytics</li>
            </ul>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowUpgrade(false)}>Cancel</Button>
              <Button size="sm" className="gap-1" onClick={() => { setShowUpgrade(false); window.open(stripePaymentLinks.add_location, "_blank"); }}>
                Continue to Checkout
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

/** Coverage Rules tab — per-location minimum staffing, persisted to clinic_config */
type CoverageMap = Record<string, { shift: string; min: number }[]>;

const defaultCoverageShifts = [
  { shift: "Morning", min: 3 },
  { shift: "Mid", min: 2 },
  { shift: "Evening", min: 2 },
];

const CoverageTab = ({ selectedLocation }: { selectedLocation: string }) => {
  const { toast } = useToast();
  const { isDemo } = useAuth();
  const { data: savedCoverage, isLoading } = useCoverageConfig();
  const saveMutation = useSaveClinicConfig();

  // Map the parent's location id to a display key
  const locKey = selectedLocation === "global" ? "Global (All Locations)" : (locationOptions.find(l => l.id === selectedLocation)?.name || selectedLocation);

  // Local state seeded from DB
  const [coverageMap, setCoverageMap] = useState<CoverageMap>({
    "Global (All Locations)": defaultCoverageShifts.map((s) => ({ ...s })),
  });
  const [seeded, setSeeded] = useState(false);

  useEffect(() => {
    if (savedCoverage && Object.keys(savedCoverage).length > 0 && !seeded) {
      setCoverageMap(savedCoverage);
      setSeeded(true);
    }
  }, [savedCoverage, seeded]);

  const currentCoverage = coverageMap[locKey] || coverageMap["Global (All Locations)"];
  const isOverride = locKey !== "Global (All Locations)" && !!coverageMap[locKey];

  const updateMin = (shiftName: string, value: number) => {
    const base = coverageMap[locKey] || coverageMap["Global (All Locations)"].map((s) => ({ ...s }));
    const updated = base.map((s) => (s.shift === shiftName ? { ...s, min: Math.max(0, value) } : s));
    setCoverageMap((prev) => ({ ...prev, [locKey]: updated }));
  };

  const resetToGlobal = () => {
    setCoverageMap((prev) => {
      const next = { ...prev };
      delete next[locKey];
      return next;
    });
    toast({ title: "Reset to Global", description: "Location override removed." });
  };

  const handleSave = async () => {
    if (isDemo) {
      toast({ title: "Coverage Saved", description: `Coverage rules for ${locKey} updated.` });
      return;
    }
    try {
      await saveMutation.mutateAsync({ configType: "coverage" as any, config: coverageMap });
      toast({ title: "Coverage Saved", description: `Coverage rules for ${locKey} updated.` });
    } catch (err: any) {
      toast({ title: "Error", description: err?.message || "Failed to save.", variant: "destructive" });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Coverage Rules</CardTitle>
      </CardHeader>
      <CardContent>
        {isOverride && (
          <div className="flex items-center gap-2 mb-4 px-3 py-2 rounded-lg bg-accent/30 text-xs text-accent-foreground">
            <MapPin className="w-3.5 h-3.5" />
            <span>Location override active — differs from global defaults.</span>
            <Button variant="ghost" size="sm" className="ml-auto h-7 text-xs" onClick={resetToGlobal}>
              Reset to Global
            </Button>
          </div>
        )}

        <p className="text-sm text-muted-foreground mb-4">
          Minimum number of staff required per shift per day
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {currentCoverage.map((rule) => (
            <div key={rule.shift} className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
              <span className="text-sm font-medium">{rule.shift}</span>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  value={rule.min}
                  onChange={(e) => updateMin(rule.shift, Number(e.target.value))}
                  className="w-16 text-center h-9"
                  min={0}
                />
                <span className="text-xs text-muted-foreground">staff</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end mt-4">
          <Button onClick={handleSave} className="gap-2">
            <Save className="w-4 h-4" />
            Save Rules
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

/** General settings tab — clinic identity, deadlines, reminders, locations */
const GeneralSettingsTab = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [clinicName] = useState("ShiftMD Clinic");
  const [deadlineDay, setDeadlineDay] = useState("25");
  const [autoReminders, setAutoReminders] = useState(true);
  const [locations, setLocations] = useState([
    { id: "loc-1", name: "Chandler Urgent Care", address: "4825 W Chandler Blvd" },
    { id: "loc-2", name: "Gilbert Urgent Care", address: "1501 N Gilbert Rd" },
    { id: "loc-3", name: "Scottsdale Urgent Care", address: "7301 E Indian School Rd" },
  ]);
  const [newLocName, setNewLocName] = useState("");
  const [newLocAddress, setNewLocAddress] = useState("");

  const handleAddLocation = () => {
    if (!newLocName.trim() || !newLocAddress.trim()) return;
    setLocations((prev) => [
      ...prev,
      { id: `loc-${Date.now()}`, name: newLocName.trim(), address: newLocAddress.trim() },
    ]);
    setNewLocName("");
    setNewLocAddress("");
    toast({ title: "Location Added" });
  };

  const handleRemoveLocation = (id: string) => {
    setLocations((prev) => prev.filter((l) => l.id !== id));
    toast({ title: "Location Removed" });
  };

  const handleSave = () => {
    toast({ title: "Settings Saved", description: "Deadline and reminder preferences updated." });
  };

  return (
    <div className="space-y-4">
      {/* Getting Started Checklist */}
      <GettingStartedChecklist onOpenGenerate={() => navigate("/dashboard")} onOpenPublish={() => navigate("/dashboard")} />

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="w-4 h-4 text-secondary" />
            Clinic
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-1.5">
            <Label className="text-sm">Clinic Name</Label>
            <Input value={clinicName} disabled className="bg-muted" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="w-4 h-4 text-secondary" />
            Availability Deadline
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label className="text-sm">Submission Deadline (Day of Month)</Label>
            <Select value={deadlineDay} onValueChange={setDeadlineDay}>
              <SelectTrigger className="max-w-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 28 }, (_, i) => (
                  <SelectItem key={i + 1} value={String(i + 1)}>
                    {i + 1}{["st", "nd", "rd"][i] || "th"} of each month
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/30 transition-colors">
            <div>
              <Label className="text-sm font-medium">Auto-Reminders</Label>
              <p className="text-xs text-muted-foreground mt-0.5">
                Automatically remind staff who haven't submitted
              </p>
            </div>
            <Switch checked={autoReminders} onCheckedChange={setAutoReminders} />
          </div>

          <div className="flex justify-end pt-2">
            <Button onClick={handleSave} className="gap-2">
              <Save className="w-4 h-4" />Save
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="w-4 h-4 text-secondary" />
              Locations
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            {locations.map((loc) => (
              <div key={loc.id} className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:bg-muted/30 transition-colors group">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <MapPin className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{loc.name}</p>
                    <p className="text-xs text-muted-foreground">{loc.address}</p>
                  </div>
                </div>
                <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleRemoveLocation(loc.id)}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1 space-y-1.5">
              <Label className="text-xs">Name</Label>
              <Input placeholder="Location name" value={newLocName} onChange={(e) => setNewLocName(e.target.value)} />
            </div>
            <div className="flex-1 space-y-1.5">
              <Label className="text-xs">Address</Label>
              <Input placeholder="Address" value={newLocAddress} onChange={(e) => setNewLocAddress(e.target.value)} />
            </div>
            <Button size="sm" onClick={handleAddLocation} disabled={!newLocName.trim() || !newLocAddress.trim()} className="gap-1.5">
              <Plus className="w-3.5 h-3.5" />Add
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ClinicSettings;
