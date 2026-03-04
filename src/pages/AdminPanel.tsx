import { useState } from "react";
import { motion } from "framer-motion";
import { Settings2, CalendarClock, Users, Bell, Save, MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

const locations = [
  {
    id: "loc-1",
    name: "Chandler Urgent Care",
    address: "3000 S Alma School Rd, Chandler, AZ 85248",
    staffCount: 12,
    shiftsToday: 6,
    coverageStatus: "full" as const,
  },
  {
    id: "loc-2",
    name: "Gilbert Urgent Care",
    address: "1501 N Gilbert Rd, Gilbert, AZ 85234",
    staffCount: 9,
    shiftsToday: 5,
    coverageStatus: "partial" as const,
  },
  {
    id: "loc-3",
    name: "Scottsdale Urgent Care",
    address: "7301 E Shea Blvd, Scottsdale, AZ 85260",
    staffCount: 14,
    shiftsToday: 7,
    coverageStatus: "full" as const,
  },
  {
    id: "loc-4",
    name: "Mesa Urgent Care",
    address: "460 N Mesa Dr, Mesa, AZ 85201",
    staffCount: 8,
    shiftsToday: 4,
    coverageStatus: "gap" as const,
  },
];

const staffSubmissions = [
  { name: "Dr. Sarah Chen", role: "MD", submitted: true, date: "Feb 20" },
  { name: "Dr. James Adams", role: "MD", submitted: true, date: "Feb 18" },
  { name: "PA Mike Torres", role: "PA", submitted: false, date: null },
  { name: "PA Lisa White", role: "PA", submitted: true, date: "Feb 22" },
  { name: "MA Jessica Park", role: "MA", submitted: true, date: "Feb 19" },
  { name: "MA David Kim", role: "MA", submitted: false, date: null },
  { name: "Rachel Green", role: "Front Desk", submitted: true, date: "Feb 21" },
  { name: "Tom Harris", role: "Front Desk", submitted: false, date: null },
];

const submittedCount = staffSubmissions.filter((s) => s.submitted).length;

const AdminPanel = () => {
  const { toast } = useToast();
  const [deadlineDay, setDeadlineDay] = useState("25");
  const [autoReminders, setAutoReminders] = useState(true);
  const [reminderDaysBefore, setReminderDaysBefore] = useState("3");
  const [windowOpen, setWindowOpen] = useState(true);

  const handleSaveSettings = () => {
    toast({
      title: "Settings Saved",
      description: "Availability collection settings have been updated.",
    });
  };

  const handleSendReminders = () => {
    const pending = staffSubmissions.filter((s) => !s.submitted);
    toast({
      title: "Reminders Sent",
      description: `Reminders sent to ${pending.length} staff member(s).`,
    });
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Admin Panel</h1>
        <p className="text-muted-foreground mt-1">Manage availability windows, deadlines & notifications</p>
      </div>

      <Tabs defaultValue="locations" className="space-y-4">
        <TabsList>
          <TabsTrigger value="locations">Locations</TabsTrigger>
          <TabsTrigger value="collection">Collection Window</TabsTrigger>
          <TabsTrigger value="submissions">Submissions</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        {/* Locations */}
        <TabsContent value="locations" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-secondary" />
                  All Locations
                </CardTitle>
                <Badge variant="outline" className="text-xs">{locations.length} locations</Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3">
                {locations.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-border/50 hover:bg-muted/30 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <MapPin className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold">{loc.name}</p>
                        <p className="text-xs text-muted-foreground">{loc.address}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-medium">{loc.staffCount} staff</p>
                        <p className="text-xs text-muted-foreground">{loc.shiftsToday} shifts today</p>
                      </div>
                      <Badge
                        className={cn(
                          "text-xs border-0",
                          loc.coverageStatus === "full" && "bg-status-covered/15 text-status-covered",
                          loc.coverageStatus === "partial" && "bg-status-partial/15 text-status-partial",
                          loc.coverageStatus === "gap" && "bg-status-gap/15 text-status-gap"
                        )}
                      >
                        {loc.coverageStatus === "full" ? "Full Coverage" : loc.coverageStatus === "partial" ? "Partial" : "Gaps"}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Collection Window */}
        <TabsContent value="collection" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-secondary" />
                Monthly Collection Window
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">Collection Window Status</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {windowOpen ? "Staff can currently submit availability" : "Window is closed"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={windowOpen ? "default" : "outline"} className="text-xs">
                    {windowOpen ? "Open" : "Closed"}
                  </Badge>
                  <Switch checked={windowOpen} onCheckedChange={setWindowOpen} />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm">Submission Deadline (Day of Month)</Label>
                  <Select value={deadlineDay} onValueChange={setDeadlineDay}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 28 }, (_, i) => (
                        <SelectItem key={i + 1} value={String(i + 1)}>
                          {i + 1}{["st", "nd", "rd"][i] || "th"} of each month
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm">Collecting For</Label>
                  <Input value="March 2026" disabled className="bg-muted" />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveSettings} className="gap-2">
                  <Save className="w-4 h-4" />
                  Save Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Submissions */}
        <TabsContent value="submissions" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="w-5 h-5 text-secondary" />
                  Staff Submissions — March 2026
                </CardTitle>
                <Button size="sm" variant="outline" onClick={handleSendReminders} className="gap-1.5 text-xs">
                  <Bell className="w-3.5 h-3.5" />
                  Send Reminders
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3 mb-4">
                <Progress value={(submittedCount / staffSubmissions.length) * 100} className="h-2 flex-1" />
                <span className="text-sm font-semibold whitespace-nowrap">
                  {submittedCount}/{staffSubmissions.length}
                </span>
              </div>

              <div className="space-y-1">
                {staffSubmissions.map((staff) => (
                  <div
                    key={staff.name}
                    className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold">
                        {staff.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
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
                            Submitted
                          </Badge>
                          <span className="text-xs text-muted-foreground">{staff.date}</span>
                        </>
                      ) : (
                        <Badge variant="outline" className="text-xs text-status-partial border-status-partial/40">
                          Pending
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications */}
        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Bell className="w-5 h-5 text-secondary" />
                Reminder Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-sm font-medium">Automatic Reminders</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Send reminders to staff who haven't submitted
                  </p>
                </div>
                <Switch checked={autoReminders} onCheckedChange={setAutoReminders} />
              </div>

              {autoReminders && (
                <div className="space-y-2">
                  <Label className="text-sm">Days Before Deadline</Label>
                  <Select value={reminderDaysBefore} onValueChange={setReminderDaysBefore}>
                    <SelectTrigger className="w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 5, 7].map((d) => (
                        <SelectItem key={d} value={String(d)}>
                          {d} day{d > 1 ? "s" : ""} before
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveSettings} className="gap-2">
                  <Save className="w-4 h-4" />
                  Save Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </motion.div>
  );
};

export default AdminPanel;
