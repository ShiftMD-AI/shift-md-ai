import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, CalendarCheck, Clock, Save, Trash2 } from "lucide-react";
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

const shiftOptions = [
  { id: "morning", label: "Morning (8AM–4PM)" },
  { id: "mid", label: "Mid (12PM–12AM)" },
  { id: "evening", label: "Evening (4PM–12AM)" },
];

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
