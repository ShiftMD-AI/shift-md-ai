import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Search, ChevronRight, ChevronDown, Phone, Mail, MessageSquare, Briefcase, Heart, UserPlus, Lock, MapPin, Upload, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { roleBadgeMap } from "@/lib/mockData";
import { useStaffMembers, useAddStaffMember } from "@/hooks/useStaffMembers";
import { useStaffProfiles } from "@/hooks/useStaffProfiles";
import { useState, useRef, useCallback } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { parseScheduleCSV } from "@/lib/csvScheduleParser";
import type { Role } from "@/lib/mockData";
import { stripePaymentLinks } from "@/lib/stripePlans";
import { usePlanLimits } from "@/hooks/usePlanLimits";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Check, ArrowUpRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.04 } } };
const item = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } };

const contactIcon: Record<string, typeof Mail> = { email: Mail, text: MessageSquare, call: Phone };

const StaffRoster = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const { data: staffMembers = [], isLoading } = useStaffMembers();
  const planLimits = usePlanLimits();

  // Collect user_ids for profile lookup
  const userIds = staffMembers.map((m) => m.userId ?? null);
  const { data: profileMap } = useStaffProfiles(userIds);

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<Role>("MD");
  const [newType, setNewType] = useState<"FT" | "PT">("FT");
  const [importedPeople, setImportedPeople] = useState<{ name: string; role: Role }[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const addStaffMutation = useAddStaffMember();

  const handleAddStaff = () => {
    if (!planLimits.canAddStaff) {
      setShowUpgradeDialog(true);
      return;
    }
    setShowAddDialog(true);
  };

  const handleAddSingle = async () => {
    if (!newName.trim()) return;
    try {
      await addStaffMutation.mutateAsync({
        name: newName.trim(),
        email: newEmail.trim() || `${newName.trim().toLowerCase().replace(/[^a-z]/g, ".")}@pending.invite`,
        role: newRole,
        employment_type: newType,
        monthly_hours: newType === "PT" ? 80 : 160,
      });
      toast({ title: "Staff Added", description: `${newName.trim()} has been added.` });
      setNewName("");
      setNewEmail("");
      setNewRole("MD");
    } catch (err: any) {
      toast({ title: "Error", description: err?.message || "Failed to add staff.", variant: "destructive" });
    }
  };

  const handleCSVImport = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = parseScheduleCSV(e.target?.result as string);
      setImportedPeople(result.people.map((p) => ({ name: p.name, role: p.role === "Unknown" ? "MD" : p.role })));
      toast({ title: "CSV Parsed", description: `Found ${result.people.length} people. Review and confirm below.` });
    };
    reader.readAsText(file);
  }, [toast]);

  const handleBulkAdd = async () => {
    let added = 0;
    for (const p of importedPeople) {
      try {
        await addStaffMutation.mutateAsync({
          name: p.name,
          email: `${p.name.toLowerCase().replace(/[^a-z]/g, ".")}@pending.invite`,
          role: p.role,
          employment_type: "FT",
        });
        added++;
      } catch { /* skip duplicates */ }
    }
    toast({ title: "Import Complete", description: `${added} staff members added.` });
    setImportedPeople([]);
    setShowAddDialog(false);
  };

  const filtered = staffMembers.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()) || m.role.toLowerCase().includes(search.toLowerCase())
  );

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Staff Roster</h1>
          <p className="text-muted-foreground mt-1">
            {staffMembers.length} team members · {planLimits.usedLicenses}/{planLimits.planLicenses >= 999 ? "∞" : planLimits.planLicenses} licenses used
          </p>
        </div>
        <div className="flex gap-2">
          <Button className="gap-2" onClick={handleAddStaff}>
            {planLimits.canAddStaff ? <Plus className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            Add Staff
          </Button>
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => setShowUpgradeDialog(true)}
          >
            <UserPlus className="w-4 h-4" />
            Add User — $12/mo
          </Button>
        </div>
      </motion.div>

      <motion.div variants={item} className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search staff..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </motion.div>

      <motion.div variants={item}>
        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading staff...</div>
            ) : filtered.length === 0 ? (
              <div className="p-8 text-center space-y-4">
                {staffMembers.length === 0 ? (
                  <>
                    <div className="w-14 h-14 rounded-2xl bg-secondary/10 mx-auto flex items-center justify-center">
                      <Users className="w-7 h-7 text-secondary" />
                    </div>
                    <div>
                      <p className="text-base font-semibold">No team members yet</p>
                      <p className="text-sm text-muted-foreground mt-1">Add staff individually or import your roster from a CSV file.</p>
                    </div>
                    <div className="flex justify-center gap-2">
                      <Button className="gap-2" onClick={handleAddStaff}>
                        <Plus className="w-4 h-4" />Add Staff
                      </Button>
                      <Button variant="outline" className="gap-2" onClick={() => { setShowAddDialog(true); }}>
                        <Upload className="w-4 h-4" />Import CSV
                      </Button>
                    </div>
                  </>
                ) : (
                  <p className="text-muted-foreground">No results found.</p>
                )}
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {filtered.map((member) => {
                  const ptoRemaining = member.leaveBank.pto.total - member.leaveBank.pto.used;
                  const sickRemaining = member.leaveBank.sick.total - member.leaveBank.sick.used;
                  const cmeRemaining = member.leaveBank.cme.total - member.leaveBank.cme.used;
                  const isPtoLow = ptoRemaining <= 5 && member.leaveBank.pto.total > 0;
                  const isExpanded = expandedId === member.id;
                  const profile = member.userId ? profileMap?.get(member.userId) : null;
                  const hasProfile = profile && (profile.avatar_url || profile.position || profile.hobbies);

                  return (
                    <div key={member.id}>
                      {/* Main row */}
                      <div
                        className="flex items-center gap-3 p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                        onClick={() => navigate(`/staff/${member.id}`)}
                      >
                        {/* Avatar */}
                        <Avatar className="w-9 h-9 shrink-0">
                          {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={member.name} />}
                          <AvatarFallback className="text-xs font-semibold bg-muted">
                            {member.initials}
                          </AvatarFallback>
                        </Avatar>

                        {/* Name & role */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm truncate">{member.name}</span>
                            <Badge className={cn("text-xs shrink-0", roleBadgeMap[member.role])}>{member.role}</Badge>
                          </div>
                          {profile?.position && (
                            <p className="text-[11px] text-muted-foreground truncate">{profile.position}</p>
                          )}
                          {(member.locations || []).length > 0 && (
                            <div className="flex items-center gap-1 mt-0.5">
                              {(member.locations || []).map((loc) => (
                                <Badge key={loc} variant="outline" className="text-[9px] gap-0.5 py-0 h-4">
                                  <MapPin className="w-2 h-2" />{loc}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Desktop details */}
                        <div className="hidden sm:flex items-center gap-4 text-xs text-muted-foreground shrink-0">
                          <span>{member.type}</span>
                          <span className={cn(isPtoLow && "text-destructive font-medium")}>{ptoRemaining}d PTO</span>
                          <span>{sickRemaining}d Sick</span>
                          <span className="hidden lg:inline">{cmeRemaining}d CME</span>
                          {member.onCallEligible && <Phone className="w-3.5 h-3.5 text-shift-oncall" />}
                        </div>

                        {/* Status + invite + expand */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          {member.email?.includes("@pending.invite") ? (
                            <Badge variant="outline" className="text-[10px] hidden sm:inline-flex text-status-partial border-status-partial/30 gap-1">
                              <Mail className="w-2.5 h-2.5" />Not Invited
                            </Badge>
                          ) : (
                            <Badge
                              variant={member.availabilityStatus === "submitted" ? "default" : "outline"}
                              className="text-[10px] hidden sm:inline-flex"
                            >
                              {member.availabilityStatus === "submitted" ? "Submitted" : "Pending"}
                            </Badge>
                          )}
                          {hasProfile && (
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7"
                              onClick={(e) => toggleExpand(member.id, e)}
                            >
                              <ChevronDown className={cn("w-4 h-4 text-muted-foreground transition-transform", isExpanded && "rotate-180")} />
                            </Button>
                          )}
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </div>

                      {/* Expandable profile card */}
                      <AnimatePresence>
                        {isExpanded && hasProfile && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="px-4 pb-4 pt-0">
                              <div className="rounded-lg border border-border bg-muted/20 p-4">
                                <div className="flex items-start gap-4">
                                  {/* Larger avatar */}
                                  <Avatar className="w-14 h-14 shrink-0 hidden sm:flex">
                                    {profile?.avatar_url && <AvatarImage src={profile.avatar_url} alt={member.name} />}
                                    <AvatarFallback className="text-lg font-bold bg-primary/10 text-primary">
                                      {member.initials}
                                    </AvatarFallback>
                                  </Avatar>

                                  <div className="flex-1 min-w-0 space-y-2">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <h3 className="font-semibold text-sm">{member.name}</h3>
                                      {profile?.position && (
                                        <Badge variant="outline" className="text-[10px] gap-1">
                                          <Briefcase className="w-2.5 h-2.5" />{profile.position}
                                        </Badge>
                                      )}
                                      {profile?.employment_type && (
                                        <Badge variant="secondary" className="text-[10px]">{profile.employment_type}</Badge>
                                      )}
                                    </div>

                                    {/* Contact info */}
                                    <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                                      <span className="flex items-center gap-1">
                                        <Mail className="w-3 h-3" />{member.email}
                                      </span>
                                      {profile?.phone_number && (
                                        <span className="flex items-center gap-1">
                                          <Phone className="w-3 h-3" />{profile.phone_number}
                                        </span>
                                      )}
                                      {profile?.preferred_contact && (
                                        <span className="flex items-center gap-1">
                                          Prefers: {profile.preferred_contact}
                                        </span>
                                      )}
                                    </div>

                                    {/* Hobbies */}
                                    {profile?.hobbies && (
                                      <div className="flex items-start gap-1.5 text-xs">
                                        <Heart className="w-3 h-3 text-secondary mt-0.5 shrink-0" />
                                        <p className="text-muted-foreground">{profile.hobbies}</p>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Add Staff dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />Add Staff
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {/* Single add */}
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Name *</Label>
                  <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Full name" className="mt-1" />
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Optional" className="mt-1" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Role</Label>
                  <Select value={newRole} onValueChange={(v) => setNewRole(v as Role)}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {(["MD", "PA", "NP", "MA", "Front Desk"] as Role[]).map((r) => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">Type</Label>
                  <Select value={newType} onValueChange={(v) => setNewType(v as "FT" | "PT")}>
                    <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FT">Full-Time</SelectItem>
                      <SelectItem value="PT">Part-Time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button onClick={handleAddSingle} disabled={!newName.trim() || addStaffMutation.isPending} className="w-full gap-2">
                <Plus className="w-4 h-4" />Add Staff Member
              </Button>
            </div>

            {/* Divider */}
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">or</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            {/* CSV import */}
            <div>
              <Button variant="outline" className="w-full gap-2" onClick={() => fileRef.current?.click()}>
                <Upload className="w-4 h-4" />Import from CSV
              </Button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleCSVImport(f); }} />
            </div>

            {/* Imported preview */}
            {importedPeople.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-medium">{importedPeople.length} people found:</p>
                <div className="max-h-[200px] overflow-y-auto space-y-1">
                  {importedPeople.map((p, i) => (
                    <div key={i} className="flex items-center justify-between py-1.5 px-2 rounded bg-muted/30 text-xs">
                      <span>{p.name}</span>
                      <Badge variant="outline" className="text-[10px]">{p.role}</Badge>
                    </div>
                  ))}
                </div>
                <Button onClick={handleBulkAdd} disabled={addStaffMutation.isPending} className="w-full gap-2">
                  <UserPlus className="w-4 h-4" />Add All {importedPeople.length} Staff
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* License limit upgrade dialog */}
      <Dialog open={showUpgradeDialog} onOpenChange={setShowUpgradeDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-secondary" />
              {planLimits.canAddStaff ? "Add User — $12/mo" : "License Limit Reached"}
            </DialogTitle>
            <DialogDescription>
              {planLimits.canAddStaff
                ? "Each additional user seat includes:"
                : `Your ${planLimits.tier} plan supports ${planLimits.planLicenses} staff members. You're currently using ${planLimits.usedLicenses}. Purchase additional seats to add more.`}
            </DialogDescription>
          </DialogHeader>
          <ul className="space-y-2 py-2">
            {[
              "Full mobile & web app access",
              "AI-powered schedule generation",
              "Shift swap & availability tools",
              "Push notifications & calendar sync",
              "Billed monthly — cancel anytime",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-sm text-muted-foreground">
                <Check className="w-4 h-4 text-secondary mt-0.5 shrink-0" />{item}
              </li>
            ))}
          </ul>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowUpgradeDialog(false)}>Cancel</Button>
            <Button onClick={() => { setShowUpgradeDialog(false); window.open(stripePaymentLinks.add_user, "_blank"); }} className="gap-1.5">
              Purchase Seat — $12/mo <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
};

export default StaffRoster;
