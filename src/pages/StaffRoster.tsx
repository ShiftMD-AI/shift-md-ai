import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Search, ChevronRight, Phone } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { roleBadgeMap } from "@/lib/mockData";
import { useStaffMembers } from "@/hooks/useStaffMembers";
import { useState } from "react";

const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.04 } } };
const item = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0 } };

const StaffRoster = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const { data: staffMembers = [], isLoading } = useStaffMembers();

  const filtered = staffMembers.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()) || m.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Staff Roster</h1>
          <p className="text-muted-foreground mt-1">{staffMembers.length} team members</p>
        </div>
        <Button className="gap-2"><Plus className="w-4 h-4" />Add Staff</Button>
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
              <div className="p-8 text-center text-muted-foreground">
                {staffMembers.length === 0 ? "No staff members yet. Add your first team member to get started." : "No results found."}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4">Name</th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4">Role</th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4 hidden sm:table-cell">Type</th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4 hidden md:table-cell">PTO Left</th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4 hidden md:table-cell">Sick Left</th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4 hidden lg:table-cell">CME Left</th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4 hidden lg:table-cell">On-Call</th>
                      <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((member) => {
                      const ptoRemaining = member.leaveBank.pto.total - member.leaveBank.pto.used;
                      const sickRemaining = member.leaveBank.sick.total - member.leaveBank.sick.used;
                      const cmeRemaining = member.leaveBank.cme.total - member.leaveBank.cme.used;
                      const isPtoLow = ptoRemaining <= 5 && member.leaveBank.pto.total > 0;

                      return (
                        <tr key={member.id} onClick={() => navigate(`/staff/${member.id}`)} className="border-b border-border/50 last:border-0 hover:bg-muted/50 transition-colors cursor-pointer">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-xs font-semibold">
                                {member.initials}
                              </div>
                              <span className="font-medium text-sm">{member.name}</span>
                            </div>
                          </td>
                          <td className="p-4">
                            <Badge className={`text-xs ${roleBadgeMap[member.role]}`}>{member.role}</Badge>
                          </td>
                          <td className="p-4 hidden sm:table-cell">
                            <span className="text-sm text-muted-foreground">{member.type}</span>
                          </td>
                          <td className="p-4 hidden md:table-cell">
                            <span className={cn("text-sm font-medium", isPtoLow && "text-destructive")}>{ptoRemaining}d</span>
                          </td>
                          <td className="p-4 hidden md:table-cell">
                            <span className="text-sm">{sickRemaining}d</span>
                          </td>
                          <td className="p-4 hidden lg:table-cell">
                            <span className="text-sm">{cmeRemaining}d</span>
                          </td>
                          <td className="p-4 hidden lg:table-cell">
                            {member.onCallEligible ? (
                              <Phone className="w-3.5 h-3.5 text-shift-oncall" />
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="p-4">
                            <div className="flex items-center gap-2">
                              <Badge variant={member.availabilityStatus === "submitted" ? "default" : "outline"} className="text-xs">
                                {member.availabilityStatus === "submitted" ? "Submitted" : "Pending"}
                              </Badge>
                              <ChevronRight className="w-4 h-4 text-muted-foreground" />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
};

export default StaffRoster;
