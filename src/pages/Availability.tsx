import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarCheck, Clock, Send, ChevronDown, ChevronRight, Bell, Mail, MessageSquare,
  AlertCircle, Filter, Users, CalendarDays, Sun, Moon, Sunset, Phone, Eye, Loader2, Database,
} from "lucide-react";
import { useViewRole } from "@/components/AppLayout";
import ProviderAvailabilityView from "@/components/ProviderAvailabilityView";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { staffAvailabilities, dayNames, getDayOfWeek, daysInMonth, type Role } from "@/lib/mockData";
import { useAllAvailability, type AvailabilitySubmission } from "@/hooks/useProviderAvailability";

const allRoles: Role[] = ["MD", "PA", "NP", "MA", "Front Desk"];

// Shift/day request mock data
const shiftRequests = [
  { name: "Dr. Sarah Chen", role: "MD", type: "shift", detail: "Prefers morning shifts only", status: "active" },
  { name: "PA Lisa White", role: "PA", type: "day", detail: "No Fridays in April", status: "active" },
  { name: "MA Jessica Park", role: "MA", type: "shift", detail: "Avoid back-to-back on-call", status: "active" },
  { name: "Dr. James Adams", role: "MD", type: "day", detail: "Off March 15–17 (conference)", status: "active" },
  { name: "Rachel Green", role: "Front Desk", type: "shift", detail: "Morning shifts preferred", status: "active" },
];

const submissionStatus = [
  { name: "Dr. Sarah Chen", role: "MD", submitted: true, date: "Feb 20", lastReminder: null },
  { name: "Dr. James Adams", role: "MD", submitted: true, date: "Feb 18", lastReminder: null },
  { name: "PA Mike Torres", role: "PA", submitted: false, date: null, lastReminder: "Feb 22" },
  { name: "PA Lisa White", role: "PA", submitted: true, date: "Feb 22", lastReminder: null },
  { name: "MA Jessica Park", role: "MA", submitted: true, date: "Feb 19", lastReminder: null },
  { name: "MA David Kim", role: "MA", submitted: false, date: null, lastReminder: null },
  { name: "Rachel Green", role: "Front Desk", submitted: true, date: "Feb 21", lastReminder: null },
  { name: "Tom Harris", role: "Front Desk", submitted: false, date: null, lastReminder: null },
];

const submittedCount = submissionStatus.filter((s) => s.submitted).length;
const totalCount = submissionStatus.length;
const missingStaff = submissionStatus.filter((s) => !s.submitted);

const Availability = () => {
  const { role } = useViewRole();
  const { toast } = useToast();
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);
  const [selectedDbUser, setSelectedDbUser] = useState<string | null>(null);
  const [expandedSection, setExpandedSection] = useState<string | null>("missing");

  // Load real DB submissions
  const { submissions: dbSubmissions, loading: dbLoading } = useAllAvailability(3, 2026);

  const toggleSection = (section: string) =>
    setExpandedSection((prev) => (prev === section ? null : section));

  const sendReminder = (name: string, channel: "app" | "email" | "text") => {
    const label = channel === "app" ? "In-app" : channel === "email" ? "Email" : "Text";
    toast({ title: "Reminder Sent", description: `${label} reminder sent to ${name}.` });
  };

  const sendAllReminders = (channel: "app" | "email" | "text") => {
    const label = channel === "app" ? "In-app" : channel === "email" ? "Email" : "Text";
    toast({ title: "Reminders Sent", description: `${label} reminders sent to ${missingStaff.length} staff members.` });
  };

  // Filter availability grid
  const filtered = staffAvailabilities.filter((s) => {
    if (filterRole !== "all" && s.role !== filterRole) return false;
    if (filterStatus !== "all" && s.status !== filterStatus) return false;
    return true;
  });

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  if (role === "provider") {
    return <ProviderAvailabilityView />;
  }

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Availability</h1>
          <p className="text-muted-foreground mt-1">March 2026 — Team availability overview</p>
        </div>
      </div>

      {/* Summary Bar */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="shrink-0">
                <p className="text-xs text-muted-foreground">Submissions</p>
                <p className="text-xl font-bold">{submittedCount}/{totalCount}</p>
              </div>
              <Progress value={(submittedCount / totalCount) * 100} className="h-2 w-24 sm:w-32" />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="text-xs">Due Feb 25</Badge>
              <Badge variant="outline" className="text-xs">3 days left</Badge>
              {missingStaff.length > 0 && (
                <Badge className="bg-destructive/10 text-destructive border-0 text-xs gap-1">
                  <AlertCircle className="w-3 h-3" />{missingStaff.length} missing
                </Badge>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Missing Submissions with Reminders ── */}
      <Card>
        <CardHeader className="pb-0 cursor-pointer" onClick={() => toggleSection("missing")}>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-destructive" />
              Missing Submissions ({missingStaff.length})
            </CardTitle>
            <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform", expandedSection === "missing" && "rotate-180")} />
          </div>
        </CardHeader>
        <AnimatePresence>
          {expandedSection === "missing" && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <CardContent className="pt-3 space-y-3">
                {missingStaff.length > 0 && (
                  <div className="flex items-center justify-end gap-1.5 flex-wrap">
                    <span className="text-[10px] text-muted-foreground mr-1">Remind all:</span>
                    <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 px-2" onClick={() => sendAllReminders("app")}>
                      <Bell className="w-3 h-3" /><span className="hidden sm:inline">App</span>
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 px-2" onClick={() => sendAllReminders("email")}>
                      <Mail className="w-3 h-3" /><span className="hidden sm:inline">Email</span>
                    </Button>
                    <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 px-2" onClick={() => sendAllReminders("text")}>
                      <MessageSquare className="w-3 h-3" /><span className="hidden sm:inline">Text</span>
                    </Button>
                  </div>
                )}
                {missingStaff.map((staff) => (
                  <div key={staff.name} className="flex items-center justify-between py-2 px-3 rounded-lg bg-destructive/5 border border-destructive/10 gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold shrink-0">
                        {staff.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{staff.name}</p>
                        <p className="text-[10px] text-muted-foreground truncate">
                          {staff.role}{staff.lastReminder ? ` · Reminded ${staff.lastReminder}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => sendReminder(staff.name, "app")}>
                        <Bell className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 hidden sm:flex" onClick={() => sendReminder(staff.name, "email")}>
                        <Mail className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-7 w-7 hidden sm:flex" onClick={() => sendReminder(staff.name, "text")}>
                        <MessageSquare className="w-3.5 h-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* ── Shift & Day Requests ── */}
      <Card>
        <CardHeader className="pb-0 cursor-pointer" onClick={() => toggleSection("requests")}>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-primary" />
              Shift & Day Requests ({shiftRequests.length})
            </CardTitle>
            <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform", expandedSection === "requests" && "rotate-180")} />
          </div>
        </CardHeader>
        <AnimatePresence>
          {expandedSection === "requests" && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <CardContent className="pt-3 space-y-2">
                {shiftRequests.map((req, i) => (
                  <div key={i} className="flex items-start sm:items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/50 transition-colors border border-border/50 gap-2">
                    <div className="flex items-start sm:items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold shrink-0 mt-0.5 sm:mt-0">
                        {req.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-sm font-medium truncate">{req.name}</p>
                          <Badge variant="outline" className="text-[10px] sm:hidden">{req.role}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{req.detail}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Badge variant="outline" className="text-[10px] hidden sm:inline-flex">{req.role}</Badge>
                      <Badge variant={req.type === "shift" ? "default" : "secondary"} className="text-[10px]">
                        {req.type === "shift" ? "Shift" : "Day"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* ── Team Availability Grid ── */}
      <Card>
        <CardHeader className="pb-0 cursor-pointer" onClick={() => toggleSection("grid")}>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-secondary" />
              Staff Availability Grid
            </CardTitle>
            <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform", expandedSection === "grid" && "rotate-180")} />
          </div>
        </CardHeader>
        <AnimatePresence>
          {expandedSection === "grid" && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <CardContent className="pt-3 space-y-3">
                {/* Filters */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                  <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
                    <Select value={filterRole} onValueChange={setFilterRole}>
                      <SelectTrigger className="w-28 sm:w-32 h-8 text-xs"><SelectValue placeholder="Role" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Roles</SelectItem>
                        {allRoles.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                      <SelectTrigger className="w-28 sm:w-36 h-8 text-xs"><SelectValue placeholder="Status" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="submitted">Submitted</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-3 sm:ml-auto text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-status-covered/30" /> Avail</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-destructive/30" /> Block</span>
                    <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-muted" /> None</span>
                  </div>
                </div>

                {/* Grid */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs border-collapse">
                    <thead>
                      <tr className="border-b">
                        <th className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-medium text-muted-foreground min-w-[150px]">Staff</th>
                        {days.map((d) => {
                          const dow = getDayOfWeek(d);
                          const isWknd = dow === 0 || dow === 6;
                          return (
                            <th key={d} className={cn("px-0.5 py-1 text-center font-normal min-w-[24px]", isWknd && "text-muted-foreground/50")}>
                              <div className="text-[10px] text-muted-foreground">{dayNames[dow][0]}</div>
                              <div className={cn("text-[11px]", isWknd && "text-muted-foreground/60")}>{d}</div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map((staff) => {
                        const availSet = new Set(staff.available);
                        const blackoutSet = new Set(staff.blackout);
                        return (
                          <tr
                            key={staff.staffId}
                            className={cn(
                              "border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer",
                              selectedStaff === staff.staffId && "bg-primary/5"
                            )}
                            onClick={() => setSelectedStaff(selectedStaff === staff.staffId ? null : staff.staffId)}
                          >
                            <td className="sticky left-0 z-10 bg-card px-3 py-2">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold">
                                  {staff.staffName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                                </div>
                                <div>
                                  <p className="font-medium text-xs whitespace-nowrap">{staff.staffName}</p>
                                  <div className="flex items-center gap-1">
                                    <Badge variant="outline" className="text-[9px] px-1 py-0">{staff.role}</Badge>
                                    {staff.status === "pending" && (
                                      <Badge variant="outline" className="text-[9px] px-1 py-0 text-status-partial border-status-partial/40">Pending</Badge>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            {days.map((d) => {
                              const isAvail = availSet.has(d);
                              const isBlack = blackoutSet.has(d);
                              return (
                                <td key={d} className="px-0.5 py-1.5 text-center">
                                  <div className={cn(
                                    "w-5 h-5 rounded-sm mx-auto",
                                    isAvail && "bg-status-covered/30",
                                    isBlack && "bg-destructive/30",
                                    !isAvail && !isBlack && "bg-muted/50"
                                  )} />
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Selected staff detail */}
                <AnimatePresence>
                  {selectedStaff && (() => {
                    const staff = staffAvailabilities.find((s) => s.staffId === selectedStaff);
                    if (!staff) return null;
                    return (
                      <motion.div key={staff.staffId} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                        <div className="p-3 rounded-lg border border-border bg-muted/20">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Eye className="w-4 h-4 text-muted-foreground" />
                              <span className="font-semibold text-sm">{staff.staffName}</span>
                              <Badge variant="outline" className="text-[10px]">{staff.role}</Badge>
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {staff.submittedDate ? `Submitted ${staff.submittedDate}` : "Not yet submitted"}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-muted-foreground text-xs">Available Days</p>
                              <p className="font-semibold text-status-covered">{staff.available.length}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground text-xs">Blackout Days</p>
                              <p className="font-semibold text-destructive">{staff.blackout.length}</p>
                            </div>
                            <div>
                              <p className="text-muted-foreground text-xs">Notes</p>
                              <p className="text-xs">{staff.notes || "—"}</p>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })()}
                </AnimatePresence>
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      {/* ── Real DB Submissions ── */}
      <Card>
        <CardHeader className="pb-0 cursor-pointer" onClick={() => toggleSection("db-submissions")}>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Database className="w-4 h-4 text-primary" />
              Provider Submissions ({dbSubmissions.length})
            </CardTitle>
            <div className="flex items-center gap-2">
              {dbLoading && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
              <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform", expandedSection === "db-submissions" && "rotate-180")} />
            </div>
          </div>
        </CardHeader>
        <AnimatePresence>
          {expandedSection === "db-submissions" && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <CardContent className="pt-3 space-y-3">
                {dbSubmissions.length === 0 && !dbLoading && (
                  <p className="text-sm text-muted-foreground text-center py-4">No submissions yet for this month.</p>
                )}

                {dbSubmissions.length > 0 && (
                  <>
                    {/* Summary */}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>{dbSubmissions.filter((s) => s.submittedAt).length} submitted</span>
                      <span>{dbSubmissions.filter((s) => !s.submittedAt).length} in-progress</span>
                    </div>

                    {/* Grid */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs border-collapse">
                        <thead>
                          <tr className="border-b">
                            <th className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-medium text-muted-foreground min-w-[150px]">Provider</th>
                            {days.map((d) => {
                              const dow = getDayOfWeek(d);
                              const isWknd = dow === 0 || dow === 6;
                              return (
                                <th key={d} className={cn("px-0.5 py-1 text-center font-normal min-w-[24px]", isWknd && "text-muted-foreground/50")}>
                                  <div className="text-[10px] text-muted-foreground">{dayNames[dow][0]}</div>
                                  <div className={cn("text-[11px]", isWknd && "text-muted-foreground/60")}>{d}</div>
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody>
                          {dbSubmissions.map((sub) => {
                            const entryMap = new Map(sub.entries.map((e) => [e.day, e]));
                            return (
                              <tr
                                key={sub.userId}
                                className={cn(
                                  "border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer",
                                  selectedDbUser === sub.userId && "bg-primary/5"
                                )}
                                onClick={() => setSelectedDbUser(selectedDbUser === sub.userId ? null : sub.userId)}
                              >
                                <td className="sticky left-0 z-10 bg-card px-3 py-2">
                                  <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold">
                                      {sub.displayName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                                    </div>
                                    <div>
                                      <p className="font-medium text-xs whitespace-nowrap">{sub.displayName}</p>
                                      <div className="flex items-center gap-1">
                                        {sub.submittedAt ? (
                                          <Badge variant="outline" className="text-[9px] px-1 py-0 text-status-covered border-status-covered/40">Submitted</Badge>
                                        ) : (
                                          <Badge variant="outline" className="text-[9px] px-1 py-0 text-status-partial border-status-partial/40">In Progress</Badge>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </td>
                                {days.map((d) => {
                                  const entry = entryMap.get(d);
                                  return (
                                    <td key={d} className="px-0.5 py-1.5 text-center">
                                      <TooltipProvider delayDuration={150}>
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <div className={cn(
                                              "w-5 h-5 rounded-sm mx-auto",
                                              entry?.type === "available" && "bg-status-covered/30",
                                              entry?.type === "unavailable" && "bg-destructive/30",
                                              entry?.type === "preferred" && "bg-primary/30",
                                              !entry && "bg-muted/50"
                                            )} />
                                          </TooltipTrigger>
                                          {entry && (
                                            <TooltipContent side="top" className="text-xs max-w-[200px]">
                                              <p className="font-semibold capitalize">{entry.type}</p>
                                              {entry.location && <p className="text-muted-foreground">📍 {entry.location}</p>}
                                              {entry.shift && <p className="text-muted-foreground">🕐 {entry.shift}</p>}
                                              {entry.notes && <p className="text-muted-foreground mt-0.5">📝 {entry.notes}</p>}
                                            </TooltipContent>
                                          )}
                                        </Tooltip>
                                      </TooltipProvider>
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Legend */}
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-status-covered/30" /> Available</span>
                      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-destructive/30" /> Unavailable</span>
                      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-primary/30" /> Preferred</span>
                      <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-muted/50" /> No Data</span>
                    </div>

                    {/* Selected user detail */}
                    <AnimatePresence>
                      {selectedDbUser && (() => {
                        const sub = dbSubmissions.find((s) => s.userId === selectedDbUser);
                        if (!sub) return null;
                        return (
                          <motion.div key={sub.userId} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                            <div className="p-3 rounded-lg border border-border bg-muted/20">
                              <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <Eye className="w-4 h-4 text-muted-foreground" />
                                  <span className="font-semibold text-sm">{sub.displayName}</span>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {sub.submittedAt ? `Submitted ${new Date(sub.submittedAt).toLocaleDateString()}` : "Not yet submitted"}
                                </span>
                              </div>
                              <div className="grid grid-cols-4 gap-4 text-sm">
                                <div>
                                  <p className="text-muted-foreground text-xs">Available</p>
                                  <p className="font-semibold text-status-covered">{sub.entries.filter((e) => e.type === "available").length}</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground text-xs">Unavailable</p>
                                  <p className="font-semibold text-destructive">{sub.entries.filter((e) => e.type === "unavailable").length}</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground text-xs">Preferred</p>
                                  <p className="font-semibold text-primary">{sub.entries.filter((e) => e.type === "preferred").length}</p>
                                </div>
                                <div>
                                  <p className="text-muted-foreground text-xs">General Notes</p>
                                  <p className="text-xs">{sub.generalNotes || "—"}</p>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })()}
                    </AnimatePresence>
                  </>
                )}
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
};

export default Availability;
