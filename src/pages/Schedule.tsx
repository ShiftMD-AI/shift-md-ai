import { useState, useMemo, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useViewRole } from "@/components/AppLayout";
import ProviderCalendarView from "@/components/ProviderCalendarView";
import PublishScheduleDialog from "@/components/PublishScheduleDialog";
import {
  ChevronLeft, ChevronRight, Sparkles, Filter, Download, User, Loader2,
  CalendarCheck, Trash2, Save, Bot, Send, Bell, AlertCircle, MapPin, Globe, UserPlus, X, PenLine, Lock, ArrowUpRight,
} from "lucide-react";
import ScheduleExportButton from "@/components/ScheduleExportButton";
import { useSchedulePublications } from "@/hooks/useSchedulePublication";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
// useViewRole imported above
import ProviderRequestsCard from "@/components/ProviderRequestsCard";
import SmartImportCard from "@/components/SmartImportCard";
import EmptyScheduleCard from "@/components/EmptyScheduleCard";
import TimeSavedCounter, { useTimeSaved } from "@/components/TimeSavedCounter";
import { Progress } from "@/components/ui/progress";
import {
  buildMockSchedule, shiftTypes, dayShiftTypes, dayNames,
  getDayOfWeek, isWeekend, generatePayPeriods, roleBadgeMap, roleColorMap, shiftColorMap,
  prefillAvailability, clinicLocations,
  type ShiftType, type ShiftAssignment,
} from "@/lib/mockData";
import { useStaffMembers } from "@/hooks/useStaffMembers";
import { useLeaveRequests } from "@/hooks/useLeaveRequests";
import { useScheduleAssignments, useSaveSchedule } from "@/hooks/useScheduleAssignments";
import { usePlanLimits } from "@/hooks/usePlanLimits";
import { stripePaymentLinks } from "@/lib/stripePlans";
import { useGenerateSchedule, DemoLimitError } from "@/hooks/useGenerateSchedule";
import UpgradePrompt from "@/components/UpgradePrompt";
import GettingStartedChecklist from "@/components/GettingStartedChecklist";
import { useDemoCapture } from "@/contexts/DemoEmailCaptureContext";
import UsageLimitNudge from "@/components/UsageLimitNudge";
import ScheduleFeedbackBar from "@/components/ScheduleFeedbackBar";
import { useAddPreference } from "@/hooks/useSchedulePreferences";
import { supabase } from "@/integrations/supabase/client";
import { SELF_ID, MONTHS, getRequired, shiftIcons } from "@/lib/constants";


const NOW = new Date();
const CURRENT_MONTH = NOW.getMonth(); // 0-indexed
const CURRENT_YEAR = NOW.getFullYear();

const Schedule = () => {
  const { role } = useViewRole();
  if (role !== "admin") return <ProviderCalendarView />;
  return <AdminSchedule />;
};

const AdminSchedule = () => {
  const isAdmin = true;

  const { toast } = useToast();
  const { isDemo } = useAuth();
  const { triggerCapture, trackDemoAction } = useDemoCapture();
  const timeSaved = useTimeSaved();
  const { data: staffMembers = [] } = useStaffMembers();
  const { data: leaveRequests = [] } = useLeaveRequests();
  const planLimits = usePlanLimits();
  const { generate: aiGenerate, isGenerating } = useGenerateSchedule();
  const addPreference = useAddPreference();
  const feedbackInputRef = useRef<HTMLInputElement>(null);
  const [showFeedbackBar, setShowFeedbackBar] = useState(false);
  const [wasAiGenerated, setWasAiGenerated] = useState(false);
  const selfStaff = staffMembers.find((s) => s.id === SELF_ID) ?? staffMembers[0];

  // AI usage for nudge banners
  const [aiGenUsed, setAiGenUsed] = useState(0);
  useEffect(() => {
    if (isDemo) return;
    const month = new Date().getMonth() + 1;
    const year = new Date().getFullYear();
    supabase
      .from("ai_usage_logs")
      .select("count")
      .eq("function_name", "generate-schedule")
      .eq("month", month)
      .eq("year", year)
      .single()
      .then(({ data }) => { if (data) setAiGenUsed(data.count); });
  }, [isDemo]);

  // Month navigation: 0=Jan..11=Dec, current=March(2)
  const [selectedMonth, setSelectedMonth] = useState(CURRENT_MONTH);
  const isPast = selectedMonth < CURRENT_MONTH;
  const isCurrent = selectedMonth === CURRENT_MONTH;
  const isFuture = selectedMonth > CURRENT_MONTH;

  const monthInfo = MONTHS[selectedMonth];
  const daysInMonth = monthInfo.days;

  const [schedule, setSchedule] = useState(() => isDemo ? buildMockSchedule() : {});
  
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterLocation, setFilterLocation] = useState<string>("all");
  const [filterShiftFill, setFilterShiftFill] = useState<"all" | "open">("all");
  const [justMe, setJustMe] = useState(!isAdmin);
  const [showLocationUpgrade, setShowLocationUpgrade] = useState(false);
  const [viewMode, setViewMode] = useState<"week" | "month">("week");
  const [viewWeek, setViewWeek] = useState(0);
  const [publishOpen, setPublishOpen] = useState(false);
  const [showAiUpgrade, setShowAiUpgrade] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [scheduleKey, setScheduleKey] = useState(0);
  const [isDraft, setIsDraft] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Load saved assignments from DB
  const { data: savedAssignments, isLoading: loadingAssignments } = useScheduleAssignments(selectedMonth + 1, CURRENT_YEAR);
  const saveScheduleMutation = useSaveSchedule();

  // Load DB assignments into local state when they arrive
  const [loadedMonth, setLoadedMonth] = useState<number | null>(null);
  if (savedAssignments && loadedMonth !== selectedMonth && !isDemo) {
    const hasData = Object.keys(savedAssignments).length > 0;
    if (hasData) {
      setSchedule(savedAssignments);
      setIsDraft(true);
      setHasUnsavedChanges(false);
    }
    setLoadedMonth(selectedMonth);
  }

  // Quick-assign state
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assignTarget, setAssignTarget] = useState<{ day: number; shift: ShiftType } | null>(null);
  const [assignSearch, setAssignSearch] = useState("");

  const handleOpenAssign = (day: number, shift: ShiftType) => {
    setAssignTarget({ day, shift });
    setAssignSearch("");
    setAssignDialogOpen(true);
  };

  const handleAssignStaff = (staff: (typeof staffMembers)[number]) => {
    if (!assignTarget) return;
    const key = `${assignTarget.day}-${assignTarget.shift}`;
    setSchedule((prev) => {
      const existing = prev[key] || [];
      if (existing.some((a) => a.staffId === staff.id)) return prev;
      return {
        ...prev,
        [key]: [...existing, { staffId: staff.id, staffName: staff.name, role: staff.role }],
      };
    });
    setCoverageGaps((prev) => {
      const gapKey = `${assignTarget.day}-${assignTarget.shift}`;
      const currentAssigned = (schedule[gapKey] || []).length + 1;
      return prev.filter((g) => {
        if (g.day === assignTarget.day && g.shift === assignTarget.shift) {
          return currentAssigned < g.required;
        }
        return true;
      });
    });
    setHasUnsavedChanges(true);
    // Learn from manual edits
    if (!isDemo && wasAiGenerated) {
      addPreference.mutate({
        preference_type: "staff_shift_preference",
        description: `${staff.name} prefers ${assignTarget.shift} shifts on ${dayNames[getDayOfWeek(assignTarget.day)]}s`,
        source: "manual_edit",
        staff_member_id: staff.id,
        shift: assignTarget.shift,
        day_of_week: getDayOfWeek(assignTarget.day),
      });
    }
    toast({ title: "Staff Assigned", description: `${staff.name} assigned to ${assignTarget.shift} on ${monthInfo.short} ${assignTarget.day}.` });
    setAssignDialogOpen(false);
  };

  const handleRemoveAssignment = (day: number, shift: ShiftType, staffId: string) => {
    const key = `${day}-${shift}`;
    const removed = schedule[key]?.find((a) => a.staffId === staffId);
    setSchedule((prev) => ({
      ...prev,
      [key]: (prev[key] || []).filter((a) => a.staffId !== staffId),
    }));
    setHasUnsavedChanges(true);
    // Learn from manual edits
    if (!isDemo && wasAiGenerated && removed) {
      addPreference.mutate({
        preference_type: "staff_shift_avoidance",
        description: `${removed.staffName} should avoid ${shift} shifts on ${dayNames[getDayOfWeek(day)]}s`,
        source: "manual_edit",
        staff_member_id: staffId,
        shift: shift,
        day_of_week: getDayOfWeek(day),
      });
    }
    toast({ title: "Assignment Removed", description: `Staff removed from ${shift} on ${monthInfo.short} ${day}.` });
  };

  const handleCreateManually = () => {
    setSchedule({});
    setIsDraft(true);
    setHasUnsavedChanges(true);
    setCoverageGaps([]);
    setScheduleKey((k) => k + 1);
    toast({ title: "Manual Schedule Started", description: "Click cells to assign staff to shifts." });
  };

  const handleSaveDraft = async () => {
    if (isDemo) {
      toast({ title: "Draft Saved", description: "Draft saved locally (demo mode)." });
      setHasUnsavedChanges(false);
      return;
    }
    try {
      await saveScheduleMutation.mutateAsync({
        schedule,
        month: selectedMonth + 1,
        year: CURRENT_YEAR,
        isDraft: true,
      });
      setHasUnsavedChanges(false);
      toast({ title: "Draft Saved", description: `Schedule draft for ${monthInfo.label} ${CURRENT_YEAR} saved.` });
    } catch (err: any) {
      toast({ title: "Error saving draft", description: err.message, variant: "destructive" });
    }
  };

  // Publication status
  const { publications, isGloballyPublished } = useSchedulePublications(selectedMonth + 1, CURRENT_YEAR);

  // Coverage gaps after generation
  type CoverageGap = { day: number; shift: ShiftType; assigned: number; required: number };
  const [coverageGaps, setCoverageGaps] = useState<CoverageGap[]>([]);

  // Availability state for future months (provider)
  const prefill = selfStaff ? prefillAvailability(selfStaff) : { available: [], blackout: [] };
  const [availableDays, setAvailableDays] = useState<number[]>(prefill.available);
  const [blackoutDays, setBlackoutDays] = useState<number[]>(prefill.blackout);
  const [selectionMode, setSelectionMode] = useState<"available" | "blackout">("available");
  const [availNotes, setAvailNotes] = useState("");
  const [availSubmitted, setAvailSubmitted] = useState(false);
  const [aiPrefilled, setAiPrefilled] = useState(true);

  const handleGenerate = async (_prompt: string, _isPublic: boolean) => {
    // Save feedback as a preference for the learning model
    if (!isDemo && _prompt?.trim()) {
      addPreference.mutate({
        preference_type: "feedback",
        description: _prompt.trim(),
        source: "feedback",
      });
    }

    try {
      const currentSched = isDraft ? schedule : undefined;
      const newSchedule = await aiGenerate(selectedMonth + 1, CURRENT_YEAR, _prompt || undefined, currentSched);
      setSchedule(newSchedule);
      setScheduleKey((k) => k + 1);
      setIsDraft(true);
      setHasUnsavedChanges(true);
      setWasAiGenerated(true);
      setShowFeedbackBar(true);

      // Compute coverage gaps
      const gaps: CoverageGap[] = [];
      for (let day = 1; day <= daysInMonth; day++) {
        for (const shift of shiftTypes) {
          const key = `${day}-${shift}`;
          const assigned = (newSchedule[key] || []).length;
          const required = getRequired(shift);
          if (assigned < required) {
            gaps.push({ day, shift, assigned, required });
          }
        }
      }
      setCoverageGaps(gaps);

      // Calculate time saved: ~2 min per staff member per day of manual scheduling
      const assignmentCount = Object.values(newSchedule).reduce((sum, arr) => sum + arr.length, 0);
      const savedMins = Math.round(assignmentCount * 1.5);
      timeSaved.add(savedMins);

      if (gaps.length > 0) {
        toast({
          title: `Schedule Created — ${gaps.length} open shift${gaps.length !== 1 ? "s" : ""} to fill`,
          description: `${assignmentCount} assignments made. ~${savedMins} minutes of manual work saved.`,
          variant: "destructive",
        });
      } else {
        toast({ title: "Schedule Created", description: `All shifts filled. ~${savedMins} minutes of manual work saved.` });
      }

      // Demo email capture — highest-intent moment
      if (isDemo) {
        trackDemoAction("schedule_generated");
        setTimeout(() => triggerCapture("schedule_generated"), 1500);
      }
    } catch (err: any) {
      if (err instanceof DemoLimitError) {
        triggerCapture("start_for_real");
        return;
      }
      const msg = err?.message || "Something went wrong.";
      if (msg.includes("limit") || msg.includes("Limit")) {
        setShowAiUpgrade(true);
      } else {
        toast({ title: "Generation Failed", description: msg, variant: "destructive" });
      }
    }
  };

  const payPeriods = useMemo(() => generatePayPeriods(daysInMonth), [daysInMonth]);

  const getPayPeriodIndex = (day: number) => {
    const pp = payPeriods.find((p) => day >= p.startDay && day <= p.endDay);
    return pp?.index ?? 0;
  };

  const totalWeeks = Math.ceil(daysInMonth / 7);
  const weekStart = viewWeek * 7 + 1;
  const weekEnd = Math.min(weekStart + 6, daysInMonth);
  const visibleDays = viewMode === "month"
    ? Array.from({ length: daysInMonth }, (_, i) => i + 1)
    : Array.from({ length: weekEnd - weekStart + 1 }, (_, i) => weekStart + i);

  // getRequired defined above

  const filterAssignments = (assignments: ShiftAssignment[]) => {
    let filtered = assignments;
    if (justMe) filtered = filtered.filter((a) => a.staffId === SELF_ID);
    else if (filterRole !== "all") filtered = filtered.filter((a) => a.role === filterRole);
    return filtered;
  };

  const prevMonth = () => { setSelectedMonth((m) => Math.max(0, m - 1)); setViewWeek(0); setIsDraft(false); setCoverageGaps([]); setHasUnsavedChanges(false); setLoadedMonth(null); };
  const nextMonth = () => { setSelectedMonth((m) => Math.min(11, m + 1)); setViewWeek(0); setIsDraft(false); setCoverageGaps([]); setHasUnsavedChanges(false); setLoadedMonth(null); };

  const toggleAvailDay = (day: number) => {
    if (availSubmitted) return;
    if (selectionMode === "available") {
      setBlackoutDays((prev) => prev.filter((d) => d !== day));
      setAvailableDays((prev) => prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]);
    } else {
      setAvailableDays((prev) => prev.filter((d) => d !== day));
      setBlackoutDays((prev) => prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]);
    }
    setAiPrefilled(false);
  };

  const handleSubmitAvailability = () => {
    setAvailSubmitted(true);
    toast({ title: "Availability Submitted", description: `Your availability for ${monthInfo.label} ${CURRENT_YEAR} has been saved.` });
  };

  const handleAiGenerate = () => {
    if (!selfStaff) return;
    const prefill = prefillAvailability(selfStaff);
    setAvailableDays(prefill.available);
    setBlackoutDays(prefill.blackout);
    setAiPrefilled(true);
    toast({ title: "AI Generated", description: "Availability pre-filled based on your rotation, blackout dates, and shift preferences." });
  };

  // Show schedule grid for current/past months, availability for future months (provider only)
  const showAvailability = !isAdmin && isFuture;
  const showScheduleGrid = isAdmin || !isFuture;

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      {/* Getting Started Checklist — shown for admins until dismissed */}
      {isAdmin && !isDemo && (
        <GettingStartedChecklist
          onOpenGenerate={() => handleGenerate("", false)}
          onOpenPublish={() => setPublishOpen(true)}
        />
      )}

      {/* Smart Import — only show when no schedule and no staff, replaces empty state */}
      {isAdmin && isCurrent && !isDraft && staffMembers.length === 0 && !isDemo && (
        <SmartImportCard
          onScheduleImported={(result) => {
            if (result.shifts.length > 0) {
              const newSchedule: Record<string, ShiftAssignment[]> = {};
              for (const s of result.shifts) {
                const key = `${s.day}-${s.shift}`;
                if (!newSchedule[key]) newSchedule[key] = [];
                const person = result.people.find((p) => p.name.toLowerCase() === s.personName);
                if (person) {
                  newSchedule[key].push({ staffId: person.id, staffName: person.name, role: person.role === "Unknown" ? "MD" : person.role });
                }
              }
              setSchedule(newSchedule);
              setIsDraft(true);
              setHasUnsavedChanges(true);
              setScheduleKey((k) => k + 1);
            }
          }}
          onTimeSaved={(mins) => timeSaved.add(mins)}
        />
      )}

      {/* Usage nudge — AI generations approaching limit */}
      {isAdmin && !isDemo && (
        <UsageLimitNudge type="ai_generations" used={aiGenUsed} limit={planLimits.maxScheduleGenerations} threshold={0.7} />
      )}

      {/* Empty state — staff exists but no schedule */}
      {isAdmin && isCurrent && !isDraft && staffMembers.length > 0 && Object.keys(schedule).length === 0 && !isDemo && (
        <EmptyScheduleCard hasStaff onGenerate={() => handleGenerate("", false)} onImportClick={() => {}} />
      )}

      {/* Header — always stable */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
              {isAdmin ? "Schedule" : "My Schedule"}
            </h1>
            <TimeSavedCounter minutes={timeSaved.minutes} />
          </div>
          {/* Month navigation — always visible */}
          <div className="flex items-center gap-1 border border-border rounded-lg">
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={prevMonth} disabled={selectedMonth === 0}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-semibold px-3 min-w-[7rem] text-center">
              {monthInfo.label} {CURRENT_YEAR}
            </span>
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={nextMonth} disabled={selectedMonth === 11}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {showScheduleGrid && (isCurrent || isPast || (isFuture && isDraft)) && (
            <>
              <div className="flex rounded-lg border border-border p-0.5">
                <Button variant={viewMode === "week" ? "default" : "ghost"} size="sm" className="text-xs h-8" onClick={() => setViewMode("week")}>Week</Button>
                <Button variant={viewMode === "month" ? "default" : "ghost"} size="sm" className="text-xs h-8" onClick={() => setViewMode("month")}>Month</Button>
              </div>
              {viewMode === "week" && (
                <div className="flex items-center gap-1 border border-border rounded-lg">
                  <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setViewWeek(Math.max(0, viewWeek - 1))} disabled={viewWeek === 0}>
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="text-sm font-medium px-2 min-w-[6rem] text-center">
                    {monthInfo.short} {weekStart}–{weekEnd}
                  </span>
                  <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setViewWeek(Math.min(totalWeeks - 1, viewWeek + 1))} disabled={viewWeek >= totalWeeks - 1}>
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </>
          )}
          {isAdmin && (isCurrent || isFuture) && (
            <>
              {isDraft && <ScheduleExportButton monthLabel={monthInfo.label} year={CURRENT_YEAR} printTargetId="schedule-grid" schedule={schedule} daysInMonth={daysInMonth} />}
              {hasUnsavedChanges && (
                <Button variant="outline" className="gap-2" onClick={handleSaveDraft} disabled={saveScheduleMutation.isPending}>
                  {saveScheduleMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  Save Draft
                </Button>
              )}
              {/* Hide toolbar generate button when the empty state card is already showing its own CTA */}
              {!(isCurrent && !isDraft && staffMembers.length > 0 && Object.keys(schedule).length === 0 && !isDemo) && (
                isDraft ? (
                  <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2" onClick={() => {
                    setShowFeedbackBar(true);
                    setTimeout(() => feedbackInputRef.current?.focus(), 100);
                  }}>
                    <Sparkles className="w-4 h-4" />Re-Generate
                  </Button>
                ) : (
                  <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2" disabled={isGenerating} onClick={() => handleGenerate("", false)}>
                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {isGenerating ? "Generating…" : "AI Generate"}
                  </Button>
                )
              )}
            </>
          )}
          {!isAdmin && (isCurrent || isFuture) && (
            <Button className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2" onClick={() => setSuggestOpen(true)}>
              <Sparkles className="w-4 h-4" />{isDraft ? "Re-Generate" : "AI Generate"}
            </Button>
          )}
        </div>
      </div>

      {/* Subtitle — context for the selected month */}
      <div className="flex items-center gap-2 -mt-3">
        <p className="text-sm text-muted-foreground">
          {showAvailability
            ? "Let us know when you can work this month"
            : isPast ? "Past schedule" : isCurrent ? (isAdmin ? (isDraft ? "Review before sharing with the team" : "Current schedule") : "Your shifts this month") : isAdmin ? "No schedule yet" : ""
          }
        </p>
        {isAdmin && isCurrent && isDraft && (
          <Badge className="bg-status-partial/15 text-status-partial border-0 text-[10px]">Draft</Badge>
        )}
        {isAdmin && publications.length > 0 && (
          <Badge className="bg-status-covered/15 text-status-covered border-0 text-[10px] gap-1">
            <Globe className="w-3 h-3" />
            {isGloballyPublished ? "Shared" : `Shared with ${publications.length} group${publications.length !== 1 ? "s" : ""}`}
          </Badge>
        )}
      </div>

      {/* Feedback bar — shown after AI generation */}
      {isAdmin && isDraft && wasAiGenerated && showFeedbackBar && (
        <ScheduleFeedbackBar
          ref={feedbackInputRef}
          onRegenerate={(feedback) => handleGenerate(feedback, false)}
          isGenerating={isGenerating}
          onDismiss={() => setShowFeedbackBar(false)}
        />
      )}

      {/* ── FUTURE MONTH: Availability Submission (Provider) ── */}
      {showAvailability && (
        <AnimatePresence mode="wait">
          <motion.div key={`avail-${selectedMonth}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="space-y-4">
            {/* AI Prefill Banner */}
            {aiPrefilled && !availSubmitted && (
              <div className="flex items-center gap-2.5 p-2.5 rounded-[var(--radius)] border border-primary/20 bg-primary/5">
                <Sparkles className="w-4 h-4 text-primary shrink-0" />
                <p className="text-xs text-muted-foreground flex-1">AI pre-filled from your preferences. Review and submit.</p>
                <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => setAiPrefilled(false)} aria-label="Dismiss">
                  <X className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}

            {availSubmitted && (
              <div className="flex items-center gap-3 p-3 rounded-[var(--radius)] border border-status-covered/30 bg-status-covered/5">
                <CalendarCheck className="w-5 h-5 text-status-covered" />
                <p className="text-sm font-medium text-status-covered">Availability submitted for {monthInfo.label} {CURRENT_YEAR}</p>
              </div>
            )}

            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="text-lg">{monthInfo.label} {CURRENT_YEAR} Availability</CardTitle>
                    <p className="text-xs text-muted-foreground mt-1">
                      Deadline: <span className="font-semibold text-foreground">{MONTHS[(selectedMonth - 1 + 12) % 12].short} 25, {CURRENT_YEAR}</span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="text-xs gap-1.5" onClick={handleAiGenerate} disabled={availSubmitted}>
                      <Sparkles className="w-3.5 h-3.5" />AI Prefill
                    </Button>
                    <Button size="sm" variant={selectionMode === "available" ? "default" : "outline"} onClick={() => setSelectionMode("available")} className="text-xs gap-1.5">
                      <CalendarCheck className="w-3.5 h-3.5" />Available
                    </Button>
                    <Button size="sm" variant={selectionMode === "blackout" ? "destructive" : "outline"} onClick={() => setSelectionMode("blackout")} className="text-xs gap-1.5">
                      <Trash2 className="w-3.5 h-3.5" />Blackout
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-1 mb-1">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1.5">{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const day = i + 1;
                    const isAvailable = availableDays.includes(day);
                    const isBlackout = blackoutDays.includes(day);
                    return (
                      <button
                        key={day}
                        onClick={() => toggleAvailDay(day)}
                        disabled={availSubmitted}
                        className={cn(
                          "aspect-square rounded-[var(--radius)] text-sm font-medium flex items-center justify-center transition-all border-2",
                          isBlackout ? "bg-destructive/15 text-destructive border-destructive/40" :
                          isAvailable ? "bg-status-covered/15 text-status-covered border-status-covered/40" :
                          "bg-muted text-muted-foreground border-transparent hover:border-muted-foreground/20",
                          availSubmitted && "opacity-60 cursor-not-allowed"
                        )}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-status-covered/30 border border-status-covered/40" />Available ({availableDays.length})</div>
                  <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-destructive/30 border border-destructive/40" />Blackout ({blackoutDays.length})</div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-base">Notes</CardTitle></CardHeader>
              <CardContent>
                <Textarea
                  placeholder="Any additional scheduling notes for this month..."
                  value={availNotes}
                  onChange={(e) => setAvailNotes(e.target.value)}
                  className="min-h-[80px]"
                  disabled={availSubmitted}
                />
              </CardContent>
            </Card>

            {!availSubmitted && (
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  {aiPrefilled && <><Sparkles className="w-3 h-3" /> AI-suggested — review before submitting</>}
                </p>
                <Button onClick={handleSubmitAvailability} className="gap-2 bg-secondary text-secondary-foreground hover:bg-secondary/90">
                  <Send className="w-4 h-4" />Submit Availability
                </Button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {/* ── CURRENT/PAST: Schedule Grid ── */}
      {showScheduleGrid && (
        <>
          {/* Controls Row */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Shift fill filter */}
            <div className="flex rounded-lg border border-border p-0.5">
              <Button variant={filterShiftFill === "all" ? "default" : "ghost"} size="sm" className="text-xs h-8" onClick={() => setFilterShiftFill("all")}>All Shifts</Button>
              <Button variant={filterShiftFill === "open" ? "default" : "ghost"} size="sm" className="text-xs h-8 gap-1.5" onClick={() => setFilterShiftFill("open")}>
                <AlertCircle className="w-3.5 h-3.5" />Open Shifts
              </Button>
            </div>

            {/* Location filter — visible to both roles, with PLG gate */}
            <Select value={filterLocation} onValueChange={(v) => {
              if (v !== "all") {
                const locIndex = clinicLocations.findIndex((l) => l.id === v);
                if (locIndex >= planLimits.planLocations) {
                  setShowLocationUpgrade(true);
                  return;
                }
              }
              setFilterLocation(v);
            }}>
              <SelectTrigger className="w-48 h-9">
                <MapPin className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Locations</SelectItem>
                {clinicLocations.map((loc, i) => {
                  const isLocked = i >= planLimits.planLocations;
                  return (
                    <SelectItem key={loc.id} value={loc.id}>
                      <span className="flex items-center gap-1.5">
                        {isLocked && <Lock className="w-3 h-3 text-muted-foreground" />}
                        {loc.name}
                        {isLocked && <span className="text-[10px] text-muted-foreground">(Upgrade)</span>}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>

            {isAdmin && (
              <>
                <Select value={filterRole} onValueChange={(v) => { setFilterRole(v); if (v !== "all") setJustMe(false); }}>
                  <SelectTrigger className="w-36 h-9">
                    <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
                    <SelectValue placeholder="All Roles" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="MD">MD</SelectItem>
                    <SelectItem value="PA">PA</SelectItem>
                    <SelectItem value="NP">NP</SelectItem>
                    <SelectItem value="MA">MA</SelectItem>
                    <SelectItem value="Front Desk">Front Desk</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  variant={justMe ? "default" : "outline"}
                  className="text-xs h-9 gap-1.5"
                  onClick={() => { setJustMe(!justMe); if (!justMe) setFilterRole("all"); }}
                >
                  <User className="w-3.5 h-3.5" />
                  Just Me
                </Button>
              </>
            )}
            {/* Legend */}
            <div className="flex items-center gap-3 ml-auto text-xs">
              {shiftTypes.map((s) => {
                const Icon = shiftIcons[s];
                return (
                  <div key={s} className="flex items-center gap-1">
                    <Icon className="w-3 h-3" />
                    <span className="text-muted-foreground">{s}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Past month badge */}
          {isPast && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 border border-border rounded-[var(--radius)] px-3 py-2">
              <CalendarCheck className="w-3.5 h-3.5 text-status-covered shrink-0" />
              <span>This schedule has been shared and cannot be changed.</span>
            </div>
          )}

          {/* Future month (admin) — not yet generated */}
          {isFuture && isAdmin && !isDraft && (
            <div className="flex items-center justify-between gap-2 text-sm bg-muted/50 border border-border rounded-[var(--radius)] px-4 py-3">
              <span className="text-muted-foreground">No schedule for {monthInfo.label} yet.</span>
              <div className="flex items-center gap-2">
                <Button size="sm" variant="outline" className="gap-1.5" onClick={handleCreateManually}>
                  <PenLine className="w-3.5 h-3.5" />Create Manually
                </Button>
              </div>
            </div>
          )}

          {/* AI Generation loading overlay */}
          {isGenerating && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-3 p-4 rounded-xl bg-secondary/5 border border-secondary/20">
              <Loader2 className="w-5 h-5 animate-spin text-secondary" />
              <div>
                <p className="text-sm font-semibold text-secondary">Generating your schedule…</p>
                <p className="text-xs text-muted-foreground">AI is optimizing shifts based on your team's roles, availability, and clinic rules.</p>
              </div>
            </motion.div>
          )}

          {/* Schedule Grid — Intrigma-style staff-centric calendar */}
          {(isCurrent || isPast || (isFuture && isAdmin && isDraft)) && (
            <motion.div key={`${scheduleKey}-${selectedMonth}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
              <div className={cn("overflow-hidden rounded-lg border border-border bg-card", isGenerating && "opacity-40 pointer-events-none")}>
                <div className="overflow-x-auto" id="schedule-grid">
                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="bg-muted/50">
                        <th className="text-left font-semibold text-muted-foreground p-2 pl-3 w-40 sticky left-0 bg-muted/50 z-10 border-r border-border">
                          Provider
                        </th>
                        {visibleDays.map((day) => {
                          const dow = getDayOfWeek(day);
                          const weekend = isWeekend(day);
                          const today = day === new Date().getDate() && isCurrent;
                          return (
                            <th
                              key={day}
                              className={cn(
                                "text-center font-medium p-1 border-l border-border/50",
                                viewMode === "month" ? "min-w-[2.8rem]" : "min-w-[5.5rem]",
                                weekend && "bg-muted/80",
                                today && "bg-secondary/10"
                              )}
                            >
                              <div className={cn("text-[10px] uppercase tracking-wider", weekend ? "text-destructive/60" : "text-muted-foreground")}>
                                {viewMode === "month" ? dayNames[dow].slice(0, 2) : dayNames[dow].slice(0, 3)}
                              </div>
                              <div className={cn(
                                "font-bold",
                                viewMode === "month" ? "text-xs" : "text-sm",
                                today ? "text-secondary" : weekend ? "text-destructive/70" : "text-foreground"
                              )}>
                                {day}
                              </div>
                            </th>
                          );
                        })}
                        <th className="text-center font-semibold text-muted-foreground p-2 min-w-[3rem] border-l border-border">
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {/* Group by role */}
                      {(() => {
                        const filteredStaff = staffMembers.filter((s) => {
                          if (justMe) return s.id === SELF_ID;
                          if (filterRole !== "all") return s.role === filterRole;
                          return true;
                        });
                        const roles = ["MD", "PA", "NP", "MA", "Front Desk"] as const;
                        const staffByRole = roles.map((role) => ({
                          role,
                          members: filteredStaff.filter((s) => s.role === role),
                        })).filter((g) => g.members.length > 0);

                        return staffByRole.map((group) => (
                          <>
                            {/* Role header row */}
                            <tr key={`header-${group.role}`} className="bg-muted/30">
                              <td
                                colSpan={visibleDays.length + 2}
                                className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground py-1 px-3 sticky left-0 border-t border-border"
                              >
                                {group.role}
                              </td>
                            </tr>
                            {group.members.map((member) => {
                              // Find all shifts for this staff member across visible days
                              const staffShifts: Record<number, string[]> = {};
                              let totalShifts = 0;
                              for (const day of visibleDays) {
                                staffShifts[day] = [];
                                for (const shift of shiftTypes) {
                                  const key = `${day}-${shift}`;
                                  const assignments = schedule[key] || [];
                                  if (assignments.some((a) => a.staffId === member.id)) {
                                    staffShifts[day].push(shift);
                                    totalShifts++;
                                  }
                                }
                              }

                              return (
                                <tr key={member.id} className="border-t border-border/30 hover:bg-muted/20 transition-colors">
                                  <td className="p-1.5 pl-3 sticky left-0 bg-card z-10 border-r border-border">
                                    <div className="flex items-center gap-2">
                                      <div className={cn("w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold text-white shrink-0", roleColorMap[member.role])}>
                                        {member.initials || member.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="text-xs font-medium truncate leading-tight">{member.name}</p>
                                        <p className="text-[10px] text-muted-foreground leading-tight">
                                          {member.type === "PT" ? "Part-time" : ""}{member.type === "PT" ? ` · ${member.monthlyHours}h` : ""}
                                        </p>
                                      </div>
                                    </div>
                                  </td>
                                  {visibleDays.map((day) => {
                                    const shifts = staffShifts[day];
                                    const weekend = isWeekend(day);
                                    const today = day === new Date().getDate() && isCurrent;
                                    const ppIdx = getPayPeriodIndex(day);

                                    // Shift abbreviation and color
                                    const shiftLabel = (s: string) => {
                                      switch (s) {
                                        case "Morning": return "M";
                                        case "Mid": return "D";
                                        case "Evening": return "E";
                                        case "On-Call": return "OC";
                                        default: return s[0];
                                      }
                                    };
                                    const shiftCellColor = (s: string) => {
                                      switch (s) {
                                        case "Morning": return "bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300";
                                        case "Mid": return "bg-sky-100 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300";
                                        case "Evening": return "bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300";
                                        case "On-Call": return "bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300";
                                        default: return "bg-muted";
                                      }
                                    };

                                    return (
                                      <td
                                        key={day}
                                        className={cn(
                                          "text-center p-0.5 border-l border-border/30",
                                          weekend && "bg-muted/40",
                                          today && "bg-secondary/5",
                                          ppIdx % 2 === 1 && !weekend && "bg-muted/20",
                                        )}
                                      >
                                        {shifts.length > 0 ? (
                                          <div className="flex flex-col gap-0.5 items-center">
                                            {shifts.map((s) => (
                                              <div
                                                key={s}
                                                className={cn(
                                                  "rounded font-bold leading-none group relative",
                                                  viewMode === "month"
                                                    ? "text-[10px] px-1 py-0.5 w-full"
                                                    : "text-[11px] px-1.5 py-1 w-full",
                                                  shiftCellColor(s)
                                                )}
                                              >
                                                {shiftLabel(s)}
                                                {isAdmin && isDraft && !isPast && (
                                                  <button
                                                    onClick={(e) => { e.stopPropagation(); handleRemoveAssignment(day, s as ShiftType, member.id); }}
                                                    className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-destructive text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                                  >
                                                    <X className="w-2 h-2" />
                                                  </button>
                                                )}
                                              </div>
                                            ))}
                                          </div>
                                        ) : (
                                          <div className={cn(
                                            "text-muted-foreground/20",
                                            viewMode === "month" ? "text-[10px] py-0.5" : "text-[11px] py-1"
                                          )}>
                                            —
                                          </div>
                                        )}
                                      </td>
                                    );
                                  })}
                                  <td className="text-center font-semibold text-xs border-l border-border p-1.5 text-muted-foreground">
                                    {totalShifts}
                                  </td>
                                </tr>
                              );
                            })}
                          </>
                        ));
                      })()}

                      {/* Coverage summary row */}
                      <tr className="bg-muted/50 border-t-2 border-border">
                        <td className="p-2 pl-3 sticky left-0 bg-muted/50 z-10 border-r border-border">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Coverage</p>
                        </td>
                        {visibleDays.map((day) => {
                          let totalAssigned = 0;
                          let totalRequired = 0;
                          for (const shift of shiftTypes) {
                            const key = `${day}-${shift}`;
                            totalAssigned += (schedule[key] || []).length;
                            totalRequired += getRequired(shift);
                          }
                          const isFull = totalAssigned >= totalRequired;
                          const weekend = isWeekend(day);
                          return (
                            <td key={day} className={cn("text-center p-1 border-l border-border/30 text-[10px] font-bold", weekend && "bg-muted/40")}>
                              <span className={isFull ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"}>
                                {totalAssigned}/{totalRequired}
                              </span>
                            </td>
                          );
                        })}
                        <td className="border-l border-border" />
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {/* Coverage Gaps Alert — admin draft */}
          {isAdmin && isDraft && coverageGaps.length > 0 && (isCurrent || isFuture) && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-destructive/30">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2 text-destructive">
                    <AlertCircle className="w-4 h-4" />
                    {coverageGaps.length} Open Shift{coverageGaps.length !== 1 ? "s" : ""} to Fill
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">These shifts still need people assigned before you can share the schedule.</p>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-1.5 max-h-[200px] overflow-y-auto">
                    {coverageGaps.slice(0, 20).map((gap, i) => {
                      const dow = getDayOfWeek(gap.day);
                      return (
                        <div key={i} className="flex items-center justify-between py-1.5 px-3 rounded-md bg-destructive/5 text-sm">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{dayNames[dow]} {monthInfo.short} {gap.day}</span>
                            <Badge variant="outline" className="text-[10px]">{gap.shift}</Badge>
                          </div>
                          <span className="text-xs text-destructive font-medium">
                            {gap.assigned}/{gap.required} filled — need {gap.required - gap.assigned} more
                          </span>
                        </div>
                      );
                    })}
                    {coverageGaps.length > 20 && (
                      <p className="text-xs text-muted-foreground text-center py-1">+{coverageGaps.length - 20} more gaps</p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Admin CTA — Submit & Share after generation */}
          {isAdmin && isDraft && (isCurrent || isFuture) && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-secondary/30 bg-gradient-to-r from-secondary/5 to-transparent">
                <CardContent className="p-5 flex flex-col sm:flex-row items-center gap-4">
                  <div className="flex-1">
                    <p className="text-base font-bold">Schedule ready to share</p>
                    <p className="text-sm text-muted-foreground">
                      {coverageGaps.length > 0
                        ? `${coverageGaps.length} open shift${coverageGaps.length !== 1 ? "s" : ""} remaining. You can still share now and fill gaps later.`
                        : "All shifts are filled. Share with your team so they can see their schedule."}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" className="gap-2" onClick={() => {
                      setShowFeedbackBar(true);
                      setTimeout(() => feedbackInputRef.current?.focus(), 100);
                    }}>
                      <Sparkles className="w-4 h-4" />Re-Generate
                    </Button>
                    <Button size="lg" className="gap-2" onClick={() => setPublishOpen(true)}>
                      <Send className="w-4 h-4" />Submit & Share
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Provider CTA — Submit Proposed Availability after generation */}
          {!isAdmin && isDraft && (isCurrent || isFuture) && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-secondary/30 bg-gradient-to-r from-secondary/5 to-transparent">
                <CardContent className="p-5 flex flex-col sm:flex-row items-center gap-4">
                  <div className="flex-1">
                    <p className="text-base font-bold">Your proposed schedule is ready</p>
                    <p className="text-sm text-muted-foreground">
                      Submit this to your admin for review. They'll incorporate your preferences into the final schedule.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" className="gap-2" onClick={() => setSuggestOpen(true)}>
                      <Sparkles className="w-4 h-4" />Re-Generate
                    </Button>
                    <Button size="lg" className="gap-2" onClick={() => {
                      toast({ title: "Availability Submitted", description: "Your proposed schedule has been sent to your admin for review." });
                    }}>
                      <Send className="w-4 h-4" />Submit Proposed Availability
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {isCurrent && !isAdmin && <ProviderRequestsCard />}

          {/* Missing Availability — admin only, demo data only */}
          {isAdmin && isDemo && (isCurrent || isFuture) && <MissingAvailabilityCard month={monthInfo.label} toast={toast} />}

        </>
      )}

      {/* Quick-Assign Dialog */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5" />
              Assign Staff
              {assignTarget && (
                <Badge variant="outline" className="text-xs ml-1">
                  {dayNames[getDayOfWeek(assignTarget.day)]} {monthInfo.short} {assignTarget.day} · {assignTarget.shift}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Search staff..."
              value={assignSearch}
              onChange={(e) => setAssignSearch(e.target.value)}
              className="w-full h-9 px-3 text-sm rounded-md border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring"
              autoFocus
            />
            <div className="max-h-[300px] overflow-y-auto space-y-1">
              {(() => {
                if (!assignTarget) return null;
                const targetDay = assignTarget.day;
                const targetShift = assignTarget.shift;
                const targetKey = `${targetDay}-${targetShift}`;
                const alreadyAssigned = new Set((schedule[targetKey] || []).map(a => a.staffId));

                // Get leave days per staff
                const leaveDayMap = new Map<string, Set<number>>();
                for (const lr of leaveRequests) {
                  if (lr.status !== "approved") continue;
                  if (!leaveDayMap.has(lr.staffId)) leaveDayMap.set(lr.staffId, new Set());
                  for (let d = lr.startDay; d <= lr.endDay; d++) leaveDayMap.get(lr.staffId)!.add(d);
                }

                // Count total shifts assigned this month per staff
                const monthShiftCount = new Map<string, number>();
                for (let d = 1; d <= daysInMonth; d++) {
                  for (const s of shiftTypes) {
                    for (const a of (schedule[`${d}-${s}`] || [])) {
                      monthShiftCount.set(a.staffId, (monthShiftCount.get(a.staffId) || 0) + 1);
                    }
                  }
                }

                // Check if staff is already working another shift on the same day
                const workingThisDay = new Map<string, string[]>();
                for (const s of shiftTypes) {
                  for (const a of (schedule[`${targetDay}-${s}`] || [])) {
                    if (!workingThisDay.has(a.staffId)) workingThisDay.set(a.staffId, []);
                    workingThisDay.get(a.staffId)!.push(s);
                  }
                }

                // Get availability from prefill
                const availabilityMap = new Map<string, { available: Set<number>; blackout: Set<number> }>();
                for (const staff of staffMembers) {
                  const pf = prefillAvailability(staff);
                  availabilityMap.set(staff.id, { available: new Set(pf.available), blackout: new Set(pf.blackout) });
                }

                type ScoredStaff = typeof staffMembers[0] & { score: number; tags: string[] };

                const scored: ScoredStaff[] = staffMembers
                  .filter((s) => {
                    if (alreadyAssigned.has(s.id)) return false;
                    if (assignSearch && !s.name.toLowerCase().includes(assignSearch.toLowerCase()) && !s.role.toLowerCase().includes(assignSearch.toLowerCase())) return false;
                    // Filter out staff on leave
                    if (leaveDayMap.get(s.id)?.has(targetDay)) return false;
                    // Filter out staff on blackout
                    if (availabilityMap.get(s.id)?.blackout.has(targetDay)) return false;
                    // On-Call shifts only for eligible staff
                    if (targetShift === "On-Call" && !s.onCallEligible) return false;
                    return true;
                  })
                  .map((s) => {
                    let score = 0;
                    const tags: string[] = [];
                    const avail = availabilityMap.get(s.id);

                    // Available this day = strong signal
                    if (avail?.available.has(targetDay)) { score += 10; tags.push("Available"); }

                    // Needs more shifts to meet monthly hours target
                    const currentShifts = monthShiftCount.get(s.id) || 0;
                    const targetShifts = Math.round(s.monthlyHours / 8);
                    const deficit = targetShifts - currentShifts;
                    if (deficit > 5) { score += 8; tags.push(`Needs ${deficit} more shifts`); }
                    else if (deficit > 0) { score += 4; tags.push(`${deficit} shifts under target`); }

                    // Not already working this day is preferred
                    if (!workingThisDay.has(s.id)) { score += 3; }
                    else { score -= 5; tags.push(`Already on ${workingThisDay.get(s.id)!.join(", ")}`); }

                    // Higher seniority slight boost
                    score += Math.min(s.seniority, 3);

                    // FT over PT preference
                    if (s.type === "FT") score += 2;

                    return { ...s, score, tags };
                  })
                  .sort((a, b) => b.score - a.score);

                if (scored.length === 0) {
                  return <p className="text-sm text-muted-foreground text-center py-4">No available staff for this shift</p>;
                }

                return scored.map((staff) => (
                  <button
                    key={staff.id}
                    onClick={() => handleAssignStaff(staff)}
                    className="w-full flex items-center justify-between py-2 px-3 rounded-md hover:bg-muted transition-colors text-left"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold">
                        {staff.initials}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{staff.name}</p>
                        <div className="flex items-center gap-1 flex-wrap">
                          {staff.tags.map((tag, i) => (
                            <span key={i} className={cn(
                              "text-[9px] px-1 py-0.5 rounded",
                              tag === "Available" ? "bg-status-covered/15 text-status-covered" :
                              tag.startsWith("Already") ? "bg-destructive/10 text-destructive" :
                              "bg-primary/10 text-primary"
                            )}>{tag}</span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <Badge className={cn("text-[10px] shrink-0", roleBadgeMap[staff.role])}>{staff.role}</Badge>
                  </button>
                ));
              })()}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Location Upgrade Dialog */}
      <UpgradePrompt open={showLocationUpgrade} onOpenChange={setShowLocationUpgrade} type="locations" />

      {/* AI Generation Upgrade Prompt */}
      <UpgradePrompt open={showAiUpgrade} onOpenChange={setShowAiUpgrade} type="ai_generations" />

      {/* Dialogs — rendered outside conditional blocks so they're always available */}
      <PublishScheduleDialog
        open={publishOpen}
        onOpenChange={setPublishOpen}
        month={selectedMonth + 1}
        year={CURRENT_YEAR}
        monthLabel={monthInfo.label}
      />
    </motion.div>
  );
};

/* ============ Missing Availability Card (Admin) ============ */

const missingStaff = [
  { name: "PA Mike Torres", role: "PA", lastReminder: null },
  { name: "MA David Kim", role: "MA", lastReminder: "Feb 22" },
  { name: "Tom Harris", role: "Front Desk", lastReminder: null },
];

const submittedStaff = [
  { name: "Dr. Sarah Chen", role: "MD", date: "Feb 20" },
  { name: "Dr. James Adams", role: "MD", date: "Feb 18" },
  { name: "PA Lisa White", role: "PA", date: "Feb 22" },
  { name: "MA Jessica Park", role: "MA", date: "Feb 19" },
  { name: "Rachel Green", role: "Front Desk", date: "Feb 21" },
];

const totalStaff = missingStaff.length + submittedStaff.length;

const MissingAvailabilityCard = ({ month, toast }: { month: string; toast: ReturnType<typeof useToast>["toast"] }) => {
  const sendReminder = (name: string) => {
    toast({
      title: "Reminder Sent",
      description: `Reminder sent to ${name}.`,
    });
  };

  const sendAllReminders = () => {
    toast({
      title: "Reminders Sent",
      description: `Reminders sent to ${missingStaff.length} staff members.`,
    });
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="text-base flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-status-partial" />
            Availability — {month} {CURRENT_YEAR}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Progress value={(submittedStaff.length / totalStaff) * 100} className="h-2 w-24" />
            <span className="text-xs font-semibold">{submittedStaff.length}/{totalStaff} submitted</span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {missingStaff.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-destructive">{missingStaff.length} haven't submitted yet</p>
              <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 px-3" onClick={() => sendAllReminders()}>
                <Bell className="w-3 h-3" />Remind All
              </Button>
            </div>
            <div className="space-y-1">
              {missingStaff.map((staff) => (
                <div key={staff.name} className="flex items-center justify-between py-2 px-3 rounded-lg bg-destructive/5 border border-destructive/10">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold">
                      {staff.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{staff.name}</p>
                      <p className="text-[10px] text-muted-foreground">{staff.role}{staff.lastReminder ? ` · Reminded ${staff.lastReminder}` : ""}</p>
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" className="h-7 text-[11px] gap-1" onClick={() => sendReminder(staff.name)}>
                    <Bell className="w-3.5 h-3.5" />Remind
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default Schedule;
