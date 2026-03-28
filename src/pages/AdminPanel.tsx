import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CalendarClock, Users, Bell, Save, MapPin, Plus, Pencil, Trash2, X, CalendarDays, Filter, Eye, ChevronRight } from "lucide-react";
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
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { staffAvailabilities, dayNames, getDayOfWeek, daysInMonth, clinicLocations, roleLabelMap, type Role } from "@/lib/mockData";

const locations = clinicLocations;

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

type Location = {
  id: string;
  name: string;
  address: string;
  staffCount: number;
  shiftsToday: number;
  coverageStatus: "full" | "partial" | "gap";
};

type MobileSection = "availability" | "locations" | "collection" | "submissions" | "notifications" | null;

const mobileSections: { key: MobileSection; icon: typeof CalendarDays; label: string; description: string }[] = [
  { key: "availability", icon: CalendarDays, label: "Availability", description: "Staff availability overview" },
  { key: "locations", icon: MapPin, label: "Locations", description: `${locations.length} clinic locations` },
  { key: "collection", icon: CalendarClock, label: "Collection Window", description: "Deadlines & window status" },
  { key: "submissions", icon: Users, label: "Submissions", description: `${submittedCount}/${staffSubmissions.length} submitted` },
  { key: "notifications", icon: Bell, label: "Reminders", description: "Auto-reminder settings" },
];

const AdminPanel = () => {
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [mobileSection, setMobileSection] = useState<MobileSection>(null);
  const [deadlineDay, setDeadlineDay] = useState("25");
  const [autoReminders, setAutoReminders] = useState(true);
  const [reminderDaysBefore, setReminderDaysBefore] = useState("3");
  const [windowOpen, setWindowOpen] = useState(true);
  const [allLocations, setAllLocations] = useState<Location[]>(locations);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [formName, setFormName] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formStaffCount, setFormStaffCount] = useState("");
  const [formCoverage, setFormCoverage] = useState<"full" | "partial" | "gap">("full");

  const resetForm = () => {
    setFormName("");
    setFormAddress("");
    setFormStaffCount("");
    setFormCoverage("full");
    setEditingLocation(null);
    setIsAddingNew(false);
  };

  const openEdit = (loc: Location) => {
    setEditingLocation(loc);
    setIsAddingNew(false);
    setFormName(loc.name);
    setFormAddress(loc.address);
    setFormStaffCount(String(loc.staffCount));
    setFormCoverage(loc.coverageStatus);
  };

  const openAdd = () => {
    resetForm();
    setIsAddingNew(true);
  };

  const handleSaveLocation = () => {
    if (!formName.trim() || !formAddress.trim()) return;
    if (editingLocation) {
      setAllLocations((prev) =>
        prev.map((l) =>
          l.id === editingLocation.id
            ? { ...l, name: formName, address: formAddress, staffCount: Number(formStaffCount) || 0, coverageStatus: formCoverage }
            : l
        )
      );
      toast({ title: "Location Updated", description: `${formName} has been updated.` });
    } else {
      const newLoc: Location = {
        id: `loc-${Date.now()}`,
        name: formName,
        address: formAddress,
        staffCount: Number(formStaffCount) || 0,
        shiftsToday: 0,
        coverageStatus: formCoverage,
      };
      setAllLocations((prev) => [...prev, newLoc]);
      toast({ title: "Location Added", description: `${formName} has been added.` });
    }
    resetForm();
  };

  const handleDeleteLocation = (id: string) => {
    setAllLocations((prev) => prev.filter((l) => l.id !== id));
    toast({ title: "Location Removed", description: "The location has been deleted." });
    resetForm();
  };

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

  /* ── Mobile: drill-down layout ── */
  if (isMobile) {
    return (
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4 pb-6">
        <AnimatePresence mode="wait">
          {mobileSection === null ? (
            <motion.div key="menu" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-4">
              <div className="px-1">
                <h1 className="text-xl font-bold tracking-tight">Settings</h1>
                <p className="text-sm text-muted-foreground mt-0.5">Manage your clinic</p>
              </div>

              <div className="rounded-2xl border border-border bg-card overflow-hidden divide-y divide-border">
                {mobileSections.map(({ key, icon: Icon, label, description }) => (
                  <button
                    key={key}
                    onClick={() => setMobileSection(key)}
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-left active:bg-muted/50 transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-secondary/10 flex items-center justify-center shrink-0">
                      <Icon className="w-[18px] h-[18px] text-secondary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[15px] font-medium">{label}</p>
                      <p className="text-[13px] text-muted-foreground">{description}</p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground/50 shrink-0" />
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div key={mobileSection} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-4">
              <button onClick={() => { setMobileSection(null); resetForm(); }} className="flex items-center gap-1 text-secondary text-[15px] font-medium px-1 active:opacity-70">
                <ChevronRight className="w-4 h-4 rotate-180" />
                Back
              </button>

              {mobileSection === "availability" && <MobileAvailabilityOverview />}

              {mobileSection === "locations" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-lg font-semibold">Locations</h2>
                    <Button size="sm" onClick={openAdd} className="gap-1.5 text-xs h-9">
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </Button>
                  </div>

                  <AnimatePresence>
                    {(isAddingNew || editingLocation) && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <div className="p-4 rounded-2xl border border-primary/30 bg-primary/5 space-y-3">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-semibold">{editingLocation ? "Edit Location" : "New Location"}</p>
                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={resetForm}>
                              <X className="w-4 h-4" />
                            </Button>
                          </div>
                          <div className="space-y-3">
                            <div className="space-y-1.5">
                              <Label className="text-xs">Name</Label>
                              <Input placeholder="Clinic name" value={formName} onChange={(e) => setFormName(e.target.value)} />
                            </div>
                            <div className="space-y-1.5">
                              <Label className="text-xs">Address</Label>
                              <Input placeholder="Full address" value={formAddress} onChange={(e) => setFormAddress(e.target.value)} />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1.5">
                                <Label className="text-xs">Staff</Label>
                                <Input type="number" placeholder="0" value={formStaffCount} onChange={(e) => setFormStaffCount(e.target.value)} />
                              </div>
                              <div className="space-y-1.5">
                                <Label className="text-xs">Coverage</Label>
                                <Select value={formCoverage} onValueChange={(v) => setFormCoverage(v as "full" | "partial" | "gap")}>
                                  <SelectTrigger><SelectValue /></SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="full">Full</SelectItem>
                                    <SelectItem value="partial">Partial</SelectItem>
                                    <SelectItem value="gap">Gaps</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2 pt-1">
                            <Button size="sm" variant="outline" onClick={resetForm} className="flex-1">Cancel</Button>
                            <Button size="sm" onClick={handleSaveLocation} disabled={!formName.trim() || !formAddress.trim()} className="flex-1 gap-1.5">
                              <Save className="w-3.5 h-3.5" />
                              {editingLocation ? "Update" : "Add"}
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="rounded-2xl border border-border bg-card overflow-hidden divide-y divide-border">
                    {allLocations.map((loc) => (
                      <div key={loc.id} className="px-4 py-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="min-w-0">
                            <p className="text-[15px] font-medium truncate">{loc.name}</p>
                            <p className="text-[13px] text-muted-foreground truncate">{loc.address}</p>
                          </div>
                          <Badge
                            className={cn(
                              "text-[11px] border-0 shrink-0 ml-2",
                              loc.coverageStatus === "full" && "bg-status-covered/15 text-status-covered",
                              loc.coverageStatus === "partial" && "bg-status-partial/15 text-status-partial",
                              loc.coverageStatus === "gap" && "bg-status-gap/15 text-status-gap"
                            )}
                          >
                            {loc.coverageStatus === "full" ? "Full" : loc.coverageStatus === "partial" ? "Partial" : "Gaps"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[12px] text-muted-foreground">{loc.staffCount} staff</span>
                          <span className="text-[12px] text-muted-foreground">·</span>
                          <span className="text-[12px] text-muted-foreground">{loc.shiftsToday} shifts today</span>
                          <div className="ml-auto flex items-center gap-1">
                            <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(loc)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => handleDeleteLocation(loc.id)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {mobileSection === "collection" && (
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold px-1">Collection Window</h2>
                  <div className="rounded-2xl border border-border bg-card divide-y divide-border">
                    <div className="flex items-center justify-between px-4 py-3.5">
                      <div>
                        <p className="text-[15px] font-medium">Window Status</p>
                        <p className="text-[13px] text-muted-foreground">{windowOpen ? "Accepting submissions" : "Closed"}</p>
                      </div>
                      <Switch checked={windowOpen} onCheckedChange={setWindowOpen} />
                    </div>
                    <div className="px-4 py-3.5 space-y-2">
                      <p className="text-[15px] font-medium">Deadline</p>
                      <Select value={deadlineDay} onValueChange={setDeadlineDay}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 28 }, (_, i) => (
                            <SelectItem key={i + 1} value={String(i + 1)}>
                              {i + 1}{["st", "nd", "rd"][i] || "th"} of each month
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="px-4 py-3.5">
                      <p className="text-[13px] text-muted-foreground">Collecting for <strong>March 2026</strong></p>
                    </div>
                  </div>
                  <Button onClick={handleSaveSettings} className="w-full gap-2">
                    <Save className="w-4 h-4" />
                    Save Settings
                  </Button>
                </div>
              )}

              {mobileSection === "submissions" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-lg font-semibold">Submissions</h2>
                    <Button size="sm" variant="outline" onClick={handleSendReminders} className="gap-1.5 text-xs h-9">
                      <Bell className="w-3.5 h-3.5" />
                      Remind
                    </Button>
                  </div>

                  <div className="flex items-center gap-3 px-1">
                    <Progress value={(submittedCount / staffSubmissions.length) * 100} className="h-2 flex-1" />
                    <span className="text-sm font-semibold">{submittedCount}/{staffSubmissions.length}</span>
                  </div>

                  <div className="rounded-2xl border border-border bg-card overflow-hidden divide-y divide-border">
                    {staffSubmissions.map((staff) => (
                      <div key={staff.name} className="flex items-center justify-between px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold shrink-0">
                            {staff.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-[14px] font-medium truncate">{staff.name}</p>
                            <p className="text-[12px] text-muted-foreground">{staff.role}</p>
                          </div>
                        </div>
                        {staff.submitted ? (
                          <Badge className="text-[11px] bg-status-covered/15 text-status-covered border-0 shrink-0">{staff.date}</Badge>
                        ) : (
                          <Badge variant="outline" className="text-[11px] text-status-partial border-status-partial/40 shrink-0">Pending</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {mobileSection === "notifications" && (
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold px-1">Reminders</h2>
                  <div className="rounded-2xl border border-border bg-card divide-y divide-border">
                    <div className="flex items-center justify-between px-4 py-3.5">
                      <div>
                        <p className="text-[15px] font-medium">Auto Reminders</p>
                        <p className="text-[13px] text-muted-foreground">Remind staff before deadline</p>
                      </div>
                      <Switch checked={autoReminders} onCheckedChange={setAutoReminders} />
                    </div>
                    {autoReminders && (
                      <div className="px-4 py-3.5 space-y-2">
                        <p className="text-[15px] font-medium">Days Before Deadline</p>
                        <Select value={reminderDaysBefore} onValueChange={setReminderDaysBefore}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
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
                  </div>
                  <Button onClick={handleSaveSettings} className="w-full gap-2">
                    <Save className="w-4 h-4" />
                    Save Settings
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    );
  }

  /* ── Desktop: tabbed layout (unchanged) ── */
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Admin Panel</h1>
        <p className="text-muted-foreground mt-1">Manage availability windows, deadlines & notifications</p>
      </div>

      <Tabs defaultValue="availability" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="availability">Availability</TabsTrigger>
          <TabsTrigger value="locations">Locations</TabsTrigger>
          <TabsTrigger value="collection">Collection Window</TabsTrigger>
          <TabsTrigger value="submissions">Submissions</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        {/* Availability Overview */}
        <TabsContent value="availability">
          <AvailabilityOverview />
        </TabsContent>

        {/* Locations */}
        <TabsContent value="locations" className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-secondary" />
                  All Locations
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs">{allLocations.length} locations</Badge>
                  <Button size="sm" onClick={openAdd} className="gap-1.5 text-xs">
                    <Plus className="w-3.5 h-3.5" />
                    Add Location
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <AnimatePresence>
                {(isAddingNew || editingLocation) && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="p-4 rounded-lg border border-primary/30 bg-primary/5 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">{editingLocation ? "Edit Location" : "New Location"}</p>
                        <Button size="icon" variant="ghost" className="h-7 w-7" onClick={resetForm}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Name</Label>
                          <Input placeholder="Clinic name" value={formName} onChange={(e) => setFormName(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Address</Label>
                          <Input placeholder="Full address" value={formAddress} onChange={(e) => setFormAddress(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Staff Count</Label>
                          <Input type="number" placeholder="0" value={formStaffCount} onChange={(e) => setFormStaffCount(e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Coverage Status</Label>
                          <Select value={formCoverage} onValueChange={(v) => setFormCoverage(v as "full" | "partial" | "gap")}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="full">Full Coverage</SelectItem>
                              <SelectItem value="partial">Partial</SelectItem>
                              <SelectItem value="gap">Gaps</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-1">
                        <Button size="sm" variant="outline" onClick={resetForm}>Cancel</Button>
                        <Button size="sm" onClick={handleSaveLocation} disabled={!formName.trim() || !formAddress.trim()} className="gap-1.5">
                          <Save className="w-3.5 h-3.5" />
                          {editingLocation ? "Update" : "Add"}
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="grid gap-3">
                {allLocations.map((loc) => (
                  <div
                    key={loc.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-border/50 hover:bg-muted/30 transition-colors group"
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
                    <div className="flex items-center gap-3">
                      <div className="text-right hidden sm:block">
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
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(loc)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteLocation(loc.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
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

/* ============ Mobile Availability Overview ============ */
const allRoles: Role[] = ["MD", "PA", "NP", "MA", "Front Desk"];

const MobileAvailabilityOverview = () => {
  const [filterRole, setFilterRole] = useState<string>("all");
  const [expandedStaff, setExpandedStaff] = useState<string | null>(null);

  const filtered = staffAvailabilities.filter((s) => {
    if (filterRole !== "all" && s.role !== filterRole) return false;
    return true;
  });

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold px-1">Staff Availability</h2>

      {/* Role filter pills */}
      <div className="flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
        {["all", ...allRoles].map((r) => (
          <button
            key={r}
            onClick={() => setFilterRole(r)}
            className={cn(
              "text-[13px] font-medium px-3 py-1.5 rounded-full whitespace-nowrap transition-colors shrink-0",
              filterRole === r ? "bg-secondary text-secondary-foreground" : "bg-muted/60 text-muted-foreground"
            )}
          >
            {r === "all" ? "All" : roleLabelMap[r as Role] || r}
          </button>
        ))}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 px-1 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-status-covered/40" /> Available</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-destructive/40" /> Blackout</span>
      </div>

      {/* Staff list */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden divide-y divide-border">
        {filtered.map((staff) => {
          const isExpanded = expandedStaff === staff.staffId;
          return (
            <div key={staff.staffId}>
              <button
                onClick={() => setExpandedStaff(isExpanded ? null : staff.staffId)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-muted/30 transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-[11px] font-semibold shrink-0">
                  {staff.staffName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[14px] font-medium truncate">{staff.staffName}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[12px] text-muted-foreground">{staff.role}</span>
                    {staff.status === "pending" && (
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-status-partial border-status-partial/40">Pending</Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <p className="text-[13px] font-semibold text-status-covered">{staff.available.length}d</p>
                    {staff.blackout.length > 0 && (
                      <p className="text-[11px] text-destructive">{staff.blackout.length} off</p>
                    )}
                  </div>
                  <ChevronRight className={cn("w-4 h-4 text-muted-foreground/50 transition-transform", isExpanded && "rotate-90")} />
                </div>
              </button>

              <AnimatePresence>
                {isExpanded && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <div className="px-4 pb-3 space-y-2">
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div className="rounded-xl bg-status-covered/10 py-2">
                          <p className="text-[18px] font-bold text-status-covered">{staff.available.length}</p>
                          <p className="text-[11px] text-muted-foreground">Available</p>
                        </div>
                        <div className="rounded-xl bg-destructive/10 py-2">
                          <p className="text-[18px] font-bold text-destructive">{staff.blackout.length}</p>
                          <p className="text-[11px] text-muted-foreground">Blackout</p>
                        </div>
                        <div className="rounded-xl bg-muted/50 py-2">
                          <p className="text-[18px] font-bold text-muted-foreground">{daysInMonth - staff.available.length - staff.blackout.length}</p>
                          <p className="text-[11px] text-muted-foreground">No Data</p>
                        </div>
                      </div>
                      {staff.notes && (
                        <p className="text-[12px] text-muted-foreground bg-muted/30 rounded-lg px-3 py-2">{staff.notes}</p>
                      )}
                      <p className="text-[11px] text-muted-foreground">
                        {staff.submittedDate ? `Submitted ${staff.submittedDate}` : "Not yet submitted"}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ============ Desktop Availability Overview ============ */

const AvailabilityOverview = () => {
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [selectedStaff, setSelectedStaff] = useState<string | null>(null);

  const filtered = staffAvailabilities.filter((s) => {
    if (filterRole !== "all" && s.role !== filterRole) return false;
    if (filterStatus !== "all" && s.status !== filterStatus) return false;
    return true;
  });

  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div className="space-y-4">
      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-36"><SelectValue placeholder="Role" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {allRoles.map((r) => <SelectItem key={r} value={r}>{roleLabelMap[r]}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>
            <div className="ml-auto flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-status-covered/30" /> Available</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-destructive/30" /> Blackout</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm bg-muted" /> No Data</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Heat-map grid */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-secondary" />
            March 2026 — Staff Availability
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-medium text-muted-foreground min-w-[160px]">Staff</th>
                  {days.map((d) => {
                    const dow = getDayOfWeek(d);
                    const isWknd = dow === 0 || dow === 6;
                    return (
                      <th key={d} className={cn("px-0.5 py-1 text-center font-normal min-w-[26px]", isWknd && "text-muted-foreground/50")}>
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
                            <div
                              className={cn(
                                "w-5 h-5 rounded-sm mx-auto",
                                isAvail && "bg-status-covered/30",
                                isBlack && "bg-destructive/30",
                                !isAvail && !isBlack && "bg-muted/50"
                              )}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Selected staff detail */}
      <AnimatePresence>
        {selectedStaff && (() => {
          const staff = staffAvailabilities.find((s) => s.staffId === selectedStaff);
          if (!staff) return null;
          return (
            <motion.div key={staff.staffId} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Eye className="w-4 h-4 text-muted-foreground" />
                      <span className="font-semibold text-sm">{staff.staffName}</span>
                      <Badge variant="outline" className="text-[10px]">{staff.role}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {staff.submittedDate ? `Submitted ${staff.submittedDate}` : "Not yet submitted"}
                    </div>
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
                </CardContent>
              </Card>
            </motion.div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
};

export default AdminPanel;
