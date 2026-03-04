import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Search, Filter, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

const staffMembers = [
  { id: 1, name: "Dr. Sarah Chen", role: "MD", type: "FT", hours: "160", seniority: 5, status: "submitted" },
  { id: 2, name: "Dr. James Adams", role: "MD", type: "FT", hours: "160", seniority: 8, status: "submitted" },
  { id: 3, name: "PA Mike Torres", role: "PA", type: "FT", hours: "140", seniority: 3, status: "pending" },
  { id: 4, name: "PA Lisa White", role: "PA", type: "PT", hours: "80", seniority: 2, status: "submitted" },
  { id: 5, name: "MA Jessica Park", role: "MA", type: "FT", hours: "160", seniority: 4, status: "submitted" },
  { id: 6, name: "MA David Kim", role: "MA", type: "FT", hours: "160", seniority: 1, status: "pending" },
  { id: 7, name: "Rachel Green", role: "Front Desk", type: "FT", hours: "160", seniority: 6, status: "submitted" },
  { id: 8, name: "Tom Harris", role: "Front Desk", type: "PT", hours: "80", seniority: 1, status: "pending" },
];

const roleBadgeClass: Record<string, string> = {
  MD: "bg-role-md text-primary-foreground",
  PA: "bg-role-pa text-secondary-foreground",
  MA: "bg-role-ma text-primary-foreground",
  "Front Desk": "bg-role-frontdesk text-primary-foreground",
};

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const item = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0 },
};

const StaffRoster = () => {
  const navigate = useNavigate();
  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Staff Roster</h1>
          <p className="text-muted-foreground mt-1">{staffMembers.length} team members</p>
        </div>
        <Button className="gap-2">
          <Plus className="w-4 h-4" />
          Add Staff
        </Button>
      </motion.div>

      <motion.div variants={item} className="flex gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search staff..." className="pl-9" />
        </div>
        <Button variant="outline" size="icon">
          <Filter className="w-4 h-4" />
        </Button>
      </motion.div>

      <motion.div variants={item}>
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4">Name</th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4">Role</th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4 hidden sm:table-cell">Type</th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4 hidden md:table-cell">Monthly Hours</th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4 hidden lg:table-cell">Seniority</th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider p-4">Availability</th>
                  </tr>
                </thead>
                <tbody>
                  {staffMembers.map((member) => (
                    <tr key={member.id} onClick={() => navigate(`/staff/${member.id}`)} className="border-b border-border/50 last:border-0 hover:bg-muted/50 transition-colors cursor-pointer">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center text-xs font-semibold">
                            {member.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                          </div>
                          <span className="font-medium text-sm">{member.name}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge className={`text-xs ${roleBadgeClass[member.role]}`}>
                          {member.role}
                        </Badge>
                      </td>
                      <td className="p-4 hidden sm:table-cell">
                        <span className="text-sm text-muted-foreground">{member.type}</span>
                      </td>
                      <td className="p-4 hidden md:table-cell">
                        <span className="text-sm">{member.hours}h</span>
                      </td>
                      <td className="p-4 hidden lg:table-cell">
                        <span className="text-sm">{member.seniority} yrs</span>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Badge variant={member.status === "submitted" ? "default" : "outline"} className="text-xs">
                            {member.status === "submitted" ? "Submitted" : "Pending"}
                          </Badge>
                          <ChevronRight className="w-4 h-4 text-muted-foreground" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
};

export default StaffRoster;
