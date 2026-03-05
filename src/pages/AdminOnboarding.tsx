import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2, Clock, Shield, CalendarDays, BookOpen, UserPlus, Rocket,
  Check, Plus, Trash2, ChevronRight, ChevronLeft, Stethoscope, Upload,
  Sun, Sunset, Moon, Phone, ToggleLeft, Loader2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Role } from "@/lib/mockData";

// ── Types ──
interface ShiftConfig {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  color: "amber" | "sky" | "indigo" | "rose";
  isOnCall: boolean;
}

interface CoverageRule {
  shiftId: string;
  shiftName: string;
  weekdayMin: number;
  weekendMin: number;
}

interface InvitedProvider {
  id: string;
  name: string;
  email: string;
  role: Role;
}

interface OnboardingState {
  currentStep: number;
  clinic: { name: string; city: string; state: string; locations: string; phone: string; logo: string | null };
  shifts: ShiftConfig[];
  coverage: CoverageRule[];
  payPeriod: { cadence: string; startDate: string };
  rules: string[];
  providers: InvitedProvider[];
  requireProfileComplete: boolean;
}

const STORAGE_KEY = "shiftmd_admin_onboarding";

const defaultShifts: ShiftConfig[] = [
  { id: "s1", name: "Morning", startTime: "06:00", endTime: "14:00", color: "amber", isOnCall: false },
  { id: "s2", name: "Mid", startTime: "10:00", endTime: "18:00", color: "sky", isOnCall: false },
  { id: "s3", name: "Evening", startTime: "14:00", endTime: "22:00", color: "indigo", isOnCall: false },
  { id: "s4", name: "On-Call", startTime: "22:00", endTime: "06:00", color: "rose", isOnCall: true },
];

const shiftColorStyles: Record<string, string> = {
  amber: "bg-shift-morning/20 text-amber-700 border-amber-300",
  sky: "bg-shift-mid/20 text-sky-700 border-sky-300",
  indigo: "bg-shift-evening/20 text-indigo-700 border-indigo-300",
  rose: "bg-shift-oncall/20 text-rose-700 border-rose-300",
};

const shiftColorDot: Record<string, string> = {
  amber: "bg-shift-morning",
  sky: "bg-shift-mid",
  indigo: "bg-shift-evening",
  rose: "bg-shift-oncall",
};

const roleColorDot: Record<Role, string> = {
  MD: "bg-role-md",
  PA: "bg-role-pa",
  NP: "bg-role-np",
  MA: "bg-role-ma",
  "Front Desk": "bg-role-frontdesk",
};

const steps = [
  { label: "Clinic Profile", icon: Building2 },
  { label: "Shifts", icon: Clock },
  { label: "Coverage Rules", icon: Shield },
  { label: "Pay Periods", icon: CalendarDays },
  { label: "Team Rules", icon: BookOpen },
  { label: "Invite Providers", icon: UserPlus },
  { label: "Review & Launch", icon: Rocket },
];

const getInitialState = (): OnboardingState => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return {
    currentStep: 0,
    clinic: { name: "", city: "", state: "", locations: "1", phone: "", logo: null },
    shifts: defaultShifts,
    coverage: defaultShifts.map((s) => ({ shiftId: s.id, shiftName: s.name, weekdayMin: s.isOnCall ? 1 : 2, weekendMin: 1 })),
    payPeriod: { cadence: "biweekly", startDate: "" },
    rules: [],
    providers: [],
    requireProfileComplete: true,
  };
};

const AdminOnboarding = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [state, setState] = useState<OnboardingState>(getInitialState);
  const [launching, setLaunching] = useState(false);
  const step = state.currentStep;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const update = (patch: Partial<OnboardingState>) => setState((s) => ({ ...s, ...patch }));
  const next = () => update({ currentStep: Math.min(step + 1, 6) });
  const prev = () => update({ currentStep: Math.max(step - 1, 0) });

  // ── Step validity ──
  const canProceed = (() => {
    switch (step) {
      case 0: return state.clinic.name.trim() && state.clinic.city.trim() && state.clinic.state.trim();
      case 1: return state.shifts.length >= 1;
      case 2: return true;
      case 3: return !!state.payPeriod.cadence;
      case 4: return true;
      case 5: return true;
      case 6: return true;
      default: return false;
    }
  })();

  const handleLaunch = async () => {
    if (!user) {
      toast({ title: "Not signed in", description: "Please sign in first.", variant: "destructive" });
      return;
    }
    setLaunching(true);
    try {
      // 1. Create organization
      const { data: org, error: orgError } = await supabase
        .from("organizations")
        .insert({ name: state.clinic.name.trim() })
        .select("id")
        .single();
      if (orgError || !org) throw orgError || new Error("Failed to create organization");

      const orgId = org.id;

      // 2. Assign current user as admin
      const { error: roleError } = await supabase
        .from("user_roles")
        .insert({ user_id: user.id, organization_id: orgId, role: "admin" });
      if (roleError) throw roleError;

      // 3. Create admin's own staff record
      const adminInitials = user.email?.substring(0, 2).toUpperCase() || "AD";
      await supabase.from("staff_members").insert({
        name: user.user_metadata?.display_name || user.email || "Admin",
        email: user.email || "",
        initials: adminInitials,
        organization_id: orgId,
        role: "MD",
        user_id: user.id,
      });

      // 4. Create staff records for invited providers
      if (state.providers.length > 0) {
        const staffRows = state.providers.map((p) => ({
          name: p.name,
          email: p.email,
          initials: p.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 3),
          organization_id: orgId,
          role: p.role,
        }));
        await supabase.from("staff_members").insert(staffRows);
      }

      // 5. Save clinic config (shifts, coverage, pay periods)
      const configRows = [
        { organization_id: orgId, config_type: "shifts", config: JSON.stringify(state.shifts) },
        { organization_id: orgId, config_type: "coverage", config: JSON.stringify(state.coverage) },
        { organization_id: orgId, config_type: "pay_period", config: JSON.stringify(state.payPeriod) },
        { organization_id: orgId, config_type: "clinic_info", config: JSON.stringify(state.clinic) },
      ];
      await (supabase as any).from("clinic_config").insert(configRows);

      // 6. Save team rules
      if (state.rules.length > 0) {
        const ruleRows = state.rules.map((r, i) => ({
          organization_id: orgId,
          name: `Rule ${i + 1}`,
          description: r,
          active: true,
          applies_to_schedule: true,
          sort_order: i,
        }));
        await (supabase as any).from("team_rules").insert(ruleRows);
      }

      localStorage.removeItem(STORAGE_KEY);
      toast({ title: "Clinic launched!", description: `${state.clinic.name} is ready to go.` });
      navigate("/");
    } catch (err: any) {
      console.error("Launch failed:", err);
      toast({ title: "Launch failed", description: err?.message || "Something went wrong.", variant: "destructive" });
    } finally {
      setLaunching(false);
    }
  };

  // ── Render step content ──
  const renderStep = () => {
    switch (step) {
      case 0: return <ClinicStep clinic={state.clinic} onChange={(clinic) => update({ clinic })} />;
      case 1: return <ShiftsStep shifts={state.shifts} onChange={(shifts) => {
        const coverage = shifts.map((s) => {
          const existing = state.coverage.find((c) => c.shiftId === s.id);
          return existing ? { ...existing, shiftName: s.name } : { shiftId: s.id, shiftName: s.name, weekdayMin: s.isOnCall ? 1 : 2, weekendMin: 1 };
        });
        update({ shifts, coverage });
      }} />;
      case 2: return <CoverageStep coverage={state.coverage} onChange={(coverage) => update({ coverage })} />;
      case 3: return <PayPeriodStep config={state.payPeriod} onChange={(payPeriod) => update({ payPeriod })} />;
      case 4: return <RulesStep rules={state.rules} onChange={(rules) => update({ rules })} />;
      case 5: return <InviteStep providers={state.providers} requireProfile={state.requireProfileComplete} onChangeProviders={(providers) => update({ providers })} onChangeRequire={(requireProfileComplete) => update({ requireProfileComplete })} />;
      case 6: return <ReviewStep state={state} onLaunch={handleLaunch} launching={launching} />;
      default: return null;
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left sidebar — progress */}
      <aside className="hidden md:flex flex-col w-72 bg-sidebar p-6 text-sidebar-foreground">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-9 h-9 rounded-lg bg-sidebar-primary flex items-center justify-center">
            <Stethoscope className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-sidebar-primary-foreground">ShiftMD</h1>
            <p className="text-[10px] text-sidebar-foreground/50">Clinic Setup</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {steps.map((s, i) => {
            const done = i < step;
            const active = i === step;
            return (
              <button
                key={i}
                onClick={() => i <= step && update({ currentStep: i })}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left",
                  active && "bg-sidebar-accent text-sidebar-primary-foreground",
                  done && !active && "text-sidebar-foreground/70 hover:bg-sidebar-accent/50",
                  !done && !active && "text-sidebar-foreground/30 cursor-default"
                )}
              >
                <div className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0",
                  active && "bg-sidebar-primary text-sidebar-primary-foreground",
                  done && "bg-sidebar-primary/30 text-sidebar-primary",
                  !done && !active && "bg-sidebar-muted text-sidebar-foreground/30"
                )}>
                  {done ? <Check className="w-3.5 h-3.5" /> : i + 1}
                </div>
                {s.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto pt-4 border-t border-sidebar-border">
          <div className="flex items-center gap-2 text-xs text-sidebar-foreground/40">
            <div className="h-1.5 flex-1 rounded-full bg-sidebar-muted overflow-hidden">
              <div className="h-full bg-sidebar-primary transition-all" style={{ width: `${((step + 1) / 7) * 100}%` }} />
            </div>
            <span>{step + 1}/7</span>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 flex flex-col min-h-screen bg-background">
        {/* Mobile header */}
        <div className="md:hidden flex items-center gap-3 p-4 border-b border-border bg-card">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Stethoscope className="w-4 h-4 text-primary-foreground" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-bold">Step {step + 1} of 7</p>
            <p className="text-xs text-muted-foreground">{steps[step].label}</p>
          </div>
          <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-secondary transition-all" style={{ width: `${((step + 1) / 7) * 100}%` }} />
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6 md:p-10 lg:p-14">
          <div className="max-w-2xl mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                {renderStep()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Footer nav */}
        {step < 6 && (
          <div className="border-t border-border bg-card p-4 md:p-6 flex items-center justify-between">
            <Button variant="ghost" onClick={prev} disabled={step === 0} className="gap-1.5">
              <ChevronLeft className="w-4 h-4" /> Back
            </Button>
            <Button onClick={next} disabled={!canProceed} className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-1.5">
              {step === 4 ? "Skip or Continue" : "Continue"} <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </main>
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 1: Clinic Profile
// ═══════════════════════════════════════════
const ClinicStep = ({ clinic, onChange }: { clinic: OnboardingState["clinic"]; onChange: (c: OnboardingState["clinic"]) => void }) => {
  const set = (k: keyof typeof clinic, v: string) => onChange({ ...clinic, [k]: v });
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Set up your clinic</h2>
        <p className="text-muted-foreground mt-1">Tell us about your practice so we can configure ShiftMD for your team.</p>
      </div>
      <div className="space-y-4">
        <div>
          <Label>Clinic Name *</Label>
          <Input value={clinic.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Valley Urgent Care" className="mt-1.5" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>City *</Label>
            <Input value={clinic.city} onChange={(e) => set("city", e.target.value)} placeholder="e.g. Austin" className="mt-1.5" />
          </div>
          <div>
            <Label>State *</Label>
            <Input value={clinic.state} onChange={(e) => set("state", e.target.value)} placeholder="e.g. TX" className="mt-1.5" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Number of Locations</Label>
            <Input type="number" min={1} value={clinic.locations} onChange={(e) => set("locations", e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label>Phone Number</Label>
            <Input value={clinic.phone} onChange={(e) => set("phone", e.target.value)} placeholder="(555) 123-4567" className="mt-1.5" />
          </div>
        </div>
        <div>
          <Label>Clinic Logo (optional)</Label>
          <div className="mt-1.5 border-2 border-dashed border-border rounded-[var(--radius)] p-8 text-center cursor-pointer hover:border-secondary/50 transition-colors">
            <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
            <p className="text-sm text-muted-foreground">Click to upload or drag and drop</p>
            <p className="text-xs text-muted-foreground/60 mt-1">PNG, JPG up to 2MB</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 2: Shifts
// ═══════════════════════════════════════════
const ShiftsStep = ({ shifts, onChange }: { shifts: ShiftConfig[]; onChange: (s: ShiftConfig[]) => void }) => {
  const addShift = () => {
    const colors: ShiftConfig["color"][] = ["amber", "sky", "indigo", "rose"];
    onChange([...shifts, {
      id: `s-${Date.now()}`,
      name: "",
      startTime: "08:00",
      endTime: "16:00",
      color: colors[shifts.length % colors.length],
      isOnCall: false,
    }]);
  };
  const remove = (id: string) => onChange(shifts.filter((s) => s.id !== id));
  const update = (id: string, patch: Partial<ShiftConfig>) => onChange(shifts.map((s) => s.id === id ? { ...s, ...patch } : s));

  const shiftIcon = (color: string) => {
    if (color === "amber") return Sun;
    if (color === "sky") return Sunset;
    if (color === "indigo") return Moon;
    return Phone;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Configure your shifts</h2>
        <p className="text-muted-foreground mt-1">Define the shift types your clinic uses. You need at least one.</p>
      </div>
      <div className="space-y-3">
        {shifts.map((s) => {
          const Icon = shiftIcon(s.color);
          return (
            <Card key={s.id} className={cn("border", shiftColorStyles[s.color])}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center shrink-0 mt-1", shiftColorDot[s.color], "text-white")}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-3">
                      <Input value={s.name} onChange={(e) => update(s.id, { name: e.target.value })} placeholder="Shift name" className="flex-1 bg-background" />
                      {shifts.length > 1 && (
                        <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground hover:text-destructive" onClick={() => remove(s.id)}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <Label className="text-xs">Start</Label>
                        <Input type="time" value={s.startTime} onChange={(e) => update(s.id, { startTime: e.target.value })} className="mt-1 bg-background" />
                      </div>
                      <div>
                        <Label className="text-xs">End</Label>
                        <Input type="time" value={s.endTime} onChange={(e) => update(s.id, { endTime: e.target.value })} className="mt-1 bg-background" />
                      </div>
                      <div>
                        <Label className="text-xs">Color</Label>
                        <Select value={s.color} onValueChange={(v) => update(s.id, { color: v as ShiftConfig["color"] })}>
                          <SelectTrigger className="mt-1 bg-background"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="amber">🟡 Amber</SelectItem>
                            <SelectItem value="sky">🔵 Sky</SelectItem>
                            <SelectItem value="indigo">🟣 Indigo</SelectItem>
                            <SelectItem value="rose">🔴 Rose</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch checked={s.isOnCall} onCheckedChange={(v) => update(s.id, { isOnCall: v })} />
                      <Label className="text-xs text-muted-foreground">On-call shift (overnight span)</Label>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
      {shifts.length < 8 && (
        <Button variant="outline" className="gap-1.5" onClick={addShift}>
          <Plus className="w-4 h-4" /> Add Shift
        </Button>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 3: Coverage Rules
// ═══════════════════════════════════════════
const CoverageStep = ({ coverage, onChange }: { coverage: CoverageRule[]; onChange: (c: CoverageRule[]) => void }) => {
  const update = (shiftId: string, patch: Partial<CoverageRule>) =>
    onChange(coverage.map((c) => c.shiftId === shiftId ? { ...c, ...patch } : c));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Coverage rules</h2>
        <p className="text-muted-foreground mt-1">Set the minimum providers needed per shift. The AI will flag gaps below these thresholds.</p>
      </div>
      <div className="space-y-4">
        {coverage.map((c) => (
          <Card key={c.shiftId}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold">{c.shiftName}</h3>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Weekday minimum</Label>
                  <Input type="number" min={0} max={20} value={c.weekdayMin} onChange={(e) => update(c.shiftId, { weekdayMin: +e.target.value })} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Weekend minimum</Label>
                  <Input type="number" min={0} max={20} value={c.weekendMin} onChange={(e) => update(c.shiftId, { weekendMin: +e.target.value })} className="mt-1" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 4: Pay Period
// ═══════════════════════════════════════════
const PayPeriodStep = ({ config, onChange }: { config: OnboardingState["payPeriod"]; onChange: (c: OnboardingState["payPeriod"]) => void }) => {
  const cadences = [
    { value: "weekly", label: "Weekly", desc: "Every 7 days" },
    { value: "biweekly", label: "Bi-weekly", desc: "Every 14 days" },
    { value: "semimonthly", label: "Semi-monthly", desc: "1st & 15th" },
    { value: "custom", label: "Custom", desc: "Enter working days" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Pay period setup</h2>
        <p className="text-muted-foreground mt-1">This drives calendar row shading and reporting.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {cadences.map((c) => (
          <button
            key={c.value}
            onClick={() => onChange({ ...config, cadence: c.value })}
            className={cn(
              "p-4 rounded-[var(--radius)] border-2 text-left transition-all",
              config.cadence === c.value
                ? "border-secondary bg-secondary/5"
                : "border-border hover:border-muted-foreground/30"
            )}
          >
            <p className="font-semibold text-sm">{c.label}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{c.desc}</p>
          </button>
        ))}
      </div>
      <div>
        <Label>Current pay period start date</Label>
        <Input type="date" value={config.startDate} onChange={(e) => onChange({ ...config, startDate: e.target.value })} className="mt-1.5 max-w-xs" />
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 5: Team Rules (optional)
// ═══════════════════════════════════════════
const RulesStep = ({ rules, onChange }: { rules: string[]; onChange: (r: string[]) => void }) => {
  const [input, setInput] = useState("");

  const add = () => {
    if (input.trim() && rules.length < 20) {
      onChange([...rules, input.trim()]);
      setInput("");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Custom team rules</h2>
        <p className="text-muted-foreground mt-1">
          These "unwritten rules" will be enforced by the AI when generating schedules. You can skip this and add rules later in Settings.
        </p>
      </div>
      <div className="space-y-3">
        <div className="flex gap-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder='e.g. "Provider on call the next day is first out"'
            className="min-h-[60px]"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); add(); } }}
          />
          <Button onClick={add} disabled={!input.trim() || rules.length >= 20} className="bg-secondary text-secondary-foreground shrink-0 self-end">
            Add
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{rules.length}/20 rules</p>
      </div>
      {rules.length > 0 && (
        <div className="space-y-2">
          {rules.map((r, i) => (
            <div key={i} className="flex items-start gap-2 p-3 rounded-[var(--radius)] bg-muted/50 border border-border">
              <BookOpen className="w-4 h-4 text-secondary mt-0.5 shrink-0" />
              <p className="text-sm flex-1">{r}</p>
              <Button variant="ghost" size="icon" className="h-6 w-6 shrink-0 text-muted-foreground hover:text-destructive" onClick={() => onChange(rules.filter((_, j) => j !== i))}>
                <Trash2 className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
      )}
      {rules.length === 0 && (
        <div className="p-4 rounded-[var(--radius)] bg-muted/30 border border-dashed border-border text-center">
          <p className="text-sm text-muted-foreground">Example rules:</p>
          <div className="mt-2 space-y-1 text-xs text-muted-foreground/80">
            <p>"Provider on call the next day is first out"</p>
            <p>"No provider works more than 3 days in a row"</p>
            <p>"No morning shift after overnight call"</p>
          </div>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 6: Invite Providers
// ═══════════════════════════════════════════
const InviteStep = ({ providers, requireProfile, onChangeProviders, onChangeRequire }: {
  providers: InvitedProvider[];
  requireProfile: boolean;
  onChangeProviders: (p: InvitedProvider[]) => void;
  onChangeRequire: (v: boolean) => void;
}) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>("MD");

  const add = () => {
    if (name.trim() && email.trim()) {
      onChangeProviders([...providers, { id: `p-${Date.now()}`, name: name.trim(), email: email.trim(), role }]);
      setName("");
      setEmail("");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Invite your providers</h2>
        <p className="text-muted-foreground mt-1">Add your team members. Invitations will be sent once you complete setup.</p>
      </div>

      <div className="flex items-center gap-3 p-3 rounded-[var(--radius)] bg-muted/50 border border-border">
        <Switch checked={requireProfile} onCheckedChange={onChangeRequire} />
        <div>
          <p className="text-sm font-medium">Require providers to complete their profile</p>
          <p className="text-xs text-muted-foreground">Before they can be added to schedules</p>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" className="flex-1 min-w-[120px]" />
        <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="flex-1 min-w-[160px]" />
        <Select value={role} onValueChange={(v) => setRole(v as Role)}>
          <SelectTrigger className="w-[130px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(["MD", "PA", "NP", "MA", "Front Desk"] as Role[]).map((r) => (
              <SelectItem key={r} value={r}>
                <span className="flex items-center gap-2">
                  <span className={cn("w-2.5 h-2.5 rounded-full", roleColorDot[r])} />
                  {r}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={add} disabled={!name.trim() || !email.trim()} className="bg-secondary text-secondary-foreground shrink-0">
          <Plus className="w-4 h-4" />
        </Button>
      </div>

      {providers.length > 0 && (
        <div className="space-y-2">
          {providers.map((p) => (
            <div key={p.id} className="flex items-center gap-3 p-3 rounded-[var(--radius)] bg-card border border-border">
              <span className={cn("w-3 h-3 rounded-full shrink-0", roleColorDot[p.role])} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{p.name}</p>
                <p className="text-xs text-muted-foreground truncate">{p.email}</p>
              </div>
              <Badge variant="outline" className="text-xs">{p.role}</Badge>
              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive"
                onClick={() => onChangeProviders(providers.filter((x) => x.id !== p.id))}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">{providers.length} provider{providers.length !== 1 ? "s" : ""} to invite</p>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 7: Review & Launch
// ═══════════════════════════════════════════
const ReviewStep = ({ state, onLaunch, launching }: { state: OnboardingState; onLaunch: () => void; launching?: boolean }) => {
  const items = [
    { label: "Clinic", value: state.clinic.name || "—", sub: `${state.clinic.city}, ${state.clinic.state}` },
    { label: "Shifts configured", value: String(state.shifts.length) },
    { label: "Coverage rules", value: `${state.coverage.length} shift${state.coverage.length !== 1 ? "s" : ""} configured` },
    { label: "Pay period", value: state.payPeriod.cadence || "—" },
    { label: "Custom rules", value: String(state.rules.length) },
    { label: "Providers invited", value: String(state.providers.length) },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Review & launch</h2>
        <p className="text-muted-foreground mt-1">Everything looks good? Let's get your clinic up and running.</p>
      </div>
      <Card>
        <CardContent className="p-0 divide-y divide-border">
          {items.map((item) => (
            <div key={item.label} className="flex items-center justify-between p-4">
              <div>
                <p className="text-sm font-medium">{item.label}</p>
                {item.sub && <p className="text-xs text-muted-foreground">{item.sub}</p>}
              </div>
              <p className="text-sm font-semibold">{item.value}</p>
            </div>
          ))}
        </CardContent>
      </Card>
      <Button size="lg" className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2 text-base" onClick={onLaunch} disabled={launching}>
        {launching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Rocket className="w-5 h-5" />} {launching ? "Launching…" : "Launch my clinic →"}
      </Button>
    </div>
  );
};

export default AdminOnboarding;
