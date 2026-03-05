import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useViewRole } from "@/components/AppLayout";
import { motion } from "framer-motion";
import {
  ArrowLeft, CalendarCheck, Clock, Save, Trash2, Sparkles, Loader2,
  Briefcase, HeartPulse, GraduationCap, RotateCcw, Phone, ChevronRight, Bot,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  staffMembers, roleBadgeMap, daysInMonth, firstDayOfWeek, leaveRequests,
  prefillAvailability,
  type RotationFrequency, type LeaveType,
} from "@/lib/mockData";

const shiftOptions = [
  { id: "morning", label: "Morning (8AM–4PM)" },
  { id: "mid", label: "Mid (12PM–12AM)" },
  { id: "evening", label: "Evening (4PM–12AM)" },
  { id: "oncall", label: "On-Call (10PM–6AM)" },
];

const StaffProfile = () => {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { role: viewRole } = useViewRole();
  const isAdmin = viewRole === "admin";
  const staff = staffMembers.find((s) => s.id === (id || ""));

  const prefill = staff ? prefillAvailability(staff) : { available: [], blackout: [] };
  const [availableDays, setAvailableDays] = useState<number[]>(prefill.available);
  const [blackoutDays, setBlackoutDays] = useState<number[]>(prefill.blackout);
  const [selectionMode, setSelectionMode] = useState<"available" | "blackout">("available");
  const [preferredShifts, setPreferredShifts] = useState<string[]>([]);
  const [aiPrefilled, setAiPrefilled] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [notes, setNotes] = useState("");
  const [rotationFreq, setRotationFreq] = useState<string>(
    staff?.rotationPattern?.frequency?.toString() || ""
  );
  const [blockFriday, setBlockFriday] = useState(staff?.rotationPattern?.blockFridayBefore ?? false);
  const [blockMonTue, setBlockMonTue] = useState(staff?.rotationPattern?.blockMondayTuesdayAfter ?? false);

  if (!staff) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <p className="text-muted-foreground">Staff member not found.</p>
        <Link to="/staff"><Button variant="outline">Back to Roster</Button></Link>
      </div>
    );
  }

  const toggleDay = (day: number) => {
    if (selectionMode === "available") {
      setBlackoutDays((prev) => prev.filter((d) => d !== day));
      setAvailableDays((prev) => prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]);
    } else {
      setAvailableDays((prev) => prev.filter((d) => d !== day));
      setBlackoutDays((prev) => prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]);
    }
    setAiPrefilled(false); // user modified the AI suggestion
  };

  const handleSubmit = () => {
    setSubmitted(true);
    toast({ title: "Availability Submitted", description: `${staff.name}'s availability for March 2026 has been saved.` });
  };

  const handleSaveRotation = () => {
    toast({ title: "Rotation Pattern Saved", description: `Working every ${rotationFreq}th weekend with blocking preferences saved.` });
  };

  const ptoRemaining = staff.leaveBank.pto.total - staff.leaveBank.pto.used;
  const sickRemaining = staff.leaveBank.sick.total - staff.leaveBank.sick.used;
  const cmeRemaining = staff.leaveBank.cme.total - staff.leaveBank.cme.used;
  const staffLeaves = leaveRequests.filter((lr) => lr.staffId === staff.id);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/staff">
          <Button variant="ghost" size="icon" className="shrink-0"><ArrowLeft className="w-4 h-4" /></Button>
        </Link>
        <div className="flex items-center gap-4 flex-1">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-sm font-bold">
            {staff.initials}
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">{staff.name}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge className={`text-xs ${roleBadgeMap[staff.role]}`}>{staff.role}</Badge>
              <span className="text-xs text-muted-foreground">{staff.type} · {staff.monthlyHours}h/mo · {staff.seniority} yrs</span>
              {staff.onCallEligible && <Badge variant="outline" className="text-[10px]"><Phone className="w-2.5 h-2.5 mr-0.5" />On-Call Eligible</Badge>}
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="availability" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="availability">Availability</TabsTrigger>
          <TabsTrigger value="leave">Leave Bank</TabsTrigger>
          <TabsTrigger value="rotation">Rotation</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
        </TabsList>

        {/* Availability Tab */}
        <TabsContent value="availability" className="space-y-4">
          {/* AI Prefill Banner */}
          {aiPrefilled && !submitted && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-start gap-3 p-3 rounded-lg border border-primary/20 bg-primary/5"
            >
              <Bot className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium">AI-Prefilled Availability</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  This calendar was pre-populated based on your rotation pattern
                  {staff.rotationPattern ? ` (every ${staff.rotationPattern.frequency}th weekend)` : ""}
                  {staff.rotationPattern?.blockFridayBefore ? ", Friday blocking" : ""}
                  {staff.rotationPattern?.blockMondayTuesdayAfter ? ", Mon-Tue recovery" : ""}
                  , and approved leave. Review and adjust before submitting.
                </p>
              </div>
              <Badge variant="secondary" className="text-[10px] shrink-0 gap-1">
                <Sparkles className="w-3 h-3" />
                AI Generated
              </Badge>
            </motion.div>
          )}

          {submitted && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-3 p-3 rounded-lg border border-status-covered/30 bg-status-covered/5"
            >
              <CalendarCheck className="w-5 h-5 text-status-covered" />
              <p className="text-sm font-medium text-status-covered">Availability submitted for March 2026</p>
            </motion.div>
          )}

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">March 2026 Availability</CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">Deadline: <span className="font-semibold text-foreground">Feb 25, 2026</span></p>
                </div>
                <div className="flex gap-2">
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
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: firstDayOfWeek }, (_, i) => <div key={`e-${i}`} />)}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = i + 1;
                  const isAvailable = availableDays.includes(day);
                  const isBlackout = blackoutDays.includes(day);
                  return (
                    <button key={day} onClick={() => toggleDay(day)} disabled={submitted}
                      className={cn("aspect-square rounded-lg text-sm font-medium flex items-center justify-center transition-all cursor-pointer border-2",
                        isBlackout ? "bg-destructive/15 text-destructive border-destructive/40" :
                        isAvailable ? "bg-status-covered/15 text-status-covered border-status-covered/40" :
                        "bg-muted text-muted-foreground border-transparent hover:border-muted-foreground/20",
                        submitted && "opacity-60 cursor-not-allowed"
                      )}>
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
              <Textarea placeholder="Additional scheduling notes..." value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[80px]" disabled={submitted} />
            </CardContent>
          </Card>
          {!submitted && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                {aiPrefilled && <><Sparkles className="w-3 h-3" /> AI-suggested — review before submitting</>}
              </p>
              <Button onClick={handleSubmit} className="gap-2"><Save className="w-4 h-4" />Submit Availability</Button>
            </div>
          )}
        </TabsContent>

        {/* Leave Bank Tab */}
        <TabsContent value="leave" className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            {([
              { type: "PTO" as LeaveType, icon: Briefcase, color: "text-leave-pto", total: staff.leaveBank.pto.total, used: staff.leaveBank.pto.used },
              { type: "Sick" as LeaveType, icon: HeartPulse, color: "text-leave-sick", total: staff.leaveBank.sick.total, used: staff.leaveBank.sick.used },
              { type: "CME" as LeaveType, icon: GraduationCap, color: "text-leave-cme", total: staff.leaveBank.cme.total, used: staff.leaveBank.cme.used },
            ]).map((l) => {
              const remaining = l.total - l.used;
              const pct = l.total > 0 ? (remaining / l.total) * 100 : 0;
              const isLow = remaining <= 5 && l.total > 0;
              return (
                <Card key={l.type}>
                  <CardContent className="p-4 text-center space-y-2">
                    <l.icon className={`w-6 h-6 mx-auto ${l.color}`} />
                    <p className="text-xs font-semibold text-muted-foreground">{l.type}</p>
                    <p className={cn("text-3xl font-bold", isLow && "text-destructive")}>{remaining}</p>
                    <p className="text-[10px] text-muted-foreground">of {l.total} days remaining</p>
                    <Progress value={pct} className="h-2" />
                    {isLow && <Badge variant="destructive" className="text-[10px]">Running Low</Badge>}
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Leave History */}
          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-base">Leave Requests</CardTitle></CardHeader>
            <CardContent>
              {staffLeaves.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No leave requests</p>
              ) : (
                <div className="space-y-2">
                  {staffLeaves.map((lr) => (
                    <div key={lr.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div>
                        <p className="text-sm font-medium">{lr.leaveType} — Mar {lr.startDay}{lr.endDay !== lr.startDay ? `–${lr.endDay}` : ""}</p>
                        <p className="text-xs text-muted-foreground">{lr.endDay - lr.startDay + 1} day(s)</p>
                      </div>
                      <Badge variant={lr.status === "approved" ? "default" : "outline"} className="text-xs">
                        {lr.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Rotation Tab */}
        <TabsContent value="rotation" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <RotateCcw className="w-4 h-4 text-secondary" />Weekend Rotation Pattern
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {isAdmin ? "Define the recurring weekend schedule for this provider" : "Your recurring weekend schedule — managed by your admin"}
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium">How often do you work weekends?</p>
                <Select value={rotationFreq} onValueChange={setRotationFreq} disabled={!isAdmin}>
                  <SelectTrigger className="w-56"><SelectValue placeholder="Select frequency" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2">Every 2nd weekend</SelectItem>
                    <SelectItem value="3">Every 3rd weekend</SelectItem>
                    <SelectItem value="4">Every 4th weekend</SelectItem>
                    <SelectItem value="5">Every 5th weekend</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-3">
                <label className={cn("flex items-center gap-3", isAdmin ? "cursor-pointer" : "opacity-60 cursor-not-allowed")}>
                  <input type="checkbox" checked={blockFriday} onChange={(e) => setBlockFriday(e.target.checked)} className="rounded border-border" disabled={!isAdmin} />
                  <span className="text-sm">Block Friday before working weekend</span>
                </label>
                <label className={cn("flex items-center gap-3", isAdmin ? "cursor-pointer" : "opacity-60 cursor-not-allowed")}>
                  <input type="checkbox" checked={blockMonTue} onChange={(e) => setBlockMonTue(e.target.checked)} className="rounded border-border" disabled={!isAdmin} />
                  <span className="text-sm">Block Monday & Tuesday after working weekend</span>
                </label>
              </div>
              {!isAdmin && (
                <p className="text-xs text-muted-foreground flex items-center gap-1.5 p-2 rounded-[var(--radius)] bg-muted/50 border border-border">
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  Contact your admin to update your rotation pattern
                </p>
              )}
              {isAdmin && (
                <Button onClick={handleSaveRotation} className="gap-2"><Save className="w-4 h-4" />Save Pattern</Button>
              )}
            </CardContent>
          </Card>

          {/* 3-Month Rolling Preview */}
          {rotationFreq && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">3-Month Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  {["March 2026", "April 2026", "May 2026"].map((month, i) => (
                    <div key={month} className="p-3 rounded-lg border bg-muted/30 text-center">
                      <p className="text-xs font-semibold text-muted-foreground mb-2">{month}</p>
                      <p className="text-sm font-bold">
                        {i === 0 ? "14–15" : i === 1 ? "18–19" : "23–24"}
                      </p>
                      <p className="text-[10px] text-muted-foreground mt-1">Working Weekend</p>
                      {blockFriday && <p className="text-[10px] text-destructive mt-0.5">Fri blocked</p>}
                      {blockMonTue && <p className="text-[10px] text-destructive">Mon-Tue off</p>}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Preferred Shifts</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {shiftOptions.map((shift) => (
                  <Button key={shift.id} size="sm"
                    variant={preferredShifts.includes(shift.id) ? "default" : "outline"}
                    onClick={() => setPreferredShifts((prev) => prev.includes(shift.id) ? prev.filter((s) => s !== shift.id) : [...prev, shift.id])}
                    className="text-xs">
                    {shift.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
};

export default StaffProfile;
