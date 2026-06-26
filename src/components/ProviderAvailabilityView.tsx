import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarCheck, Send, Plus, X, MapPin, Clock, StickyNote, Lock, Loader2, ChevronLeft, ChevronRight, Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ProviderPreferencesCard from "@/components/ProviderPreferencesCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { dayNames, shiftTypes } from "@/lib/mockData";
import { useProviderAvailability, type AvailabilityType, type DayEntry } from "@/hooks/useProviderAvailability";
import { useIsAvailabilityLocked } from "@/hooks/useSchedulePublication";
import { useAuth } from "@/contexts/AuthContext";
import { getDaysInMonth, getDay, format, addMonths } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { staffMembers } from "@/lib/mockData";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { useStaffMembers } from "@/hooks/useStaffMembers";
import { hoursForShift } from "@/lib/shiftHours";

const locations = ["Main Clinic", "Satellite Office", "Urgent Care", "Telehealth"];

const typeColors: Record<AvailabilityType, string> = {
  available: "bg-status-covered/40 border-status-covered/60",
  unavailable: "bg-destructive/30 border-destructive/50",
  preferred: "bg-primary/30 border-primary/50",
};

const typeBadgeColors: Record<AvailabilityType, string> = {
  available: "bg-status-covered/20 text-status-covered border-status-covered/30",
  unavailable: "bg-destructive/20 text-destructive border-destructive/30",
  preferred: "bg-primary/20 text-primary border-primary/30",
};

const CURRENT_MONTH = new Date().getMonth() + 1; // 1-indexed
const CURRENT_YEAR = new Date().getFullYear();
const MAX_ADVANCE_MONTHS = 9;

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const ProviderAvailabilityView = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [aiSuggesting, setAiSuggesting] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [viewMonth, setViewMonth] = useState(CURRENT_MONTH);
  const [viewYear, setViewYear] = useState(CURRENT_YEAR);

  const {
    entries, generalNotes, setGeneralNotes, loading, saving, submittedAt,
    saveDay: saveDayToDb, removeDay: removeDayFromDb, submitAvailability: submitToDb,
  } = useProviderAvailability(viewMonth, viewYear);

  const { isLocked: isPublished, lockReasons, loading: lockLoading } = useIsAvailabilityLocked(viewMonth, viewYear);

  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [markMode, setMarkMode] = useState<AvailabilityType>("available");

  // Detail form state for selected day
  const [detailLocation, setDetailLocation] = useState<string>("");
  const [detailShift, setDetailShift] = useState<string>("");
  const [detailNotes, setDetailNotes] = useState<string>("");
  const [notesDebounce, setNotesDebounce] = useState<ReturnType<typeof setTimeout> | null>(null);

  // Dynamic calendar calculations
  const totalDays = getDaysInMonth(new Date(viewYear, viewMonth - 1));
  const firstDow = getDay(new Date(viewYear, viewMonth - 1, 1)); // 0=Sun
  const entryMap = useMemo(() => {
    const map = new Map<number, DayEntry>();
    entries.forEach((e) => map.set(e.day, e));
    return map;
  }, [entries]);

  const days = Array.from({ length: totalDays }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDow }, (_, i) => i);

  // Helper to get day of week for any day in the current view month
  const getDayOfWeekForDay = (day: number) => getDay(new Date(viewYear, viewMonth - 1, day));

  // Month navigation
  const canGoBack = viewYear > CURRENT_YEAR || (viewYear === CURRENT_YEAR && viewMonth > CURRENT_MONTH);
  const maxDate = addMonths(new Date(CURRENT_YEAR, CURRENT_MONTH - 1, 1), MAX_ADVANCE_MONTHS);
  const canGoForward = new Date(viewYear, viewMonth - 1, 1) < maxDate;

  const goToPrevMonth = () => {
    setSelectedDay(null);
    if (viewMonth === 1) { setViewMonth(12); setViewYear(viewYear - 1); }
    else { setViewMonth(viewMonth - 1); }
  };
  const goToNextMonth = () => {
    setSelectedDay(null);
    if (viewMonth === 12) { setViewMonth(1); setViewYear(viewYear + 1); }
    else { setViewMonth(viewMonth + 1); }
  };

  // AI Suggest handler
  const handleAiSuggest = async () => {
    if (!user || isPublished) return;
    setAiSuggesting(true);
    setAiSummary(null);
    try {
      const mockStaff = staffMembers[0];
      const providerContext = `
Provider: ${user.email}
Role: ${mockStaff.role}
Employment Type: ${mockStaff.type} (${mockStaff.type === "FT" ? "Full-Time ~160hrs/mo" : "Part-Time ~80hrs/mo"})
Seniority: ${mockStaff.seniority} years
On-Call Eligible: ${mockStaff.onCallEligible ? "Yes" : "No"}
${mockStaff.rotationPattern ? `Rotation: Every ${mockStaff.rotationPattern.frequency} weekends, ${mockStaff.rotationPattern.blockFridayBefore ? "block Friday before" : ""} ${mockStaff.rotationPattern.blockMondayTuesdayAfter ? "block Mon/Tue after" : ""}` : "No rotation pattern"}
Leave Banks: PTO ${mockStaff.leaveBank.pto.total - mockStaff.leaveBank.pto.used} remaining, Sick ${mockStaff.leaveBank.sick.total - mockStaff.leaveBank.sick.used} remaining, CME ${mockStaff.leaveBank.cme.total - mockStaff.leaveBank.cme.used} remaining
Existing entries this month: ${entries.length > 0 ? entries.map(e => `Day ${e.day}: ${e.type}`).join(", ") : "None yet"}
General notes: ${generalNotes || "None"}
`.trim();

      const { data, error } = await supabase.functions.invoke("suggest-availability", {
        body: { month: viewMonth, year: viewYear, totalDays, providerContext },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const suggestions = data.entries as Array<{ day: number; type: string; shift?: string; notes?: string }>;
      if (!suggestions || suggestions.length === 0) {
        toast({ title: "No suggestions", description: "AI couldn't generate suggestions. Try again.", variant: "destructive" });
        return;
      }

      // Save each suggested entry, skipping days that already have entries
      for (const s of suggestions) {
        if (s.day < 1 || s.day > totalDays) continue;
        if (!["available", "unavailable", "preferred"].includes(s.type)) continue;
        if (entryMap.has(s.day)) continue;
        await saveDayToDb({
          day: s.day,
          type: s.type as AvailabilityType,
          ...(s.shift && s.shift !== "" && { shift: s.shift }),
          ...(s.notes && { notes: s.notes }),
        });
      }

      setAiSummary(data.summary || `Suggested ${suggestions.length} days of availability.`);
      toast({ title: "AI Suggestions Applied", description: `${suggestions.length} days suggested. Review and adjust as needed.` });
    } catch (err: any) {
      console.error("AI suggest error:", err);
      toast({ title: "AI Suggestion Failed", description: err.message || "Please try again.", variant: "destructive" });
    } finally {
      setAiSuggesting(false);
    }
  };

  const handleDayClick = (day: number) => {
    if (isPublished) return;
    if (selectedDay === day) {
      setSelectedDay(null);
      return;
    }
    setSelectedDay(day);
    const existing = entryMap.get(day);
    if (existing) {
      setMarkMode(existing.type);
      setDetailLocation(existing.location || "");
      setDetailShift(existing.shift || "");
      setDetailNotes(existing.notes || "");
    } else {
      setDetailLocation("");
      setDetailShift("");
      setDetailNotes("");
    }
  };

  const handleSaveDay = async () => {
    if (selectedDay === null) return;
    const entry: DayEntry = {
      day: selectedDay,
      type: markMode,
      ...(detailLocation && detailLocation !== "any" && { location: detailLocation }),
      ...(detailShift && detailShift !== "any" && { shift: detailShift }),
      ...(detailNotes.trim() && { notes: detailNotes.trim() }),
    };
    await saveDayToDb(entry);
    setSelectedDay(null);
  };

  const handleRemoveDay = async (day: number) => {
    await removeDayFromDb(day);
    if (selectedDay === day) setSelectedDay(null);
  };

  const handleGeneralNotesChange = (value: string) => {
    if (notesDebounce) clearTimeout(notesDebounce);
    const timeout = setTimeout(() => {
      setGeneralNotes(value);
    }, 1000);
    setNotesDebounce(timeout);
  };

  const markedCount = entries.length;
  const availableCount = entries.filter((e) => e.type === "available").length;
  const unavailableCount = entries.filter((e) => e.type === "unavailable").length;
  const preferredCount = entries.filter((e) => e.type === "preferred").length;

  // Hours tally vs. monthly minimum
  const { data: allStaff = [] } = useStaffMembers();
  const myStaff = useMemo(
    () => allStaff.find((s) => s.userId === user?.id),
    [allStaff, user?.id]
  );
  const targetHours = myStaff?.monthlyHours ?? 160;
  const selectedHours = useMemo(
    () =>
      entries
        .filter((e) => e.type === "available" || e.type === "preferred")
        .reduce((sum, e) => sum + hoursForShift(e.shift), 0),
    [entries]
  );
  const hoursRemaining = Math.max(0, targetHours - selectedHours);
  const meetsMinimum = selectedHours >= targetHours;
  const pct = Math.min(100, Math.round((selectedHours / Math.max(targetHours, 1)) * 100));

  // Weekend shifts tally (Fri=5, Sat=6, Sun=0)
  const targetWeekendShifts = (myStaff as any)?.minWeekendShifts ?? 2;
  const selectedWeekendShifts = useMemo(
    () =>
      entries.filter((e) => {
        if (e.type !== "available" && e.type !== "preferred") return false;
        const dow = getDay(new Date(viewYear, viewMonth - 1, e.day));
        return dow === 0 || dow === 5 || dow === 6;
      }).length,
    [entries, viewMonth, viewYear]
  );
  const weekendRemaining = Math.max(0, targetWeekendShifts - selectedWeekendShifts);
  const meetsWeekend = selectedWeekendShifts >= targetWeekendShifts;
  const weekendPct = Math.min(100, Math.round((selectedWeekendShifts / Math.max(targetWeekendShifts, 1)) * 100));

  if (loading || lockLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-muted-foreground">Please sign in to submit availability.</p>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">My Availability</h1>
          <p className="text-sm text-muted-foreground mt-1">{monthNames[viewMonth - 1]} {viewYear}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {isPublished && (
            <Badge variant="secondary" className="text-xs gap-1 bg-muted text-muted-foreground">
              <Lock className="w-3 h-3" />Locked
            </Badge>
          )}
          {submittedAt && (
            <Badge variant="outline" className="text-xs text-status-covered border-status-covered/30">
              Submitted
            </Badge>
          )}
          <Badge variant="outline" className="text-xs">Due Feb 25</Badge>
          <div className="flex items-center gap-2 ml-auto">
            <Button variant="outline" size="sm" onClick={handleAiSuggest} className="gap-1.5 h-8" disabled={isPublished || aiSuggesting}>
              {aiSuggesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">AI Suggest</span>
              <span className="sm:hidden">AI</span>
            </Button>
            <Button size="sm" onClick={submitToDb} className="gap-1.5 h-8" disabled={isPublished || saving}>
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Submit
            </Button>
          </div>
        </div>
      </div>

      {/* Published lock banner */}
      {isPublished && (
        <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/50 px-4 py-3">
          <Lock className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-muted-foreground">
              Availability submissions are locked for this month. You can still view your entries but cannot make changes.
            </p>
            {lockReasons.length > 0 && (
              <ul className="text-xs text-muted-foreground mt-1 space-y-0.5">
                {lockReasons.map((r, i) => (
                  <li key={i} className="flex items-center gap-1">• {r}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* AI Summary banner */}
      {aiSummary && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
          <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm text-foreground font-medium">AI Suggestions Applied</p>
            <p className="text-xs text-muted-foreground mt-0.5">{aiSummary}</p>
          </div>
          <Button size="icon" variant="ghost" className="h-6 w-6 shrink-0" onClick={() => setAiSummary(null)}>
            <X className="w-3 h-3" />
          </Button>
        </motion.div>
      )}

      {/* Hours progress vs. monthly minimum */}
      <div
        className={cn(
          "rounded-lg border px-4 py-3 space-y-2 transition-colors",
          meetsMinimum
            ? "border-status-covered/40 bg-status-covered/10"
            : "border-status-partial/40 bg-status-partial/10"
        )}
      >
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Clock className={cn("w-4 h-4", meetsMinimum ? "text-status-covered" : "text-status-partial")} />
      {/* Hours + Weekend progress */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div
          className={cn(
            "rounded-lg border px-4 py-3 space-y-2 transition-colors",
            meetsMinimum
              ? "border-status-covered/40 bg-status-covered/10"
              : "border-status-partial/40 bg-status-partial/10"
          )}
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Clock className={cn("w-4 h-4", meetsMinimum ? "text-status-covered" : "text-status-partial")} />
              <span>
                <span className="font-semibold">{selectedHours}</span>
                <span className="text-muted-foreground"> / {targetHours} hrs picked</span>
              </span>
            </div>
            {meetsMinimum ? (
              <Badge className="text-[10px] bg-status-covered/20 text-status-covered border-status-covered/30">
                Minimum met ✓
              </Badge>
            ) : (
              <span className="text-xs font-medium text-status-partial">
                {hoursRemaining} hrs to go
              </span>
            )}
          </div>
          <Progress
            value={pct}
            className={cn("h-1.5", !meetsMinimum && "[&>div]:bg-status-partial")}
          />
        </div>

        <div
          className={cn(
            "rounded-lg border px-4 py-3 space-y-2 transition-colors",
            meetsWeekend
              ? "border-status-covered/40 bg-status-covered/10"
              : "border-status-partial/40 bg-status-partial/10"
          )}
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-sm font-medium">
              <CalendarCheck className={cn("w-4 h-4", meetsWeekend ? "text-status-covered" : "text-status-partial")} />
              <span>
                <span className="font-semibold">{selectedWeekendShifts}</span>
                <span className="text-muted-foreground"> / {targetWeekendShifts} weekend shifts</span>
                <span className="text-muted-foreground text-xs"> (Fri–Sun)</span>
              </span>
            </div>
            {meetsWeekend ? (
              <Badge className="text-[10px] bg-status-covered/20 text-status-covered border-status-covered/30">
                Minimum met ✓
              </Badge>
            ) : (
              <span className="text-xs font-medium text-status-partial">
                {weekendRemaining} to go
              </span>
            )}
          </div>
          <Progress
            value={weekendPct}
            className={cn("h-1.5", !meetsWeekend && "[&>div]:bg-status-partial")}
          />
        </div>
      </div>

      {/* Summary chips */}
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline" className="text-xs gap-1">
          <CalendarCheck className="w-3 h-3" />{markedCount} days marked
        </Badge>
        {availableCount > 0 && (
          <Badge className={cn("text-xs border", typeBadgeColors.available)}>{availableCount} available</Badge>
        )}
        {unavailableCount > 0 && (
          <Badge className={cn("text-xs border", typeBadgeColors.unavailable)}>{unavailableCount} unavailable</Badge>
        )}
        {preferredCount > 0 && (
          <Badge className={cn("text-xs border", typeBadgeColors.preferred)}>{preferredCount} preferred</Badge>
        )}
      </div>

      {/* Scheduling Preferences */}
      <ProviderPreferencesCard isPublished={isPublished} />

      <div className="space-y-5">
        {/* Calendar */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={goToPrevMonth} disabled={!canGoBack}>
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <CardTitle className="text-base min-w-[140px] text-center">
                  {monthNames[viewMonth - 1]} {viewYear}
                </CardTitle>
                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={goToNextMonth} disabled={!canGoForward}>
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex items-center gap-1">
                {(["available", "unavailable", "preferred"] as AvailabilityType[]).map((type) => (
                  <Button
                    key={type}
                    size="sm"
                    variant={markMode === type ? "default" : "outline"}
                    className="h-7 text-[11px] capitalize"
                    onClick={() => setMarkMode(type)}
                    disabled={isPublished}
                  >
                    {type}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Day headers */}
            <div className="grid grid-cols-7 gap-1 mb-1">
              {dayNames.map((d) => (
                <div key={d} className="text-center text-[10px] font-medium text-muted-foreground py-1">{d}</div>
              ))}
            </div>
            {/* Calendar grid */}
            <div className="grid grid-cols-7 gap-1">
              {blanks.map((b) => <div key={`b-${b}`} />)}
              {days.map((day) => {
                const entry = entryMap.get(day);
                const isSelected = selectedDay === day;
                const dow = getDayOfWeekForDay(day);
                const isWknd = dow === 0 || dow === 6;
                return (
                  <button
                    key={day}
                    onClick={() => handleDayClick(day)}
                    disabled={isPublished}
                    className={cn(
                      "relative aspect-square rounded-md border text-sm font-medium transition-all flex flex-col items-center justify-center gap-0.5",
                      isSelected && "ring-2 ring-primary ring-offset-1 ring-offset-background",
                      entry ? cn(typeColors[entry.type], "border") : "border-border hover:bg-muted/50",
                      isWknd && !entry && "bg-muted/30",
                      isPublished && "opacity-70 cursor-default",
                    )}
                  >
                    <span className={cn("text-xs", isWknd && !entry && "text-muted-foreground")}>{day}</span>
                    {entry && (
                      <div className="flex items-center gap-0.5">
                        {entry.location && <MapPin className="w-2.5 h-2.5 text-muted-foreground" />}
                        {entry.shift && <Clock className="w-2.5 h-2.5 text-muted-foreground" />}
                        {entry.notes && <StickyNote className="w-2.5 h-2.5 text-muted-foreground" />}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-3 sm:gap-4 mt-3 text-[10px] sm:text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><span className={cn("w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-sm", typeColors.available)} /> Avail</span>
              <span className="flex items-center gap-1"><span className={cn("w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-sm", typeColors.unavailable)} /> Unavail</span>
              <span className="flex items-center gap-1"><span className={cn("w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-sm", typeColors.preferred)} /> Pref</span>
            </div>
          </CardContent>
        </Card>

        {/* Mobile-friendly list view */}
        <div className="sm:hidden">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Your Days ({entries.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {entries.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-4">
                  Tap days on the calendar above to mark your availability
                </p>
              ) : (
                entries
                  .sort((a, b) => a.day - b.day)
                  .map((entry) => (
                    <div
                      key={entry.day}
                      className="flex items-center justify-between py-2 px-2.5 rounded-md bg-muted/30 text-sm"
                      onClick={() => handleDayClick(entry.day)}
                    >
                      <div className="flex items-center gap-2">
                        <span className={cn("w-2 h-2 rounded-full", typeColors[entry.type])} />
                        <span className="font-medium">
                          {dayNames[getDayOfWeekForDay(entry.day)]} {entry.day}
                        </span>
                        <Badge variant="outline" className={cn("text-[10px] capitalize", typeBadgeColors[entry.type])}>
                          {entry.type}
                        </Badge>
                      </div>
                      {!isPublished && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-6 w-6"
                          onClick={(e) => { e.stopPropagation(); handleRemoveDay(entry.day); }}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Day Detail Dialog (popup over calendar) */}
        <Dialog open={selectedDay !== null} onOpenChange={(open) => { if (!open) setSelectedDay(null); }}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {selectedDay !== null && `${dayNames[getDayOfWeekForDay(selectedDay)]}, ${monthNames[viewMonth - 1]} ${selectedDay}`}
              </DialogTitle>
            </DialogHeader>
            {selectedDay !== null && (
              <div className="space-y-3">
                {/* Type selector */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 block">Status</label>
                  <div className="flex gap-1">
                    {(["available", "unavailable", "preferred"] as AvailabilityType[]).map((type) => (
                      <Button
                        key={type}
                        size="sm"
                        variant={markMode === type ? "default" : "outline"}
                        className="h-7 text-[11px] capitalize flex-1"
                        onClick={() => setMarkMode(type)}
                      >
                        {type}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Location (optional) */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />Location <span className="text-muted-foreground/60">(optional)</span>
                  </label>
                  <Select value={detailLocation} onValueChange={setDetailLocation}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Any location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">Any location</SelectItem>
                      {locations.map((loc) => (
                        <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Shift (optional) */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3" />Shift <span className="text-muted-foreground/60">(optional)</span>
                  </label>
                  <Select value={detailShift} onValueChange={setDetailShift}>
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Any shift" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">Any shift</SelectItem>
                      {shiftTypes.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Notes (optional) */}
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1 flex items-center gap-1">
                    <StickyNote className="w-3 h-3" />Notes <span className="text-muted-foreground/60">(optional)</span>
                  </label>
                  <Textarea
                    value={detailNotes}
                    onChange={(e) => setDetailNotes(e.target.value)}
                    placeholder="e.g. Prefer morning, need to leave by 3pm..."
                    className="text-xs min-h-[60px] resize-none"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <Button onClick={handleSaveDay} className="flex-1 h-8 text-xs gap-1" disabled={saving}>
                    {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                    Save Day
                  </Button>
                  {selectedDay !== null && entryMap.has(selectedDay) && (
                    <Button variant="outline" className="h-8 text-xs" onClick={() => handleRemoveDay(selectedDay)}>
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* General notes */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">General Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              defaultValue={generalNotes}
              onChange={(e) => handleGeneralNotesChange(e.target.value)}
              placeholder="Any overall preferences or notes for the scheduler..."
              className="text-xs min-h-[70px] resize-none"
              disabled={isPublished}
            />
          </CardContent>
        </Card>

        {/* Entries summary */}
        {entries.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Marked Days ({entries.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 max-h-[250px] overflow-y-auto">
              {entries
                .sort((a, b) => a.day - b.day)
                .map((entry) => (
                  <div
                    key={entry.day}
                    className="flex items-center justify-between py-1.5 px-2 rounded-md bg-muted/30 text-xs cursor-pointer hover:bg-muted/50"
                    onClick={() => handleDayClick(entry.day)}
                  >
                    <div className="flex items-center gap-2">
                      <span className={cn("w-2 h-2 rounded-full", typeColors[entry.type])} />
                      <span className="font-medium">
                        {dayNames[getDayOfWeekForDay(entry.day)]} {entry.day}
                      </span>
                      <Badge variant="outline" className="text-[9px] capitalize">{entry.type}</Badge>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground">
                      {entry.location && <span className="text-[10px]">{entry.location}</span>}
                      {entry.shift && <Badge variant="outline" className="text-[9px]">{entry.shift}</Badge>}
                      {!isPublished && (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-5 w-5"
                          onClick={(e) => { e.stopPropagation(); handleRemoveDay(entry.day); }}
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
            </CardContent>
          </Card>
        )}
      </div>
    </motion.div>
  );
};

export default ProviderAvailabilityView;
