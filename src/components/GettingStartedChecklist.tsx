import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown, ChevronUp, Rocket, Calendar, Users, CalendarCheck, Send, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useStaffMembers } from "@/hooks/useStaffMembers";
import { useScheduleAssignments } from "@/hooks/useScheduleAssignments";
import { useSchedulePublications } from "@/hooks/useSchedulePublication";
import { useClinicInfo } from "@/hooks/useClinicConfig";

interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  icon: typeof Check;
  href: string;
}

const DISMISS_KEY = "shiftmd_checklist_dismissed";

interface GettingStartedChecklistProps {
  onOpenGenerate?: () => void;
  onOpenPublish?: () => void;
}

const GettingStartedChecklist = ({ onOpenGenerate, onOpenPublish }: GettingStartedChecklistProps) => {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(DISMISS_KEY) === "true");

  // Dynamic completion checks
  const { data: clinicInfo } = useClinicInfo();
  const { data: staffMembers = [] } = useStaffMembers();
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const nextMonth = currentMonth === 12 ? 1 : currentMonth + 1;
  const nextYear = currentMonth === 12 ? currentYear + 1 : currentYear;
  const { data: assignments } = useScheduleAssignments(nextMonth, nextYear);
  const { publications } = useSchedulePublications(currentMonth, currentYear);

  const clinicConfigured = !!clinicInfo?.name;
  const providersInvited = staffMembers.length >= 2;
  const availabilityOpen = false; // Would check provider_availability for next month window
  const scheduleGenerated = assignments ? Object.keys(assignments).length > 0 : false;
  const schedulePublished = publications.length > 0;

  const items: ChecklistItem[] = [
    { id: "clinic", label: "Clinic configured", done: clinicConfigured, icon: Rocket, href: "/settings" },
    { id: "providers", label: "Providers invited", done: providersInvited, icon: Users, href: "/staff" },
    { id: "availability", label: "Open availability window for next month", done: availabilityOpen, icon: CalendarCheck, href: "/availability" },
    { id: "generate", label: "Generate your first schedule", done: scheduleGenerated, icon: Calendar, href: "#" },
    { id: "publish", label: "Publish and notify staff", done: schedulePublished, icon: Send, href: "#" },
  ];

  const allDone = items.every((i) => i.done);
  const doneCount = items.filter((i) => i.done).length;

  useEffect(() => {
    if (allDone) {
      const t = setTimeout(() => {
        localStorage.setItem(DISMISS_KEY, "true");
        setDismissed(true);
      }, 3000);
      return () => clearTimeout(t);
    }
  }, [allDone]);

  if (dismissed) return null;

  return (
    <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="border-secondary/30 bg-secondary/5">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Rocket className="w-4 h-4 text-secondary" />
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold">{allDone ? "All set!" : "Getting Started"}</h3>
                <span className="text-xs text-muted-foreground">{doneCount}/{items.length}</span>
              </div>
              <div className="h-1.5 w-20 rounded-full bg-secondary/20 overflow-hidden">
                <div className="h-full bg-secondary transition-all duration-500" style={{ width: `${(doneCount / items.length) * 100}%` }} />
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setCollapsed(!collapsed)}>
                {collapsed ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </Button>
              <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground" onClick={() => { localStorage.setItem(DISMISS_KEY, "true"); setDismissed(true); }}>
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                <div className="mt-3 space-y-1.5">
                  {items.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        if (item.done) return;
                        if (item.id === "generate" && onOpenGenerate) { onOpenGenerate(); return; }
                        if (item.id === "publish" && onOpenPublish) { onOpenPublish(); return; }
                        navigate(item.href);
                      }}
                      className={cn(
                        "w-full flex items-center gap-2.5 px-2.5 py-2 min-h-[44px] rounded-[var(--radius)] text-left text-sm transition-colors",
                        item.done ? "text-muted-foreground" : "hover:bg-secondary/10 text-foreground cursor-pointer"
                      )}
                    >
                      <div className={cn(
                        "w-5 h-5 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors",
                        item.done ? "bg-secondary border-secondary" : "border-border"
                      )}>
                        {item.done && <Check className="w-3 h-3 text-secondary-foreground" />}
                      </div>
                      <span className={cn(item.done && "line-through")}>{item.label}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default GettingStartedChecklist;
