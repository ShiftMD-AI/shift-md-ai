import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Users,
  Clock,
  AlertTriangle,
  CalendarCheck,
  Sparkles,
  TrendingUp,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ScheduleCalendarMini from "@/components/ScheduleCalendarMini";

const stats = [
  { label: "Total Staff", value: "18", icon: Users, trend: "+2 this month", href: "/staff" },
  { label: "Scheduled Hours", value: "1,284", icon: Clock, trend: "96% filled", href: "/schedule" },
  { label: "Coverage Gaps", value: "3", icon: AlertTriangle, variant: "warning" as const, href: "/schedule" },
  { label: "Availability In", value: "14/18", icon: CalendarCheck, trend: "4 pending", href: "/availability" },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0 },
};

const Dashboard = () => {
  const navigate = useNavigate();
  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-8">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">March 2026 schedule overview</p>
        </div>
        <Button size="lg" className="bg-secondary text-secondary-foreground hover:bg-secondary/90 gap-2 shadow-md">
          <Sparkles className="w-4 h-4" />
          Generate Schedule
        </Button>
      </motion.div>

      {/* Stats */}
      <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card
            key={stat.label}
            className="border-border/60 cursor-pointer hover:border-primary/30 hover:shadow-md transition-all group"
            onClick={() => navigate(stat.href)}
          >
            <CardContent className="p-4 md:p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                  <p className="text-2xl md:text-3xl font-bold mt-1">{stat.value}</p>
                  {stat.trend && (
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {stat.trend}
                    </p>
                  )}
                  {stat.variant === "warning" && (
                    <Badge variant="destructive" className="mt-2 text-xs">
                      Needs attention
                    </Badge>
                  )}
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

      {/* Calendar */}
      <motion.div variants={item}>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Monthly Overview</CardTitle>
          </CardHeader>
          <CardContent>
            <ScheduleCalendarMini />
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent activity */}
      <motion.div variants={item}>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { text: "Dr. Sarah Chen submitted availability for March", time: "2 hours ago", type: "availability" },
                { text: "Schedule draft generated for March 2026", time: "1 day ago", type: "schedule" },
                { text: "PA Mike Torres requested shift swap on Mar 15", time: "2 days ago", type: "swap" },
                { text: "MA Jessica Park updated blackout dates", time: "3 days ago", type: "availability" },
              ].map((activity, i) => (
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
