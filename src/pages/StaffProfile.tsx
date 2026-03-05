import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useOrganization } from "@/hooks/useOrganization";
import { motion } from "framer-motion";
import {
  ArrowLeft, Save, Briefcase, HeartPulse, GraduationCap, RotateCcw, Phone,
  User, MapPin, Award, Heart, Building2, Calendar,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  staffMembers, roleBadgeMap, leaveRequests,
  type LeaveType,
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
  const { data: org } = useOrganization();
  const isAdmin = org?.role === "admin";
  const staff = staffMembers.find((s) => s.id === (id || ""));

  const [preferredShifts, setPreferredShifts] = useState<string[]>([]);
  const [rotationFreq, setRotationFreq] = useState<string>(
    staff?.rotationPattern?.frequency?.toString() || ""
  );
  const [blockFriday, setBlockFriday] = useState(staff?.rotationPattern?.blockFridayBefore ?? false);
  const [blockMonTue, setBlockMonTue] = useState(staff?.rotationPattern?.blockMondayTuesdayAfter ?? false);

  // Profile fields
  const [homeClinic, setHomeClinic] = useState("Valley Urgent Care — Main Campus");
  const [certifications, setCertifications] = useState("ACLS, BLS, PALS");
  const [hobbies, setHobbies] = useState("");
  const [bio, setBio] = useState("");

  if (!staff) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
        <p className="text-muted-foreground">Staff member not found.</p>
        <Link to="/staff"><Button variant="outline">Back to Roster</Button></Link>
      </div>
    );
  }

  const handleSaveRotation = () => {
    toast({ title: "Rotation Pattern Saved", description: `Working every ${rotationFreq}th weekend with blocking preferences saved.` });
  };

  const handleSaveProfile = () => {
    toast({ title: "Profile Saved", description: "Your profile has been updated." });
  };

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

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="leave">Leave Bank</TabsTrigger>
          <TabsTrigger value="rotation">Rotation</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <User className="w-4 h-4 text-secondary" />Employee Info
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Role</Label>
                    <p className="text-sm font-medium mt-0.5">{staff.role}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Employment</Label>
                    <p className="text-sm font-medium mt-0.5">{staff.type === "FT" ? "Full-Time" : "Part-Time"}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Tenure</Label>
                    <p className="text-sm font-medium mt-0.5">{staff.seniority} year{staff.seniority !== 1 ? "s" : ""}</p>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Monthly Hours</Label>
                    <p className="text-sm font-medium mt-0.5">{staff.monthlyHours}h</p>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Email</Label>
                  <p className="text-sm font-medium mt-0.5">{staff.email}</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-secondary" />Clinic Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-xs">Home Clinic</Label>
                  <Input value={homeClinic} onChange={(e) => setHomeClinic(e.target.value)} className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Certifications</Label>
                  <Input value={certifications} onChange={(e) => setCertifications(e.target.value)} placeholder="e.g. ACLS, BLS, PALS" className="mt-1" />
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Heart className="w-4 h-4 text-secondary" />About
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs">Hobbies & Interests</Label>
                <Input value={hobbies} onChange={(e) => setHobbies(e.target.value)} placeholder="e.g. Trail running, cooking, photography" className="mt-1" />
              </div>
              <div>
                <Label className="text-xs">Bio</Label>
                <Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="A short bio for your teammates..." className="mt-1 min-h-[80px]" />
              </div>
              <Button onClick={handleSaveProfile} className="gap-2">
                <Save className="w-4 h-4" />Save Profile
              </Button>
            </CardContent>
          </Card>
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
