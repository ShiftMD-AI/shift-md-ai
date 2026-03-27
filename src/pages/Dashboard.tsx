import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Users, Clock, AlertTriangle, CalendarCheck, Sparkles, TrendingUp, ChevronRight,
  Phone, Briefcase, HeartPulse, GraduationCap, Calendar,
} from "lucide-react";
import GenerateScheduleDialog from "@/components/GenerateScheduleDialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useViewRole } from "@/components/AppLayout";
import { SELF_ID } from "@/lib/constants";
import {
  staffMembers, buildMockSchedule, buildOnCallSummaries,
  generatePayPeriods, daysInMonth, recentActivity, leaveRequests,
} from "@/lib/mockData";

const schedule = buildMockSchedule();
const onCallSummaries = buildOnCallSummaries(schedule);
const payPeriods = generatePayPeriods(daysInMonth);

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } };

// Provider-specific data (Dr. Sarah Chen)
const self = staffMembers.find((s) => s.id === SELF_ID)!;
const selfOnCall = onCallSummaries.find((o) => o.staffId === SELF_ID);

const Dashboard = () => {
  const navigate = useNavigate();
  const { role } = useViewRole();
  const isAdmin = role === "admin";
  const [generateOpen, setGenerateOpen] = useState(false);

  const handleDashboardGenerate = (prompt: string, _isPublic: boolean) => {
    // Navigate to schedule page after generation
    navigate("/schedule");
  };

  const submittedCount = staffMembers.filter((s) => s.availabilityStatus === "submitted").length;
  const totalGaps = 3;

  // Admin stats
  const adminStats = [
    { label: "Total Staff", value: String(staffMembers.length), icon: Users, trend: "+1 this month", href: "/staff" },
    { label: "Scheduled Hours", value: "1,284", icon: Clock, trend: "96% filled", href: "/schedule" },
    { label: "Coverage Gaps", value: String(totalGaps), icon: AlertTriangle, variant: "warning" as const, href: "/schedule" },
    { label: "Availability In", value: `${submittedCount}/${staffMembers.length}`, icon: CalendarCheck, trend: `${staffMembers.length - submittedCount} pending`, href: "/availability" },
  ];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            {isAdmin ? "Dashboard" : `Welcome, ${self.name.split(" ")[0]}`}
          </h1>
          <p className="text-muted-foreground mt-1">
            March 2026 {isAdmin ? "schedule overview" : "— your schedule at a glance"}
          </p>
        </div>
        {isAdmin && (
          <>
            <Button size="lg" className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2 shadow-md" onClick={() => setGenerateOpen(true)}>
              <Sparkles className="w-4 h-4" />
              Generate Schedule
            </Button>
            <GenerateScheduleDialog open={generateOpen} onOpenChange={setGenerateOpen} onGenerate={handleDashboardGenerate} />
          </>
        )}
      </motion.div>

      {isAdmin ? (
        <>
          {/* Admin Stats */}
          <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {adminStats.map((stat) => (
              <Card key={stat.label} className="cursor-pointer hover:border-primary/30 hover:shadow-md transition-all group" onClick={() => navigate(stat.href)}>
                <CardContent className="p-4 md:p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                      <p className="text-2xl md:text-3xl font-bold mt-1">{stat.value}</p>
                      {stat.trend && <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><TrendingUp className="w-3 h-3" />{stat.trend}</p>}
                      {stat.variant === "warning" && <Badge variant="destructive" className="mt-2 text-xs">Needs attention</Badge>}
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                        <stat.icon className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </motion.div>

          {/* Admin: On-Call Fairness + Leave Summary */}
          <motion.div variants={item} className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2"><Phone className="w-4 h-4 text-shift-oncall" />On-Call Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {onCallSummaries.map((oc) => (
                    <div key={oc.staffId} className="flex items-center justify-between py-1.5">
                      <span className="text-sm font-medium">{oc.staffName}</span>
                      <div className="flex items-center gap-3 text-xs">
                        <span className="text-muted-foreground">This period: <span className="font-semibold text-foreground">{oc.thisPayPeriod}</span></span>
                        <span className="text-muted-foreground">YTD: <span className="font-semibold text-foreground">{oc.yearToDate}</span></span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg flex items-center gap-2"><Briefcase className="w-4 h-4 text-leave-pto" />Leave Balances Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {staffMembers.filter(s => ["MD", "PA", "NP"].includes(s.role)).map((s) => {
                    const ptoRemaining = s.leaveBank.pto.total - s.leaveBank.pto.used;
                    const isLow = ptoRemaining <= 5;
                    return (
                      <div key={s.id} className="flex items-center justify-between py-1.5">
                        <span className="text-sm">{s.name}</span>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={`text-[10px] ${isLow ? "border-destructive/50 text-destructive" : ""}`}>
                            PTO: {ptoRemaining}d
                          </Badge>
                          <Badge variant="outline" className="text-[10px]">Sick: {s.leaveBank.sick.total - s.leaveBank.sick.used}d</Badge>
                          <Badge variant="outline" className="text-[10px]">CME: {s.leaveBank.cme.total - s.leaveBank.cme.used}d</Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </>
      ) : (
        <>
          {/* Provider: Personal Summary Cards */}
          <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Leave Bank */}
            <Card className="col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2"><Briefcase className="w-4 h-4 text-leave-pto" />Leave Bank</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  {([
                    { type: "PTO", icon: Briefcase, color: "text-leave-pto", bank: self.leaveBank.pto },
                    { type: "Sick", icon: HeartPulse, color: "text-leave-sick", bank: self.leaveBank.sick },
                    { type: "CME", icon: GraduationCap, color: "text-leave-cme", bank: self.leaveBank.cme },
                  ] as const).map((l) => {
                    const remaining = l.bank.total - l.bank.used;
                    const pct = (remaining / l.bank.total) * 100;
                    const isLow = remaining <= 5 && l.bank.total > 0;
                    return (
                      <div key={l.type} className="text-center space-y-2">
                        <l.icon className={`w-5 h-5 mx-auto ${l.color}`} />
                        <p className="text-xs font-medium text-muted-foreground">{l.type}</p>
                        <p className={`text-2xl font-bold ${isLow ? "text-destructive" : ""}`}>{remaining}</p>
                        <p className="text-[10px] text-muted-foreground">of {l.bank.total} days</p>
                        <Progress value={pct} className="h-1.5" />
                        {isLow && <Badge variant="destructive" className="text-[10px]">Low</Badge>}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* On-Call This Period */}
            <Card>
              <CardContent className="p-4 flex flex-col items-center justify-center h-full">
                <Phone className="w-6 h-6 text-shift-oncall mb-2" />
                <p className="text-xs text-muted-foreground">Call Shifts (Period)</p>
                <p className="text-3xl font-bold mt-1">{selfOnCall?.thisPayPeriod ?? 0}</p>
                <p className="text-[10px] text-muted-foreground mt-1">YTD: {selfOnCall?.yearToDate ?? 0}</p>
              </CardContent>
            </Card>

            {/* Next Shift */}
            <Card>
              <CardContent className="p-4 flex flex-col items-center justify-center h-full">
                <Calendar className="w-6 h-6 text-secondary mb-2" />
                <p className="text-xs text-muted-foreground">Next Shift</p>
                <p className="text-lg font-bold mt-1">Mar 4</p>
                <p className="text-xs text-muted-foreground">Morning · 8AM–4PM</p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Provider: Working Weekends Preview */}
          <motion.div variants={item}>
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Upcoming Working Weekends</CardTitle>
                  {self.rotationPattern && (
                    <Badge variant="outline" className="text-xs">Every {self.rotationPattern.frequency}th weekend</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-3">
                  {["March", "April", "May"].map((month, i) => (
                    <div key={month} className="p-3 rounded-lg bg-muted/50 text-center">
                      <p className="text-xs font-semibold text-muted-foreground mb-1">{month} 2026</p>
                      <p className="text-sm font-bold">{i === 0 ? "Mar 14-15" : i === 1 ? "Apr 18-19" : "May 23-24"}</p>
                      {self.rotationPattern?.blockFridayBefore && (
                        <p className="text-[10px] text-muted-foreground mt-0.5">Fri blocked</p>
                      )}
                      {self.rotationPattern?.blockMondayTuesdayAfter && (
                        <p className="text-[10px] text-muted-foreground">Mon-Tue off</p>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </>
      )}

      {/* Recent Activity */}
      <motion.div variants={item}>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recentActivity.slice(0, isAdmin ? 7 : 4).map((activity, i) => (
                <div key={i} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0">
                  <div className="w-2 h-2 rounded-full bg-secondary mt-2 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">{activity.text}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
};

export default Dashboard;
