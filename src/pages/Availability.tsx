import { motion } from "framer-motion";
import { CalendarCheck, Clock, Send, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

const submissionStatus = [
  { name: "Dr. Sarah Chen", role: "MD", submitted: true, date: "Feb 20" },
  { name: "Dr. James Adams", role: "MD", submitted: true, date: "Feb 18" },
  { name: "PA Mike Torres", role: "PA", submitted: false, date: null },
  { name: "PA Lisa White", role: "PA", submitted: true, date: "Feb 22" },
  { name: "MA Jessica Park", role: "MA", submitted: true, date: "Feb 19" },
  { name: "MA David Kim", role: "MA", submitted: false, date: null },
  { name: "Rachel Green", role: "Front Desk", submitted: true, date: "Feb 21" },
  { name: "Tom Harris", role: "Front Desk", submitted: false, date: null },
];

const submittedCount = submissionStatus.filter((s) => s.submitted).length;
const totalCount = submissionStatus.length;

const availableDays = [1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 15, 16, 17, 18, 19, 22, 23, 24, 25, 26, 29, 30, 31];
const blackoutDays = [6, 7, 13, 14, 20, 21, 27, 28];

const Availability = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Availability</h1>
          <p className="text-muted-foreground mt-1">March 2026 collection window</p>
        </div>
        <Button className="gap-2">
          <Send className="w-4 h-4" />
          Send Reminders
        </Button>
      </div>

      {/* Progress card */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-sm font-medium">Submissions Received</p>
              <p className="text-2xl font-bold mt-1">
                {submittedCount}/{totalCount}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Deadline</p>
              <p className="text-sm font-semibold">Feb 25, 2026</p>
              <Badge variant="outline" className="mt-1 text-xs">3 days left</Badge>
            </div>
          </div>
          <Progress value={(submittedCount / totalCount) * 100} className="h-2" />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Submission status */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Staff Submissions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {submissionStatus.map((staff) => (
                <div
                  key={staff.name}
                  className="flex items-center justify-between py-2 border-b border-border/50 last:border-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold">
                      {staff.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{staff.name}</p>
                      <p className="text-xs text-muted-foreground">{staff.role}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {staff.submitted ? (
                      <>
                        <Badge className="text-xs bg-status-covered/15 text-status-covered border-0">
                          <CalendarCheck className="w-3 h-3 mr-1" />
                          Submitted
                        </Badge>
                        <span className="text-xs text-muted-foreground">{staff.date}</span>
                      </>
                    ) : (
                      <Badge variant="outline" className="text-xs text-status-partial border-status-partial/40">
                        <Clock className="w-3 h-3 mr-1" />
                        Pending
                      </Badge>
                    )}
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Calendar preview (staff view mockup) */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Your Availability Preview</CardTitle>
            <p className="text-xs text-muted-foreground">Staff view — tap days to toggle</p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-1 mb-2">
              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                <div key={i} className="text-center text-xs font-medium text-muted-foreground py-1">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 31 }, (_, i) => {
                const day = i + 1;
                const isAvailable = availableDays.includes(day);
                const isBlackout = blackoutDays.includes(day);
                return (
                  <button
                    key={day}
                    className={`aspect-square rounded-lg text-xs font-medium flex items-center justify-center transition-colors ${
                      isBlackout
                        ? "bg-destructive/15 text-destructive line-through"
                        : isAvailable
                        ? "bg-status-covered/15 text-status-covered"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded bg-status-covered/40" />
                Available
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded bg-destructive/40" />
                Blackout
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </motion.div>
  );
};

export default Availability;
