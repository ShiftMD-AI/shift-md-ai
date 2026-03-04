import { useState, useMemo } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, CalendarCheck, Clock, Save, Trash2, Sparkles, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

const staffData: Record<string, {
  name: string; role: string; type: string; hours: string;
  seniority: number; email: string;
}> = {
  "1": { name: "Dr. Sarah Chen", role: "MD", type: "FT", hours: "160", seniority: 5, email: "sarah.chen@clinic.com" },
  "2": { name: "Dr. James Adams", role: "MD", type: "FT", hours: "160", seniority: 8, email: "james.adams@clinic.com" },
  "3": { name: "PA Mike Torres", role: "PA", type: "FT", hours: "140", seniority: 3, email: "mike.torres@clinic.com" },
  "4": { name: "PA Lisa White", role: "PA", type: "PT", hours: "80", seniority: 2, email: "lisa.white@clinic.com" },
  "5": { name: "MA Jessica Park", role: "MA", type: "FT", hours: "160", seniority: 4, email: "jessica.park@clinic.com" },
  "6": { name: "MA David Kim", role: "MA", type: "FT", hours: "160", seniority: 1, email: "david.kim@clinic.com" },
  "7": { name: "Rachel Green", role: "Front Desk", type: "FT", hours: "160", seniority: 6, email: "rachel.green@clinic.com" },
  "8": { name: "Tom Harris", role: "Front Desk", type: "PT", hours: "80", seniority: 1, email: "tom.harris@clinic.com" },
};

// Other staff submissions (mock data representing who has submitted)
const otherStaffSubmissions: Record<string, { name: string; role: string; status: "submitted" | "pending"; availableDays: number[]; preferredShifts: string[] }> = {
  "1": { name: "Dr. Sarah Chen", role: "MD", status: "submitted", availableDays: [1,2,3,4,5,8,9,10,11,12,15,16,17,18,19,22,23,24,25,26,29,30,31], preferredShifts: ["morning"] },
  "2": { name: "Dr. James Adams", role: "MD", status: "submitted", availableDays: [1,2,3,5,6,8,9,10,12,13,15,16,17,19,20,22,23,24,26,27,29,30], preferredShifts: ["morning","mid"] },
  "3": { name: "PA Mike Torres", role: "PA", status: "pending", availableDays: [], preferredShifts: [] },
  "4": { name: "PA Lisa White", role: "PA", status: "submitted", availableDays: [1,3,5,8,10,12,15,17,19,22,24,26,29,31], preferredShifts: ["evening"] },
  "5": { name: "MA Jessica Park", role: "MA", status: "submitted", availableDays: [1,2,3,4,5,6,8,9,10,11,12,13,15,16,17,18,19,20,22,23,24,25,26,27,29,30,31], preferredShifts: ["morning","mid"] },
  "6": { name: "MA David Kim", role: "MA", status: "pending", availableDays: [], preferredShifts: [] },
  "7": { name: "Rachel Green", role: "Front Desk", status: "submitted", availableDays: [1,2,3,4,5,8,9,10,11,12,15,16,17,18,19,22,23,24,25,26,29,30,31], preferredShifts: ["morning"] },
  "8": { name: "Tom Harris", role: "Front Desk", status: "pending", availableDays: [], preferredShifts: [] },
};

const shiftOptions = [
  { id: "morning", label: "Morning (8AM–4PM)" },
  { id: "mid", label: "Mid (12PM–12AM)" },
  { id: "evening", label: "Evening (4PM–12AM)" },
];

const shiftColors: Record<string, string> = {
  morning: "bg-role-md/15 text-role-md border-role-md/30",
  mid: "bg-role-pa/15 text-role-pa border-role-pa/30",
  evening: "bg-role-ma/15 text-role-ma border-role-ma/30",
};

const roleBadgeClass: Record<string, string> = {
  MD: "bg-role-md text-primary-foreground",
  PA: "bg-role-pa text-secondary-foreground",
  MA: "bg-role-ma text-primary-foreground",
  "Front Desk": "bg-role-frontdesk text-primary-foreground",
};

// March 2026 calendar
const daysInMonth = 31;
const firstDayOfWeek = 0; // March 1, 2026 is a Sunday

const StaffProfile = () => {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const staff = staffData[id || ""];

  const [availableDays, setAvailableDays] = useState<number[]>([]);
  const [blackoutDays, setBlackoutDays] = useState<number[]>([]);
  const [selectionMode, setSelectionMode] = useState<"available" | "blackout">("available");
  const [preferredShifts, setPreferredShifts] = useState<string[]>([]);
  const [avoidShifts, setAvoidShifts] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [simulatedSchedule, setSimulatedSchedule] = useState<{ day: number; shift: string }[] | null>(null);

  if (!staff) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <p className="text-muted-foreground">Staff member not found.</p>
        <Link to="/staff">
          <Button variant="outline">Back to Roster</Button>
        </Link>
      </div>
    );
  }

  const toggleDay = (day: number) => {
    if (selectionMode === "available") {
      // Remove from blackout if present
      setBlackoutDays((prev) => prev.filter((d) => d !== day));
      setAvailableDays((prev) =>
        prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
      );
    } else {
      // Remove from available if present
      setAvailableDays((prev) => prev.filter((d) => d !== day));
      setBlackoutDays((prev) =>
        prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
      );
    }
  };

  const toggleShiftPref = (shiftId: string) => {
    setAvoidShifts((prev) => prev.filter((s) => s !== shiftId));
    setPreferredShifts((prev) =>
      prev.includes(shiftId) ? prev.filter((s) => s !== shiftId) : [...prev, shiftId]
    );
  };

  const toggleShiftAvoid = (shiftId: string) => {
    setPreferredShifts((prev) => prev.filter((s) => s !== shiftId));
    setAvoidShifts((prev) =>
      prev.includes(shiftId) ? prev.filter((s) => s !== shiftId) : [...prev, shiftId]
    );
  };

  const handleSubmit = () => {
    toast({
      title: "Availability Submitted",
      description: `${staff.name}'s availability for March 2026 has been saved.`,
    });
  };

  // Simulate schedule based on current preferences + other submitted staff
  const runSimulation = () => {
    if (availableDays.length === 0) {
      toast({ title: "No availability set", description: "Mark your available days first before simulating.", variant: "destructive" });
      return;
    }
    setSimulating(true);
    setSimulatedSchedule(null);

    // Simulate AI processing delay
    setTimeout(() => {
      const monthlyHoursTarget = parseInt(staff.hours);
      const shiftHours = 8;
      const maxShifts = Math.floor(monthlyHoursTarget / shiftHours);
      const preferred = preferredShifts.length > 0 ? preferredShifts : ["morning", "mid", "evening"];

      const schedule: { day: number; shift: string }[] = [];
      const shuffledDays = [...availableDays].sort(() => Math.random() - 0.3);

      for (const day of shuffledDays) {
        if (schedule.length >= maxShifts) break;
        // Pick preferred shift, weighted by preference
        const shift = preferred[Math.floor(Math.random() * preferred.length)];
        // Don't double-schedule same day
        if (!schedule.find(s => s.day === day)) {
          schedule.push({ day, shift });
        }
      }

      schedule.sort((a, b) => a.day - b.day);
      setSimulatedSchedule(schedule);
      setSimulating(false);
    }, 1500);
  };

  const submittedCount = Object.values(otherStaffSubmissions).filter(s => s.status === "submitted").length;
  const totalStaff = Object.keys(otherStaffSubmissions).length;

  const initials = staff.name.split(" ").map((n) => n[0]).join("").slice(0, 2);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link to="/staff">
          <Button variant="ghost" size="icon" className="shrink-0">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="flex items-center gap-4 flex-1">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center text-sm font-bold">
            {initials}
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">{staff.name}</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <Badge className={`text-xs ${roleBadgeClass[staff.role]}`}>{staff.role}</Badge>
              <span className="text-xs text-muted-foreground">{staff.type} · {staff.hours}h/mo · {staff.seniority} yrs seniority</span>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="availability" className="space-y-4">
        <TabsList>
          <TabsTrigger value="availability">Availability</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="simulate">Simulate</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        {/* Availability Tab */}
        <TabsContent value="availability" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">March 2026 Availability</CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    Submission deadline: <span className="font-semibold text-foreground">Feb 25, 2026</span>
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={selectionMode === "available" ? "default" : "outline"}
                    onClick={() => setSelectionMode("available")}
                    className="text-xs gap-1.5"
                  >
                    <CalendarCheck className="w-3.5 h-3.5" />
                    Available
                  </Button>
                  <Button
                    size="sm"
                    variant={selectionMode === "blackout" ? "destructive" : "outline"}
                    onClick={() => setSelectionMode("blackout")}
                    className="text-xs gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Blackout
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {/* Day headers */}
              <div className="grid grid-cols-7 gap-1 mb-1">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                  <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1.5">
                    {d}
                  </div>
                ))}
              </div>
              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-1">
                {/* Empty cells for offset */}
                {Array.from({ length: firstDayOfWeek }, (_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const day = i + 1;
                  const isAvailable = availableDays.includes(day);
                  const isBlackout = blackoutDays.includes(day);
                  return (
                    <button
                      key={day}
                      onClick={() => toggleDay(day)}
                      className={`aspect-square rounded-lg text-sm font-medium flex items-center justify-center transition-all cursor-pointer border-2 ${
                        isBlackout
                          ? "bg-destructive/15 text-destructive border-destructive/40"
                          : isAvailable
                          ? "bg-status-covered/15 text-status-covered border-status-covered/40"
                          : "bg-muted text-muted-foreground border-transparent hover:border-muted-foreground/20"
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              {/* Legend */}
              <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-status-covered/30 border border-status-covered/40" />
                  Available ({availableDays.length})
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-destructive/30 border border-destructive/40" />
                  Blackout ({blackoutDays.length})
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-muted border border-transparent" />
                  Unset
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="e.g. Prefer not to open on weekends, attending conference Mar 10-12..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[80px]"
              />
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button onClick={handleSubmit} className="gap-2">
              <Save className="w-4 h-4" />
              Submit Availability
            </Button>
          </div>
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value="preferences" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Preferred Shifts</CardTitle>
              <p className="text-xs text-muted-foreground">Select shifts you'd like to work</p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {shiftOptions.map((shift) => (
                  <Button
                    key={shift.id}
                    size="sm"
                    variant={preferredShifts.includes(shift.id) ? "default" : "outline"}
                    onClick={() => toggleShiftPref(shift.id)}
                    className="text-xs"
                  >
                    {shift.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Shifts to Avoid</CardTitle>
              <p className="text-xs text-muted-foreground">Select shifts you'd prefer not to work</p>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {shiftOptions.map((shift) => (
                  <Button
                    key={shift.id}
                    size="sm"
                    variant={avoidShifts.includes(shift.id) ? "destructive" : "outline"}
                    onClick={() => toggleShiftAvoid(shift.id)}
                    className="text-xs"
                  >
                    {shift.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Simulate Tab */}
        <TabsContent value="simulate" className="space-y-4">
          {/* Who has submitted */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Staff Submissions ({submittedCount}/{totalStaff})</CardTitle>
              <p className="text-xs text-muted-foreground">Based on who has submitted availability so far</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.entries(otherStaffSubmissions)
                  .filter(([key]) => key !== id)
                  .map(([key, s]) => (
                    <div key={key} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50 text-xs">
                      <div className={`w-2 h-2 rounded-full ${s.status === "submitted" ? "bg-status-covered" : "bg-muted-foreground/30"}`} />
                      <span className="truncate">{s.name.split(" ").slice(-1)[0]}</span>
                      <Badge variant={s.status === "submitted" ? "default" : "outline"} className="text-[10px] ml-auto px-1.5 py-0">
                        {s.status === "submitted" ? "In" : "—"}
                      </Badge>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          {/* Simulate button */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Schedule Simulation
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                Preview a possible schedule based on your availability ({availableDays.length} days), preferences, and other submitted staff
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button onClick={runSimulation} disabled={simulating} className="gap-2 w-full sm:w-auto">
                {simulating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {simulating ? "Simulating..." : "Run Simulation"}
              </Button>

              {simulatedSchedule && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{simulatedSchedule.length} shifts</span>
                    <span>{simulatedSchedule.length * 8}h total (target: {staff.hours}h)</span>
                  </div>

                  {/* Simulated calendar */}
                  <div className="grid grid-cols-7 gap-1 mb-1">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                      <div key={d} className="text-center text-xs font-medium text-muted-foreground py-1">
                        {d}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {Array.from({ length: daysInMonth }, (_, i) => {
                      const day = i + 1;
                      const scheduled = simulatedSchedule.find(s => s.day === day);
                      return (
                        <div
                          key={day}
                          className={`aspect-square rounded-lg text-xs font-medium flex flex-col items-center justify-center border ${
                            scheduled
                              ? shiftColors[scheduled.shift]
                              : "bg-muted/30 text-muted-foreground border-transparent"
                          }`}
                        >
                          <span>{day}</span>
                          {scheduled && (
                            <span className="text-[9px] leading-none mt-0.5 capitalize">{scheduled.shift.slice(0, 3)}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Legend */}
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground pt-1">
                    {shiftOptions.map(s => (
                      <div key={s.id} className="flex items-center gap-1.5">
                        <div className={`w-3 h-3 rounded border ${shiftColors[s.id]}`} />
                        {s.label.split(" ")[0]}
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-muted-foreground italic">
                    ⚠ This is a preview only — your actual schedule may differ based on clinic coverage needs and admin adjustments.
                  </p>
                </motion.div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history">
          <Card>
            <CardContent className="p-6">
              <div className="text-center text-muted-foreground py-8">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No submission history yet.</p>
                <p className="text-xs mt-1">Past availability submissions will appear here.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
};

export default StaffProfile;
