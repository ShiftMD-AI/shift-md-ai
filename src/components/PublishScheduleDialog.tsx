import { useState } from "react";
import {
  Globe, MapPin, UserCog, Briefcase, User, X, Loader2, ChevronDown,
} from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { clinicLocations, staffMembers, roleLabelMap, type Role } from "@/lib/mockData";
import {
  useSchedulePublications,
  type PublicationScope,
  type SchedulePublication,
} from "@/hooks/useSchedulePublication";
import { useScheduleAssignments } from "@/hooks/useScheduleAssignments";
import { useStaffMembers } from "@/hooks/useStaffMembers";
import { useTeamRules } from "@/hooks/useTeamRules";
import { useSchedulePreferences } from "@/hooks/useSchedulePreferences";
import { shiftTypes } from "@/lib/mockData";
import { getRequired } from "@/lib/constants";

const allRoles: Role[] = ["MD", "PA", "NP", "MA", "Front Desk"];
const employmentTypes = [
  { value: "FT", label: "Full-Time" },
  { value: "PT", label: "Part-Time" },
];

const scopeIcons: Record<PublicationScope, typeof Globe> = {
  global: Globe,
  location: MapPin,
  role: UserCog,
  employment_type: Briefcase,
  individual: User,
};

const scopeLabels: Record<PublicationScope, string> = {
  global: "All Providers",
  location: "By Location",
  role: "By Role",
  employment_type: "By Employment Type",
  individual: "Individual Provider",
};

interface PublishScheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  month: number;
  year: number;
  monthLabel: string;
}

const PublishScheduleDialog = ({
  open, onOpenChange, month, year, monthLabel,
}: PublishScheduleDialogProps) => {
  const { publications, loading, publish, unpublish, unpublishAll, isGloballyPublished } =
    useSchedulePublications(month, year);
  const { data: assignments } = useScheduleAssignments(month, year);
  const { data: realStaff = [] } = useStaffMembers();
  const { data: teamRules = [] } = useTeamRules();
  const { data: prefs = [] } = useSchedulePreferences();

  const [selectedScope, setSelectedScope] = useState<PublicationScope>("global");
  const [selectedValue, setSelectedValue] = useState<string>("");
  const [publishing, setPublishing] = useState(false);

  // Compute schedule summary for the email
  const computeSummary = () => {
    const totalAssignments = assignments
      ? Object.values(assignments).reduce((sum, arr) => sum + arr.length, 0)
      : 0;
    const uniqueStaff = assignments
      ? new Set(Object.values(assignments).flatMap(arr => arr.map(a => a.staffId)))
      : new Set();
    const daysInMonth = new Date(year, month, 0).getDate();
    let openShifts = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      for (const shift of shiftTypes) {
        const key = `${day}-${shift}`;
        const assigned = assignments?.[key]?.length || 0;
        const required = getRequired(shift);
        if (assigned < required) openShifts += (required - assigned);
      }
    }
    return {
      totalAssignments,
      providersScheduled: uniqueStaff.size,
      availabilityCount: realStaff.filter(s => s.availabilityStatus === "submitted").length,
      rulesCount: teamRules.filter((r: any) => r.active).length,
      preferencesCount: prefs?.length || 0,
      openShifts,
    };
  };

  const handlePublish = async () => {
    setPublishing(true);
    const value = selectedScope === "global" ? null : selectedValue || null;
    if (selectedScope !== "global" && !selectedValue) {
      setPublishing(false);
      return;
    }
    const summary = computeSummary();
    await publish(selectedScope, value, summary);
    setSelectedValue("");
    setPublishing(false);
  };

  const scopeValueSelector = () => {
    switch (selectedScope) {
      case "global":
        return null;
      case "location":
        return (
          <Select value={selectedValue} onValueChange={setSelectedValue}>
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder="Select location" />
            </SelectTrigger>
            <SelectContent>
              {clinicLocations.map((loc) => (
                <SelectItem key={loc.id} value={loc.name}>{loc.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "role":
        return (
          <Select value={selectedValue} onValueChange={setSelectedValue}>
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder="Select role" />
            </SelectTrigger>
            <SelectContent>
              {allRoles.map((r) => (
                <SelectItem key={r} value={r}>{roleLabelMap[r]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "employment_type":
        return (
          <Select value={selectedValue} onValueChange={setSelectedValue}>
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {employmentTypes.map((t) => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      case "individual":
        return (
          <Select value={selectedValue} onValueChange={setSelectedValue}>
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder="Select provider" />
            </SelectTrigger>
            <SelectContent>
              {staffMembers
                .filter((s) => ["MD", "PA", "NP"].includes(s.role))
                .map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name} ({s.role})</SelectItem>
                ))}
            </SelectContent>
          </Select>
        );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Publish Schedule — {monthLabel} {year}</DialogTitle>
          <DialogDescription>
            Publishing locks availability submissions for affected providers. You can publish globally or target specific groups.
          </DialogDescription>
        </DialogHeader>

        {/* Current publications */}
        {publications.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">Active Publications</p>
              <Button
                variant="ghost"
                size="sm"
                className="text-xs text-destructive hover:text-destructive h-7"
                onClick={unpublishAll}
              >
                Unpublish All
              </Button>
            </div>
            <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
              {publications.map((pub) => {
                const Icon = scopeIcons[pub.scopeType];
                const label = pub.scopeType === "global"
                  ? "All Providers"
                  : pub.scopeType === "individual"
                    ? staffMembers.find((s) => s.id === pub.scopeValue)?.name || pub.scopeValue
                    : pub.scopeValue || "Unknown";
                return (
                  <div
                    key={pub.id}
                    className="flex items-center justify-between px-3 py-2 rounded-md bg-muted/50 border border-border"
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <Icon className="w-4 h-4 text-muted-foreground" />
                      <span className="font-medium">{scopeLabels[pub.scopeType]}</span>
                      {pub.scopeType !== "global" && (
                        <Badge variant="outline" className="text-[10px]">{label}</Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(pub.publishedAt).toLocaleDateString()}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6"
                        onClick={() => unpublish(pub.id)}
                      >
                        <X className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Add new publication */}
        <div className="space-y-3 pt-2 border-t border-border">
          <p className="text-sm font-medium">Add Publication</p>

          {/* Scope type buttons */}
          <div className="grid grid-cols-5 gap-1">
            {(Object.keys(scopeLabels) as PublicationScope[]).map((scope) => {
              const Icon = scopeIcons[scope];
              const isActive = selectedScope === scope;
              const alreadyPublished = scope === "global" && isGloballyPublished;
              return (
                <button
                  key={scope}
                  onClick={() => { setSelectedScope(scope); setSelectedValue(""); }}
                  disabled={alreadyPublished}
                  className={cn(
                    "flex flex-col items-center gap-1 py-2 px-1 rounded-md border text-xs transition-all",
                    isActive
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted/50 text-muted-foreground",
                    alreadyPublished && "opacity-40 cursor-not-allowed"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-[10px] leading-tight text-center">
                    {scope === "employment_type" ? "Emp. Type" : scope === "individual" ? "Individual" : scopeLabels[scope].replace("By ", "")}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Value selector */}
          {selectedScope !== "global" && (
            <div>{scopeValueSelector()}</div>
          )}

          <Button
            onClick={handlePublish}
            disabled={publishing || (selectedScope !== "global" && !selectedValue)}
            className="w-full gap-2"
          >
            {publishing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
            Publish {selectedScope === "global" ? "Globally" : `for ${selectedValue || "..."}`}
          </Button>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default PublishScheduleDialog;
