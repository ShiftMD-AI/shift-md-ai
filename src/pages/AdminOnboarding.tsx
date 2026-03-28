import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence, Reorder } from "framer-motion";
import {
  Upload, FileSpreadsheet, Check, ChevronRight, ChevronLeft, ChevronDown, Stethoscope,
  GripVertical, UserPlus, CalendarClock, Sparkles, Loader2, Rocket,
  X, Users, ArrowUpDown, Trash2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { parseScheduleCSV, type ParsedPerson, type ParsedScheduleResult } from "@/lib/csvScheduleParser";
import { roleLabelMap, type Role } from "@/lib/mockData";
import { useOnboardingEvents } from "@/hooks/useOnboardingEvents";

// ── Types ──
interface OnboardingState {
  currentStep: number;
  csvResult: ParsedScheduleResult | null;
  people: ParsedPerson[];
  orderedPeople: ParsedPerson[];
  availabilityDueDate: string;
  clinicName: string;
  adminRole: Role;
}

const STORAGE_KEY = "shiftmd_admin_onboarding_v2";

const steps = [
  { label: "Setup", icon: Users },
  { label: "Launch", icon: Rocket },
];

const roleColors: Record<string, string> = {
  MD: "bg-role-md",
  PA: "bg-role-pa",
  NP: "bg-role-np",
  MA: "bg-role-ma",
  "Front Desk": "bg-role-frontdesk",
  Unknown: "bg-muted-foreground",
};

const getInitialState = (): OnboardingState => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return {
    currentStep: 0,
    csvResult: null,
    people: [],
    orderedPeople: [],
    availabilityDueDate: "",
    clinicName: "",
    adminRole: "MD",
  };
};

const AdminOnboarding = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { trackEvent } = useOnboardingEvents();
  const [state, setState] = useState<OnboardingState>(getInitialState);
  const [launching, setLaunching] = useState(false);
  const step = state.currentStep;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  // Track onboarding start
  useEffect(() => {
    trackEvent("onboarding_started");
  }, [trackEvent]);

  const update = (patch: Partial<OnboardingState>) => setState((s) => ({ ...s, ...patch }));
  const next = () => update({ currentStep: Math.min(step + 1, 1) });
  const prev = () => update({ currentStep: Math.max(step - 1, 0) });

  const canProceed = (() => {
    switch (step) {
      case 0: return !!state.clinicName.trim();
      case 1: return true;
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
      const clinicName = state.clinicName.trim() || "My Clinic";

      // 1. Create organization
      const { data: org, error: orgError } = await supabase
        .from("organizations")
        .insert({ name: clinicName })
        .select("id")
        .single();
      if (orgError || !org) throw orgError || new Error("Failed to create organization");
      const orgId = org.id;

      // 2. Assign current user as admin
      await supabase.from("user_roles").insert({ user_id: user.id, organization_id: orgId, role: "admin" });

      // 3. Create admin's staff record
      const adminInitials = user.email?.substring(0, 2).toUpperCase() || "AD";
      const { data: adminStaff } = await supabase.from("staff_members").insert({
        name: user.user_metadata?.display_name || user.email || "Admin",
        email: user.email || "",
        initials: adminInitials,
        organization_id: orgId,
        role: state.adminRole || "MD",
        user_id: user.id,
        employment_type: "FT",
        monthly_hours: 160,
      }).select("id").single();

      // 4. Create staff records for selected people
      const selected = state.orderedPeople.filter((p) => p.selected);
      const staffIdMap = new Map<string, string>(); // name lowercase → staff_member.id
      if (adminStaff) {
        staffIdMap.set((user.user_metadata?.display_name || user.email || "admin").toLowerCase(), adminStaff.id);
      }

      if (selected.length > 0) {
        const staffRows = selected.map((p, i) => ({
          name: p.name,
          email: `${p.name.toLowerCase().replace(/[^a-z]/g, ".")}@pending.invite`,
          initials: p.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 3),
          organization_id: orgId,
          role: p.role === "Unknown" ? "MD" : p.role,
          seniority: i + 1,
          locations: p.locations.length > 0 ? p.locations : undefined,
          employment_type: p.employmentType || "FT",
          monthly_hours: p.employmentType === "PT" ? 80 : 160,
        }));
        const { data: insertedStaff } = await supabase.from("staff_members").insert(staffRows).select("id, name");
        if (insertedStaff) {
          for (const s of insertedStaff) {
            staffIdMap.set(s.name.toLowerCase(), s.id);
          }
        }
      }

      // 5. Import schedule assignments from CSV (if available)
      const csvShifts = state.csvResult?.shifts || [];
      if (csvShifts.length > 0 && staffIdMap.size > 0) {
        const scheduleRows: any[] = [];
        for (const entry of csvShifts) {
          const staffId = staffIdMap.get(entry.personName);
          if (!staffId) continue; // person wasn't selected or name didn't match
          scheduleRows.push({
            organization_id: orgId,
            staff_member_id: staffId,
            month: entry.month,
            year: entry.year,
            day: entry.day,
            shift: entry.shift,
            is_draft: true,
          });
        }
        if (scheduleRows.length > 0) {
          // Insert in batches of 500
          for (let i = 0; i < scheduleRows.length; i += 500) {
            await supabase.from("schedule_assignments").insert(scheduleRows.slice(i, i + 500));
          }
        }
      }

      localStorage.removeItem(STORAGE_KEY);
      const shiftCount = csvShifts.length;

      // Track onboarding completion for email sequence triggers
      trackEvent("onboarding_completed", { clinic_name: clinicName, staff_count: selected.length });
      if (selected.length > 0) {
        trackEvent("first_staff_added", { count: selected.length });
      }

      toast({
        title: "Setup complete!",
        description: shiftCount > 0
          ? `${clinicName} is ready. ${shiftCount} shift assignments imported.`
          : `${clinicName} is ready.`,
      });
      navigate("/dashboard");
    } catch (err: any) {
      console.error("Launch failed:", err);
      toast({ title: "Setup failed", description: err?.message || "Something went wrong.", variant: "destructive" });
    } finally {
      setLaunching(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="space-y-8">
            <ImportStep
              csvResult={state.csvResult}
              clinicName={state.clinicName}
              adminRole={state.adminRole}
              onImport={(result) => {
                const people = result.people;
                update({ csvResult: result, people, orderedPeople: [...people] });
              }}
              onClinicName={(clinicName) => update({ clinicName })}
              onAdminRole={(adminRole) => update({ adminRole })}
            />
            <ReviewInviteStep
              people={state.people}
              locations={state.csvResult?.locations || []}
              onChange={(people) => update({ people, orderedPeople: people.filter((p) => p.selected) })}
            />
          </div>
        );
      case 1:
        return <GenerateStep onLaunch={handleLaunch} launching={launching} state={state} />;
      default:
        return null;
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
            <p className="text-[10px] text-sidebar-foreground/50">Getting Started</p>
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
              <div className="h-full bg-sidebar-primary transition-all" style={{ width: `${((step + 1) / 2) * 100}%` }} />
            </div>
            <span>{step + 1}/2</span>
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
            <p className="text-sm font-bold">Step {step + 1} of 2</p>
            <p className="text-xs text-muted-foreground">{steps[step].label}</p>
          </div>
          <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-secondary transition-all" style={{ width: `${((step + 1) / 2) * 100}%` }} />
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
        {step < 1 && (
          <div className="border-t border-border bg-card p-4 md:p-6 flex items-center justify-between">
            <Button variant="ghost" onClick={prev} disabled={step === 0} className="gap-1.5">
              <ChevronLeft className="w-4 h-4" /> Back
            </Button>
            <Button onClick={next} disabled={!canProceed} className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-1.5">
              {step === 0 && !state.csvResult ? "Skip Import" : "Continue"} <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </main>
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 1: Import Schedule (CSV)
// ═══════════════════════════════════════════
const ImportStep = ({
  csvResult,
  clinicName,
  adminRole,
  onImport,
  onClinicName,
  onAdminRole,
}: {
  csvResult: ParsedScheduleResult | null;
  clinicName: string;
  adminRole: Role;
  onImport: (result: ParsedScheduleResult) => void;
  onClinicName: (name: string) => void;
  onAdminRole: (role: Role) => void;
}) => {
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      setParsing(true);
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const result = parseScheduleCSV(text);
        onImport(result);
        setParsing(false);
      };
      reader.readAsText(file);
    },
    [onImport]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file && (file.name.endsWith(".csv") || file.type === "text/csv")) handleFile(file);
    },
    [handleFile]
  );

  const [showCsvImport, setShowCsvImport] = useState(!!csvResult);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Welcome to ShiftMD!</h2>
        <p className="text-muted-foreground mt-1">
          Let's get your clinic set up. Enter your clinic name and we'll have you scheduling in minutes.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label>Clinic Name *</Label>
          <Input
            value={clinicName}
            onChange={(e) => onClinicName(e.target.value)}
            placeholder="e.g. Valley Urgent Care"
            className="mt-1.5"
          />
        </div>
        <div>
          <Label>Your Role</Label>
          <Select value={adminRole} onValueChange={(v) => onAdminRole(v as Role)}>
            <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              {(["MD", "PA", "NP", "MA", "Front Desk"] as Role[]).map((r) => (
                <SelectItem key={r} value={r}>{roleLabelMap[r]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Sample schedule preview */}
      <Card className="border-secondary/20 bg-secondary/5 overflow-hidden">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-secondary" />
            <p className="text-sm font-semibold">Here's what your schedule will look like</p>
          </div>
          <div className="grid grid-cols-5 gap-1.5 text-[10px]">
            {["Mon", "Tue", "Wed", "Thu", "Fri"].map((day) => (
              <div key={day} className="text-center font-semibold text-muted-foreground">{day}</div>
            ))}
            {[
              { name: "Dr. Smith", color: "bg-role-md" },
              { name: "J. Doe, PA", color: "bg-role-pa" },
              { name: "K. Lee, NP", color: "bg-role-np" },
            ].map((person) => (
              ["Morning", "Mid", "Morning", "Evening", "Morning"].map((shift, i) => (
                <div
                  key={`${person.name}-${i}`}
                  className={cn(
                    "rounded px-1.5 py-1 text-center truncate",
                    i % 3 === 0 ? "bg-shift-morning/20 text-shift-morning" :
                    i % 3 === 1 ? "bg-shift-mid/20 text-shift-mid" :
                    "bg-shift-evening/20 text-shift-evening"
                  )}
                >
                  {shift}
                </div>
              ))
            ))}
          </div>
          <p className="text-xs text-muted-foreground">AI generates optimized schedules based on your team's availability and preferences.</p>
        </CardContent>
      </Card>

      {/* CSV Import — collapsible secondary option */}
      {!csvResult && (
        <button
          type="button"
          onClick={() => setShowCsvImport(!showCsvImport)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Have an existing schedule? Import from CSV</span>
          <ChevronDown className={cn("w-4 h-4 transition-transform", !showCsvImport && "-rotate-90")} />
        </button>
      )}

      {(showCsvImport || csvResult) && (
        <div>
          {!csvResult && (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => fileRef.current?.click()}
                className={cn(
                  "border-2 border-dashed rounded-[var(--radius)] p-6 text-center cursor-pointer transition-colors",
                  dragging ? "border-secondary bg-secondary/5" : "border-border hover:border-secondary/50"
                )}
              >
                {parsing ? (
                  <>
                    <Loader2 className="w-8 h-8 mx-auto text-secondary mb-2 animate-spin" />
                    <p className="text-sm font-medium">Parsing your schedule...</p>
                  </>
                ) : (
                  <>
                    <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                    <p className="text-sm font-medium">Drop your CSV file here or click to browse</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      We'll auto-detect provider names, roles, and locations
                    </p>
                  </>
                )}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFile(file);
                }}
              />
            </>
          )}

          {csvResult && (
            <Card className="border-secondary/30 bg-secondary/5">
              <CardContent className="p-4 space-y-2">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-secondary" />
                  <p className="text-sm font-semibold text-secondary">Schedule imported successfully</p>
                </div>
                <div className="grid grid-cols-4 gap-3 text-xs text-muted-foreground">
                  <div>
                    <span className="font-semibold text-foreground text-lg">{csvResult.people.length}</span>
                    <br />people
                  </div>
                  <div>
                    <span className="font-semibold text-foreground text-lg">{csvResult.shifts.length}</span>
                    <br />shifts
                  </div>
                  <div>
                    <span className="font-semibold text-foreground text-lg">{csvResult.locations.length}</span>
                    <br />locations
                  </div>
                  <div>
                    <span className="font-semibold text-foreground text-lg">{csvResult.rowCount}</span>
                    <br />rows
                  </div>
                </div>
                {csvResult.shifts.length > 0 && csvResult.detectedMonth && (
                  <p className="text-xs text-secondary font-medium">
                    Schedule data found for {["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][csvResult.detectedMonth - 1]} {csvResult.detectedYear} — will be imported automatically
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 2: Review & Invite
// ═══════════════════════════════════════════
const ReviewInviteStep = ({
  people,
  locations,
  onChange,
}: {
  people: ParsedPerson[];
  locations: string[];
  onChange: (people: ParsedPerson[]) => void;
}) => {
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<Role>("MD");

  const toggle = (id: string) => onChange(people.map((p) => (p.id === id ? { ...p, selected: !p.selected } : p)));
  const updateRole = (id: string, role: ParsedPerson["role"]) => onChange(people.map((p) => (p.id === id ? { ...p, role } : p)));
  const remove = (id: string) => onChange(people.filter((p) => p.id !== id));

  const addManual = () => {
    if (!newName.trim()) return;
    onChange([
      ...people,
      { id: `manual-${Date.now()}`, name: newName.trim(), role: newRole, locations: [], selected: true },
    ]);
    setNewName("");
  };

  const selectedCount = people.filter((p) => p.selected).length;

  if (people.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Add your team</h2>
          <p className="text-muted-foreground mt-1">
            Add the people you schedule. You can always add more later.
          </p>
        </div>
        <Card className="border-dashed">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <UserPlus className="w-4 h-4" />
              <span className="font-medium">Add a team member</span>
            </div>
            <div className="flex gap-2">
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Jane Smith" className="flex-1" onKeyDown={(e) => e.key === "Enter" && addManual()} />
              <Select value={newRole} onValueChange={(v) => setNewRole(v as Role)}>
                <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["MD", "PA", "NP", "MA", "Front Desk"] as Role[]).map((r) => (
                    <SelectItem key={r} value={r}>{roleLabelMap[r]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={addManual} disabled={!newName.trim()} className="bg-secondary text-secondary-foreground">
                Add
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Tip: You can skip this step and add team members from the Staff page after setup.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Review your team</h2>
        <p className="text-muted-foreground mt-1">
          We found {people.length} people in your schedule. Select who you'd like to invite to ShiftMD.
        </p>
      </div>

      {locations.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <span className="text-xs text-muted-foreground mr-1">Locations:</span>
          {locations.map((l) => (
            <Badge key={l} variant="outline" className="text-xs">{l}</Badge>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{selectedCount} of {people.length} selected</p>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={() => onChange(people.map((p) => ({ ...p, selected: true })))}>
            Select all
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onChange(people.map((p) => ({ ...p, selected: false })))}>
            Deselect all
          </Button>
        </div>
      </div>

      <div className="space-y-1.5 max-h-[400px] overflow-y-auto">
        {people.map((p) => (
          <PersonRow key={p.id} person={p} onToggle={() => toggle(p.id)} onRoleChange={(r) => updateRole(p.id, r)} onRemove={() => remove(p.id)} />
        ))}
      </div>

      {/* Add manually */}
      <div className="flex gap-2 pt-2 border-t border-border">
        <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Add another person..." className="flex-1" onKeyDown={(e) => e.key === "Enter" && addManual()} />
        <Select value={newRole} onValueChange={(v) => setNewRole(v as Role)}>
          <SelectTrigger className="w-[120px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            {(["MD", "PA", "NP", "MA", "Front Desk"] as Role[]).map((r) => (
              <SelectItem key={r} value={r}>{roleLabelMap[r]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button onClick={addManual} disabled={!newName.trim()} className="bg-secondary text-secondary-foreground shrink-0">
          Add
        </Button>
      </div>
    </div>
  );
};

const PersonRow = ({
  person,
  onToggle,
  onRoleChange,
  onRemove,
}: {
  person: ParsedPerson;
  onToggle: () => void;
  onRoleChange: (role: ParsedPerson["role"]) => void;
  onRemove: () => void;
}) => (
  <div className={cn(
    "flex items-center gap-3 p-3 rounded-[var(--radius)] border transition-colors",
    person.selected ? "bg-card border-border" : "bg-muted/30 border-transparent opacity-60"
  )}>
    <Switch checked={person.selected} onCheckedChange={onToggle} />
    <span className={cn("w-2.5 h-2.5 rounded-full shrink-0", roleColors[person.role])} />
    <div className="flex-1 min-w-0">
      <p className="text-sm font-medium truncate">{person.name}</p>
      {person.locations.length > 0 && (
        <p className="text-xs text-muted-foreground truncate">{person.locations.join(", ")}</p>
      )}
    </div>
    <Select value={person.role} onValueChange={(v) => onRoleChange(v as ParsedPerson["role"])}>
      <SelectTrigger className="w-[110px] h-8 text-xs"><SelectValue /></SelectTrigger>
      <SelectContent>
        {(["MD", "PA", "NP", "MA", "Front Desk", "Unknown"] as ParsedPerson["role"][]).map((r) => (
          <SelectItem key={r} value={r}>{r === "Unknown" ? "Unknown" : roleLabelMap[r as Role]}</SelectItem>
        ))}
      </SelectContent>
    </Select>
    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0 text-muted-foreground hover:text-destructive" onClick={onRemove}>
      <Trash2 className="w-3.5 h-3.5" />
    </Button>
  </div>
);

// ═══════════════════════════════════════════
// Step 3: Prioritization Order
// ═══════════════════════════════════════════
const PriorityStep = ({
  people,
  onChange,
}: {
  people: ParsedPerson[];
  onChange: (people: ParsedPerson[]) => void;
}) => {
  const providers = people.filter((p) => ["MD", "PA", "NP"].includes(p.role));
  const staff = people.filter((p) => !["MD", "PA", "NP"].includes(p.role));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Set priority order</h2>
        <p className="text-muted-foreground mt-1">
          Drag to reorder. Higher priority members get scheduling preference for availability submissions and shift assignments.
        </p>
      </div>

      {providers.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
            <Users className="w-4 h-4 text-secondary" /> Providers ({providers.length})
          </h3>
          <Reorder.Group
            axis="y"
            values={providers}
            onReorder={(newOrder) => {
              onChange([...newOrder, ...staff]);
            }}
            className="space-y-1.5"
          >
            {providers.map((p, i) => (
              <Reorder.Item key={p.id} value={p}>
                <div className="flex items-center gap-3 p-3 rounded-[var(--radius)] bg-card border border-border cursor-grab active:cursor-grabbing">
                  <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-xs font-bold text-muted-foreground w-6">{i + 1}</span>
                  <span className={cn("w-2.5 h-2.5 rounded-full shrink-0", roleColors[p.role])} />
                  <p className="text-sm font-medium flex-1 truncate">{p.name}</p>
                  <Badge variant="outline" className="text-xs">{p.role}</Badge>
                </div>
              </Reorder.Item>
            ))}
          </Reorder.Group>
        </div>
      )}

      {staff.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold mb-2 flex items-center gap-2">
            <Users className="w-4 h-4 text-muted-foreground" /> Staff ({staff.length})
          </h3>
          <Reorder.Group
            axis="y"
            values={staff}
            onReorder={(newOrder) => {
              onChange([...providers, ...newOrder]);
            }}
            className="space-y-1.5"
          >
            {staff.map((p, i) => (
              <Reorder.Item key={p.id} value={p}>
                <div className="flex items-center gap-3 p-3 rounded-[var(--radius)] bg-card border border-border cursor-grab active:cursor-grabbing">
                  <GripVertical className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="text-xs font-bold text-muted-foreground w-6">{i + 1}</span>
                  <span className={cn("w-2.5 h-2.5 rounded-full shrink-0", roleColors[p.role])} />
                  <p className="text-sm font-medium flex-1 truncate">{p.name}</p>
                  <Badge variant="outline" className="text-xs">{p.role}</Badge>
                </div>
              </Reorder.Item>
            ))}
          </Reorder.Group>
        </div>
      )}

      {providers.length === 0 && staff.length === 0 && (
        <div className="p-8 text-center rounded-[var(--radius)] bg-muted/30 border border-dashed border-border">
          <p className="text-sm text-muted-foreground">No team members selected. Go back to add people first.</p>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 4: Request Availability
// ═══════════════════════════════════════════
const AvailabilityStep = ({
  dueDate,
  peopleCount,
  onChange,
}: {
  dueDate: string;
  peopleCount: number;
  onChange: (date: string) => void;
}) => {
  // Default due date: 2 weeks from now
  const defaultDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Request availability</h2>
        <p className="text-muted-foreground mt-1">
          Set a deadline for your team to submit their availability preferences. {peopleCount > 0 ? `${peopleCount} team member${peopleCount !== 1 ? "s" : ""} will be prompted.` : ""}
        </p>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
              <CalendarClock className="w-6 h-6 text-secondary" />
            </div>
            <div className="flex-1 space-y-3">
              <div>
                <Label className="text-base font-semibold">Submission deadline</Label>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Team members will receive a notification to submit their availability by this date.
                </p>
              </div>
              <Input
                type="date"
                value={dueDate || defaultDate}
                onChange={(e) => onChange(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                className="max-w-xs"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="p-4 rounded-[var(--radius)] bg-muted/30 border border-dashed border-border">
        <p className="text-sm text-muted-foreground">
          💡 <strong>What happens next:</strong> Once team members are invited and submit their availability, you can use AI to generate an optimized schedule.
        </p>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════
// Step 5: Generate Schedule (Final)
// ═══════════════════════════════════════════
const GenerateStep = ({
  onLaunch,
  launching,
  state,
}: {
  onLaunch: () => void;
  launching: boolean;
  state: OnboardingState;
}) => {
  const selectedCount = state.orderedPeople.filter((p) => p.selected).length || state.people.filter((p) => p.selected).length;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">You're all set!</h2>
        <p className="text-muted-foreground mt-1">
          Launch your clinic to start scheduling. AI-powered schedule generation will be available once your team submits availability.
        </p>
      </div>

      <Card>
        <CardContent className="p-0 divide-y divide-border">
          <div className="flex items-center justify-between p-4">
            <p className="text-sm font-medium">Clinic</p>
            <p className="text-sm font-semibold">{state.clinicName || "My Clinic"}</p>
          </div>
          <div className="flex items-center justify-between p-4">
            <p className="text-sm font-medium">Team members</p>
            <p className="text-sm font-semibold">{selectedCount}</p>
          </div>
          <div className="flex items-center justify-between p-4">
            <p className="text-sm font-medium">Your role</p>
            <p className="text-sm font-semibold">{state.adminRole}</p>
          </div>
          {state.csvResult && state.csvResult.shifts.length > 0 && (
            <div className="flex items-center justify-between p-4">
              <p className="text-sm font-medium">Schedule to import</p>
              <p className="text-sm font-semibold text-secondary">✓ {state.csvResult.shifts.length} shift assignments</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="p-4 rounded-[var(--radius)] bg-secondary/5 border border-secondary/20">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-secondary mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold">AI Schedule Generation</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              After your team submits availability, ShiftMD's AI will generate an optimized schedule factoring in preferences, seniority, leave balances, and your custom rules.
            </p>
          </div>
        </div>
      </div>

      <Button
        size="lg"
        className="w-full bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2 text-base"
        onClick={onLaunch}
        disabled={launching}
      >
        {launching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Rocket className="w-5 h-5" />}
        {launching ? "Setting up…" : "Launch my clinic →"}
      </Button>
    </div>
  );
};

export default AdminOnboarding;
